# -*- coding: utf-8 -*-
# 分享卡片标题竖条：撤销彩虹竖标，恢复为最初 ACC 橙色竖条。锚点未命中即报错退出、不提交。
import io

p = 'index.html'
s = io.open(p, encoding='utf-8').read()

old = """    const SHARE_RB = ['#0078C8', '#C8143C', '#262626', '#FAE100', '#32B432'];
    const rseg = 14, rstart = 97;
    SHARE_RB.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(M, rstart + i * rseg, 6, rseg); });"""
new = """    ctx.fillStyle = ACC; ctx.fillRect(M, 96, 6, 72);"""

if s.count(old) != 1:
    raise SystemExit('anchor miss: revert share rainbow bar')
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('share bar reverted to orange bytes=' + str(len(s)))
