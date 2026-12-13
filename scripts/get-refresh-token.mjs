// 一次性工具：用授权码换刷新令牌（只在本机跑一次，不需要提交到 Actions）
// 用法：node scripts/get-refresh-token.mjs <client_id> <client_secret> <code>
const [clientId, clientSecret, code] = process.argv.slice(2);

if (!clientId || !clientSecret || !code) {
  console.error('用法：node scripts/get-refresh-token.mjs <client_id> <client_secret> <code>');
  process.exit(1);
}

const body = new URLSearchParams({
  client_id: clientId,
  client_secret: clientSecret,
  code,
  grant_type: 'authorization_code'
});

const r = await fetch('https://www.strava.com/oauth/token', { method: 'POST', body });
const j = await r.json();

if (!r.ok || !j.refresh_token) {
  console.error('交换失败：', JSON.stringify(j).slice(0, 400));
  process.exit(1);
}

console.log('athlete: ' + (j.athlete?.firstname || '') + ' ' + (j.athlete?.lastname || '') + ' (id ' + (j.athlete?.id || '-') + ')');
console.log('refresh_token: ' + j.refresh_token);
console.log('（把 refresh_token 加到仓库 Secrets：STRAVA_REFRESH_TOKEN）');
