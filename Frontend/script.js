document.addEventListener("DOMContentLoaded", () => {
  const motorCountEl = document.getElementById("motor-count");
  const mobilCountEl = document.getElementById("mobil-count");
  const barcodeDisplay = document.getElementById("barcode-display");
  const vehicleTypeEl = document.getElementById("vehicle-type");
  const entryTimeEl = document.getElementById("entry-time");
  const barcodeCanvas = document.getElementById("barcode");
  const historyBody = document.getElementById("history-body");

  let tickets = JSON.parse(localStorage.getItem("tickets")) || [];

  // === Hitung jumlah kendaraan aktif ===
  function updateCounts() {
    const motor = tickets.filter(t => t.vehicle === "motor" && !t.exitTime).length;
    const mobil = tickets.filter(t => t.vehicle === "mobil" && !t.exitTime).length;
    motorCountEl.textContent = motor;
    mobilCountEl.textContent = mobil;
  }

  // === Simpan ke localStorage ===
  function saveData() {
    localStorage.setItem("tickets", JSON.stringify(tickets));
  }

  // === Buat tiket masuk baru ===
  window.generateBarcode = function (type) {
    const id = "T" + Date.now();
    const entryTime = new Date();
    tickets.push({ id, vehicle: type, entryTime, exitTime: null, price: 0 });
    saveData();
    updateCounts();
    renderHistory();

    // Tampilkan barcode
    barcodeDisplay.style.display = "block";
    vehicleTypeEl.textContent = type.toUpperCase();
    entryTimeEl.textContent = entryTime.toLocaleString("id-ID");
    JsBarcode(barcodeCanvas, id, { format: "CODE128", displayValue: true });
  };

  // === Tutup tampilan barcode ===
  window.closeBarcode = function () {
    barcodeDisplay.style.display = "none";
  };

  // === Hitung biaya ===
  function hitungBiaya(vehicle, entryTime, exitTime) {
    const durasiMs = exitTime - new Date(entryTime);
    const menit = Math.floor(durasiMs / 60000);
    const jam = Math.ceil(menit / 60);
    if (menit <= 10) return 0; // Gratis 10 menit pertama

    if (vehicle === "motor") return 3000 + (jam - 1) * 2000;
    if (vehicle === "mobil") return 5000 + (jam - 1) * 3000;
    return 0;
  }

  // === Scan tiket keluar ===
  window.scanExit = function () {
    const code = document.getElementById("barcode-input").value.trim();
    if (!code) return alert("Masukkan kode barcode!");

    const ticket = tickets.find(t => t.id === code && !t.exitTime);
    if (!ticket) return alert("Tiket tidak ditemukan atau sudah keluar!");

    const exitTime = new Date();
    const price = hitungBiaya(ticket.vehicle, ticket.entryTime, exitTime);
    ticket.exitTime = exitTime;
    ticket.price = price;
    saveData();
    updateCounts();
    renderHistory();

    const durasiMenit = Math.floor((exitTime - new Date(ticket.entryTime)) / 60000);
    alert(
      `Kendaraan ${ticket.vehicle.toUpperCase()} keluar.\nDurasi: ${durasiMenit} menit\nBiaya: Rp ${price.toLocaleString()}`
    );
  };

  // === Render histori tiket ===
  function renderHistory() {
    historyBody.innerHTML = "";
    tickets
      .slice()
      .reverse()
      .forEach(t => {
        const tr = document.createElement("tr");
        const durasi =
          t.exitTime
            ? Math.floor((new Date(t.exitTime) - new Date(t.entryTime)) / 60000) + " mnt"
            : "-";
        tr.innerHTML = `
          <td>${t.id}</td>
          <td>${t.vehicle}</td>
          <td>${new Date(t.entryTime).toLocaleTimeString("id-ID")}</td>
          <td>${t.exitTime ? new Date(t.exitTime).toLocaleTimeString("id-ID") : "-"}</td>
          <td>${durasi}</td>
          <td>${t.price ? "Rp " + t.price.toLocaleString() : "-"}</td>
        `;
        historyBody.appendChild(tr);
      });
  }

  // === Update real-time setiap 1 menit ===
  setInterval(() => {
    updateCounts();
    renderHistory();
  }, 60000);

  // === Render awal ===
  updateCounts();
  renderHistory();
});

const API_URL = "https://namadomainmu.com/api"; // nanti ganti sesuai hosting

async function generateBarcode(type) {
  const res = await fetch(`${API_URL}/masuk`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ vehicle: type }),
  });
  const data = await res.json();

  if (data.success) {
    JsBarcode("#barcode", data.id, { format: "CODE128", displayValue: true });
    document.getElementById("barcode-display").style.display = "block";
    document.getElementById("vehicle-type").textContent = type.toUpperCase();
    document.getElementById("entry-time").textContent = new Date(data.entryTime).toLocaleString("id-ID");
  }
}

async function scanExit() {
  const code = document.getElementById("barcode-input").value.trim();
  if (!code) return alert("Masukkan kode barcode!");

  const res = await fetch(`${API_URL}/keluar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id: code }),
  });
  const data = await res.json();

  if (!data.success) return alert(data.message);
  alert(`Durasi: ${data.durasiMenit} menit\nHarga: Rp ${data.harga.toLocaleString()}`);
  loadHistory();
}

async function loadHistory() {
  const res = await fetch(`${API_URL}/histori`);
  const data = await res.json();

  const tbody = document.getElementById("history-body");
  tbody.innerHTML = "";
  data
    .slice()
    .reverse()
    .forEach(t => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${t.id}</td>
        <td>${t.vehicle}</td>
        <td>${new Date(t.entryTime).toLocaleTimeString("id-ID")}</td>
        <td>${t.exitTime ? new Date(t.exitTime).toLocaleTimeString("id-ID") : "-"}</td>
        <td>${t.exitTime ? Math.floor((new Date(t.exitTime) - new Date(t.entryTime)) / 60000) + " mnt" : "-"}</td>
        <td>${t.price ? "Rp " + t.price.toLocaleString() : "-"}</td>
      `;
      tbody.appendChild(tr);
    });
}

document.addEventListener("DOMContentLoaded", loadHistory);
