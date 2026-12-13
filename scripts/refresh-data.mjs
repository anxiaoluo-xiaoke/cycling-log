// 从 Strava 拉取骑行活动，写回 index.html 里的内嵌数据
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
