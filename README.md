# 骑行运动日志

小可的骑行运动日志，单页静态站，发布在 GitHub Pages。

- 地址：https://anxiaoluo-xiaoke.github.io/cycling-log/
- 数据链路：**Strava → Intervals.icu → 本仓库**
- 页面：单文件 `index.html`，数据内嵌在 `log-data` 脚本块里，无后端、无外部依赖

## 数据边界（硬约束）

自动同步只调一个接口：`GET /api/v1/athlete/{id}/activities`。

写入页面的字段只有：日期、开始时间、运动类型、名称、距离、时长、爬升、训练负荷、平均功率、Strava 活动链接。

**不调 `/wellness`，不拉体重、睡眠、HRV、静息心率、身体指标。** 代码里对这个接口的调用为零，不是“拉了不用”。

活动类型只保留：`Ride` / `VirtualRide` / `EBikeRide` / `GravelRide` / `MountainBikeRide`。

## 开通自动同步

1. Intervals.icu → Settings → API，拿 **API Key**（Athlete ID 形如 `i12345`，不填也行，脚本会自动取账号本人）。
2. 仓库 Settings → Secrets and variables → Actions，添加：
   - `INTERVALS_API_KEY`（必填）
   - `INTERVALS_ATHLETE_ID`（可选）
3. 默认每天 UTC 02/08/14/20 点各跑一次；也可以在 Actions 里手动点 `refresh-data` → Run workflow。

没配 Key 时脚本直接跳过，不会把定时任务跑成一片红。

## 其他入口

- `scripts/from-strava-csv.mjs`：用 Strava 官方导出包（`activities.csv`）生成数据，适合断网或不想接 API 的情况。
- `scripts/get-refresh-token.mjs` + Strava API 版本：已弃用，Strava API 现仅向订阅会员开放。

## 费用

公开仓库的 GitHub Pages 免费，不限月数；软限额仓库 1 GB、月流量 100 GB。Actions 在公开仓库不计分钟。整站成本为零，可选支出只有自定义域名。

## 改样式

颜色变量在 `index.html` 顶部 `:root`：

```css
--bg:#131313;--panel:#1c1c1c;--line:#353535;--accent:#fc4c02;
```

改完 push 到 `main`，Pages 自动重新发布。
