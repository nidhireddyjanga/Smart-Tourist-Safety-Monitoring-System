const map = L.map('map').setView([34.083656, 74.797371], 12);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

let userMarker = null;
const touristIdInput = document.getElementById('touristId');
const panicBtn = document.getElementById('panicBtn');
const statusDiv = document.getElementById('status');
const warningModal = document.getElementById('warning-modal');
const checkinModal = document.getElementById('checkin-modal');
const yesBtn = document.getElementById('yesBtn');
const noBtn = document.getElementById('noBtn');
const alertSound = document.getElementById('alert-sound');

let geoZones = [];
const warnedZones = new Set();
let isInsideZone = false;
let checkinTimeout = null;

function haversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3; // metres
    const φ1 = lat1 * Math.PI/180; const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180; const Δλ = (lon2-lon1) * Math.PI/180;
    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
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

function sendPanicAlert(message, priority = 'normal') {
    if (!userMarker) return;
    const payload = {
        type: 'panic',
        location: userMarker.getLatLng(),
        touristId: touristIdInput.value || 'Unknown',
        message,
        priority
    };
    fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    statusDiv.innerText = 'Panic alert sent!';
}

function checkLocationStatus(lat, lng) {
    let currentlyInside = false;
    for (const zone of geoZones) {
        if (pointInPolygon([lat, lng], zone.coordinates)) {
            currentlyInside = true;
            break;
        }
    }

    if (currentlyInside && !isInsideZone) {
        isInsideZone = true;
        alertSound.play();
        checkinModal.style.display = 'flex';
        checkinTimeout = setTimeout(() => {
            sendPanicAlert('No response to safety check in restricted zone.', 'high');
            checkinModal.style.display = 'none';
        }, 10000); // 10-second timeout
    } else if (!currentlyInside && isInsideZone) {
        isInsideZone = false;
        clearTimeout(checkinTimeout);
    }

    if (!isInsideZone) {
        for (const zone of geoZones) {
            if (warnedZones.has(zone.name)) continue;
            let near = false;
            for (const coord of zone.coordinates) {
                if (haversineDistance(lat, lng, coord[0], coord[1]) <= zone.warningRadius) {
                    near = true;
                    break;
                }
            }
            if (near) {
                warnedZones.add(zone.name);
                alertSound.play();
                document.getElementById('warning-modal-text').innerText = `You are approaching a restricted area: ${zone.name}. Please be cautious.`;
                warningModal.style.display = 'flex';
            }
        }
    }
}

fetch('/api/zones').then(r => r.json()).then(zones => {
  geoZones = zones;
  zones.forEach(z => L.polygon(z.coordinates, { color: 'red', weight: 1 }).addTo(map));
});

if ('geolocation' in navigator) {
  navigator.geolocation.watchPosition(p => {
    const lat = p.coords.latitude, lng = p.coords.longitude;
    if (!userMarker) {
      userMarker = L.marker([lat, lng]).addTo(map);
      map.setView([lat, lng], 14);
    } else { userMarker.setLatLng([lat, lng]); }
    statusDiv.innerText = `Location: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    checkLocationStatus(lat, lng);
  }, console.error, { enableHighAccuracy: true });
}

panicBtn.addEventListener('click', () => sendPanicAlert('Manual panic button pressed.'));

yesBtn.addEventListener('click', () => {
    clearTimeout(checkinTimeout);
    checkinModal.style.display = 'none';
});

noBtn.addEventListener('click', () => {
    clearTimeout(checkinTimeout);
    checkinModal.style.display = 'none';
    sendPanicAlert('Responded "No" to safety check in restricted zone.', 'high');
});