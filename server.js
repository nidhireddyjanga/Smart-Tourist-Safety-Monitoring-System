const express = require('express');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'db.json');
const zonesPath = path.join(__dirname, 'zones.json');

let zones = [];
try {
  zones = JSON.parse(fs.readFileSync(zonesPath));
} catch (e) { console.warn('Could not load zones.json', e); }

const { Low } = require('lowdb');
const { JSONFile } = require('lowdb/node');
const adapter = new JSONFile(DB_FILE);
const db = new Low(adapter, { alerts: [], monitoringEvents: [] });

async function initDb() {
  await db.read();
  db.data ||= { alerts: [], monitoringEvents: [] };
  await db.write();
}
initDb();

const server = require('http').createServer(app);
const wss = new WebSocket.Server({ server });

function broadcast(wsMessage) {
  const raw = JSON.stringify(wsMessage);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) client.send(raw);
  });
}

function pointInPolygon(point, polygon) {
  const x = point[1], y = point[0];
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][1], yi = polygon[i][0];
    const xj = polygon[j][1], yj = polygon[j][0];
    const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function getZoneForLocation(lat, lng) {
    for (const zone of zones) {
        if (pointInPolygon([lat, lng], zone.coordinates)) return zone;
    }
    return null;
}

app.post('/api/alerts', async (req, res) => {
  await db.read();
  const { type, location, touristId, phone, message, priority } = req.body;
  if (!type || !location) return res.status(400).json({ ok: false });
  const ts = Date.now();
  const alert = {
    id: ts, type, location, touristId, phone, message,
    status: 'active', assignedTo: null, timestamp: new Date(ts).toISOString(),
    priority: priority || 'normal'
  };
  db.data.alerts.push(alert);
  await db.write();
  
  console.log(`[Notification] Sending location ${location.lat}, ${location.lng} to emergency contacts for tourist ${touristId}.`);
  
  broadcast({ action: 'new_alert', alert });
  res.json({ ok: true, alert });
});

app.put('/api/alerts/:id/assign', async (req, res) => {
  await db.read();
  const id = parseInt(req.params.id);
  const { officerId } = req.body;
  
  const alertIndex = db.data.alerts.findIndex(a => a.id === id);
  if (alertIndex === -1) return res.status(404).json({ ok: false });

  const alert = db.data.alerts[alertIndex];
  db.data.alerts.splice(alertIndex, 1);
  
  const monitoringEvent = {
      id: alert.id,
      touristId: alert.touristId,
      phone: alert.phone,
      zoneName: alert.highRiskZone || 'N/A',
      entryTimestamp: alert.timestamp,
      status: `Assigned to ${officerId}`,
      lastLocation: alert.location
  };
  db.data.monitoringEvents.push(monitoringEvent);
  await db.write();

  broadcast({ action: 'reload_data' });
  res.json({ ok: true });
});

app.put('/api/alerts/:id/status', async (req, res) => {
  await db.read();
  const id = parseInt(req.params.id);
  const { status } = req.body;
  const alert = db.data.alerts.find(a => a.id === id);
  if (!alert) return res.status(404).json({ ok: false });
  alert.status = status;
  await db.write();
  broadcast({ action: 'reload_data' });
  res.json({ ok: true, alert });
});

app.put('/api/monitoring/:id/status', async (req, res) => {
  await db.read();
  const id = req.params.id;
  const { status } = req.body;
  
  const event = db.data.monitoringEvents.find(e => e.id == id);

  if (!event) {
    return res.status(404).json({ ok: false, message: 'Monitoring event not found' });
  }

  if (status === 'resolved') {
    event.status = 'resolved';
    event.resolvedAt = new Date().toISOString();
    await db.write();
    broadcast({ action: 'reload_data' });
    res.json({ ok: true, event });
  } else {
    res.status(400).json({ ok: false, message: 'Invalid status for monitoring event' });
  }
});

app.get('/api/data', async (req, res) => {
  await db.read();
  res.json({
      ok: true,
      alerts: db.data.alerts || [],
      monitoringEvents: db.data.monitoringEvents || []
  });
});

app.get('/api/zones', (req, res) => res.json(zones));

// NEW: Restored the endpoint for exporting alerts.
app.get('/api/export/alerts', async (req, res) => {
    await db.read();
    const alertsToExport = db.data.alerts || [];
    // This will export ALL alerts, including resolved ones, for a complete history.
    const json = JSON.stringify(alertsToExport, null, 2);
    res.setHeader('Content-Disposition', 'attachment; filename="alerts_history.json"');
    res.setHeader('Content-Type', 'application/json');
    res.send(json);
});

server.listen(PORT, () => console.log(`Server listening on ${PORT}`));
wss.on('connection', ws => {
  console.log('WS client connected');
});