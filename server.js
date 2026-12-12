const express = require("express");
const path = require("path");
const { MENU } = require("./data/menu");
const { hitungRincian, cariMenu } = require("./lib/hitung");

// ---------------------------------------------------------------
// Environment variable
// NAMA_KANTIN wajib diisi di pengaturan Environment Variables Skalo.
// ---------------------------------------------------------------
const NAMA_KANTIN = process.env.NAMA_KANTIN;
if (!NAMA_KANTIN) {
  console.error("============================================================");
  console.error(" ERROR: Environment variable NAMA_KANTIN belum diatur.");
  console.error(" Tambahkan NAMA_KANTIN di menu Environment Variables Skalo,");
  console.error(" contoh: NAMA_KANTIN=Kantin Budi");
  console.error("============================================================");
  process.exit(1);
}

const PORT = process.env.PORT || 3000;
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Penyimpanan pesanan sementara (di memori).
// Data akan hilang kalau aplikasi di-restart atau di-deploy ulang.
const daftarPesanan = [];

// Info aplikasi
app.get("/api/info", (req, res) => {
  res.json({ nama_kantin: NAMA_KANTIN, versi: require("./package.json").version });
});

// Daftar menu
app.get("/api/menu", (req, res) => {
  res.json(MENU);
});

// Buat pesanan baru
// Body: { nama_pembeli, items: [{ id, jumlah }], total, mahasiswa }
app.post("/api/pesanan", (req, res) => {
  const { nama_pembeli, items, total, mahasiswa = false } = req.body || {};

  if (!nama_pembeli || !String(nama_pembeli).trim()) {
    return res.status(400).json({ error: "Nama pembeli wajib diisi." });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Keranjang masih kosong." });
  }
  if (typeof mahasiswa !== "boolean") {
    return res.status(400).json({ error: "Status mahasiswa harus bernilai true atau false." });
  }
  for (const item of items) {
    if (!cariMenu(item.id) || !Number.isInteger(item.jumlah) || item.jumlah < 1) {
      return res.status(400).json({ error: "Data item pesanan tidak valid." });
    }
  }

  const rincian = hitungRincian(items, mahasiswa);

  // Keamanan: total dari browser harus sama dengan hitungan server.
  if (Number(total) !== rincian.total) {
    return res.status(400).json({
      error: "Total tidak cocok. Harga mungkin sudah berubah, silakan muat ulang halaman.",
    });
  }

  const pesanan = {
    id: daftarPesanan.length + 1,
    nama_pembeli: String(nama_pembeli).trim(),
    mahasiswa,
    items: items.map((i) => {
      const menu = cariMenu(i.id);
      return { id: menu.id, nama: menu.nama, harga: menu.harga, jumlah: i.jumlah };
    }),
    ...rincian,
    waktu: new Date().toISOString(),
  };
  daftarPesanan.push(pesanan);

  res.status(201).json(pesanan);
});

// Detail satu pesanan (dipakai halaman struk)
app.get("/api/pesanan/:id", (req, res) => {
  const pesanan = daftarPesanan.find((p) => p.id === Number(req.params.id));
  if (!pesanan) return res.status(404).json({ error: "Pesanan tidak ditemukan." });
  res.json(pesanan);
});

// Laporan penjualan untuk penjual
app.get("/api/laporan", (req, res) => {
  let pendapatan = 0;
  let total_pajak = 0;
  let total_diskon = 0;
  const terjual = {};

  for (const p of daftarPesanan) {
    pendapatan += p.total;
    total_pajak += p.pajak;
    total_diskon += p.diskon;
    for (const i of p.items) {
      terjual[i.nama] = (terjual[i.nama] || 0) + i.jumlah;
    }
  }

  res.json({
    jumlah_pesanan: daftarPesanan.length,
    pendapatan,
    total_pajak,
    total_diskon,
    terjual,
  });
});

app.listen(PORT, () => {
  console.log(`${NAMA_KANTIN} berjalan di port ${PORT}`);
});
