const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { hitungRincian } = require("../lib/hitung");
const { MENU } = require("../data/menu");

const browserSource = fs.readFileSync(path.join(__dirname, "../public/js/harga.js"), "utf8");
const serverSource = fs.readFileSync(path.join(__dirname, "../lib/hitung.js"), "utf8");

function browserHelper() {
  const context = vm.createContext({});
  vm.runInContext(browserSource, context);
  return (items, mahasiswa) => JSON.parse(JSON.stringify(context.hitungRincianBrowser(items, mahasiswa)));
}

function serverWithPrice(harga) {
  const context = vm.createContext({
    module: { exports: {} },
    require(id) {
      assert.equal(id, "../data/menu");
      return { MENU: [{ id: 1, nama: "Fixture pembulatan", harga }] };
    },
  });
  vm.runInContext(serverSource, context);
  return (items, mahasiswa) => JSON.parse(JSON.stringify(context.module.exports.hitungRincian(items, mahasiswa)));
}

function cart(items) {
  return items.map((item) => ({ ...MENU.find((menu) => menu.id === item.id), jumlah: item.jumlah }));
}

const cases = [
  {
    name: "2 nasi tanpa diskon, total 35000",
    items: [{ id: 1, jumlah: 2 }],
    mahasiswa: false,
    expected: { subtotal: 30000, diskon: 0, pajak: 3000, biaya_layanan: 2000, total: 35000 },
  },
  {
    name: "bakso dan kopi mahasiswa, total 27740",
    items: [{ id: 4, jumlah: 1 }, { id: 7, jumlah: 1 }],
    mahasiswa: true,
    expected: { subtotal: 26000, diskon: 2600, pajak: 2340, biaya_layanan: 2000, total: 27740 },
  },
  {
    name: "8 ayam mahasiswa mencapai cap, total 140600",
    items: [{ id: 3, jumlah: 8 }],
    mahasiswa: true,
    expected: { subtotal: 136000, diskon: 10000, pajak: 12600, biaya_layanan: 2000, total: 140600 },
  },
];

for (const entry of cases) {
  test(`server: ${entry.name}`, () => {
    assert.deepEqual(hitungRincian(entry.items, entry.mahasiswa), entry.expected);
  });
  test(`browser dan server setara: ${entry.name}`, () => {
    const actual = browserHelper()(cart(entry.items), entry.mahasiswa);
    assert.deepEqual(actual, entry.expected);
    assert.deepEqual(actual, hitungRincian(entry.items, entry.mahasiswa));
  });
}

test("default, false dan nilai non-boolean tidak memperoleh diskon", () => {
  const items = [{ id: 1, jumlah: 2 }];
  const browser = browserHelper();
  const expected = cases[0].expected;
  assert.deepEqual(hitungRincian(items), expected);
  assert.deepEqual(browser(cart(items)), expected);
  for (const value of [false, undefined, null, 0, 1, "true", "false", [], {}]) {
    assert.deepEqual(hitungRincian(items, value), expected, `server: ${JSON.stringify(value)}`);
    assert.deepEqual(browser(cart(items), value), expected, `browser: ${JSON.stringify(value)}`);
  }
});

test("toggle true ke false tidak menyisakan diskon dan tidak mengubah keranjang", () => {
  const items = cases[1].items;
  const keranjang = cart(items);
  const before = JSON.stringify({ items, keranjang });
  const browser = browserHelper();
  for (const helper of [(flag) => hitungRincian(items, flag), (flag) => browser(keranjang, flag)]) {
    assert.deepEqual(helper(true), cases[1].expected);
    assert.deepEqual(helper(false), { subtotal: 26000, diskon: 0, pajak: 2600, biaya_layanan: 2000, total: 30600 });
    assert.deepEqual(helper(true), cases[1].expected);
  }
  assert.equal(JSON.stringify({ items, keranjang }), before);
});

test("keranjang browser kosong bernilai nol termasuk diskon dan biaya", () => {
  const browser = browserHelper();
  for (const value of [undefined, false, true]) {
    assert.deepEqual(browser([], value), { subtotal: 0, diskon: 0, pajak: 0, biaya_layanan: 0, total: 0 });
  }
});

for (const entry of [
  { subtotal: 10009, diskon: 1000, pajak: 901, total: 11910 },
  { subtotal: 10005, diskon: 1000, pajak: 901, total: 11906 },
  { subtotal: 99999, diskon: 9999, pajak: 9000, total: 101000 },
  { subtotal: 100000, diskon: 10000, pajak: 9000, total: 101000 },
  { subtotal: 100010, diskon: 10000, pajak: 9001, total: 101011 },
]) {
  test(`floor diskon, round pajak, dan batas cap: subtotal ${entry.subtotal}`, () => {
    const expected = { ...entry, biaya_layanan: 2000 };
    const server = serverWithPrice(entry.subtotal);
    const browser = browserHelper();
    assert.deepEqual(server([{ id: 1, jumlah: 1 }], true), expected);
    assert.deepEqual(browser([{ id: 1, harga: entry.subtotal, jumlah: 1 }], true), expected);
  });
}
