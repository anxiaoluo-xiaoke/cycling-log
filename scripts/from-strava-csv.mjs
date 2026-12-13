// 把 Strava 官方导出包里的 activities.csv 转成页面数据
// Strava API 只给订阅者用，免费账号走这个路子：设置 -> 下载你的账户 -> 导出包 -> 解压拿 activities.csv
// 用法：node scripts/from-strava-csv.mjs activities.csv index.html
import fs from 'node:fs';

const csvPath = process.argv[2] || 'activities.csv';
const htmlPath = process.argv[3] || 'index.html';
const TYPES = new Set(['Ride', 'VirtualRide', 'EBikeRide', 'GravelRide', 'MountainBikeRide', 'Velomobile', 'Handcycle']);

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

function num(v) {
  if (v == null) return null;
  const n = Number(String(v).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

function parseDate(s) {
  s = String(s || '').trim();
  if (!s) return null;
  let d = new Date(s);
  if (Number.isNaN(d.getTime())) {
    const cleaned = s.replace(/\s+/g, ' ').replace(/(\d{1,2})\/(\d{1,2})\/(\d{4})/, '$3-$1-$2');
    d = new Date(cleaned);
  }
  if (Number.isNaN(d.getTime())) return null;
  const p = n => String(n).padStart(2, '0');
  return {
    date: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()),
    startTime: p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds())
  };
}

const text = fs.readFileSync(csvPath, 'utf8');
const rows = parseCsv(text);
if (rows.length < 2) {
  console.error('CSV 没有数据行');
  process.exit(1);
}

const head = rows[0].map(h => String(h).trim());
const idx = (names) => {
  for (const n of names) {
    const i = head.findIndex(h => h.toLowerCase() === n.toLowerCase());
    if (i >= 0) return i;
  }
  return -1;
};

const C = {
  id: idx(['Activity ID', 'ID']),
  date: idx(['Activity Date', 'Date']),
  name: idx(['Activity Name', 'Name']),
  type: idx(['Activity Type', 'Type']),
  dist: idx(['Distance']),
  moving: idx(['Moving Time']),
  elapsed: idx(['Elapsed Time']),
  elev: idx(['Elevation Gain']),
  effort: idx(['Relative Effort']),
  power: idx(['Average Watts'])
};
if (C.date < 0 || C.type < 0) {
  console.error('认不出 CSV 表头，请确认是 Strava 导出的 activities.csv');
  process.exit(1);
}

const seen = new Set();
const activities = [];
for (let r = 1; r < rows.length; r++) {
  const row = rows[r];
  if (!row || row.length < 2) continue;
  const typeRaw = String(row[C.type] || '').replace(/\s+/g, '');
  if (!TYPES.has(typeRaw)) continue;

  const d = parseDate(row[C.date]);
  if (!d) continue;

  const id = C.id >= 0 ? String(row[C.id] || '') : '';
  const key = id || (d.date + d.startTime + typeRaw);
  if (seen.has(key)) continue;
  seen.add(key);

  let dist = C.dist >= 0 ? num(row[C.dist]) : null;
  if (dist == null) continue;
  // 导出包里 Distance 是公里；若明显是米（大于 1000）就换算
  if (dist > 1000) dist = dist / 1000;

  const moving = C.moving >= 0 ? num(row[C.moving]) : null;
  const elapsed = C.elapsed >= 0 ? num(row[C.elapsed]) : null;
  const duration = moving || elapsed || 0;
  if (!duration) continue;

  activities.push({
    date: d.date,
    startTime: d.startTime,
    sport: typeRaw,
    name: String(row[C.name] || '').trim(),
    distanceKm: Math.round(dist * 100) / 100,
    durationSec: Math.round(duration),
    elevationGain: C.elev >= 0 ? num(row[C.elev]) : null,
    load: C.effort >= 0 ? num(row[C.effort]) : null,
    avgPower: C.power >= 0 ? num(row[C.power]) : null,
    url: id ? 'https://www.strava.com/activities/' + id : ''
  });
}

activities.sort((x, y) => (y.date + y.startTime).localeCompare(x.date + x.startTime));

const payload = {
  updated: new Date().toISOString(),
  source: 'strava-csv',
  count: activities.length,
  activities
};

const html = fs.readFileSync(htmlPath, 'utf8');
const m = html.match(/<script type="application\/json" id="log-data">([\s\S]*?)<\/script>/);
if (!m) {
  console.error(htmlPath + ' 里找不到 log-data 数据块');
  process.exit(1);
}

const json = JSON.stringify(payload).replace(/</g, '\\u003c');
const block = '<script type="application/json" id="log-data">' + json + '<\/script>';
fs.writeFileSync(htmlPath, html.replace(m[0], () => block), 'utf8');

console.log('写入 ' + activities.length + ' 条：' + (activities[activities.length - 1]?.date || '-') + ' 到 ' + (activities[0]?.date || '-'));
