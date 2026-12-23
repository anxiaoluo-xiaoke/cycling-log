# -*- coding: utf-8 -*-
# 修复 ins_after 锚点 base64 截断导致的一对 > 错位：
#   bests-list 行尾缺 >；jerseys-list 行尾多一个 >。任一锚点未命中即报错退出、不提交。
import io, os

p = 'index.html'
s = io.open(p, encoding='utf-8').read()

old1 = 'id="bests-list"></div'
new1 = 'id="bests-list"></div>'
if s.count(old1) != 1:
    raise SystemExit('anchor miss: bests-list')
s = s.replace(old1, new1)

old2 = 'id="jerseys-list"></div>>'
new2 = 'id="jerseys-list"></div>'
if s.count(old2) != 1:
    raise SystemExit('anchor miss: jerseys-list')
s = s.replace(old2, new2)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('fixed bytes=' + str(len(s)))
