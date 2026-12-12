# Kantin Online

Aplikasi pemesanan makanan kantin sederhana untuk workshop **Vibe Coding to Live** bersama Skalo.

Fitur yang sudah ada:

- Halaman menu dan keranjang (`/`)
- Struk pesanan (`/struk.html?id=...`)
- Laporan penjual (`/laporan.html`)
- Diskon mahasiswa UMM 10% (maksimal Rp10.000), tercatat di keranjang, struk, dan laporan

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
2. **Diskon** = jika checkbox "Saya mahasiswa UMM" dicentang, 10% × subtotal dibulatkan ke bawah ke rupiah, maksimal Rp10.000. Jika tidak dicentang, Rp0.
3. **Pajak** = 10% × (subtotal - diskon), dibulatkan ke rupiah terdekat
4. **Biaya layanan** = Rp2.000 per pesanan, tidak didiskon
5. **Total** = subtotal - diskon + pajak + biaya layanan

Keranjang kosong menampilkan seluruh rincian Rp0. Server menolak pesanan kosong dan tetap menghitung harga dari menu server, bukan harga atau diskon kiriman browser.

### Kontrak Modul 2

- Checkbox: `id="mahasiswa"`; nilai diskon keranjang: `id="diskon"`.
- Browser mengirim `mahasiswa` berupa boolean `true` atau `false` ke `POST /api/pesanan`.
- Untuk kompatibilitas, permintaan lama tanpa `mahasiswa` dianggap `false`. Nilai non-boolean ditolak.
- Data pesanan menyimpan `mahasiswa` dan `diskon` (angka); struk menampilkan `id="struk-diskon"`.
- `GET /api/laporan` mengembalikan `total_diskon` (angka). Pendapatan, pajak, dan diskon dijumlah dari nilai pesanan tersimpan agar sama dengan struk.
- ID elemen dan nama field lama tetap dipertahankan.

### Cek sesuai contoh modul

| Pesanan | Mahasiswa | Subtotal | Diskon | Pajak | Layanan | Total |
|---|---|---:|---:|---:|---:|---:|
| 2 Nasi Goreng | Tidak | Rp30.000 | Rp0 | Rp3.000 | Rp2.000 | Rp35.000 |
| Bakso Malang + Kopi Susu | Ya | Rp26.000 | Rp2.600 | Rp2.340 | Rp2.000 | Rp27.740 |
| 8 Ayam Geprek | Ya | Rp136.000 | Rp10.000 | Rp12.600 | Rp2.000 | Rp140.600 |

Jika ketiga pesanan tersebut dibuat pada server yang baru dijalankan, laporan seharusnya berisi 3 pesanan, pendapatan Rp203.340, total pajak Rp17.940, dan total diskon Rp12.600.

Jalankan pengujian otomatis dengan `npm test` (PowerShell: `npm.cmd test`).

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
npm.cmd install
$env:NAMA_KANTIN="Kantin Budi"; npm.cmd start
```

---

## Aturan penting

- **Jangan mengubah `id` elemen HTML yang sudah ada** (misalnya `id="total"`). Juri memakai id tersebut untuk menilai aplikasimu secara otomatis.
- **Jangan mengubah nama field API yang sudah ada** (misalnya `subtotal`, `pajak`, `total`).
