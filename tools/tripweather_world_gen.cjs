/* Generator for static/apps/tripweather/js/trips/world.js — Silver Dawn World Cruise 2027.
   Usage: node tools/tripweather_world_gen.cjs static/apps/tripweather/js/trips/world.js
          node tools/tripweather_climo.mjs world      (re-fetches only days that changed)
   Non-sea days are listed explicitly; sea days are filled by interpolating
   (great-circle, by elapsed time) along port → waypoints → port. */
const fs = require('fs');

const P = {  // short: [location, lat, lon]
  'Los Angeles':  ['Los Angeles (San Pedro), California', 33.7390, -118.2780],
  'Kauai':        ['Nawiliwili, Kauai, Hawaii', 21.9550, -159.3550],
  'Maui':         ['Kahului, Maui, Hawaii', 20.8940, -156.4700],
  'Hilo':         ['Hilo, Hawaii', 19.7300, -155.0680],
  'Honolulu':     ['Honolulu, Oahu, Hawaii', 21.3070, -157.8650],
  'Nuku Hiva':    ['Nuku Hiva, Marquesas Islands', -8.9130, -140.1000],
  'Rangiroa':     ['Rangiroa, French Polynesia', -14.9660, -147.6300],
  'Moorea':       ['Moorea, French Polynesia', -17.4900, -149.8500],
  'Raiatea':      ['Raiatea, French Polynesia', -16.7330, -151.4400],
  'Papeete':      ['Papeete, Tahiti', -17.5350, -149.5690],
  'Bora Bora':    ['Bora Bora, Society Islands', -16.5010, -151.7490],
  'Huahine':      ['Huahine, French Polynesia', -16.7160, -151.0350],
  'Rarotonga':    ['Rarotonga, Cook Islands', -21.2050, -159.7850],
  'Pago Pago':    ['Pago Pago, American Samoa', -14.2790, -170.7000],
  'Apia':         ['Apia, Samoa', -13.8300, -171.7600],
  'Lautoka':      ['Lautoka, Fiji', -17.6060, 177.4400],
  'Kadavu':       ['Kadavu Island, Fiji', -19.0530, 178.1570],
  'Port Vila':    ['Port Vila, Vanuatu', -17.7430, 168.3130],
  'Champagne Bch':['Champagne Beach, Espiritu Santo, Vanuatu', -15.1440, 167.1210],
  'Sydney':       ['Sydney, Australia', -33.8600, 151.2100],
  'Brisbane':     ['Brisbane, Australia', -27.4500, 153.0600],
  'Whitsundays':  ['Shute Harbour (Whitsunday Islands), Australia', -20.2930, 148.7850],
  'Cairns':       ['Cairns, Australia', -16.9200, 145.7800],
  'Darwin':       ['Darwin, Australia', -12.4670, 130.8450],
  'Bali':         ['Benoa, Bali, Indonesia', -8.7450, 115.2100],
  'Lombok':       ['Lembar, Lombok, Indonesia', -8.7300, 116.0730],
  'Semarang':     ['Semarang, Java, Indonesia', -6.9500, 110.4200],
  'Singapore':    ['Singapore', 1.2650, 103.8200],
  'Penang':       ['George Town, Penang, Malaysia', 5.4150, 100.3450],
  'Phuket':       ['Phuket, Thailand', 7.8930, 98.2960],
  'Delhi':        ['New Delhi, India', 28.5980, 77.2400],
  'Jaipur':       ['Jaipur, India', 26.8750, 75.8750],
  'Agra':         ['Agra, India', 27.1660, 78.0500],
  'Colombo':      ['Colombo, Sri Lanka', 6.9460, 79.8450],
  'Malé':         ['Malé, Maldives', 4.1750, 73.5090],
  'Praslin':      ['Praslin, Seychelles', -4.3350, 55.7650],
  'Mahé':         ['Mahé (Victoria), Seychelles', -4.6200, 55.4550],
  'Port Louis':   ['Port Louis, Mauritius', -20.1600, 57.5000],
  'Réunion':      ['Pointe des Galets, Réunion', -20.9350, 55.2900],
  'Richards Bay': ['Richards Bay, South Africa', -28.8000, 32.0800],
  'Durban':       ['Durban, South Africa', -29.8700, 31.0400],
  'Gqeberha':     ['Port Elizabeth (Gqeberha), South Africa', -33.9600, 25.6300],
  'Langebaan':    ['Langebaan, South Africa', -33.0900, 18.0300],
  'Cape Town':    ['Cape Town, South Africa', -33.9060, 18.4250],
  'Lüderitz':     ['Lüderitz, Namibia', -26.6480, 15.1600],
  'Walvis Bay':   ['Walvis Bay, Namibia', -22.9550, 14.5050],
  'Luanda':       ['Luanda, Angola', -8.8000, 13.2350],
  'Tema':         ['Tema (Accra), Ghana', 5.6300, 0.0150],
  'Takoradi':     ['Takoradi, Ghana', 4.8900, -1.7450],
  'Abidjan':      ['Abidjan, Ivory Coast', 5.2900, -4.0100],
  'Banjul':       ['Banjul, Gambia', 13.4550, -16.5750],
  'Dakar':        ['Dakar, Senegal', 14.6800, -17.4250],
  'Praia':        ['Praia, Cape Verde', 14.9150, -23.5100],
  'Tenerife':     ['Santa Cruz de Tenerife, Canary Islands', 28.4680, -16.2470],
  'Lanzarote':    ['Arrecife, Lanzarote, Canary Islands', 28.9600, -13.5450],
  'Agadir':       ['Agadir, Morocco', 30.4250, -9.6400],
  'Casablanca':   ['Casablanca, Morocco', 33.6050, -7.6150],
  'Cádiz':        ['Cádiz, Spain', 36.5330, -6.2900],
  'Portimão':     ['Portimão, Portugal', 37.1200, -8.5300],
  'Lisbon':       ['Lisbon, Portugal', 38.7080, -9.1300],
  'Porto':        ['Porto (Leixões), Portugal', 41.1850, -8.7000],
  'Santander':    ['Santander, Spain', 43.4600, -3.8050],
  'Bilbao':       ['Bilbao, Spain', 43.3400, -3.0100],
  'Bordeaux':     ['Bordeaux, France', 44.8400, -0.5700],
  'Falmouth':     ['Falmouth, England', 50.1530, -5.0600],
  'Cobh':         ['Cobh, Ireland', 51.8500, -8.2950],
  'Dublin':       ['Dublin (Dún Laoghaire), Ireland', 53.2950, -6.1350],
  'Holyhead':     ['Holyhead, Wales', 53.3100, -4.6300],
  'Belfast':      ['Belfast, Northern Ireland', 54.6100, -5.9100],
  'Greencastle':  ['Greencastle (Londonderry), Ireland', 55.2000, -6.9900],
  'Stornoway':    ['Stornoway, Isle of Lewis, Scotland', 58.2090, -6.3850],
  'Kirkwall':     ['Kirkwall, Orkney Islands, Scotland', 58.9850, -2.9600],
  'Trondheim':    ['Trondheim, Norway', 63.4350, 10.4000],
  'Åndalsnes':    ['Åndalsnes, Norway', 62.5670, 7.6900],
  'Ålesund':      ['Ålesund, Norway', 62.4730, 6.1500],
  'Olden':        ['Olden, Norway', 61.8370, 6.8070],
  'Bergen':       ['Bergen, Norway', 60.3950, 5.3200],
  'Stavanger':    ['Stavanger, Norway', 58.9720, 5.7300],
  'Kristiansand': ['Kristiansand, Norway', 58.1450, 7.9950],
  'Oslo':         ['Oslo, Norway', 59.9050, 10.7400],
  'Copenhagen':   ['Copenhagen, Denmark', 55.7150, 12.6100],
};

/* Waypoints for legs where a straight line would cross land. */
const WP = {
  'Apia>Lautoka':          [[-16.3, -178.5], [-17.0, 179.6], [-17.0, 178.2]],     // Nanuku Passage, Koro Sea, Bligh Water
  'Sydney>Brisbane':       [[-30.7, 153.6]],
  'Brisbane>Whitsundays':  [[-25.0, 153.6], [-22.5, 151.5]],                      // outside Fraser Island
  'Cairns>Darwin':         [[-14.0, 144.6], [-11.0, 143.2], [-10.6, 142.2], [-10.9, 137.0], [-11.3, 132.5]], // Torres Strait, Arafura
  'Darwin>Bali':           [[-11.0, 127.5], [-11.0, 121.0], [-9.3, 116.0]],       // south of Timor & Sumba
  'Lombok>Semarang':       [[-8.5, 115.75], [-7.5, 115.3], [-6.5, 113.5]],        // Lombok Strait, north of Madura
  'Semarang>Singapore':    [[-3.0, 107.3], [0.0, 105.5]],                         // Gaspar Strait
  'Singapore>Penang':      [[1.5, 103.3], [2.3, 101.6], [3.6, 100.6]],            // Malacca Strait
  'Réunion>Richards Bay':  [[-27.0, 46.0]],                                       // south of Madagascar
  'Durban>Gqeberha':       [[-31.5, 30.3], [-33.3, 27.8]],
  'Gqeberha>Langebaan':    [[-34.4, 23.2], [-35.0, 20.0], [-34.5, 18.2], [-33.6, 17.8]], // Cape Agulhas, Cape Point
  'Cape Town>Lüderitz':    [[-32.0, 17.4], [-28.5, 15.6]],
  'Walvis Bay>Luanda':     [[-18.0, 11.0], [-12.0, 12.6]],
  'Abidjan>Banjul':        [[4.2, -7.6], [5.4, -10.9], [7.5, -13.8], [10.5, -16.2]], // Cape Palmas, off Freetown
  'Agadir>Casablanca':     [[32.0, -9.9]],
  'Porto>Santander':       [[42.5, -9.4], [43.3, -9.4], [44.0, -7.7]],            // Finisterre, Estaca de Bares
  'Bordeaux>Falmouth':     [[45.6, -1.3], [47.0, -3.6], [48.3, -5.4]],            // Gironde, Belle-Île, Ushant
  'Oslo>Copenhagen':       [[59.0, 10.6], [57.9, 10.9], [56.8, 11.8]],            // Oslofjord, Skagerrak, Kattegat
};

/* [date, kind, short, arrive, depart, extra] — kind: port | hotel | travel | dateline.
   Times 'HH:MM' 24h; null = overnight continuation. Gaps between rows are sea days. */
const ROWS = [
  ['2027-01-07', 'hotel',  'Los Angeles', null, null, { note: 'Pre-cruise hotel (Silversea arranged)' }],
  ['2027-01-08', 'port',   'Los Angeles', null, '18:00', { note: 'Embark Silver Dawn — Suite 657' }],
  ['2027-01-14', 'port',   'Kauai', '09:30', '18:00'],
  ['2027-01-15', 'port',   'Maui', '07:00', '22:00'],
  ['2027-01-16', 'port',   'Hilo', '08:00', '18:00'],
  ['2027-01-17', 'port',   'Honolulu', '08:00', null, { note: 'Overnight in port' }],
  ['2027-01-18', 'port',   'Honolulu', null, '18:00'],
  ['2027-01-24', 'port',   'Nuku Hiva', '08:00', '18:30'],
  ['2027-01-26', 'port',   'Rangiroa', '08:00', '17:30'],
  ['2027-01-27', 'port',   'Moorea', '08:00', '22:00'],
  ['2027-01-28', 'port',   'Raiatea', '08:00', '23:00'],
  ['2027-01-29', 'port',   'Papeete', '08:00', null, { note: 'Overnight in port' }],
  ['2027-01-30', 'port',   'Papeete', null, '19:00'],
  ['2027-01-31', 'port',   'Bora Bora', '08:00', '21:00'],
  ['2027-02-01', 'port',   'Huahine', '08:00', '18:00'],
  ['2027-02-03', 'port',   'Rarotonga', '08:00', '19:00'],
  ['2027-02-06', 'port',   'Pago Pago', '07:00', '18:00'],
  ['2027-02-07', 'dateline'],
  ['2027-02-08', 'port',   'Apia', '08:00', '19:00'],
  ['2027-02-11', 'port',   'Lautoka', '07:00', '21:00'],
  ['2027-02-12', 'port',   'Kadavu', '08:00', '19:00'],
  ['2027-02-14', 'port',   'Port Vila', '08:00', '18:00'],
  ['2027-02-15', 'port',   'Champagne Bch', '08:00', '16:30'],
  ['2027-02-19', 'port',   'Sydney', '12:00', null, { note: 'Overnight in port' }],
  ['2027-02-20', 'port',   'Sydney', null, '21:00'],
  ['2027-02-22', 'port',   'Brisbane', '08:00', '19:00'],
  ['2027-02-24', 'port',   'Whitsundays', '09:00', '18:00'],
  ['2027-02-25', 'port',   'Cairns', '14:00', null, { note: 'Overnight in port' }],
  ['2027-02-26', 'port',   'Cairns', null, '19:00'],
  ['2027-03-02', 'port',   'Darwin', '08:00', '19:00'],
  ['2027-03-05', 'port',   'Bali', '08:00', null, { note: 'Overnight in port' }],
  ['2027-03-06', 'port',   'Bali', null, '23:00'],
  ['2027-03-07', 'port',   'Lombok', '08:00', '19:00'],
  ['2027-03-09', 'port',   'Semarang', '06:00', '19:00'],
  ['2027-03-11', 'port',   'Singapore', '16:00', null, { note: 'Overnight in port' }],
  ['2027-03-12', 'port',   'Singapore', null, '19:00'],
  ['2027-03-14', 'port',   'Penang', '08:00', '19:00'],
  ['2027-03-15', 'travel', 'Phuket', '08:00', '17:10', { location: 'Phuket → New Delhi', note: 'Golden Triangle tour: leave the ship; Thai Airways via Bangkok, lands Delhi ~11:00 PM. The Oberoi New Delhi' }],
  ['2027-03-16', 'hotel',  'Delhi', null, null, { note: "Lutyens' Delhi, India Gate, Humayun's Tomb, Gurudwara & langar kitchen. The Oberoi New Delhi" }],
  ['2027-03-17', 'travel', 'Jaipur', null, null, { location: 'New Delhi → Jaipur', note: 'Drive ~5 h; Jantar Mantar & City Palace. The Oberoi Rajvilas' }],
  ['2027-03-18', 'travel', 'Agra', null, null, { location: 'Jaipur → Agra', note: 'Drive ~5 h; Taj Mahal until sunset. The Oberoi Amarvilas' }],
  ['2027-03-19', 'travel', 'Agra', null, null, { location: 'Agra → New Delhi', note: 'Taj at sunrise from across the Yamuna, Agra Fort; drive ~3.5 h. The Oberoi New Delhi' }],
  ['2027-03-20', 'travel', 'Delhi', null, null, { location: 'New Delhi → Colombo', note: 'Old Delhi by rickshaw, Chandni Chowk; evening flight ~3.5 h, rejoin Silver Dawn in Colombo' }],
  ['2027-03-21', 'port',   'Colombo', null, '23:00', { note: 'Back aboard — ship overnighted in Colombo' }],
  ['2027-03-23', 'port',   'Malé', '08:00', '19:00'],
  ['2027-03-27', 'port',   'Praslin', '08:00', '23:00'],
  ['2027-03-28', 'port',   'Mahé', '08:00', '19:00'],
  ['2027-03-31', 'port',   'Port Louis', '08:00', '19:00'],
  ['2027-04-01', 'port',   'Réunion', '07:00', '18:00'],
  ['2027-04-05', 'port',   'Richards Bay', '08:00', '23:00'],
  ['2027-04-06', 'port',   'Durban', '08:00', '23:00'],
  ['2027-04-08', 'port',   'Gqeberha', '05:30', '22:00'],
  ['2027-04-10', 'port',   'Langebaan', '08:00', '20:00'],
  ['2027-04-11', 'port',   'Cape Town', '06:15', null, { note: 'Overnight in port' }],
  ['2027-04-12', 'port',   'Cape Town', null, '19:30'],
  ['2027-04-14', 'port',   'Lüderitz', '07:00', '18:00'],
  ['2027-04-15', 'port',   'Walvis Bay', '12:30', null, { note: 'Overnight in port' }],
  ['2027-04-16', 'port',   'Walvis Bay', null, '19:00'],
  ['2027-04-19', 'port',   'Luanda', '08:00', '19:00'],
  ['2027-04-23', 'port',   'Tema', '08:00', '19:00'],
  ['2027-04-24', 'port',   'Takoradi', '08:00', '19:00'],
  ['2027-04-25', 'port',   'Abidjan', '08:00', '19:00'],
  ['2027-04-29', 'port',   'Banjul', '08:00', '19:00'],
  ['2027-04-30', 'port',   'Dakar', '07:00', '23:00'],
  ['2027-05-02', 'port',   'Praia', '08:00', '19:00'],
  ['2027-05-05', 'port',   'Tenerife', '08:00', '19:00'],
  ['2027-05-06', 'port',   'Lanzarote', '08:00', '17:00'],
  ['2027-05-07', 'port',   'Agadir', '09:00', '23:00'],
  ['2027-05-09', 'port',   'Casablanca', '08:00', '18:00'],
  ['2027-05-10', 'port',   'Cádiz', '08:30', '23:00'],
  ['2027-05-11', 'port',   'Portimão', '08:00', '18:30'],
  ['2027-05-12', 'port',   'Lisbon', '07:00', '19:00'],
  ['2027-05-13', 'port',   'Porto', '09:00', '23:00'],
  ['2027-05-15', 'port',   'Santander', '08:00', '23:00'],
  ['2027-05-16', 'port',   'Bilbao', '07:00', '14:00'],
  ['2027-05-17', 'port',   'Bordeaux', '06:15', null, { note: 'Overnight in port' }],
  ['2027-05-18', 'port',   'Bordeaux', null, '19:00'],
  ['2027-05-20', 'port',   'Falmouth', '08:00', '18:00'],
  ['2027-05-21', 'port',   'Cobh', '08:00', '19:00'],
  ['2027-05-22', 'port',   'Dublin', '08:00', '22:00'],
  ['2027-05-23', 'port',   'Holyhead', '08:00', '19:00'],
  ['2027-05-24', 'port',   'Belfast', '07:00', '23:00'],
  ['2027-05-25', 'port',   'Greencastle', '08:00', '18:00'],
  ['2027-05-26', 'port',   'Stornoway', '08:00', '19:00'],
  ['2027-05-27', 'port',   'Kirkwall', '08:00', '19:00'],
  ['2027-05-29', 'port',   'Trondheim', '08:00', '19:00'],
  ['2027-05-30', 'port',   'Åndalsnes', '08:00', '19:00'],
  ['2027-05-31', 'port',   'Ålesund', '08:00', '19:00'],
  ['2027-06-01', 'port',   'Olden', '08:00', '18:30'],
  ['2027-06-02', 'port',   'Bergen', '08:00', '19:00'],
  ['2027-06-03', 'port',   'Stavanger', '08:00', '19:00'],
  ['2027-06-04', 'port',   'Kristiansand', '08:00', '19:00'],
  ['2027-06-05', 'port',   'Oslo', '08:00', '19:00'],
  ['2027-06-07', 'port',   'Copenhagen', '07:00', null, { note: 'Disembark Silver Dawn — end of the World Cruise' }],
];

/* ---- geometry ---- */
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
function toVec([la, lo]) { return [Math.cos(rad(la)) * Math.cos(rad(lo)), Math.cos(rad(la)) * Math.sin(rad(lo)), Math.sin(rad(la))]; }
function toLL([x, y, z]) { return [deg(Math.atan2(z, Math.hypot(x, y))), deg(Math.atan2(y, x))]; }
function ang(a, b) { const A = toVec(a), B = toVec(b); return Math.acos(Math.min(1, A[0]*B[0] + A[1]*B[1] + A[2]*B[2])); }
function slerp(a, b, t) {
  const A = toVec(a), B = toVec(b), w = ang(a, b);
  if (w < 1e-9) return a;
  const s1 = Math.sin((1 - t) * w) / Math.sin(w), s2 = Math.sin(t * w) / Math.sin(w);
  return toLL([0, 1, 2].map(i => s1 * A[i] + s2 * B[i]));
}
function along(path, f) {
  const legs = path.slice(1).map((p, i) => ang(path[i], p)), total = legs.reduce((a, b) => a + b, 0);
  let d = f * total;
  for (let i = 0; i < legs.length; i++) { if (d <= legs[i] || i === legs.length - 1) return slerp(path[i], path[i + 1], Math.min(1, d / legs[i])); d -= legs[i]; }
}

/* ---- helpers ---- */
const day = s => new Date(s + 'T00:00:00Z');
const addDays = (s, n) => { const d = day(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const hrs = (date, hhmm) => day(date).getTime() / 3.6e6 + (hhmm ? +hhmm.slice(0, 2) + hhmm.slice(3) / 60 : 0);
function ampm(t) { if (!t) return null; let [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(m).padStart(2, '0')} ${ap}`; }
const r4 = x => Math.round(x * 10000) / 10000, r2 = x => Math.round(x * 100) / 100;
const norm = lon => ((lon + 540) % 360) - 180;

/* ---- build ---- */
const out = [];
const DAY1 = '2027-01-08';
const dayNo = d => Math.round((day(d) - day(DAY1)) / 864e5) + 1;

for (let i = 0; i < ROWS.length; i++) {
  const [date, kind, short, arr, dep, extra = {}] = ROWS[i];
  if (kind === 'dateline') {
    out.push({ day: dayNo(date), date, location: 'International Date Line', short: 'Date Line', lat: -14.05, lon: -171.25,
               arrival: null, departure: null, type: 'sea', note: 'Westbound across the Date Line — Feb 7 is skipped aboard' });
  } else {
    const [loc, lat, lon] = P[short];
    out.push({ day: dayNo(date), date, location: extra.location || loc, short, lat, lon,
               arrival: ampm(arr), departure: ampm(dep), type: kind, ...(extra.note ? { note: extra.note } : {}) });
  }
  const next = ROWS[i + 1];
  if (!next) break;
  const gap = Math.round((day(next[0]) - day(date)) / 864e5) - 1;
  if (gap <= 0) continue;
  /* sea days between this row and the next */
  const from = short, to = next[2];
  const path = [[P[from][1], P[from][2]], ...(WP[`${from}>${to}`] || []), [P[to][1], P[to][2]]];
  const t0 = hrs(date, dep || '18:00'), t1 = hrs(next[0], next[3] || '08:00');
  for (let k = 1; k <= gap; k++) {
    const d = addDays(date, k), f = (hrs(d, '12:00') - t0) / (t1 - t0);
    const [la, lo] = along(path, f);
    out.push({ day: dayNo(d), date: d, location: `At Sea — toward ${P[to][0].split(',')[0].replace(/ \(.*\)/, '')}`, short: 'At Sea',
               lat: r2(la), lon: r2(norm(lo)), arrival: null, departure: null, type: 'sea' });
  }
}

/* ---- checks ---- */
for (let i = 1; i < out.length; i++) if ((day(out[i].date) - day(out[i - 1].date)) !== 864e5) throw new Error('gap at ' + out[i].date);
const sea = out.filter(o => o.type === 'sea' && o.short === 'At Sea').length;
console.error(`${out.length} days ${out[0].date} → ${out.at(-1).date}; ${sea} sea days; ports ${out.filter(o => o.type === 'port').length}`);

/* ---- emit in the house style ---- */
const q = s => `'${String(s).replace(/'/g, "\\'")}'`;
const pad = (s, n) => s + ' '.repeat(Math.max(1, n - s.length));
const lines = out.map(o => {
  const parts = [
    pad(`day: ${o.day},`, 10), pad(`date: ${q(o.date)},`, 20), pad(`location: ${q(o.location)},`, 60),
    pad(`short: ${q(o.short)},`, 24), pad(`lat: ${r4(o.lat).toFixed(4)},`, 15), pad(`lon: ${r4(o.lon).toFixed(4)},`, 17),
    pad(`arrival: ${o.arrival ? q(o.arrival) : 'null'},`, 21), pad(`departure: ${o.departure ? q(o.departure) : 'null'},`, 23),
    `type: ${q(o.type)}` + (o.note ? `, note: ${q(o.note)}` : '')
  ];
  return `        { ${parts.join('')} }`;
});
const js = `/* Silver Dawn — Silversea World Cruise 2027 "The Three Oceans", Los Angeles → Copenhagen.
   Day numbers match Silversea's (Day 1 = Jan 8 embarkation; Day 0 = pre-cruise hotel).
   GENERATED by tools/tripweather_world_gen.cjs — edit ROWS/WP there, not here.
   Sea-day positions are interpolated by time along port → waypoint → port routes. */
const TRIP_CONFIG = {
    shipName:  'Silver Dawn',
    subtitle:  'Silversea &middot; World Cruise 2027 &middot; Los Angeles &rarr; Copenhagen',
    dateRange: 'January 7 – June 7, 2027',
    nights:    150,
    itinerary: [
${lines.join(',\n')}
    ]
};
`;
fs.writeFileSync(process.argv[2], js);
console.error('wrote', process.argv[2]);
