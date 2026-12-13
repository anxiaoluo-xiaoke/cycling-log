# 骑行运动日志

小可的骑行运动日志，单页静态站，发布在 GitHub Pages。

- 地址：https://anxiaoluo-xiaoke.github.io/cycling-log/
- 数据源：**Strava**（只取骑行类活动，不碰体重、心率区间、健康状况等非骑行数据）
- 页面：单文件 `index.html`，数据内嵌在 `log-data` 脚本块里，无后端、无外部依赖

## 数据怎么来（两条路）

### A. 官方导出 + CSV（免费账号走这条）

Strava 的 API 现在**只向订阅会员开放**，免费账户建不了 API 应用。但导出功能对所有账户免费：

1. Strava 网页 → 右上头像 → 设置 → 我的账户 → 向下找“下载或删除你的账户” → 点“请求你的档案”。
2. 过几分钟会发邮件，里面有个下载链接（只有几天有效期），下下来是个 zip。
3. 解压，里面 `activities.csv` 就是全部活动。
4. 本机跑（需要 Node）：
   ```
   node scripts/from-strava-csv.mjs activities.csv index.html
   ```
   脚本只保留 `Ride` / `VirtualRide` / `EBikeRide` / `GravelRide` / `MountainBikeRide`，其它类型直接丢弃。
5. push 到 `main`，Pages 自动重发。

导出包里用到的列：`Activity ID` / `Activity Date` / `Activity Type` / `Distance` / `Moving Time` / `Elevation Gain` / `Relative Effort`。

### B. Strava API（订阅后才能自动）

`scripts/refresh-data.mjs` 已经写好，配好三个 Secrets 就能每天自动跑四次：

- `STRAVA_CLIENT_ID`、`STRAVA_CLIENT_SECRET`、`STRAVA_REFRESH_TOKEN`
- 拿 refresh_token 的一次性工具：`scripts/get-refresh-token.mjs`
- 没配 Secrets 时脚本会直接跳过，不会把定时任务跑成一片红。

## 字段映射

| 页面字段 | Strava 字段 |
| --- | --- |
| 距离 | `Distance` |
| 时长 | `Moving Time` |
| 均速 | 距离 ÷ 时长 |
| 爬升 | `Elevation Gain` |
| 负荷 | `Relative Effort`（需心率；没有时页面自动改显示爬升） |
| 活动链接 | `https://www.strava.com/activities/{Activity ID}` |

## 费用

公开仓库的 GitHub Pages 免费，不限月数；软限额是仓库 1 GB、月流量 100 GB。Actions 在公开仓库不禁分钟数。整站成本为零，可选支出只有自定义域名。

## 改样式

颜色变量在 `index.html` 顶部 `:root`：

```css
--bg:#131313;       页面底色
--panel:#1c1c1c;    卡片、表格底色
--line:#353535;     分割线
--accent:#fc4c02;   强调色（橙）
```

改完 push 到 `main`，Pages 自动重新发布。
