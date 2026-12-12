# Kantin Online

Aplikasi pemesanan makanan kantin sederhana untuk workshop **Vibe Coding to Live** bersama Skalo.

Fitur yang sudah ada:

- Halaman menu dan keranjang (`/`)
- Struk pesanan (`/struk.html?id=...`)
- Laporan penjual (`/laporan.html`)

---

## Bagian A: Publikasikan aplikasimu (deploy)

Target: aplikasimu bisa dibuka siapa saja lewat internet.

### 1. Upload kode ke GitHub

1. Ekstrak file zip yang kamu download.
2. Buka [github.com](https://github.com), login, lalu klik **New repository**.
3. Beri nama, misalnya `kantin-online`, pilih **Public**, lalu klik **Create repository**.
4. Klik link **uploading an existing file**.
5. Seret **semua isi folder** `kantin-online` (bukan foldernya) ke halaman itu, termasuk folder `public`, `lib`, dan `data`.
6. Klik **Commit changes**.

> Kalau sudah terbiasa memakai Git di terminal, boleh pakai `git init`, `git add .`, `git commit`, dan `git push`.

### 2. Deploy ke Skalo

1. Buka [app.skalo.id](https://app.skalo.id) dan login.
2. Buat aplikasi baru, lalu hubungkan dengan repository GitHub `kantin-online` milikmu.
3. Pastikan pengaturannya:
   - **Start command:** `npm start`
   - **Branch:** `main`
4. Buka menu **Environment Variables** dan tambahkan:

   | Nama | Nilai |
   |---|---|
   | `NAMA_KANTIN` | Kantin + namamu, misalnya `Kantin Budi` |

5. Klik **Deploy** dan tunggu sampai selesai.
6. Buka link aplikasimu (`nama-app.skalo.id`). Nama kantinmu harus muncul di bagian atas.

> **Aplikasi gagal jalan?** Buka log deploy di Skalo. Kalau ada tulisan `NAMA_KANTIN belum diatur`, berarti langkah 4 belum dilakukan.

### Kenapa NAMA_KANTIN tidak ditulis langsung di kode?

Pengaturan seperti nama aplikasi, password, dan API key sebaiknya disimpan di **environment variable**, bukan di kode. Kode bisa dilihat orang lain di GitHub, sedangkan environment variable hanya ada di server.

---

## Aturan Harga

Perhitungan harga ada di **dua tempat**:

| Tempat | File | Fungsi |
|---|---|---|
| Browser | `public/js/harga.js` | Menampilkan rincian harga ke pembeli |
| Server | `lib/hitung.js` | Menghitung ulang dan memeriksa total sebelum pesanan disimpan |

Urutan perhitungan:

1. **Subtotal** = jumlah (harga × jumlah) semua item
2. **Pajak** = 10% × subtotal, dibulatkan ke rupiah terdekat
3. **Biaya layanan** = Rp2.000 per pesanan
4. **Total** = subtotal + pajak + biaya layanan

---

## Menjalankan di laptop (opsional)

Butuh Node.js versi 18 ke atas.

```bash
npm install
NAMA_KANTIN="Kantin Budi" npm start
```

Lalu buka `http://localhost:3000`.

Pengguna Windows (PowerShell):

```powershell
npm install
$env:NAMA_KANTIN="Kantin Budi"; npm start
```

---

## Aturan penting

- **Jangan mengubah `id` elemen HTML yang sudah ada** (misalnya `id="total"`). Juri memakai id tersebut untuk menilai aplikasimu secara otomatis.
- **Jangan mengubah nama field API yang sudah ada** (misalnya `subtotal`, `pajak`, `total`).
