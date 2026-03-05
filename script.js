"use strict";

const STORAGE_KEY = "abc_inventory_items_v1";

const form = document.getElementById("inventoryForm");
const itemNameEl = document.getElementById("itemName");
const quantityEl = document.getElementById("quantity");
const tableBody = document.getElementById("inventoryTableBody");
const messageEl = document.getElementById("message");
const clearAllBtn = document.getElementById("clearAllBtn");
const clearMsgEl = document.getElementById("clearMsg");

const chartCanvas = document.getElementById("inventoryChart");
const toggleChartBtn = document.getElementById("toggleChartBtn");

function loadItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(x => x && typeof x.name === "string" && Number.isFinite(x.quantity))
      .map(x => ({ name: x.name, quantity: Math.trunc(x.quantity) }));
  } catch {
    return [];
  }
}

function saveItems(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function renderTable(items) {
  tableBody.innerHTML = "";
  if (items.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 2;
    td.textContent = "No items yet. Add your first item above.";
    td.style.color = "rgba(231,238,252,.75)";
    tr.appendChild(td);
    tableBody.appendChild(tr);
    return;
  }

  for (const item of items) {
    const tr = document.createElement("tr");

    const tdName = document.createElement("td");
    tdName.textContent = item.name;

    const tdQty = document.createElement("td");
    tdQty.className = "num";
    tdQty.textContent = String(item.quantity);

    tr.appendChild(tdName);
    tr.appendChild(tdQty);
    tableBody.appendChild(tr);
  }
}

function setMessage(text, isError = false) {
  messageEl.textContent = text;
  messageEl.style.color = isError ? "#ffb3b3" : "rgba(169,183,214,.95)";
}

function setClearMessage(text, isError = false) {
  clearMsgEl.textContent = text;
  clearMsgEl.style.color = isError ? "#ffb3b3" : "rgba(169,183,214,.95)";
}

function normalizeName(name) {
  return name.trim().toLowerCase();
}

function findItemIndex(items, name) {
  const target = normalizeName(name);
  return items.findIndex(i => normalizeName(i.name) === target);
}

/* ---------- Chart Logic (Phase 2 + Option C) ---------- */

let chartType = "bar"; // option C: bar <-> pie toggle
let chartInstance = null;

function getChartLabels(items) {
  return items.map(i => i.name);
}

function getChartData(items) {
  return items.map(i => i.quantity);
}

function updateToggleButtonLabel() {
  toggleChartBtn.textContent =
    chartType === "bar" ? "Switch to Pie Chart" : "Switch to Bar Chart";
}

function renderChart(items) {
  if (!chartCanvas) return;

  const labels = getChartLabels(items);
  const data = getChartData(items);

  // If chart exists but type changed, destroy and rebuild
  if (chartInstance && chartInstance.config.type !== chartType) {
    chartInstance.destroy();
    chartInstance = null;
  }

  if (!chartInstance) {
    chartInstance = new Chart(chartCanvas, {
      type: chartType,
      data: {
        labels,
        datasets: [
          {
            label: "Quantity",
            data
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: {
            display: chartType === "pie"
          }
        },
        scales: chartType === "pie" ? {} : {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 }
          }
        }
      }
    });
    return;
  }

  // Update existing chart (same type)
  chartInstance.data.labels = labels;
  chartInstance.data.datasets[0].data = data;
  chartInstance.options.plugins.legend.display = chartType === "pie";
  chartInstance.options.scales = chartType === "pie" ? {} : {
    y: { beginAtZero: true, ticks: { precision: 0 } }
  };
  chartInstance.update();
}

/* ---------- App ---------- */

let items = loadItems();
renderTable(items);
updateToggleButtonLabel();
renderChart(items);
clearAllBtn.addEventListener("click", () => {
  items = [];
  localStorage.removeItem(STORAGE_KEY);

  renderTable(items);
  renderChart(items);

  setMessage("");
  setClearMessage("All items cleared.");
});

toggleChartBtn.addEventListener("click", () => {
  chartType = chartType === "bar" ? "pie" : "bar";
  updateToggleButtonLabel();
  renderChart(items);
});

// Add item
form.addEventListener("submit", (e) => {
  e.preventDefault();

  const rawName = itemNameEl.value;
  const name = rawName.trim();
  const qty = Number(quantityEl.value);

  if (!name) {
    setMessage("Item name can’t be blank.", true);
    return;
  }

  if (!Number.isFinite(qty) || !Number.isInteger(qty) || qty < 0) {
    setMessage("Quantity must be a whole number 0 or higher.", true);
    return;
  }

  const existingIndex = findItemIndex(items, name);
  if (existingIndex !== -1) {
    setMessage(`Duplicate item: "${name}" already exists.`, true);
    return;
  }

  items.push({ name, quantity: qty });

  saveItems(items);
  renderTable(items);
  renderChart(items);

  form.reset();
  itemNameEl.focus();
  setMessage(`Added "${name}" with quantity ${qty}.`);
});

