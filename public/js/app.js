// Logika halaman menu dan keranjang.
let keranjang = []; // [{ id, nama, harga, jumlah }]

async function muatInfo() {
  const res = await fetch("/api/info");
  const info = await res.json();
  document.getElementById("nama-kantin").textContent = info.nama_kantin;
  document.title = info.nama_kantin;
}

async function muatMenu() {
  const res = await fetch("/api/menu");
  const menu = await res.json();
  const wadah = document.getElementById("daftar-menu");
  wadah.innerHTML = "";

  for (const m of menu) {
    const kartu = document.createElement("div");
    kartu.className = "item-menu";
    kartu.innerHTML = `
      <span class="kategori">${m.kategori}</span>
      <h3>${m.nama}</h3>
      <p>${formatRupiah(m.harga)}</p>
      <button class="btn-tambah" data-id="${m.id}">+ Tambah</button>
    `;
    kartu.querySelector("button").addEventListener("click", () => tambahKeKeranjang(m));
    wadah.appendChild(kartu);
  }
}

function tambahKeKeranjang(menu) {
  const ada = keranjang.find((i) => i.id === menu.id);
  if (ada) ada.jumlah += 1;
  else keranjang.push({ id: menu.id, nama: menu.nama, harga: menu.harga, jumlah: 1 });
  tampilkanKeranjang();
}

function kurangiDariKeranjang(id) {
  const item = keranjang.find((i) => i.id === id);
  if (!item) return;
  item.jumlah -= 1;
  if (item.jumlah === 0) keranjang = keranjang.filter((i) => i.id !== id);
  tampilkanKeranjang();
}

function tampilkanKeranjang() {
  const daftar = document.getElementById("isi-keranjang");
  daftar.innerHTML = "";

  if (keranjang.length === 0) {
    daftar.innerHTML = '<li class="kosong">Belum ada pesanan.</li>';
  }
  for (const item of keranjang) {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${item.jumlah}× ${item.nama}</span>
      <span>${formatRupiah(item.harga * item.jumlah)}
        <button class="btn-kurang" title="Kurangi">−</button></span>
    `;
    li.querySelector(".btn-kurang").addEventListener("click", () => kurangiDariKeranjang(item.id));
    daftar.appendChild(li);
  }

  const r = hitungRincianBrowser(keranjang, document.getElementById("mahasiswa").checked);
  document.getElementById("subtotal").textContent = formatRupiah(r.subtotal);
  document.getElementById("diskon").textContent = formatRupiah(r.diskon);
  document.getElementById("pajak").textContent = formatRupiah(r.pajak);
  document.getElementById("biaya-layanan").textContent = formatRupiah(r.biaya_layanan);
  document.getElementById("total").textContent = formatRupiah(r.total);
}

async function kirimPesanan() {
  const error = document.getElementById("pesan-error");
  error.textContent = "";

  const nama = document.getElementById("nama-pembeli").value;
  const mahasiswa = document.getElementById("mahasiswa").checked;
  const r = hitungRincianBrowser(keranjang, mahasiswa);

  const res = await fetch("/api/pesanan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      nama_pembeli: nama,
      mahasiswa,
      items: keranjang.map((i) => ({ id: i.id, jumlah: i.jumlah })),
      total: r.total,
    }),
  });
  const data = await res.json();

  if (!res.ok) {
    error.textContent = data.error || "Pesanan gagal.";
    return;
  }
  window.location.href = `/struk.html?id=${data.id}`;
}

document.getElementById("btn-pesan").addEventListener("click", kirimPesanan);
document.getElementById("mahasiswa").addEventListener("change", tampilkanKeranjang);
muatInfo();
muatMenu();
tampilkanKeranjang();
