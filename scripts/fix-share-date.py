# -*- coding: utf-8 -*-
# 分享卡片副行：去掉开头重复的 YEAR 前缀，只留日期区间。锚点未命中即报错退出、不提交。
import io

p = 'index.html'
s = io.open(p, encoding='utf-8').read()

old = """    ctx.fillText(YEAR + ' · ' + YEAR_START.replace(/-/g, '.') + ' — ' + last.replace(/-/g, '.'), M + 26, 172);"""
new = """    ctx.fillText(YEAR_START.replace(/-/g, '.') + ' — ' + last.replace(/-/g, '.'), M + 26, 172);"""

if s.count(old) != 1:
    raise SystemExit('anchor miss: share date prefix')
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('share date prefix fixed bytes=' + str(len(s)))
