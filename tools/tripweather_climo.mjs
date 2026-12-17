#!/usr/bin/env node
/* ============================================================
   TRIPWEATHER — BUILD-TIME CLIMATOLOGY
   Usage:  node tools/tripweather_climo.mjs <trip>      (e.g. world)

   Reads   static/apps/tripweather/js/trips/<trip>.js
   Writes  static/apps/tripweather/js/trips/<trip>.climo.js

   For every itinerary day, pulls the same calendar date ±3 days
   from each of the last 10 complete years (Open-Meteo archive /
   ERA5) and reduces it to "typical" stats. The app shows these
   for days beyond the 16-day forecast window, and compares the
   forecast against them once a day comes into range.

   Rerunnable: days whose date + lat/lon are unchanged are reused
   from the existing output, so an itinerary edit only re-fetches
   the days that moved.
   ============================================================ */

import fs   from 'node:fs';
import path from 'node:path';
import vm   from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT      = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TRIPS_DIR = path.join(ROOT, 'static/apps/tripweather/js/trips');

const YEARS       = 10;
const HALF_WINDOW = 3;       // ±3 days → 7 days × 10 years ≈ 70 samples
const WET_INCHES  = 0.04;    // ≈1 mm, the standard "wet day" threshold
const CONCURRENCY = 4;

const trip = process.argv[2];
if (!trip) {
    console.error('usage: node tools/tripweather_climo.mjs <trip>');
    process.exit(1);
}

/* ---- LOAD TRIP + PREVIOUS OUTPUT --------------------------- */
function loadConst(file, name) {
    const ctx = {};
    vm.createContext(ctx);
    vm.runInContext(`${fs.readFileSync(file, 'utf8')}\nthis.${name} = ${name};`, ctx);
    return ctx[name];
}

const tripFile  = path.join(TRIPS_DIR, `${trip}.js`);
const climoFile = path.join(TRIPS_DIR, `${trip}.climo.js`);
const itinerary = loadConst(tripFile, 'TRIP_CONFIG').itinerary;

const lastYear  = new Date().getUTCFullYear() - 1;
const firstYear = lastYear - YEARS + 1;
const yearsTag  = `${firstYear}-${lastYear}`;

const previous = fs.existsSync(climoFile) ? loadConst(climoFile, 'TRIP_CLIMO') : null;
const reusable = previous && previous.years === yearsTag ? previous.days : {};

/* ---- DATE HELPERS ----------------------------------------- */
function shiftYear(dateStr, year) {
    const [, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(year, m - 1, d));   // Feb 29 → Mar 1 in non-leap years
    return dt.toISOString().slice(0, 10);
}

function addDays(dateStr, n) {
    const dt = new Date(dateStr + 'T00:00:00Z');
    dt.setUTCDate(dt.getUTCDate() + n);
    return dt.toISOString().slice(0, 10);
}

/* ---- FETCH ------------------------------------------------ */
async function fetchWindow(lat, lon, centre) {
    const qs = new URLSearchParams({
        latitude:           lat,
        longitude:          lon,
        start_date:         addDays(centre, -HALF_WINDOW),
        end_date:           addDays(centre, HALF_WINDOW),
        daily: [
            'temperature_2m_max',
            'temperature_2m_min',
            'precipitation_sum',
            'wind_speed_10m_max',
            'cloud_cover_mean'
        ].join(','),
        temperature_unit:   'fahrenheit',
        wind_speed_unit:    'mph',
        precipitation_unit: 'inch',
        timezone:           'auto'
    });
    const url = `https://archive-api.open-meteo.com/v1/archive?${qs}`;

    for (let attempt = 1; ; attempt++) {
        const res = await fetch(url);
        if (res.ok) return (await res.json()).daily;
        if (attempt >= 5 || (res.status !== 429 && res.status < 500)) {
            throw new Error(`HTTP ${res.status} for ${lat},${lon} ${centre}`);
        }
        await new Promise(r => setTimeout(r, 2000 * attempt));
    }
}

/* ---- REDUCE ----------------------------------------------- */
function pct(sorted, p) {
    return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

function summarise(values) {
    const v = values.filter(x => x != null).sort((a, b) => a - b);
    const avg = v.reduce((a, b) => a + b, 0) / v.length;
    return { avg: Math.round(avg), p10: Math.round(pct(v, 0.1)), p90: Math.round(pct(v, 0.9)) };
}

async function climoForStop(stop) {
    const samples = { hi: [], lo: [], precip: [], wind: [], cloud: [] };
    for (let y = firstYear; y <= lastYear; y++) {
        const d = await fetchWindow(stop.lat, stop.lon, shiftYear(stop.date, y));
        samples.hi.push(...d.temperature_2m_max);
        samples.lo.push(...d.temperature_2m_min);
        samples.precip.push(...d.precipitation_sum);
        samples.wind.push(...d.wind_speed_10m_max);
        /* Cloud cover, not weather_code or sunshine_duration: ERA5's derived code
           calls thin cloud "overcast" (San Diego in December: 17% fair), and the
           sunshine figure runs ~2x the station normals (Rome Dec: 6.7 h vs ~3.7 h). */
        samples.cloud.push(...d.cloud_cover_mean);
    }
    const n      = samples.hi.filter(x => x != null).length;
    const precip = samples.precip.filter(x => x != null);
    return {
        lat:   stop.lat,
        lon:   stop.lon,
        n,
        hi:    summarise(samples.hi),
        lo:    summarise(samples.lo),
        wind:  summarise(samples.wind).avg,
        wet:   Math.round(100 * precip.filter(p => p >= WET_INCHES).length / precip.length),
        cloud: summarise(samples.cloud).avg
    };
}

/* ---- MAIN ------------------------------------------------- */
const days    = {};
const pending = [];
for (const stop of itinerary) {
    const old = reusable[stop.date];
    if (old && old.lat === stop.lat && old.lon === stop.lon) days[stop.date] = old;
    else pending.push(stop);
}

console.log(`${trip}: ${itinerary.length} days, ${pending.length} to fetch, years ${yearsTag}`);

let done = 0;
async function worker() {
    while (pending.length) {
        const stop = pending.shift();
        days[stop.date] = await climoForStop(stop);
        done++;
        process.stdout.write(`\r  fetched ${done} (${stop.date} ${stop.short})        `);
    }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
if (done) process.stdout.write('\n');

const ordered = Object.fromEntries(itinerary.map(s => [s.date, days[s.date]]));
const out =
    `/* GENERATED by tools/tripweather_climo.mjs — do not edit by hand.\n` +
    `   ${trip}: typical weather from ${yearsTag}, ±${HALF_WINDOW} days around each date. */\n` +
    `const TRIP_CLIMO = ${JSON.stringify({ years: yearsTag, days: ordered })};\n`;
fs.writeFileSync(climoFile, out);
console.log(`wrote ${path.relative(ROOT, climoFile)} (${(out.length / 1024).toFixed(1)} KB)`);
