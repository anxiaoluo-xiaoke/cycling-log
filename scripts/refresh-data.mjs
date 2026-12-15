// 从 Intervals.icu 拉骑行数据，写回 index.html 里的内嵌数据
//
// 边界（重要）：
//   调用两个接口：GET /api/v1/athlete/{id}/activities 与 GET /api/v1/activity/{id}/map（只为新骑行补轨迹）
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
const rawList = Array.isArray(list) ? list : [];

const activities = rawList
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
let out = html.replace(m[0], () => block);

// ---------- 分享卡片地图：给这次新出现的户外骑行补上 GPS 轨迹 ----------
// 轨迹存的是 geo 空间坐标（x = ax*lon+bx, y = ay*merc(lat)+by，与页面版式无关），
// 每条先抽稀到千点以内，正常一条几十到两三百个点，整年也就十几 KB。
const TM = out.match(/<script type="application\/json" id="ride-tracks">([\s\S]*?)<\/script>/);
let tracks = null;
if (TM) { try { tracks = JSON.parse(TM[1] || 'null'); } catch (e) { tracks = null; } }

if (tracks && Array.isArray(tracks.a) && tracks.a.length === 4 && tracks.t && typeof tracks.t === 'object') {
  const ax = tracks.a[0], bx = tracks.a[1], ay = tracks.a[2], by = tracks.a[3];
  const merc = lat => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

  const rdp = (pts, tol) => {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [i0, i1] = stack.pop();
      const [x0, y0] = pts[i0], [x1, y1] = pts[i1];
      const dx = x1 - x0, dy = y1 - y0, dd = Math.hypot(dx, dy) || 1e-9;
      let best = -1, bi = -1;
      for (let i = i0 + 1; i < i1; i++) {
        const [x, y] = pts[i];
        const d = Math.abs(dy * x - dx * y + x1 * y0 - y1 * x0) / dd;
        if (d > best) { best = d; bi = i; }
      }
      if (best > tol) { keep[bi] = 1; stack.push([i0, bi], [bi, i1]); }
    }
    return pts.filter((_, i) => keep[i]);
  };

  // 时间戳键（date|HH:MM:SS）→ intervals activity id，用来取地图
  const idByKey = new Map();
  rawList.forEach(a => {
    const sdt = String(a.start_date_local || a.start_date || '');
    if (!sdt) return;
    idByKey.set(sdt.slice(0, 10) + '|' + sdt.slice(11, 19), a.id);
  });

  const MAX_PER_RUN = 12;         // 单次最多补这么多条，免得工作流跑太久
  let added = 0, noGps = 0;
  for (const a of activities) {
    if (added + noGps >= MAX_PER_RUN) break;
    if (a.sport === 'VirtualRide') continue;       // 骑行台没有真实轨迹
    const k = a.date + '|' + a.startTime;
    if (Object.prototype.hasOwnProperty.call(tracks.t, k)) continue;
    const id = idByKey.get(k);
    if (!id) continue;
    let ll = null;
    try {
      const j = await get('/activity/' + id + '/map');
      ll = j.latlngs || (j.map && j.map.latlngs) || null;
    } catch (e) {
      console.log('轨迹拉取失败 ' + k + ' → ' + e.message);
      continue;
    }
    if (!Array.isArray(ll) || ll.length < 2) {
      tracks.t[k] = [];                             // 记为空，下次不再重复拉
      noGps++;
      continue;
    }
    const step = ll.length > 4000 ? Math.ceil(ll.length / 4000) : 1;
    const pts = [];
    for (let i = 0; i < ll.length; i += step) {
      const lat = ll[i] && ll[i][0], lon = ll[i] && ll[i][1];
      if (typeof lat !== 'number' || typeof lon !== 'number') continue;
      pts.push([ax * lon + bx, ay * merc(lat) + by]);
    }
    let tol = 0.5, simp = rdp(pts, tol);
    while (simp.length > 900 && tol < 64) { tol *= 2; simp = rdp(pts, tol); }
    if (simp.length < 2) {
      tracks.t[k] = [];
      noGps++;
      continue;
    }
    tracks.t[k] = simp.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]);
    added++;
  }

  if (added || noGps) {
    const tjson = JSON.stringify(tracks).replace(/</g, '\\u003c');
    out = out.replace(TM[0], () => '<script type="application/json" id="ride-tracks">' + tjson + '<\/script>');
    console.log('新增轨迹 ' + added + ' 条，无 GPS ' + noGps + ' 条，累计 ' + Object.keys(tracks.t).length + ' 条');
  }
}

if (out === html) {
  console.log('页面没有变化');
} else {
  fs.writeFileSync(FILE, out, 'utf8');
  console.log('已写入 ' + activities.length + ' 条骑行记录，带爬升 ' + activities.filter(a => a.elevationGain != null).length + ' 条，带地名 ' + activities.filter(a => a.place).length + ' 条（心率/功率已剔除）');
}
