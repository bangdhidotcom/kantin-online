// Perhitungan harga di SERVER.
// Server selalu menghitung ulang total supaya harga tidak bisa dicurangi dari browser.
// Aturan lengkap ada di README.md bagian "Aturan Harga".

const { MENU } = require("../data/menu");

const PERSEN_PAJAK = 0.1; // pajak 10%
const BIAYA_LAYANAN = 2000; // biaya layanan per pesanan

function cariMenu(id) {
  return MENU.find((m) => m.id === Number(id));
}

// items: [{ id, jumlah }]
function hitungRincian(items, mahasiswa = false) {
  let subtotal = 0;
  for (const item of items) {
    const menu = cariMenu(item.id);
    if (!menu) throw new Error(`Menu dengan id ${item.id} tidak ditemukan`);
    subtotal += menu.harga * item.jumlah;
  }

  const diskon = mahasiswa === true ? Math.min(Math.floor(subtotal * 0.1), 10000) : 0;
  const pajak = Math.round((subtotal - diskon) * PERSEN_PAJAK);
  const total = subtotal - diskon + pajak + BIAYA_LAYANAN;

  return { subtotal, diskon, pajak, biaya_layanan: BIAYA_LAYANAN, total };
}

module.exports = { hitungRincian, cariMenu };
