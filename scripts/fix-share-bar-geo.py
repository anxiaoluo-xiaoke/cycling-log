# -*- coding: utf-8 -*-
# 分享卡片彩虹竖条几何等分：非整数段高 14.4 + 段高 +1 重叠 → 整数段高 14、居中起点 97、不重叠。锚点未命中即报错退出、不提交。
import io

p = 'index.html'
s = io.open(p, encoding='utf-8').read()

old = """    const SHARE_RB = ['#0078C8', '#C8143C', '#262626', '#FAE100', '#32B432'];
    const rseg = 72 / 5;
    SHARE_RB.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(M, 96 + i * rseg, 6, rseg + 1); });"""
new = """    const SHARE_RB = ['#0078C8', '#C8143C', '#262626', '#FAE100', '#32B432'];
    const rseg = 14, rstart = 97;
    SHARE_RB.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(M, rstart + i * rseg, 6, rseg); });"""

if s.count(old) != 1:
    raise SystemExit('anchor miss: share rainbow bar old geo')
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('share bar geo fixed bytes=' + str(len(s)))
