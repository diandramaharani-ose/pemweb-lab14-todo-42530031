// app.js
// Backend RESTful JSON API TaskFlow

require('dotenv').config();

const path = require('path');
const express = require('express');
const db = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Daftar kategori dan prioritas yang diizinkan
const ALLOWED_CATEGORIES = [
    'Kuliah',
    'Praktikum',
    'Proyek UAS',
    'Pribadi'
];

const ALLOWED_PRIORITIES = [
    'Tinggi',
    'Sedang',
    'Rendah'
];

// ==========================================
// 1. MIDDLEWARE
// ==========================================

app.use(express.json());

app.use(
    express.static(path.join(__dirname, 'public'))
);

// ==========================================
// 2. HELPER VALIDASI
// ==========================================

// Memastikan ID berupa bilangan bulat positif
function parseValidId(rawId) {
    const id = Number(rawId);

    return Number.isSafeInteger(id) && id > 0
        ? id
        : null;
}

// Memastikan tanggal valid
function normalizeDate(rawDate) {
    if (
        rawDate === null ||
        rawDate === undefined ||
        rawDate === ''
    ) {
        return null;
    }

    if (typeof rawDate !== 'string') {
        return undefined;
    }

    const value = rawDate.trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return undefined;
    }

    const date = new Date(value + 'T00:00:00Z');

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value ||
        Number(value.slice(0, 4)) < 1000
    ) {
        return undefined;
    }

    return value;
}

// Memastikan body berbentuk objek JSON
function isValidBody(body) {
    return (
        body !== null &&
        typeof body === 'object' &&
        !Array.isArray(body)
    );
}

// Memvalidasi data tugas
function validateTask(title, category, priority, dueDate) {
    if (
        typeof title !== 'string' ||
        title.length < 3 ||
        title.length > 150
    ) {
        return 'Judul tugas wajib diisi 3-150 karakter.';
    }

    if (!ALLOWED_CATEGORIES.includes(category)) {
        return 'Kategori tidak valid.';
    }

    if (!ALLOWED_PRIORITIES.includes(priority)) {
        return 'Prioritas tidak valid.';
    }

    if (dueDate === undefined) {
        return 'Format tenggat waktu harus YYYY-MM-DD.';
    }

    return null;
}

// Menghitung statistik seluruh tugas
async function getTaskSummary() {
    const [rows] = await db.execute(`
        SELECT
            COUNT(*) AS total,
            COALESCE(
                SUM(
                    CASE
                        WHEN is_done = 1 THEN 1
                        ELSE 0
                    END
                ),
                0
            ) AS done
        FROM tasks
    `);

    const total = Number(rows[0].total);
    const done = Number(rows[0].done);

    return {
        total,
        active: total - done,
        done
    };
}

// Mengambil satu tugas berdasarkan ID
async function findTaskById(id) {
    const [rows] = await db.execute(
        `SELECT
            id,
            title,
            category,
            priority,
            due_date,
            is_done,
            created_at
         FROM tasks
         WHERE id = ?`,
        [id]
    );

    return rows[0];
}

// ==========================================
// 3. GET - MENAMPILKAN SELURUH TUGAS
// ==========================================

app.get('/api/tasks', async (req, res) => {
    try {
        const q = typeof req.query.q === 'string'
            ? req.query.q.trim()
            : '';

        const status = typeof req.query.status === 'string'
            ? req.query.status.toLowerCase()
            : 'all';

        const conditions = [];
        const params = [];

        // Pencarian berdasarkan judul atau kategori
        if (q) {
            conditions.push(
                '(title LIKE ? OR category LIKE ?)'
            );

            params.push(`%${q}%`, `%${q}%`);
        }

        // Filter status
        if (status === 'active') {
            conditions.push('is_done = ?');
            params.push(0);
        } else if (status === 'done') {
            conditions.push('is_done = ?');
            params.push(1);
        }

        const whereClause = conditions.length > 0
            ? `WHERE ${conditions.join(' AND ')}`
            : '';

        const sql = `
            SELECT
                id,
                title,
                category,
                priority,
                due_date,
                is_done,
                created_at
            FROM tasks
            ${whereClause}
            ORDER BY
                is_done ASC,
                created_at DESC,
                id DESC
        `;

        const [rows] = await db.execute(sql, params);

        const summary = await getTaskSummary();

        return res.status(200).json({
            sukses: true,
            pesan: 'Daftar tugas berhasil dimuat.',
            total: rows.length,
            summary,
            data: rows
        });

    } catch (err) {
        console.error('GET /api/tasks error:', err);

        return res.status(500).json({
            sukses: false,
            pesan: 'Gagal memuat data tugas dari server.'
        });
    }
});

// ==========================================
// 4. GET - MENAMPILKAN DETAIL TUGAS
// ==========================================

app.get('/api/tasks/:id', async (req, res) => {
    const id = parseValidId(req.params.id);

    if (!id) {
        return res.status(400).json({
            sukses: false,
            pesan: 'ID tugas tidak valid.'
        });
    }

    try {
        const task = await findTaskById(id);

        if (!task) {
            return res.status(404).json({
                sukses: false,
                pesan: `Tugas dengan ID ${id} tidak ditemukan.`
            });
        }

        return res.status(200).json({
            sukses: true,
            pesan: 'Detail tugas berhasil dimuat.',
            data: task
        });

    } catch (err) {
        console.error('GET detail error:', err);

        return res.status(500).json({
            sukses: false,
            pesan: 'Gagal mengambil detail tugas.'
        });
    }
});

// ==========================================
// 5. POST - MENAMBAHKAN TUGAS
// ==========================================

app.post('/api/tasks', async (req, res) => {
    if (!isValidBody(req.body)) {
        return res.status(400).json({
            sukses: false,
            pesan: 'Data JSON tidak valid.'
        });
    }

    const title = typeof req.body.title === 'string'
        ? req.body.title.trim()
        : '';

    const category = req.body.category ?? 'Kuliah';
    const priority = req.body.priority ?? 'Sedang';

    const dueDate = normalizeDate(req.body.due_date);

    const error = validateTask(
        title,
        category,
        priority,
        dueDate
    );

    if (error) {
        return res.status(400).json({
            sukses: false,
            pesan: error
        });
    }

    try {
        const [result] = await db.execute(
            `INSERT INTO tasks
                (title, category, priority, due_date)
             VALUES (?, ?, ?, ?)`,
            [title, category, priority, dueDate]
        );

        const newTask = await findTaskById(
            result.insertId
        );

        return res.status(201).json({
            sukses: true,
            pesan: 'Tugas baru berhasil ditambahkan.',
            data: newTask
        });

    } catch (err) {
        console.error('POST /api/tasks error:', err);

        return res.status(500).json({
            sukses: false,
            pesan: 'Gagal menyimpan tugas baru.'
        });
    }
});

// ==========================================
// 6. PUT - MENGEDIT DAN MENCENTANG TUGAS
// ==========================================

app.put('/api/tasks/:id', async (req, res) => {
    const id = parseValidId(req.params.id);

    if (!id) {
        return res.status(400).json({
            sukses: false,
            pesan: 'ID tugas tidak valid.'
        });
    }

    if (!isValidBody(req.body)) {
        return res.status(400).json({
            sukses: false,
            pesan: 'Data JSON tidak valid.'
        });
    }

    try {
        const current = await findTaskById(id);

        if (!current) {
            return res.status(404).json({
                sukses: false,
                pesan: `Tugas dengan ID ${id} tidak ditemukan.`
            });
        }

        // Menggunakan data lama jika tidak diubah
        const title = req.body.title !== undefined
            ? (
                typeof req.body.title === 'string'
                    ? req.body.title.trim()
                    : ''
            )
            : current.title;

        const category = req.body.category !== undefined
            ? req.body.category
            : current.category;

        const priority = req.body.priority !== undefined
            ? req.body.priority
            : current.priority;

        const dueDate = req.body.due_date !== undefined
            ? normalizeDate(req.body.due_date)
            : current.due_date;

        let isDone = current.is_done;

        if (req.body.is_done !== undefined) {
            if (
                ![true, false, 0, 1].includes(
                    req.body.is_done
                )
            ) {
                return res.status(400).json({
                    sukses: false,
                    pesan: 'Status tugas tidak valid.'
                });
            }

            isDone = req.body.is_done ? 1 : 0;
        }

        const error = validateTask(
            title,
            category,
            priority,
            dueDate
        );

        if (error) {
            return res.status(400).json({
                sukses: false,
                pesan: error
            });
        }

        await db.execute(
            `UPDATE tasks
             SET
                title = ?,
                category = ?,
                priority = ?,
                due_date = ?,
                is_done = ?
             WHERE id = ?`,
            [
                title,
                category,
                priority,
                dueDate,
                isDone,
                id
            ]
        );

        const updatedTask = await findTaskById(id);

        return res.status(200).json({
            sukses: true,
            pesan: 'Tugas berhasil diperbarui.',
            data: updatedTask
        });

    } catch (err) {
        console.error('PUT /api/tasks error:', err);

        return res.status(500).json({
            sukses: false,
            pesan: 'Gagal memperbarui data tugas.'
        });
    }
});

// ==========================================
// 7. DELETE - MENGHAPUS TUGAS
// ==========================================

app.delete('/api/tasks/:id', async (req, res) => {
    const id = parseValidId(req.params.id);

    if (!id) {
        return res.status(400).json({
            sukses: false,
            pesan: 'ID tugas tidak valid.'
        });
    }

    try {
        const [result] = await db.execute(
            'DELETE FROM tasks WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                sukses: false,
                pesan: `Tugas dengan ID ${id} tidak ditemukan.`
            });
        }

        return res.status(200).json({
            sukses: true,
            pesan: 'Tugas berhasil dihapus.'
        });

    } catch (err) {
        console.error('DELETE /api/tasks error:', err);

        return res.status(500).json({
            sukses: false,
            pesan: 'Gagal menghapus tugas.'
        });
    }
});

// ==========================================
// 8. PENANGANAN ERROR JSON
// ==========================================

app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
            sukses: false,
            pesan: 'Format JSON tidak valid.'
        });
    }

    console.error('Server error:', err);

    return res.status(500).json({
        sukses: false,
        pesan: 'Terjadi kesalahan pada server.'
    });
});

// ==========================================
// 9. FALLBACK ENDPOINT API
// ==========================================

app.use('/api', (req, res) => {
    return res.status(404).json({
        sukses: false,
        pesan: 'Endpoint API tidak ditemukan.'
    });
});

// ==========================================
// 10. MENJALANKAN SERVER
// ==========================================

app.listen(PORT, () => {
    console.log(
        `Server TaskFlow API aktif pada http://localhost:${PORT}`
    );
});