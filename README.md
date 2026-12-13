# 骑行运动日志

小可的骑行运动日志，单页静态站，发布在 GitHub Pages。

- 地址：https://anxiaoluo-xiaoke.github.io/cycling-log/
- 数据源：**Strava**（只拉骑行类活动，不碰体重、心率区间、健康状况等任何非骑行数据）
- 页面：单文件 `index.html`，数据内嵌在 `log-data` 脚本块里，无后端、无外部依赖、不走任何第三方 CDN

## 目录

```
index.html                          页面本体（数据内嵌）
scripts/refresh-data.mjs            从 Strava 拉骑行数据并重写页面
scripts/get-refresh-token.mjs       一次性工具：授权码换 refresh_token
.github/workflows/pages.yml         部署到 Pages
.github/workflows/refresh-data.yml  定时刷新骑行数据
```

## 接上 Strava（一次配置）

1. 打开 https://www.strava.com/settings/api ，创建一个应用（Website 随便填 `http://localhost`，Authorization Callback Domain 填 `localhost`），拿到 **Client ID** 和 **Client Secret**。
2. 浏览器打开（把两个值换成自己的）：
   ```
   https://www.strava.com/oauth/authorize?client_id=你的ClientID&response_type=code&redirect_uri=http://localhost&approval_prompt=force&scope=activity:read_all
   ```
   点授权后，地址栏会变成 `http://localhost/?state=&code=一长串&scope=...`，把 `code=` 后面那段拷下来（很快会过期，拿到就尽快用）。
3. 本机跑一次（需要 Node）：
   ```
   node scripts/get-refresh-token.mjs 你的ClientID 你的ClientSecret 粘贴的code
   ```
   输出里的 `refresh_token` 就是要的。
4. 仓库 Settings → Secrets and variables → Actions → New repository secret，添加三个：
   - `STRAVA_CLIENT_ID`
   - `STRAVA_CLIENT_SECRET`
   - `STRAVA_REFRESH_TOKEN`
5. 到 Actions 里手动跑一次 `refresh-data`，页面就会全量换成 Strava 数据。之后每天 UTC 02/08/14/20 点自动更新。

脚本只保留 `Ride` / `VirtualRide` / `EBikeRide` / `GravelRide` / `MountainBikeRide` 五类活动，其它类型直接丢弃。

## 字段映射

| 页面字段 | Strava 字段 |
| --- | --- |
| 距离 | `distance` |
| 时长 | `moving_time` |
| 均速 | 距离 ÷ 时长（平均移动速度） |
| 爬升 | `total_elevation_gain` |
| 负荷 | `suffer_score`（Strava 相对努力，需心率数据，没有则留空） |
| 活动链接 | `https://www.strava.com/activities/{id}` |

## 费用

公开仓库的 GitHub Pages 免费，不限月数；软限额是仓库 1 GB、月流量 100 GB（个人日志远用不到）。Actions 在公开仓库不禁分钟数，Strava API 限额是每 15 分钟 100 次、每天 1000 次，每天四次同步完全够。

## 改样式

颜色变量在 `index.html` 顶部 `:root`：

```css
--bg:#131313;       页面底色
--panel:#1c1c1c;    卡片、表格底色
--line:#353535;     分割线
--accent:#fc4c02;   强调色（橙）
```

改完 push 到 `main`，Pages 自动重新发布。
