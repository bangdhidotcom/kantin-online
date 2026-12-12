const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const net = require("node:net");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { once } = require("node:events");

let child;
let baseUrl;
let output = "";

async function freePort() {
  const socket = net.createServer();
  await new Promise((resolve, reject) => {
    socket.once("error", reject);
    socket.listen(0, "127.0.0.1", resolve);
  });
  const port = socket.address().port;
  await new Promise((resolve, reject) => socket.close((error) => error ? reject(error) : resolve()));
  return port;
}

before(async () => {
  const port = await freePort();
  baseUrl = `http://127.0.0.1:${port}`;
  // IPC hanya mengubah MENU di proses tes untuk membuktikan laporan memakai nilai tersimpan.
  const bootstrap = `
    require('./server');
    process.on('message', (message) => {
      if (message === 'change-menu-prices') {
        for (const menu of require('./data/menu').MENU) menu.harga += 1000;
        process.send('menu-prices-changed');
      }
    });
  `;
  child = spawn(process.execPath, ["-e", bootstrap], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, PORT: String(port), NAMA_KANTIN: `Kantin QA ${port}` },
    stdio: ["ignore", "pipe", "pipe", "ipc"],
    windowsHide: true,
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(new Error(`Server tidak siap: ${output}`)), 10000);
    function finish(error) {
      clearTimeout(timer);
      child.off("error", onError);
      child.off("exit", onExit);
      child.stdout.off("data", onData);
      error ? reject(error) : resolve();
    }
    function onError(error) { finish(error); }
    function onExit(code, signal) { finish(new Error(`Server berhenti (${code}, ${signal}): ${output}`)); }
    function onData(chunk) {
      output += chunk.toString();
      if (output.includes(`berjalan di port ${port}`)) finish();
    }
    child.on("error", onError);
    child.on("exit", onExit);
    child.stdout.on("data", onData);
    child.stderr.on("data", (chunk) => { output += chunk.toString(); });
  });
  const info = await request("/api/info");
  assert.equal(info.body.nama_kantin, `Kantin QA ${port}`);
});

after(async () => {
  if (child && child.exitCode === null && child.signalCode === null) {
    const exited = once(child, "exit");
    child.kill();
    await exited;
  }
});

async function request(route, body) {
  const response = await fetch(baseUrl + route, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  return { status: response.status, body: await response.json() };
}

function nasiPayload(extra = {}) {
  return { nama_pembeli: "Pembeli QA", items: [{ id: 1, jumlah: 2 }], total: 35000, ...extra };
}

test("API diskon mahasiswa, validasi, struk dan laporan tersimpan", { timeout: 20000 }, async (t) => {
  await t.test("laporan awal kosong memiliki total_diskon angka nol", async () => {
    const result = await request("/api/laporan");
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { jumlah_pesanan: 0, pendapatan: 0, total_pajak: 0, total_diskon: 0, terjual: {} });
  });

  await t.test("mahasiswa harus boolean bila field hadir", async () => {
    for (const mahasiswa of [null, "true", "false", "", 0, 1, [], {}]) {
      const result = await request("/api/pesanan", nasiPayload({ mahasiswa }));
      assert.equal(result.status, 400, `mahasiswa=${JSON.stringify(mahasiswa)}`);
      assert.equal(typeof result.body.error, "string");
    }
  });

  await t.test("total keliru, diskon palsu, dan payload pesanan invalid ditolak", async () => {
    const invalid = [
      nasiPayload({ total: 35001 }),
      nasiPayload({ total: 31700 }),
      nasiPayload({ mahasiswa: true, total: 35000 }),
      nasiPayload({ mahasiswa: false, total: 31700, diskon: 3000 }),
      nasiPayload({ nama_pembeli: " " }),
      nasiPayload({ items: [] }),
      nasiPayload({ items: [{ id: 999, jumlah: 1 }] }),
      nasiPayload({ items: [{ id: 1, jumlah: 0 }] }),
      nasiPayload({ items: [{ id: 1, jumlah: 1.5 }] }),
    ];
    const missingTotal = nasiPayload();
    delete missingTotal.total;
    invalid.push(missingTotal);
    for (const payload of invalid) {
      const result = await request("/api/pesanan", payload);
      assert.equal(result.status, 400, JSON.stringify(payload));
      assert.equal(typeof result.body.error, "string");
    }
    const malformed = await fetch(baseUrl + "/api/pesanan", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: '{"mahasiswa":',
      signal: AbortSignal.timeout(5000),
    });
    assert.equal(malformed.status, 400);
    await malformed.text();
  });

  const orders = [
    { payload: nasiPayload(), expected: { subtotal: 30000, diskon: 0, pajak: 3000, biaya_layanan: 2000, total: 35000, mahasiswa: false } },
    { payload: nasiPayload({ mahasiswa: false }), expected: { subtotal: 30000, diskon: 0, pajak: 3000, biaya_layanan: 2000, total: 35000, mahasiswa: false } },
    {
      payload: { nama_pembeli: "Mahasiswa QA", items: [{ id: 4, jumlah: 1 }, { id: 7, jumlah: 1 }], mahasiswa: true, total: 27740 },
      expected: { subtotal: 26000, diskon: 2600, pajak: 2340, biaya_layanan: 2000, total: 27740, mahasiswa: true },
    },
    {
      payload: { nama_pembeli: "Mahasiswa cap QA", items: [{ id: 3, jumlah: 8 }], mahasiswa: true, total: 140600 },
      expected: { subtotal: 136000, diskon: 10000, pajak: 12600, biaya_layanan: 2000, total: 140600, mahasiswa: true },
    },
  ];
  const receipts = [];
  for (const [index, order] of orders.entries()) {
    await t.test(`pesanan valid ${index + 1}: POST dan GET struk menyimpan mahasiswa serta diskon`, async () => {
      const created = await request("/api/pesanan", order.payload);
      assert.equal(created.status, 201);
      assert.equal(created.body.id, index + 1, "payload ditolak tidak boleh menambah pesanan");
      for (const [key, value] of Object.entries(order.expected)) assert.equal(created.body[key], value, key);
      assert.equal(typeof created.body.diskon, "number");
      receipts.push(created.body);
      const receipt = await request(`/api/pesanan/${created.body.id}`);
      assert.equal(receipt.status, 200);
      assert.deepEqual(receipt.body, created.body);
    });
  }

  const expectedReport = {
    jumlah_pesanan: 4, pendapatan: 238340, total_pajak: 20940, total_diskon: 12600,
    terjual: { "Nasi Goreng": 4, "Bakso Malang": 1, "Kopi Susu": 1, "Ayam Geprek": 8 },
  };
  await t.test("laporan kumulatif sesuai seluruh pesanan valid", async () => {
    const report = await request("/api/laporan");
    assert.equal(report.status, 200);
    assert.deepEqual(report.body, expectedReport);
  });

  await t.test("perubahan harga menu tidak menghitung ulang laporan dan struk lama", async () => {
    const changed = once(child, "message");
    child.send("change-menu-prices");
    const [message] = await changed;
    assert.equal(message, "menu-prices-changed");
    const menu = await request("/api/menu");
    assert.equal(menu.body.find((item) => item.id === 1).harga, 16000);
    const report = await request("/api/laporan");
    assert.deepEqual(report.body, expectedReport);
    for (const saved of receipts) {
      const receipt = await request(`/api/pesanan/${saved.id}`);
      assert.deepEqual(receipt.body, saved);
    }
  });
});
