# -*- coding: utf-8 -*-
# 分享卡片：标题橙色竖条 → 五段竖排彩虹（蓝/红/深灰/黄/绿）。锚点未命中即报错退出、不提交。
import io

p = 'index.html'
s = io.open(p, encoding='utf-8').read()

old = """    ctx.fillStyle = ACC; ctx.fillRect(M, 96, 6, 72);"""
new = """    const SHARE_RB = ['#0078C8', '#C8143C', '#262626', '#FAE100', '#32B432'];
    const rseg = 72 / 5;
    SHARE_RB.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(M, 96 + i * rseg, 6, rseg + 1); });"""

if s.count(old) != 1:
    raise SystemExit('anchor miss: share title bar')
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('share rainbow bar fixed bytes=' + str(len(s)))
