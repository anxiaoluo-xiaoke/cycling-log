// 从 Intervals.icu 拉取骑行活动，写回 index.html 里的内嵌数据
// 只取骑行类活动，不拉取健康、医疗、体重、心率变异性等数据
import fs from 'node:fs';

const KEY = process.env.INTERVALS_API_KEY;
const ATHLETE_ENV = process.env.INTERVALS_ATHLETE_ID || '0';
const TYPES = new Set(['Ride', 'VirtualRide', 'EBikeRide', 'GravelRide', 'MountainBikeRide']);
const FILE = 'index.html';

if (!KEY) {
  console.error('缺少 INTERVALS_API_KEY，请先在仓库 Settings -> Secrets and variables -> Actions 里添加');
  process.exit(1);
}

const auth = 'Basic ' + Buffer.from('API_KEY:' + KEY).toString('base64');
const BASE = 'https://intervals.icu/api/v1';

async function get(path) {
  const r = await fetch(BASE + path, { headers: { Authorization: auth, Accept: 'application/json' } });
  if (!r.ok) throw new Error(path + ' -> ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
}

const html = fs.readFileSync(FILE, 'utf8');
const m = html.match(/<script type="application\/json" id="log-data">([\s\S]*?)<\/script>/);
if (!m) {
  console.error('index.html 里找不到 log-data 数据块');
  process.exit(1);
}

let old = { activities: [] };
try { old = JSON.parse(m[1] || '{"activities":[]}'); } catch {}
const years = [...new Set((old.activities || []).map(a => String(a.date).slice(0, 4)))].sort();
const oldestYear = years[0] || String(new Date().getFullYear());

let athleteId = ATHLETE_ENV;
if (athleteId === '0' || !athleteId) {
  const me = await get('/athlete/0');
  athleteId = me.athlete_id || me.id;
}
if (!athleteId) {
  console.error('拿不到 athlete id，请设置 INTERVALS_ATHLETE_ID');
  process.exit(1);
}

const newest = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const list = await get('/athlete/' + athleteId + '/activities?oldest=' + oldestYear + '-01-01&newest=' + newest);

const activities = (Array.isArray(list) ? list : [])
  .filter(a => TYPES.has(a.type))
  .map(a => {
    const t = a.start_date_local || a.start_date || '';
    return {
      date: t.slice(0, 10),
      startTime: t.length >= 19 ? t.slice(11, 19) : '',
      sport: a.type,
      name: a.name || '',
      distanceKm: Math.round(((a.distance || 0) / 1000) * 100) / 100,
      durationSec: Math.round(a.moving_time || 0),
      elevationGain: a.total_elevation_gain ?? null,
      load: a.icu_training_load ?? null,
      avgPower: a.icu_average_watts ?? null,
      url: a.strava_id ? 'https://www.strava.com/activities/' + a.strava_id : ''
    };
  })
  .filter(a => a.date && (a.distanceKm > 0 || a.durationSec > 0))
  .sort((x, y) => (y.date + y.startTime).localeCompare(x.date + x.startTime));

const payload = {
  updated: new Date().toISOString(),
  source: 'intervals.icu',
  count: activities.length,
  activities
};

const json = JSON.stringify(payload).replace(/</g, '\\u003c');
const block = '<script type="application/json" id="log-data">' + json + '<\/script>';
const out = html.replace(m[0], () => block);

if (out === html) {
  console.log('页面没有变化');
} else {
  fs.writeFileSync(FILE, out, 'utf8');
  console.log('已写入 ' + activities.length + ' 条骑行记录，最早 ' + (activities[activities.length - 1]?.date || '-') + '，最新 ' + (activities[0]?.date || '-'));
}
