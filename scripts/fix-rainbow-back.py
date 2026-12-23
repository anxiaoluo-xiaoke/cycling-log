# -*- coding: utf-8 -*-
# 彩虹衫：C 等高白缝精修 → 回滚 B 满铺紧贴无缝（成就墙 JS 分支 + hero 小标 SVG 两处）。锚点未命中即报错退出、不提交。
import io

p = 'index.html'
s = io.open(p, encoding='utf-8').read()

old1 = """cols.map((c, i) => '<rect x="0" y="' + (6.0 + i * 6.7).toFixed(1) + '" width="48" height="6.0" fill="' + c + '"/>').join('')"""
new1 = """cols.map((c, i) => '<rect x="0" y="' + (7 + i * 7) + '" width="48" height="7" fill="' + c + '"/>').join('')"""

old2 = """<rect x="0" y="6.0" width="48" height="6.0" fill="#0078C8"/><rect x="0" y="12.7" width="48" height="6.0" fill="#C8143C"/><rect x="0" y="19.4" width="48" height="6.0" fill="#000000"/><rect x="0" y="26.1" width="48" height="6.0" fill="#FAE100"/><rect x="0" y="32.8" width="48" height="6.0" fill="#32B432"""
new2 = """<rect x="0" y="7" width="48" height="7" fill="#0078C8"/><rect x="0" y="14" width="48" height="7" fill="#C8143C"/><rect x="0" y="21" width="48" height="7" fill="#000000"/><rect x="0" y="28" width="48" height="7" fill="#FAE100"/><rect x="0" y="35" width="48" height="7" fill="#32B432"""

if s.count(old1) != 1:
    raise SystemExit('anchor miss: rainbow js block')
s = s.replace(old1, new1)
if s.count(old2) != 1:
    raise SystemExit('anchor miss: hero svg block')
s = s.replace(old2, new2)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('rainbow reverted to B bytes=' + str(len(s)))
