let allProviders = [];
let filtered = [];
let displayCount = 50;
let map, markerCluster, radiusCircle;
let activeCard = null;
let referencePoint = null;

async function init() {
    const resp = await fetch('./data_geo.json');
    const data = await resp.json();
    allProviders = data.providers;

    initMap();
    populateCityFilter();
    applyFilters();
    bindEvents();
}

function initMap() {
    map = L.map('map').setView([-5.0, -39.5], 7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18
    }).addTo(map);

    markerCluster = L.markerClusterGroup({
        maxClusterRadius: 50,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false
    });
    map.addLayer(markerCluster);
}

function populateCityFilter() {
    const cities = [...new Set(allProviders.map(p => p.cidade.toUpperCase()))].sort();
    const select = document.getElementById('city-filter');
    cities.forEach(city => {
        const opt = document.createElement('option');
        opt.value = city;
        opt.textContent = city;
        select.appendChild(opt);
    });
}

function applyFilters() {
    const search = document.getElementById('search').value.toLowerCase().trim();
    const city = document.getElementById('city-filter').value;
    const radiusKm = referencePoint ? parseInt(document.getElementById('radius-select').value) : null;

    filtered = allProviders.filter(p => {
        if (search) {
            const haystack = `${p.nome} ${p.detalhes} ${p.cidade} ${p.bairro} ${p.cooperativa}`.toLowerCase();
            if (!haystack.includes(search)) return false;
        }
        if (city && p.cidade.toUpperCase() !== city) return false;
        if (referencePoint && p.lat != null) {
            const dist = haversine(referencePoint.lat, referencePoint.lng, p.lat, p.lng);
            if (dist > radiusKm) return false;
            p._distance = dist;
        }
        return true;
    });

    if (referencePoint) {
        filtered.sort((a, b) => (a._distance || 9999) - (b._distance || 9999));
    }

    displayCount = 50;
    renderList();
    renderMap();
    updateResultsCount();
}

function renderList() {
    const list = document.getElementById('provider-list');
    const items = filtered.slice(0, displayCount);
    list.innerHTML = '';

    items.forEach((p, i) => {
        const card = document.createElement('div');
        card.className = 'provider-card';
        card.dataset.index = i;

        let html = `<div class="name">${escHtml(p.nome)}</div>`;
        if (p.detalhes) {
            html += `<div class="specialties">${escHtml(truncate(p.detalhes, 100))}</div>`;
        }
        html += `<div class="address">${escHtml(p.endereco)}</div>`;
        if (p.telefone) {
            html += `<div class="phone">${formatPhoneLinks(p.telefone)}</div>`;
        }
        if (p._distance != null && referencePoint) {
            html += `<div class="distance">${p._distance.toFixed(1)} km</div>`;
        }

        card.innerHTML = html;
        card.addEventListener('click', (e) => {
            if (e.target.closest('a')) return;
            selectProvider(p, card);
        });
        list.appendChild(card);
    });

    const btn = document.getElementById('load-more');
    btn.style.display = displayCount < filtered.length ? 'block' : 'none';
}

function renderMap() {
    markerCluster.clearLayers();

    const visible = filtered.filter(p => p.lat != null);
    visible.forEach(p => {
        const marker = L.marker([p.lat, p.lng]);
        marker.bindPopup(`
            <div class="popup-name">${escHtml(p.nome)}</div>
            <div class="popup-specialties">${escHtml(truncate(p.detalhes, 80))}</div>
            <div class="popup-detail">${escHtml(p.endereco)}</div>
            ${p.telefone ? `<div class="popup-phone">${formatPhoneLinks(p.telefone)}</div>` : ''}
        `, { maxWidth: 280 });
        marker.providerData = p;
        markerCluster.addLayer(marker);
    });

    if (radiusCircle) {
        map.removeLayer(radiusCircle);
        radiusCircle = null;
    }

    if (referencePoint) {
        const radiusKm = parseInt(document.getElementById('radius-select').value);
        radiusCircle = L.circle([referencePoint.lat, referencePoint.lng], {
            radius: radiusKm * 1000,
            color: '#097c39',
            fillColor: '#097c39',
            fillOpacity: 0.08,
            weight: 2
        }).addTo(map);

        L.marker([referencePoint.lat, referencePoint.lng], {
            icon: L.divIcon({
                className: 'ref-marker',
                html: '<div style="background:#dc2626;width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3)"></div>',
                iconSize: [14, 14],
                iconAnchor: [7, 7]
            })
        }).addTo(map).bindPopup('Sua localização (CEP)');

        map.fitBounds(radiusCircle.getBounds(), { padding: [20, 20] });
    } else if (visible.length > 0) {
        const group = L.featureGroup(markerCluster.getLayers());
        if (group.getLayers().length > 0) {
            map.fitBounds(markerCluster.getBounds(), { padding: [20, 20] });
        }
    }
}

function selectProvider(p, card) {
    if (activeCard) activeCard.classList.remove('active');
    card.classList.add('active');
    activeCard = card;

    if (p.lat != null) {
        map.setView([p.lat, p.lng], 14);
        markerCluster.eachLayer(marker => {
            if (marker.providerData === p) {
                markerCluster.zoomToShowLayer(marker, () => {
                    marker.openPopup();
                });
            }
        });
    }
}

function updateResultsCount() {
    const el = document.getElementById('results-count');
    el.textContent = `${filtered.length} resultado${filtered.length !== 1 ? 's' : ''}`;
}

function bindEvents() {
    let debounceTimer;
    document.getElementById('search').addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(applyFilters, 300);
    });

    document.getElementById('city-filter').addEventListener('change', applyFilters);

    document.getElementById('radius-btn').addEventListener('click', handleRadiusSearch);
    document.getElementById('cep-input').addEventListener('keydown', e => {
        if (e.key === 'Enter') handleRadiusSearch();
    });

    document.getElementById('cep-input').addEventListener('input', e => {
        let val = e.target.value.replace(/\D/g, '');
        if (val.length > 8) val = val.substring(0, 8);
        if (val.length > 5) {
            val = val.substring(0, 5) + '-' + val.substring(5);
        }
        e.target.value = val;
    });

    document.getElementById('clear-radius').addEventListener('click', () => {
        referencePoint = null;
        document.getElementById('cep-input').value = '';
        document.getElementById('clear-radius').style.display = 'none';
        allProviders.forEach(p => delete p._distance);
        applyFilters();
    });

    document.getElementById('load-more').addEventListener('click', () => {
        displayCount += 50;
        renderList();
    });
}

async function handleRadiusSearch() {
    const cepRaw = document.getElementById('cep-input').value.replace(/\D/g, '');
    if (cepRaw.length < 8) {
        alert('Digite um CEP válido com 8 dígitos');
        return;
    }

    const btn = document.getElementById('radius-btn');
    btn.textContent = '...';
    btn.disabled = true;

    try {
        const coords = await geocodeCep(cepRaw);
        if (!coords) {
            alert('Não foi possível localizar este CEP. Tente outro.');
            return;
        }
        referencePoint = coords;
        document.getElementById('clear-radius').style.display = 'block';
        applyFilters();
    } catch (e) {
        alert('Erro ao buscar CEP: ' + e.message);
    } finally {
        btn.textContent = 'Buscar';
        btn.disabled = false;
    }
}

async function geocodeCep(cep) {
    const resp = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const data = await resp.json();
    if (data.erro) return null;

    const query = `${data.logradouro || ''}, ${data.bairro || ''}, ${data.localidade}, ${data.uf}, Brazil`;
    const nominatim = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`,
        { headers: { 'User-Agent': 'ISSEC-GuiaMedico/1.0' } }
    );
    const results = await nominatim.json();

    if (results.length > 0) {
        return { lat: parseFloat(results[0].lat), lng: parseFloat(results[0].lon) };
    }

    const fallback = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(data.localidade + ', ' + data.uf + ', Brazil')}&format=json&limit=1`,
        { headers: { 'User-Agent': 'ISSEC-GuiaMedico/1.0' } }
    );
    const fallbackResults = await fallback.json();
    if (fallbackResults.length > 0) {
        return { lat: parseFloat(fallbackResults[0].lat), lng: parseFloat(fallbackResults[0].lon) };
    }

    return null;
}

function formatPhoneLinks(phoneStr) {
    const phones = phoneStr.split(/\s{2,}|;|\//).map(p => p.trim()).filter(Boolean);
    return phones.map(phone => {
        const digits = phone.replace(/\D/g, '');
        if (digits.length < 8) return escHtml(phone);
        const fullNumber = digits.length <= 9 ? '55' + digits : (digits.length <= 11 ? '55' + digits : digits);
        const isWhatsApp = digits.length >= 10 && (digits.startsWith('9') || (digits.length >= 11 && digits.charAt(digits.length === 11 ? 2 : 4) === '9'));
        let html = `<a href="tel:+${fullNumber}" class="phone-link">${escHtml(phone)}</a>`;
        if (isWhatsApp) {
            html += ` <a href="https://wa.me/${fullNumber}" class="whatsapp-link" target="_blank" title="WhatsApp">📱</a>`;
        }
        return html;
    }).join(' | ');
}

function haversine(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function toRad(deg) { return deg * Math.PI / 180; }

function escHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function truncate(str, len) {
    return str.length > len ? str.substring(0, len) + '...' : str;
}

init();
