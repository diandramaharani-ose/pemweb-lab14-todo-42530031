// ==========================================
// TASKFLOW - FRONTEND JAVASCRIPT
// Fetch API CRUD & Pengolahan UI Dinamis
// ==========================================

'use strict';

const API_BASE = '/api/tasks';

// ==========================================
// 1. SELEKSI ELEMEN DOM
// ==========================================

const connBadgeEl = document.querySelector('#conn-badge');

const statTotalEl = document.querySelector('#stat-total');
const statActiveEl = document.querySelector('#stat-active');
const statDoneEl = document.querySelector('#stat-done');
const statProgressEl = document.querySelector('#stat-progress');

const formHeadingEl = document.querySelector('#form-heading');
const taskFormEl = document.querySelector('#task-form');

const taskIdInput = document.querySelector('#task-id');
const titleInput = document.querySelector('#task-title');
const categoryInput = document.querySelector('#task-category');
const priorityInput = document.querySelector('#task-priority');
const dueInput = document.querySelector('#task-due');

const titleErrorEl = document.querySelector('#title-error');

const btnSubmitEl = document.querySelector('#btn-submit');

const btnCancelEditEl = document.querySelector(
    '#btn-cancel-edit'
);

const searchInputEl = document.querySelector('#search-input');

const filterGroupEl = document.querySelector('#filter-group');

const statePanelEl = document.querySelector('#state-panel');

const taskListEl = document.querySelector('#task-list');

const deleteModalEl = document.querySelector('#delete-modal');

const deleteModalText = document.querySelector(
    '#delete-modal-text'
);

const btnCancelDelEl = document.querySelector(
    '#btn-cancel-delete'
);

const btnConfirmDelEl = document.querySelector(
    '#btn-confirm-delete'
);

const toastEl = document.querySelector('#toast');

// ==========================================
// 2. STATE LOKAL
// ==========================================

let currentFilter = 'all';

let currentTasks = [];

let pendingDeleteId = null;

let latestRequestId = 0;

let searchTimer = null;

let toastTimer = null;

let previousFocus = null;

// ==========================================
// 3. TOAST NOTIFICATION
// ==========================================

const showToast = (message, isError = false) => {

    clearTimeout(toastTimer);

    toastEl.textContent = message;

    toastEl.classList.remove('hidden');

    toastEl.classList.toggle('error', isError);

    toastTimer = setTimeout(() => {

        toastEl.classList.add('hidden');

    }, 3000);

};

// ==========================================
// 4. HELPER FETCH API
// ==========================================

const apiRequest = async (url, options = {}) => {

    const res = await fetch(url, {

        ...options,

        headers: {
            'Content-Type': 'application/json',
            ...options.headers
        }

    });

    const payload = await res.json();

    // Memeriksa status HTTP secara eksplisit
    if (!res.ok || payload.sukses === false) {

        throw new Error(
            payload.pesan ||
            `Permintaan gagal (HTTP ${res.status})`
        );

    }

    return payload;

};

// ==========================================
// 5. PENGATUR UI STATE
// Idle, Loading, Success, Empty, Error
// ==========================================

const setViewState = (mode, message = '') => {

    statePanelEl.dataset.state = mode;

    statePanelEl.classList.remove('error', 'hidden');

    statePanelEl.replaceChildren();

    // IDLE
    if (mode === 'idle') {

        statePanelEl.classList.add('hidden');

        taskListEl.replaceChildren();

        return;

    }

    // SUCCESS
    if (mode === 'success') {

        statePanelEl.classList.add('hidden');

        return;

    }

    taskListEl.replaceChildren();

    // LOADING SKELETON
    if (mode === 'loading') {

        const fragment = document.createDocumentFragment();

        for (let i = 0; i < 3; i++) {

            const bar = document.createElement('div');

            bar.className = 'skeleton-bar';

            fragment.appendChild(bar);

        }

        const caption = document.createElement('div');

        caption.textContent =
            'Memuat daftar tugas dari server...';

        fragment.appendChild(caption);

        statePanelEl.replaceChildren(fragment);

        return;

    }

    // EMPTY STATE
    if (mode === 'empty') {

        statePanelEl.textContent =
            message ||
            'Belum ada tugas yang cocok. Tambahkan tugas baru di atas.';

        return;

    }

    // ERROR STATE DAN RETRY
    if (mode === 'error') {

        statePanelEl.classList.add('error');

        const p = document.createElement('p');

        p.style.marginBottom = '10px';

        p.textContent =
            message ||
            'Gagal terhubung ke server API.';

        const retryBtn = document.createElement('button');

        retryBtn.type = 'button';

        retryBtn.className = 'btn btn-danger btn-sm';

        retryBtn.textContent = 'Coba Lagi (Retry)';

        retryBtn.addEventListener('click', loadTasks);

        statePanelEl.replaceChildren(p, retryBtn);

    }

};

// ==========================================
// 6. MEMPERBARUI STATISTIK
// ==========================================

const updateSummaryCards = ({
    total = 0,
    active = 0,
    done = 0
} = {}) => {

    const percent = total > 0
        ? Math.round((done / total) * 100)
        : 0;

    statTotalEl.textContent = total;

    statActiveEl.textContent = active;

    statDoneEl.textContent = done;

    statProgressEl.textContent = `${percent}%`;

};

// ==========================================
// 7. HELPER WARNA PRIORITAS
// ==========================================

const getPriorityClass = (priority) => {

    if (priority === 'Tinggi') {

        return 'pill pill-high';

    }

    if (priority === 'Rendah') {

        return 'pill pill-low';

    }

    return 'pill pill-medium';

};

// ==========================================
// 8. RENDER DAFTAR TUGAS
// Menggunakan DocumentFragment dan textContent
// ==========================================
// ==========================================
// LAB CHALLENGE 1
// PENANDA TENGGAT WAKTU PINTAR
// ==========================================

const isTaskOverdue = (task) => {

    // Tugas tanpa tenggat tidak dianggap terlambat
    if (!task.due_date) {

        return false;

    }

    // Tugas yang sudah selesai tidak dianggap terlambat
    if (Number(task.is_done) === 1) {

        return false;

    }

    // Mengambil tanggal lokal hari ini
    const today = new Date();

    const year = today.getFullYear();

    const month = String(
        today.getMonth() + 1
    ).padStart(2, '0');

    const day = String(
        today.getDate()
    ).padStart(2, '0');

    const currentDate = `${year}-${month}-${day}`;

    // Membandingkan tanggal tenggat dengan hari ini
    return task.due_date < currentDate;

};

const renderTasks = (tasks) => {

    const fragment = document.createDocumentFragment();

    tasks.forEach((task) => {

        const isDone = Number(task.is_done) === 1;

        // Membuat elemen utama kartu tugas
        const li = document.createElement('li');

        li.className = isDone
            ? 'task-item is-done'
            : 'task-item';

        li.dataset.id = task.id;

        // Lab Challenge - Periksa status keterlambatan
const isOverdue = isTaskOverdue(task);

if (isOverdue) {

    li.classList.add('is-overdue');

}

        // Bagian kiri kartu tugas
        const left = document.createElement('div');

        left.className = 'task-left';

        // Checkbox status tugas
        const checkbox = document.createElement('input');

        checkbox.type = 'checkbox';

        checkbox.className = 'task-check';

        checkbox.checked = isDone;

        checkbox.dataset.action = 'toggle';

        checkbox.setAttribute(
            'aria-label',
            `Ubah status ${task.title}`
        );

        // Informasi tugas
        const info = document.createElement('div');

        info.className = 'task-info';

        // Judul tugas menggunakan textContent
        const titleEl = document.createElement('div');

        titleEl.className = 'task-title';

        titleEl.textContent = task.title;

        // Informasi tambahan tugas
        const meta = document.createElement('div');

        meta.className = 'task-meta';

        // Badge kategori
        const catPill = document.createElement('span');

        catPill.className = 'pill';

        catPill.textContent = task.category;

        // Badge prioritas
        const prioPill = document.createElement('span');

        prioPill.className = getPriorityClass(
            task.priority
        );

        prioPill.textContent = task.priority;

        meta.append(catPill, prioPill);

        // Badge tenggat waktu
        if (task.due_date) {

            const duePill = document.createElement('span');

            duePill.className = 'pill';

            duePill.textContent =
                `Tenggat: ${task.due_date}`;

            meta.appendChild(duePill);

        }

        // Lab Challenge - Badge merah Terlambat
if (isOverdue) {

    const overduePill = document.createElement('span');

    overduePill.className = 'pill pill-overdue';

    overduePill.textContent = 'Terlambat';

    meta.appendChild(overduePill);

}

        info.append(titleEl, meta);

        left.append(checkbox, info);

        // Bagian tombol aksi
        const actions = document.createElement('div');

        actions.className = 'task-actions';

        // Tombol edit
        const editBtn = document.createElement('button');

        editBtn.type = 'button';

        editBtn.className = 'btn btn-secondary btn-sm';

        editBtn.dataset.action = 'edit';

        editBtn.textContent = 'Edit';

        // Tombol hapus
        const delBtn = document.createElement('button');

        delBtn.type = 'button';

        delBtn.className = 'btn btn-danger btn-sm';

        delBtn.dataset.action = 'delete';

        delBtn.textContent = 'Hapus';

        actions.append(editBtn, delBtn);

        li.append(left, actions);

        fragment.appendChild(li);

    });

    // Memperbarui seluruh daftar sekaligus
    taskListEl.replaceChildren(fragment);

};

// ==========================================
// 9. READ - MENGAMBIL DATA MELALUI GET
// ==========================================

const loadTasks = async () => {

    clearTimeout(searchTimer);

    const requestId = ++latestRequestId;

    const params = new URLSearchParams({

        q: searchInputEl.value.trim(),

        status: currentFilter

    });

    setViewState('loading');

    try {

        const result = await apiRequest(
            `${API_BASE}?${params.toString()}`
        );

        // Mengabaikan respons pencarian lama
        if (requestId !== latestRequestId) {

            return;

        }

        currentTasks = result.data;

        // Status koneksi berhasil
        connBadgeEl.textContent = 'API: Terhubung';

        connBadgeEl.classList.remove('offline');

        // Memperbarui statistik
        updateSummaryCards(result.summary);

        // Kondisi data kosong
        if (currentTasks.length === 0) {

            setViewState(
                'empty',
                result.summary.total > 0
                    ? 'Tidak ada tugas yang cocok dengan pencarian atau filter.'
                    : 'Belum ada tugas. Tambahkan tugas baru di atas.'
            );

            return;

        }

        // Menampilkan data tugas
        setViewState('success');

        renderTasks(currentTasks);

    } catch (err) {

        if (requestId !== latestRequestId) {

            return;

        }

        // Status koneksi gagal
        connBadgeEl.textContent = 'API: Terputus';

        connBadgeEl.classList.add('offline');

        setViewState(
            'error',
            `Gagal memuat tugas: ${err.message}`
        );

    }

};

// ==========================================
// 10. RESET FORM KE MODE TAMBAH
// ==========================================

const resetFormMode = () => {

    taskFormEl.reset();

    taskIdInput.value = '';

    priorityInput.value = 'Sedang';

    titleInput.classList.remove('is-invalid');

    titleErrorEl.textContent = '';

    formHeadingEl.textContent = 'Tambah Tugas Baru';

    btnSubmitEl.textContent = 'Simpan Tugas';

    btnCancelEditEl.classList.add('hidden');

};

// ==========================================
// 11. VALIDASI REAL-TIME JUDUL
// ==========================================

titleInput.addEventListener('input', () => {

    const len = titleInput.value.trim().length;

    const invalid = len > 0 && (
        len < 3 || len > 150
    );

    titleInput.classList.toggle(
        'is-invalid',
        invalid
    );

    titleErrorEl.textContent = invalid
        ? 'Judul harus terdiri dari 3-150 karakter.'
        : '';

});

// ==========================================
// 12. CREATE DAN UPDATE
// Menggunakan POST atau PUT
// ==========================================

taskFormEl.addEventListener('submit', async (e) => {

    e.preventDefault();

    // Mencegah pengiriman berulang
    if (btnSubmitEl.disabled) {

        return;

    }

    const title = titleInput.value.trim();

    // Validasi judul
    if (title.length < 3 || title.length > 150) {

        titleInput.classList.add('is-invalid');

        titleErrorEl.textContent =
            'Judul tugas wajib diisi 3-150 karakter.';

        titleInput.focus();

        return;

    }

    // Data yang dikirim ke server
    const payload = {

        title,

        category: categoryInput.value,

        priority: priorityInput.value,

        due_date: dueInput.value || null

    };

    const editId = taskIdInput.value;

    const isEditMode = Boolean(editId);

    // Anti double-submit
    btnSubmitEl.disabled = true;

    btnCancelEditEl.disabled = true;

    btnSubmitEl.textContent = isEditMode
        ? 'Menyimpan...'
        : 'Menambahkan...';

    try {

        const result = await apiRequest(

            isEditMode
                ? `${API_BASE}/${editId}`
                : API_BASE,

            {

                method: isEditMode ? 'PUT' : 'POST',

                body: JSON.stringify(payload)

            }

        );

        showToast(
            result.pesan ||
            'Tugas berhasil disimpan!'
        );

        resetFormMode();

        await loadTasks();

    } catch (err) {

        showToast(err.message, true);

    } finally {

        btnSubmitEl.disabled = false;

        btnCancelEditEl.disabled = false;

        btnSubmitEl.textContent = taskIdInput.value
            ? 'Simpan Perubahan'
            : 'Simpan Tugas';

    }

});

// ==========================================
// 13. TOMBOL BATAL EDIT
// ==========================================

btnCancelEditEl.addEventListener(
    'click',
    resetFormMode
);

// ==========================================
// 14. EVENT DELEGATION
// Toggle, Edit dan Hapus
// ==========================================

taskListEl.addEventListener('click', async (e) => {

    const actionEl = e.target.closest('[data-action]');

    if (!actionEl) {

        return;

    }

    const li = actionEl.closest('.task-item');

    if (!li) {

        return;

    }

    const id = Number(li.dataset.id);

    const task = currentTasks.find(
        (item) => Number(item.id) === id
    );

    if (!task) {

        return;

    }

    const action = actionEl.dataset.action;

    // ======================================
    // TOGGLE CHECKBOX
    // ======================================

    if (action === 'toggle') {

        actionEl.disabled = true;

        try {

            await apiRequest(`${API_BASE}/${id}`, {

                method: 'PUT',

                body: JSON.stringify({

                    is_done: actionEl.checked

                })

            });

            showToast(

                actionEl.checked
                    ? 'Tugas ditandai selesai!'
                    : 'Tugas diaktifkan kembali.'

            );

            await loadTasks();

        } catch (err) {

            // Mengembalikan checkbox jika gagal
            actionEl.checked = !actionEl.checked;

            showToast(err.message, true);

        } finally {

            actionEl.disabled = false;

        }

    }

    // ======================================
    // EDIT TUGAS
    // ======================================

    else if (action === 'edit') {

        if (btnSubmitEl.disabled) {

            return;

        }

        taskIdInput.value = task.id;

        titleInput.value = task.title;

        categoryInput.value = task.category;

        priorityInput.value = task.priority;

        dueInput.value = task.due_date || '';

        titleInput.classList.remove('is-invalid');

        titleErrorEl.textContent = '';

        formHeadingEl.textContent =
            `Edit Tugas #${task.id}`;

        btnSubmitEl.textContent = 'Simpan Perubahan';

        btnCancelEditEl.classList.remove('hidden');

        titleInput.focus();

        window.scrollTo({

            top: 0,

            behavior: 'smooth'

        });

    }

    // ======================================
    // MEMBUKA CUSTOM MODAL HAPUS
    // ======================================

    else if (action === 'delete') {

        if (btnSubmitEl.disabled) {

            return;

        }

        pendingDeleteId = id;

        previousFocus = actionEl;

        deleteModalText.textContent =
            `Hapus tugas "${task.title}" secara permanen dari database?`;

        deleteModalEl.classList.remove('hidden');

        document.querySelector('.app-shell').inert = true;

        btnCancelDelEl.focus();

    }

});

// ==========================================
// 15. MENUTUP CUSTOM MODAL
// ==========================================

const closeDeleteModal = () => {

    pendingDeleteId = null;

    deleteModalEl.classList.add('hidden');

    document.querySelector('.app-shell').inert = false;

    previousFocus?.focus();

};

// Tombol batal hapus
btnCancelDelEl.addEventListener(
    'click',
    closeDeleteModal
);

// Menutup modal ketika klik area luar
deleteModalEl.addEventListener('click', (e) => {

    if (
        e.target === deleteModalEl &&
        !btnConfirmDelEl.disabled
    ) {

        closeDeleteModal();

    }

});

// Menutup modal menggunakan tombol Escape
document.addEventListener('keydown', (e) => {

    if (
        e.key === 'Escape' &&
        pendingDeleteId !== null &&
        !btnConfirmDelEl.disabled
    ) {

        closeDeleteModal();

    }

});

// ==========================================
// 16. DELETE - MENGHAPUS TUGAS
// ==========================================

btnConfirmDelEl.addEventListener('click', async () => {

    if (
        pendingDeleteId === null ||
        btnConfirmDelEl.disabled
    ) {

        return;

    }

    const id = pendingDeleteId;

    btnConfirmDelEl.disabled = true;

    btnCancelDelEl.disabled = true;

    btnConfirmDelEl.textContent = 'Menghapus...';

    try {

        const result = await apiRequest(

            `${API_BASE}/${id}`,

            {

                method: 'DELETE'

            }

        );

        // Reset form jika tugas yang diedit dihapus
        if (Number(taskIdInput.value) === id) {

            resetFormMode();

        }

        closeDeleteModal();

        showToast(

            result.pesan ||
            'Tugas berhasil dihapus.'

        );

        await loadTasks();

    } catch (err) {

        showToast(err.message, true);

    } finally {

        btnConfirmDelEl.disabled = false;

        btnCancelDelEl.disabled = false;

        btnConfirmDelEl.textContent = 'Ya, Hapus';

    }

});

// ==========================================
// 17. LIVE SEARCH DENGAN DEBOUNCE 300 MS
// ==========================================

searchInputEl.addEventListener('input', () => {

    clearTimeout(searchTimer);

    // Abaikan respons pencarian sebelumnya
    latestRequestId++;

    searchTimer = setTimeout(loadTasks, 300);

});

// ==========================================
// 18. FILTER STATUS
// ==========================================

filterGroupEl.addEventListener('click', (e) => {

    const btn = e.target.closest('.filter-btn');

    if (!btn) {

        return;

    }

    currentFilter = btn.dataset.status;

    filterGroupEl
        .querySelectorAll('.filter-btn')
        .forEach((button) => {

            button.classList.toggle(
                'active',
                button === btn
            );

        });

    loadTasks();

});

// ==========================================
// 19. MEMUAT DATA SAAT HALAMAN DIBUKA
// ==========================================

statePanelEl.setAttribute('aria-live', 'polite');

setViewState('idle');

loadTasks();