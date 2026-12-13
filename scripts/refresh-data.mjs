// 从 Strava API 拉取骑行活动，写回 index.html 里的内嵌数据
// 注意：Strava API 目前只向订阅会员开放；免费账号请用 scripts/from-strava-csv.mjs
// 只取骑行类活动，不碰体重、心率区间、健康状况等任何非骑行数据
import fs from 'node:fs';

const CLIENT_ID = process.env.STRAVA_CLIENT_ID;
const CLIENT_SECRET = process.env.STRAVA_CLIENT_SECRET;
const REFRESH_TOKEN = process.env.STRAVA_REFRESH_TOKEN;
const TYPES = new Set(['Ride', 'VirtualRide', 'EBikeRide', 'GravelRide', 'MountainBikeRide']);
const FILE = 'index.html';

if (!CLIENT_ID || !CLIENT_SECRET || !REFRESH_TOKEN) {
  console.log('未配置 STRAVA_CLIENT_ID / STRAVA_CLIENT_SECRET / STRAVA_REFRESH_TOKEN，跳过本次同步。');
  console.log('（Strava API 需要订阅会员；免费账号用 scripts/from-strava-csv.mjs 走官方导出）');
  process.exit(0);
}

async function accessToken() {
  const body = new URLSearchParams({
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    refresh_token: REFRESH_TOKEN,
    grant_type: 'refresh_token'
  });
  const r = await fetch('https://www.strava.com/oauth/token', { method: 'POST', body });
  if (!r.ok) throw new Error('换 token 失败 ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const j = await r.json();
  if (!j.access_token) throw new Error('没有拿到 access_token');
  return j.access_token;
}

async function pagedActivities(token, after) {
  const all = [];
  for (let page = 1; page <= 30; page++) {
    const url = 'https://www.strava.com/api/v3/athlete/activities?after=' + after + '&per_page=200&page=' + page;
    const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token } });
    if (!r.ok) throw new Error('拉活动失败 ' + r.status + ' ' + (await r.text()).slice(0, 200));
    const list = await r.json();
    if (!Array.isArray(list) || list.length === 0) break;
    all.push(...list);
    if (list.length < 200) break;
  }
  return all;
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
const oldestYear = Number(years[0] || new Date().getFullYear());
const after = Math.floor(new Date(oldestYear + '-01-01T00:00:00Z').getTime() / 1000);

const token = await accessToken();
const list = await pagedActivities(token, after);

const activities = list
  .filter(a => TYPES.has(a.type))
  .map(a => {
    const t = String(a.start_date_local || a.start_date || '').replace(/Z$/, '');
    return {
      date: t.slice(0, 10),
      startTime: t.length >= 19 ? t.slice(11, 19) : '',
      sport: a.type,
      name: a.name || '',
      distanceKm: Math.round(((a.distance || 0) / 1000) * 100) / 100,
      durationSec: Math.round(a.moving_time || 0),
      elevationGain: a.total_elevation_gain ?? null,
      load: a.suffer_score ?? null,
      avgPower: a.average_watts ?? null,
      url: a.id ? 'https://www.strava.com/activities/' + a.id : ''
    };
  })
  .filter(a => a.date && (a.distanceKm > 0 || a.durationSec > 0))
  .sort((x, y) => (y.date + y.startTime).localeCompare(x.date + x.startTime));

const payload = {
  updated: new Date().toISOString(),
  source: 'strava',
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
