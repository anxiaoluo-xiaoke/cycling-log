# -*- coding: utf-8 -*-
# 赛事主题包装补丁：保留 log-data/geo-data/ride-tracks 三数据块原样，把旧骨架替换为新主题骨架。
# 片段以 base64 存放于同目录 theme-pack/ 分片 JSON；任一锚点未命中则报错退出、不提交。
import io, base64, json, os

p = 'index.html'
s = io.open(p, encoding='utf-8').read()
D = os.path.dirname(os.path.abspath(__file__))

def _b(x):
    return base64.b64decode(x).decode('utf-8')

PARTS = [
    'theme-pack-ops-1.json', 'theme-pack-ops-2.json', 'theme-pack-ops-3.json',
    'theme-pack-ops-4.json', 'theme-pack-ops-5.json',
]

for part in PARTS:
    ops = json.load(io.open(os.path.join(D, 'theme-pack', part), encoding='utf-8'))
    for o in ops:
        if o['mode'] == 'rep':
            old = _b(o['old']); new = _b(o['new'])
            if s.count(old) != 1:
                raise SystemExit('anchor miss: ' + o['label'])
            s = s.replace(old, new)
        elif o['mode'] == 'ins_after':
            a = _b(o['anchor']); new = _b(o['new'])
            if s.count(a) != 1:
                raise SystemExit('anchor miss: ' + o['label'])
            s = s.replace(a, a + '\n' + new)
        elif o['mode'] == 'ins_before':
            a = _b(o['anchor']); new = _b(o['new'])
            if s.count(a) != 1:
                raise SystemExit('anchor miss: ' + o['label'])
            s = s.replace(a, new + '\n\n' + a)
        print('ok ' + o['label'])

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('patched bytes=' + str(len(s)))