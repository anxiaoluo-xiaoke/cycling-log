# 骑行运动日志

小可的骑行运动日志，单页静态站，发布在 GitHub Pages。

- 地址：https://anxiaoluo-xiaoke.github.io/cycling-log/
- 数据：Intervals.icu 导出的骑行活动（不含健康、医疗、体重类数据）
- 页面：单文件 `index.html`，数据内嵌在 `log-data` 脚本块里，无后端、无依赖、无外部 CDN

## 目录

```
index.html                          页面本体（数据内嵌）
scripts/refresh-data.mjs            从 Intervals.icu 拉骑行数据并重写页面
.github/workflows/pages.yml         部署到 Pages
.github/workflows/refresh-data.yml  定时刷新骑行数据
```

## 自动更新数据（可选）

1. 去 Intervals.icu → Settings → API，拿 API Key 和 Athlete ID。
2. 本仓库 Settings → Secrets and variables → Actions → New repository secret，添加：
   - `INTERVALS_API_KEY`：你的 API Key
   - `INTERVALS_ATHLETE_ID`：形如 `i12345` 的 athlete id（留空则自动取账号本人）
3. 默认每天 UTC 02/08/14/20 点各跑一次，也可以在 Actions 里手动点 `refresh-data` → Run workflow。

脚本只保留 `Ride` / `VirtualRide` / `EBikeRide` / `GravelRide` / `MountainBikeRide` 五类活动，其它类型直接丢弃。

## 费用

公开仓库的 GitHub Pages 免费，不限月数；软限额是仓库 1 GB、月流量 100 GB（个人日志远用不到）。Actions 在公开仓库上不计分钟数。所谓“维护”只有两件：域名（可选）和偶尔看一眼 Actions 跑没跑。

## 改样式

颜色变量集中在 `index.html` 顶部 `:root`：

```css
--bg:#131313;       页面底色
--panel:#1c1c1c;    卡片、表格底色
--line:#353535;     分割线
--accent:#fc4c02;   强调色（橙）
```

改完直接 push 到 `main`，Pages 会自动重新发布。
