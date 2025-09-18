const exportBtn = document.getElementById('exportBtn');
const map = L.map('map').setView([34.083656, 74.797371], 12);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

const alertList = document.getElementById('alert-list');
const monitoringList = document.getElementById('monitoring-list');
const highPriorityModal = document.getElementById('high-priority-modal');
const closeModalBtn = document.getElementById('closeModalBtn');

const alertMarkers = new Map();
const monitoringMarkers = new Map();
let zonesLayer = L.layerGroup().addTo(map);

async function fetchAndRenderData() {
    const res = await fetch('/api/data');
    const data = await res.json();
    
    alertList.innerHTML = '';
    monitoringList.innerHTML = '';
    alertMarkers.forEach(marker => map.removeLayer(marker));
    alertMarkers.clear();
    monitoringMarkers.forEach(marker => map.removeLayer(marker));
    monitoringMarkers.clear();

    const activeAlerts = data.alerts.filter(a => a.status !== 'resolved');
    activeAlerts.forEach(alert => {
        renderAlert(alert);
    });

    const activeMonitoringEvents = data.monitoringEvents.filter(e => e.status !== 'resolved');
    activeMonitoringEvents.forEach(event => {
        renderMonitoringEvent(event);
    });
}

function renderAlert(alert) {
    const icon = L.divIcon({ className: 'marker-blink', html: `<div style="background:red; width:14px; height:14px; border-radius:50%; border: 2px solid white;"></div>` });
    const marker = L.marker([alert.location.lat, alert.location.lng], { icon }).addTo(map);
    marker.bindPopup(`<b>Panic Alert</b><br/>Tourist: ${alert.touristId}`);
    alertMarkers.set(alert.id, marker);

    const el = document.createElement('div');
    el.className = 'alert-item high-priority';
    
    el.innerHTML = `
        <div class="alert-info">
            <div class="item-header"><span>PANIC | Status: <strong>${alert.status}</strong></span></div>
            <div class="item-details">
                <p><strong>Tourist:</strong> ${alert.touristId} | <strong>Time:</strong> ${new Date(alert.timestamp).toLocaleString()}</p>
                <p><strong>Location:</strong> ${alert.location.lat.toFixed(5)}, ${alert.location.lng.toFixed(5)}</p>
            </div>
        </div>
        <div class="item-actions">
            <select id="assign-${alert.id}"><option value="">Assign Officer</option><option value="officer-1">Officer 1</option><option value="officer-2">Officer 2</option></select>
            <button data-action="assign" data-id="${alert.id}">Assign</button>
            <button data-action="resolved" data-id="${alert.id}">Resolve</button>
        </div>`;
    alertList.appendChild(el);
}

function renderMonitoringEvent(event) {
    const marker = L.circleMarker([event.lastLocation.lat, event.lastLocation.lng], { radius: 8, color: 'white', weight: 2, fillColor: '#f0ad4e', fillOpacity: 1 }).addTo(map);
    marker.bindPopup(`<b>Monitoring</b><br/>Tourist: ${event.touristId}<br/>Status: ${event.status}`);
    monitoringMarkers.set(event.id, marker);

    const el = document.createElement('div');
    el.className = 'monitoring-item';
    
    el.innerHTML = `
        <div class="alert-info">
             <div class="item-details">
                <p><strong>Tourist:</strong> ${event.touristId} | <strong>Status:</strong> ${event.status}</p>
                <p><strong>Location:</strong> ${event.lastLocation.lat.toFixed(5)}, ${event.lastLocation.lng.toFixed(5)}</p>
            </div>
        </div>
        <div class="item-actions">
            <button data-action="resolve_monitoring" data-id="${event.id}">Resolve</button>
        </div>
    `;
    monitoringList.appendChild(el);
}

function showHighPriorityModal(alert) {
    const alertDetails = `New high-priority alert from Tourist ID: ${alert.touristId}
    Location: ${alert.location.lat.toFixed(5)}, ${alert.location.lng.toFixed(5)}
    Time: ${new Date(alert.timestamp).toLocaleTimeString()}`;
    document.getElementById('modal-alert-details').innerText = alertDetails;
    highPriorityModal.style.display = 'flex';
}

closeModalBtn.addEventListener('click', () => {
    highPriorityModal.style.display = 'none';
});

document.body.addEventListener('click', async (ev) => {
    const { action, id } = ev.target.dataset;
    if (!action || !id) return;

    let response;
    if (action === 'resolved') {
        response = await fetch(`/api/alerts/${id}/status`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'resolved' })
        });
    } else if (action === 'assign') {
        const select = document.getElementById(`assign-${id}`);
        if (!select.value) return alert('Please select an officer.');
        response = await fetch(`/api/alerts/${id}/assign`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ officerId: select.value })
        });
    } else if (action === 'resolve_monitoring') {
        response = await fetch(`/api/monitoring/${id}/status`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'resolved' })
        });
    }
    if (response && response.ok) {
        fetchAndRenderData();
    }
});

const ws = new WebSocket(`ws://${location.host}`);
ws.addEventListener('open', () => {
    console.log('Connected to server.');
    fetchAndRenderData();
});
ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.action === 'reload_data') {
        fetchAndRenderData();
    } else if (msg.action === 'new_alert') {
        if (msg.alert.priority === 'high') {
            showHighPriorityModal(msg.alert);
        }
        fetchAndRenderData();
    }
});

fetch('/api/zones').then(r => r.json()).then(zones => {
  zonesLayer.clearLayers();
  zones.forEach(z => L.polygon(z.coordinates, { color: 'orange', weight: 2 }).addTo(zonesLayer));
});

// NEW: Added the event listener for the export button
exportBtn.addEventListener('click', () => {
    window.open('/api/export/alerts', '_blank');
});