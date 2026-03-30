// Varsha Agro Poultry Management - Core Logic
// Data models simulating PostgreSQL entities

let appData = {
  sheds: INITIAL_DATA.sheds,
  batches: INITIAL_DATA.batches,
  dailyEggs: {},
  dailyFeed: {},
  dailyMortality: {},
  eggStock: [],
  deliveries: [],
  manure: {},
  customers: [
    { id: 1, name: 'City Shop', type: 'shop' },
    { id: 2, name: 'Village Agent', type: 'village' },
    { id: 3, name: 'Direct Customer', type: 'farm' }
  ]
};

// Load/Save to LocalStorage
function loadData() {
  const saved = localStorage.getItem('varshaAgroData');
  if (saved) Object.assign(appData, JSON.parse(saved));
  generateSampleData();
}

function saveData() {
  localStorage.setItem('varshaAgroData', JSON.stringify(appData));
}

// Generate initial sample data for demo
function generateSampleData() {
  const today = new Date().toISOString().split('T')[0];
  ['1','2','3'].forEach(shedId => {
    if (!appData.dailyEggs[shedId]) {
      appData.dailyEggs[shedId] = { [today]: { total: 1250, gradeA: 1100, mort: 2 } };
      appData.dailyFeed[shedId] = { [today]: { kg: 180, water: 4500 } };
    }
  });
  updateDashboard();
}

// Update dashboard metrics (incl totals)
function updateDashboard() {
  const today = new Date().toISOString().split('T')[0];
  const pricePerEgg = 4.2; // ₹4.20 avg
  let totalEggs = 0, totalFeed = 0, totalRev = 0, totalStock = 0, totalBags = 0;

  for (let i = 1; i <= 3; i++) {
    const shedId = i.toString();
    const eggs = appData.dailyEggs[shedId]?.[today] || { total: 0, mort: 0 };
    const feed = appData.dailyFeed[shedId]?.[today] || { kg: 0 };
    const shedStock = getStockForShed(shedId);
    
    totalEggs += eggs.total;
    totalFeed += feed.kg;
    totalRev += eggs.total * pricePerEgg;
    totalStock += shedStock;
    
    document.getElementById(`eggs${i}`).textContent = eggs.total || 0;
    document.getElementById(`mort${i}`).textContent = ((eggs.mort / 4800)*100).toFixed(1) + '%';
    document.getElementById(`feed${i}`).textContent = (feed.kg || 0).toFixed(1);
    document.getElementById(`stock${i}`).textContent = shedStock;
    document.getElementById(`rev${i}`).textContent = (eggs.total * pricePerEgg).toFixed(0);
  }

  // Update totals
  totalBags = getTotalManureBags();
  document.getElementById('totalEggs').textContent = totalEggs;
  document.getElementById('totalStock').textContent = totalStock;
  document.getElementById('totalFeed').textContent = totalFeed.toFixed(1);
  document.getElementById('totalRev').textContent = totalRev.toFixed(0);
  document.getElementById('totalBags').textContent = totalBags;

  updateChart();
  updateStockTable();
  updateAlerts();
  populateForms();
  updateManureSummary();
}

// Get total manure bags from all sheds
function getTotalManureBags() {
  return Object.values(appData.manure).flat().reduce((sum, m) => sum + (m.bags || 0), 0);
}

// Update manure summary in tab (aggregated view)
function updateManureSummary() {
  const manureTab = document.getElementById('manure');
  let summaryHtml = '<h4>All Sheds Manure Summary</h4><table style="width:100%;margin-top:1rem"><thead><tr><th>Shed</th><th>Date</th><th>Kg</th><th>Bags</th></tr></thead><tbody>';
  Object.entries(appData.manure).forEach(([shedId, records]) => {
    records.slice(-5).forEach(r => { // Last 5 entries
      summaryHtml += `<tr><td>Shed ${shedId}</td><td>${r.date}</td><td>${r.kg}</td><td>${r.bags || 0}</td></tr>`;
    });
  });
  summaryHtml += '</tbody></table>';
  manureTab.innerHTML += summaryHtml;
}

// Get stock qty for shed
function getStockForShed(shedId) {
  return appData.eggStock.filter(s => s.shedId === shedId && s.status === 'available').reduce((sum, s) => sum + s.qty, 0);
}

// Chart.js production chart
let productionChart;
function updateChart() {
  const ctx = document.getElementById('productionChart').getContext('2d');
  const labels = ['Day -6', 'Day -5', 'Day -4', 'Day -3', 'Day -2', 'Day -1', 'Today'];
  const dataA = [1100, 1150, 1180, 1220, 1240, 1260, parseInt(document.getElementById('eggs1').textContent)];
  const dataB = [1080, 1120, 1140, 1170, 1190, 1210, parseInt(document.getElementById('eggs2').textContent)];
  const dataC = [1120, 1160, 1190, 1230, 1250, 1270, parseInt(document.getElementById('eggs3').textContent)];

  if (productionChart) productionChart.destroy();
  productionChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'Shed A', data: dataA, borderColor: '#10b981', tension: 0.4 },
        { label: 'Shed B', data: dataB, borderColor: '#f59e0b', tension: 0.4 },
        { label: 'Shed C', data: dataC, borderColor: '#ef4444', tension: 0.4 }
      ]
    },
    options: { responsive: true, scales: { y: { beginAtZero: true } } }
  });
}

// Eggs form handler
document.getElementById('eggsForm').addEventListener('submit', e => {
  e.preventDefault();
  const shedId = document.getElementById('shedSelect').value;
  const today = new Date().toISOString().split('T')[0];
  appData.dailyEggs[shedId] = appData.dailyEggs[shedId] || {};
  appData.dailyEggs[shedId][today] = {
    total: parseInt(document.getElementById('totalEggs').value),
    gradeA: parseInt(document.getElementById('gradeA').value) || 0,
    mort: parseInt(document.getElementById('mortality').value) || 0
  };
  // Add to stock
  appData.eggStock.push({
    id: Date.now(),
    shedId,
    date: today,
    qty: parseInt(document.getElementById('totalEggs').value),
    status: 'available',
    expiry: new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0]
  });
  saveData();
  updateDashboard();
  e.target.reset();
  showAlert('Eggs recorded for production!');
});

// Feed form
document.getElementById('feedForm').addEventListener('submit', e => {
  e.preventDefault();
  const shedId = document.getElementById('shedSelectFeed').value;
  const today = new Date().toISOString().split('T')[0];
  appData.dailyFeed[shedId] = appData.dailyFeed[shedId] || {};
  appData.dailyFeed[shedId][today] = {
    kg: parseFloat(document.getElementById('feedKg').value),
    water: parseFloat(document.getElementById('waterL').value) || 0
  };
  saveData();
  updateDashboard();
  e.target.reset();
});

// Manure form (dung sacks management)
document.getElementById('manureForm').addEventListener('submit', e => {
  e.preventDefault();
  const shedId = document.getElementById('shedSelectManure').value;
  const today = new Date().toISOString().split('T')[0];
  appData.manure[shedId] = appData.manure[shedId] || [];
  appData.manure[shedId].push({
    date: today,
    kg: parseFloat(document.getElementById('manureKg').value),
    bags: parseInt(document.getElementById('bags').value)
  });
  saveData();
  updateDashboard(); // Updates totals and summary table
  e.target.reset();
  showAlert('Manure (dung sacks) recorded!');
});

// Delivery dispatch - Fixed ID selector
document.getElementById('deliveryForm').addEventListener('submit', e => {
  e.preventDefault();
  const deliverySelect = document.querySelector('#deliveryForm select');
  const stockId = parseInt(deliverySelect.value);
  const type = document.getElementById('custType').value;
  const qty = parseInt(document.getElementById('delivQty').value);
  
  const stock = appData.eggStock.find(s => s.id === stockId);
  if (stock && stock.qty >= qty) {
    stock.qty -= qty;
    if (stock.qty === 0) stock.status = 'dispatched';
    appData.deliveries.push({
      id: Date.now(),
      stockId,
      type,
      qty,
      date: new Date().toISOString().split('T')[0]
    });
    saveData();
    updateDashboard();
    e.target.reset();
    showAlert(`✅ Dispatched ${qty} eggs (${type.toUpperCase()}) - Stock balanced!`);
  } else {
    showAlert('❌ Insufficient stock or invalid selection');
  }
});

// Update stock table
function updateStockTable() {
  const tbody = document.querySelector('#stockTable tbody');
  tbody.innerHTML = '';
  const available = appData.eggStock.filter(s => s.status === 'available');
  available.forEach(stock => {
    const row = tbody.insertRow();
    row.innerHTML = `
      <td>${stock.date}</td>
      <td>Shed ${stock.shedId}</td>
      <td>${stock.qty}</td>
      <td>${stock.status}</td>
      <td>
        <select id="stockSelect" style="display:none">${stock.id}</select>
        <button onclick="dispatchStock(${stock.id})">Dispatch</button>
      </td>
    `;
  });
  // Fix multiple stockSelect - use unique ID
  const selects = document.querySelectorAll('#stockTable select');
  selects.forEach((select, index) => {
    select.id = `stockSelect${index}`;
  });
  
  const deliverySelect = document.getElementById('deliveryForm').querySelector('select');
  if (deliverySelect && available.length > 0) {
    deliverySelect.innerHTML = available.map(s => `<option value="${s.id}">${s.date} Shed${s.shedId} (${s.qty})</option>`).join('');
  }
}

// Populate form selects
function populateForms() {
  const sheds = appData.sheds.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
  document.getElementById('shedSelect').innerHTML = sheds;
  document.getElementById('shedSelectFeed').innerHTML = sheds;
  document.getElementById('shedSelectManure').innerHTML = sheds;
}

// Alerts system
function updateAlerts() {
  const list = document.getElementById('alertList');
  list.innerHTML = '';
  const today = new Date().toISOString().split('T')[0];
  appData.eggStock.forEach(stock => {
    const expiryDays = (new Date(stock.expiry) - new Date()) / (1000*60*60*24);
    if (expiryDays < 2) {
      const li = document.createElement('li');
      li.textContent = `Stock expiring soon: ${stock.qty} eggs (Shed ${stock.shedId})`;
      li.className = 'alert';
      list.appendChild(li);
    }
  });
}

function showAlert(msg) {
  const li = document.createElement('li');
  li.textContent = msg;
  li.className = 'alert success';
  document.getElementById('alertList').appendChild(li);
  setTimeout(() => li.remove(), 5000);
}

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelector('.tab-btn.active').classList.remove('active');
    document.querySelector('.tab-content.active').classList.remove('active');
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// Set current date
document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-IN');

// Init
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setInterval(updateDashboard, 30000); // Auto refresh every 30s
});
