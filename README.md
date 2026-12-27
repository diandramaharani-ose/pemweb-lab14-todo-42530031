# TaskFlow — Pengelola Tugas Kuliah

Praktikum Laboratorium Pemrograman Web Pertemuan 14

Membangun Aplikasi Full-Stack Todo List (TaskFlow) menggunakan RESTful JSON API, Fetch API CRUD, dan Pengolahan UI Dinamis.

## Identitas Mahasiswa

| Keterangan | Identitas |
|---|---|
| Nama | Diandra Maharani |
| NIM | 42530031 |
| Program Studi | Teknologi Informasi |
| Universitas | Universitas Pendidikan Nasional |
| Mata Kuliah | Pemrograman Web |
| Semester | Ganjil 2026/2027 |
| GitHub | [diandramaharani-ose](https://github.com/diandramaharani-ose) |

## 1. Deskripsi Aplikasi

TaskFlow merupakan aplikasi berbasis web yang digunakan untuk
mengelola tugas kuliah. Aplikasi ini memungkinkan pengguna
menambahkan, melihat, memperbarui, menghapus, serta menandai
tugas yang telah selesai.

Aplikasi dikembangkan menggunakan Node.js dan Express.js pada
sisi backend dengan MySQL sebagai basis data. Pada sisi frontend,
Fetch API digunakan untuk melakukan pertukaran data dalam format
JSON sehingga tampilan dapat diperbarui tanpa memuat ulang
seluruh halaman.

## 2. Teknologi yang Digunakan

- HTML5
- CSS3
- JavaScript ES6+
- Node.js
- Express.js
- MySQL
- mysql2
- dotenv
- Nodemon
- Fetch API
- Git dan GitHub

## 3. Fitur Aplikasi

- Menampilkan daftar tugas.
- Menambahkan tugas baru.
- Mengedit informasi tugas.
- Menghapus tugas menggunakan custom modal.
- Menandai tugas selesai dan belum selesai.
- Pencarian berdasarkan judul dan kategori.
- Filter status Semua, Aktif, dan Selesai.
- Statistik jumlah tugas dan persentase progres.
- Validasi input pada frontend dan backend.
- Toast notification.
- Loading skeleton.
- Empty state dan error state dengan tombol Retry.
- Pencegahan double-submit.
- Pencarian dengan debounce 300 ms.
- Penanda tugas yang melewati tenggat waktu.

## 4. Struktur Proyek

| File | Fungsi |
|---|---|
| config/database.js | Konfigurasi koneksi MySQL |
| public/index.html | Struktur halaman aplikasi |
| public/css/style.css | Desain dan tampilan responsif |
| public/js/app.js | Integrasi Fetch API dan manipulasi DOM |
| app.js | Server Express dan endpoint API |
| database.sql | Skema database dan data awal |
| .env.example | Contoh konfigurasi environment |
| .gitignore | Pengaturan file yang diabaikan Git |
| package.json | Konfigurasi dan dependensi proyek |
| package-lock.json | Informasi versi dependensi |
| README.md | Dokumentasi aplikasi |

## 5. Cara Instalasi dan Menjalankan Aplikasi

### 5.1 Persiapan

Pastikan perangkat telah memiliki:

- Node.js versi 20 LTS atau lebih baru.
- NPM.
- Git.
- MySQL Server.
- DBeaver, MySQL Workbench, atau phpMyAdmin.

### 5.2 Clone Repository

```bash
git clone https://github.com/diandramaharani-ose/pemweb-lab14-todo-42530031.git
```

Masuk ke direktori proyek.

```bash
cd pemweb-lab14-todo-42530031
```

### 5.3 Instalasi Dependensi

```bash
npm install
```

### 5.4 Konfigurasi Database

Aktifkan MySQL Server dan buka aplikasi pengelola database.

Jalankan file `database.sql` untuk membuat database,
tabel, dan data awal.

- Database: `db_todo_lab14`
- Tabel: `tasks`

Jalankan bagian INSERT satu kali untuk menghindari
duplikasi data awal.

### 5.5 Konfigurasi Environment

Salin file `.env.example` menjadi `.env`.

Untuk macOS atau Linux:

```bash
cp .env.example .env
```

Untuk Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Sesuaikan konfigurasi dengan MySQL pada perangkat.

```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=db_todo_lab14
```

File `.env` tidak disertakan dalam repository untuk
menjaga kerahasiaan kredensial database.

### 5.6 Menjalankan Server

Jalankan aplikasi dalam mode pengembangan.

```bash
npm run dev
```

Atau gunakan perintah berikut.

```bash
npm start
```

### 5.7 Mengakses Aplikasi

Buka browser dan akses:

http://localhost:3000

## 6. Dokumentasi RESTful API

Base URL:

```text
http://localhost:3000/api/tasks
```

### 6.1 Endpoint API

| Method | Endpoint | Fungsi | Status Berhasil |
|---|---|---|---|
| GET | /api/tasks | Mengambil daftar tugas | 200 |
| GET | /api/tasks/:id | Mengambil detail tugas | 200 |
| POST | /api/tasks | Menambahkan tugas | 201 |
| PUT | /api/tasks/:id | Memperbarui tugas atau status | 200 |
| DELETE | /api/tasks/:id | Menghapus tugas | 200 |

### 6.2 Parameter Pencarian dan Filter

| Parameter | Fungsi |
|---|---|
| q | Pencarian berdasarkan judul atau kategori |
| status=all | Menampilkan seluruh tugas |
| status=active | Menampilkan tugas aktif |
| status=done | Menampilkan tugas selesai |

Contoh penggunaan:

```text
GET /api/tasks?q=Express&status=active
```

### 6.3 Contoh Request POST

```json
{
    "title": "Membuat Laporan Praktikum",
    "category": "Praktikum",
    "priority": "Tinggi",
    "due_date": "2026-12-31"
}
```

### 6.4 Contoh Request PUT

```json
{
    "title": "Menyelesaikan Laporan Praktikum",
    "category": "Praktikum",
    "priority": "Sedang",
    "due_date": "2026-12-30"
}
```

Contoh perubahan status tugas:

```json
{
    "is_done": true
}
```

### 6.5 HTTP Status Code

| Status Code | Keterangan |
|---|---|
| 200 OK | Permintaan berhasil |
| 201 Created | Data berhasil ditambahkan |
| 400 Bad Request | Input tidak valid |
| 404 Not Found | Data atau endpoint tidak ditemukan |
| 500 Internal Server Error | Terjadi kesalahan pada server |

## 7. Implementasi Fetch API

Fetch API digunakan untuk mengirim permintaan HTTP
secara asinkron menggunakan async/await.

Setiap respons diperiksa menggunakan `res.ok` untuk
mengetahui keberhasilan permintaan. Data JSON kemudian
diolah menggunakan JavaScript dan ditampilkan melalui
manipulasi DOM tanpa melakukan reload halaman penuh.

Event Delegation diterapkan pada daftar tugas untuk
menangani aksi edit, hapus, dan perubahan status
secara dinamis.

## 8. Pengolahan UI State

| UI State | Keterangan |
|---|---|
| Idle | Kondisi awal aplikasi |
| Loading | Proses pengambilan data |
| Success | Data berhasil ditampilkan |
| Empty | Data tidak tersedia |
| Error | Permintaan gagal dan tersedia tombol Retry |

## 9. Implementasi Keamanan

- Prepared Statements dengan parameter query.
- Validasi masukan pada frontend dan backend.
- Penggunaan textContent untuk menampilkan data pengguna.
- Penggunaan DocumentFragment dan replaceChildren.
- Penanganan kesalahan tanpa menampilkan detail SQL kepada pengguna.
- Pencegahan pengiriman formulir berulang.
- Penyimpanan kredensial database melalui environment variables.

## 10. Lab Challenge — Overdue Highlight

Fitur tambahan yang diterapkan adalah Penanda Tenggat
Waktu Pintar atau Overdue Highlight.

Fitur ini membandingkan tanggal tenggat tugas dengan
tanggal lokal perangkat menggunakan JavaScript.

Apabila tugas belum selesai dan telah melewati tanggal
tenggat, aplikasi menampilkan badge merah bertuliskan
"Terlambat" serta memberikan sorotan merah pada kartu tugas.

Ketika tugas ditandai selesai, penanda keterlambatan
akan dihilangkan secara otomatis.

Fitur ini membantu pengguna mengetahui tugas yang
telah melewati batas waktu pengerjaan.

## 11. Pengujian Aplikasi

Pengujian dilakukan melalui browser dan Chrome DevTools
pada bagian Network dengan filter Fetch/XHR.

Aspek pengujian meliputi:

- Operasi CRUD.
- Pencarian dan filter status.
- Validasi input.
- Penanganan kondisi server terputus.
- Pemulihan koneksi melalui tombol Retry.
- Keamanan tampilan data dan pencarian.
- Penyimpanan data pada MySQL.
- Penanda tugas yang melewati tenggat waktu.

## 12. Repository

[TaskFlow - Praktikum Pertemuan 14](https://github.com/diandramaharani-ose/pemweb-lab14-todo-42530031)