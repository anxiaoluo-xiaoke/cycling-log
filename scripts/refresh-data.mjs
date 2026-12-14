// 从 Intervals.icu 拉骑行数据，写回 index.html 里的内嵌数据
//
// 边界（重要）：
//   只调用一个接口：GET /api/v1/athlete/{id}/activities
//   不调用 /wellness（体重、睡眠、HRV、静息心率等）、不调 /health、不调设备或体测接口
//   写入页面的字段只有：日期、开始时间、运动类型、名称、地名、距离、时长、爬升、Strava 链接
//   心率与功率（含平均功率、NP、FTP、训练负荷）一律不写入页面，见下方 PRIVATE_FIELDS
//   活动类型只保留骑行类
import fs from 'node:fs';

const KEY = process.env.INTERVALS_API_KEY;
const ATHLETE_ENV = (process.env.INTERVALS_ATHLETE_ID || '').trim();
const TYPES = new Set(['Ride', 'VirtualRide', 'EBikeRide', 'GravelRide', 'MountainBikeRide']);
const FILE = 'index.html';
const BASE = 'https://intervals.icu/api/v1';

// 隐私字段：心率、功率相关一律不写入公开页面
const PRIVATE_FIELDS = ['avgPower', 'avgWatts', 'np', 'ftp', 'watts', 'power', 'load',
  'avgHr', 'maxHr', 'hr', 'averageHeartrate', 'maxHeartrate', 'heartrate'];

if (!KEY) {
  console.log('未配置 INTERVALS_API_KEY，跳过本次同步。');
  process.exit(0);
}

const auth = 'Basic ' + Buffer.from('API_KEY:' + KEY).toString('base64');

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

// Intervals 的 activity 不带 strava_id，用旧数据里的日期+开始时间把 Strava 链接和地名继承下来
const oldUrls = new Map();
const oldPlaces = new Map();
for (const a of old.activities || []) {
  const k = a.date + ' ' + (a.startTime || '');
  if (a.url) {
    oldUrls.set(k, a.url);
    if (!oldUrls.has(a.date)) oldUrls.set(a.date, a.url);
  }
  if (a.place) oldPlaces.set(k, a.place);
}

const years = [...new Set((old.activities || []).map(a => String(a.date).slice(0, 4)))].sort();
const oldestYear = Number(years[0] || new Date().getFullYear());

let athleteId = ATHLETE_ENV;
if (!athleteId) {
  const me = await get('/athlete/0');
  athleteId = me.id || me.athlete_id;
}
if (!athleteId) {
  console.error('拿不到 athlete id，请在 Secrets 里填 INTERVALS_ATHLETE_ID（形如 i12345）');
  process.exit(1);
}

const pd = n => String(n).padStart(2, '0');
const now = new Date();
const newest = now.getFullYear() + '-' + pd(now.getMonth() + 1) + '-' + pd(now.getDate());
const list = await get('/athlete/' + athleteId + '/activities?oldest=' + oldestYear + '-01-01&newest=' + newest);

const activities = (Array.isArray(list) ? list : [])
  .filter(a => TYPES.has(a.type))
  .map(a => {
    const t = String(a.start_date_local || a.start_date || '');
    const date = t.slice(0, 10);
    const startTime = t.length >= 19 ? t.slice(11, 19) : '';
    const stravaId = a.strava_id || null;
    const k = date + ' ' + startTime;
    return {
      date,
      startTime,
      sport: a.type,
      name: a.name || '',
      place: oldPlaces.get(k) || '',
      distanceKm: Math.round(((a.distance || 0) / 1000) * 100) / 100,
      durationSec: Math.round(a.moving_time || 0),
      elevationGain: a.total_elevation_gain != null ? Math.round(a.total_elevation_gain) : null,
      url: stravaId ? 'https://www.strava.com/activities/' + stravaId : (oldUrls.get(k) || oldUrls.get(date) || '')
    };
  })
  .filter(a => a.date && (a.distanceKm > 0 || a.durationSec > 0))
  .sort((x, y) => (y.date + y.startTime).localeCompare(x.date + x.startTime))
  .map(a => {
    // 兜底：即使上游或后续改动带回了私有字段，也不让它们进页面
    PRIVATE_FIELDS.forEach(k => { if (k in a) delete a[k]; });
    return a;
  });

const payload = {
  updated: new Date().toISOString(),
  source: 'intervals-api',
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
  console.log('已写入 ' + activities.length + ' 条骑行记录，带爬升 ' + activities.filter(a => a.elevationGain != null).length + ' 条，带地名 ' + activities.filter(a => a.place).length + ' 条（心率/功率已剔除）');
}
