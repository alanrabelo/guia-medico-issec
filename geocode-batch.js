#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');
const OUTPUT_FILE = path.join(__dirname, 'data_geo.json');
const CACHE_FILE = path.join(__dirname, '.cep_cache.json');

const CITY_COORDS = {
  "FORTALEZA": { lat: -3.7172, lng: -38.5433 },
  "JUAZEIRO DO NORTE": { lat: -7.2131, lng: -39.3150 },
  "CRATO": { lat: -7.2342, lng: -39.4114 },
  "SOBRAL": { lat: -3.6861, lng: -40.3502 },
  "QUIXADA": { lat: -4.9714, lng: -39.0153 },
  "MARACANAU": { lat: -3.8768, lng: -38.6253 },
  "IGUATU": { lat: -6.3597, lng: -39.2986 },
  "CRATEUS": { lat: -5.1753, lng: -40.6769 },
  "CAUCAIA": { lat: -3.7366, lng: -38.6531 },
  "TAUA": { lat: -5.9989, lng: -40.2925 },
  "PACAJUS": { lat: -4.1728, lng: -38.4606 },
  "BATURITE": { lat: -4.3286, lng: -38.8844 },
  "ARACATI": { lat: -4.5617, lng: -37.7697 },
  "ITAPIPOCA": { lat: -3.4947, lng: -39.5786 },
  "TIANGUA": { lat: -3.7286, lng: -40.9922 },
  "CANINDE": { lat: -4.3589, lng: -39.3114 },
  "QUIXERAMOBIM": { lat: -5.1989, lng: -39.2928 },
  "LIMOEIRO DO NORTE": { lat: -5.1461, lng: -38.0972 },
  "RUSSAS": { lat: -4.9403, lng: -37.9756 },
  "CAMOCIM": { lat: -2.9022, lng: -40.8411 },
  "ICO": { lat: -6.4006, lng: -38.8622 },
  "CASCAVEL": { lat: -4.1331, lng: -38.2417 },
  "AQUIRAZ": { lat: -3.9011, lng: -38.3906 },
  "EUSEBIO": { lat: -3.8889, lng: -38.4508 },
  "MARANGUAPE": { lat: -3.8914, lng: -38.6828 },
  "PACATUBA": { lat: -3.9836, lng: -38.6200 },
  "BEBERIBE": { lat: -4.1767, lng: -38.1297 },
  "BREJO SANTO": { lat: -7.4939, lng: -38.9836 },
  "BARBALHA": { lat: -7.3111, lng: -39.3014 },
  "LAVRAS DA MANGABEIRA": { lat: -6.7536, lng: -38.9664 },
  "CEDRO": { lat: -6.6039, lng: -39.0622 },
  "MISSAO VELHA": { lat: -7.2500, lng: -39.1417 },
  "NOVA OLINDA": { lat: -7.0900, lng: -39.6800 },
  "CAMPOS SALES": { lat: -7.0731, lng: -40.3756 },
  "ASSARE": { lat: -6.8731, lng: -39.8711 },
  "AURORA": { lat: -6.9428, lng: -38.9697 },
  "JARDIM": { lat: -7.5847, lng: -39.2814 },
  "CARIRIACU": { lat: -7.0422, lng: -39.2847 },
  "FARIAS BRITO": { lat: -6.9281, lng: -39.5694 },
  "MAURITI": { lat: -7.3861, lng: -38.7728 },
  "VARZEA ALEGRE": { lat: -6.7864, lng: -39.2953 },
  "GRANJEIRO": { lat: -6.8833, lng: -39.2167 },
  "INDEPENDENCIA": { lat: -5.3917, lng: -40.3167 },
  "NOVA RUSSAS": { lat: -4.7075, lng: -40.5647 },
  "TAMBORIL": { lat: -4.8322, lng: -40.3219 },
  "MOMBACA": { lat: -5.7436, lng: -39.6278 },
  "SENADOR POMPEU": { lat: -5.5878, lng: -39.3711 },
  "SOLONOPOLE": { lat: -5.7333, lng: -39.0000 },
  "IPUEIRAS": { lat: -4.5419, lng: -40.7136 },
  "ITAPAGE": { lat: -3.6853, lng: -39.5836 },
  "PENTECOSTE": { lat: -3.7928, lng: -39.2697 },
  "SAO GONCALO DO AMARANTE": { lat: -3.6069, lng: -38.9722 },
  "HORIZONTE": { lat: -4.0992, lng: -38.4881 },
  "GUARACIABA DO NORTE": { lat: -4.1678, lng: -40.7472 },
  "UBAJARA": { lat: -3.8556, lng: -40.9211 },
  "SAO BENEDITO": { lat: -4.0486, lng: -40.8653 },
  "IBIAPINA": { lat: -3.9244, lng: -40.8914 },
  "VIÇOSA DO CEARÁ": { lat: -3.5622, lng: -41.0917 },
  "VICOSA DO CEARA": { lat: -3.5622, lng: -41.0917 },
  "MORADA NOVA": { lat: -5.1064, lng: -38.3728 },
  "JAGUARIBE": { lat: -5.8922, lng: -38.6222 },
  "JAGUARUANA": { lat: -4.8339, lng: -37.7808 },
  "TRAIRI": { lat: -3.2778, lng: -39.2681 },
  "PARACURU": { lat: -3.4042, lng: -39.0369 },
  "PARAIPABA": { lat: -3.4381, lng: -39.1486 },
  "OCARA": { lat: -4.4869, lng: -38.5950 },
  "REDENÇÃO": { lat: -4.2242, lng: -38.7286 },
  "REDENCAO": { lat: -4.2242, lng: -38.7286 },
  "ACOPIARA": { lat: -6.0917, lng: -39.4500 },
  "CATARINA": { lat: -6.1333, lng: -39.8833 },
  "SABOEIRO": { lat: -6.5333, lng: -39.9000 },
  "PEDRA BRANCA": { lat: -5.4542, lng: -39.7167 },
  "BOA VIAGEM": { lat: -5.1272, lng: -39.7297 },
};

function normalize(city) {
  return city.trim().toUpperCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ');
}

function extractCep(endereco) {
  const m = endereco.match(/CEP:\s*(\d{5,8})/);
  return m ? m[1].padEnd(8, '0') : null;
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function geocodeCep(cep) {
  try {
    const resp = await fetch(`https://nominatim.openstreetmap.org/search?postalcode=${cep}&country=BR&format=json&limit=1`, {
      headers: { 'User-Agent': 'ISSEC-GuiaMedico/1.0' }
    });
    const data = await resp.json();
    if (data && data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    }
  } catch (e) {}
  return null;
}

async function main() {
  const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
  const entries = raw.todos;

  let cache = {};
  if (fs.existsSync(CACHE_FILE)) {
    cache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
  }

  const uniqueCeps = new Set();
  for (const e of entries) {
    const cep = extractCep(e.endereco || '');
    if (cep) uniqueCeps.add(cep);
  }

  console.log(`Total entries: ${entries.length}`);
  console.log(`Unique CEPs to geocode: ${uniqueCeps.size}`);

  let geocoded = 0;
  let failed = 0;

  for (const cep of uniqueCeps) {
    if (cache[cep]) { geocoded++; continue; }

    const coords = await geocodeCep(cep);
    if (coords) {
      cache[cep] = coords;
      geocoded++;
    } else {
      failed++;
    }

    if ((geocoded + failed) % 10 === 0) {
      console.log(`Progress: ${geocoded + failed}/${uniqueCeps.size} (${failed} failed)`);
      fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
    }
    await sleep(1100);
  }

  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
  console.log(`\nGeocoding complete: ${geocoded} success, ${failed} failed`);

  const result = entries.map(e => {
    const cep = extractCep(e.endereco || '');
    let coords = null;

    if (cep && cache[cep]) {
      coords = cache[cep];
    }

    if (!coords) {
      const city = normalize(e.cidade || '');
      coords = CITY_COORDS[city] || null;
    }

    const phone = (e.telefone || '').replace(/Não cadastrado!/g, '').trim().replace(/\s{2,}/g, ' ');

    return {
      ...e,
      telefone: phone,
      lat: coords ? coords.lat : null,
      lng: coords ? coords.lng : null,
      cep: cep,
      precision: cep && cache[cep] ? 'cep' : (coords ? 'city' : 'none')
    };
  });

  const output = {
    providers: result,
    cooperativas: raw.cooperativas,
    updated: raw.moment,
    stats: {
      total: result.length,
      geocoded_cep: result.filter(r => r.precision === 'cep').length,
      geocoded_city: result.filter(r => r.precision === 'city').length,
      not_geocoded: result.filter(r => r.precision === 'none').length,
    }
  };

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output));
  console.log('\nOutput stats:');
  console.log(JSON.stringify(output.stats, null, 2));
  console.log(`\nWrote ${OUTPUT_FILE}`);
}

main().catch(console.error);
