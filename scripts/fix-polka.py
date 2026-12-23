# -*- coding: utf-8 -*-
# KOM 圆点衫：8 个手工散点 → 满铺交错网格等大红点 + 衫形裁剪。锚点未命中即报错退出、不提交。
import io

p = 'index.html'
s = io.open(p, encoding='utf-8').read()

old = """    } else if (kind === 'polka') {
      const dots = [[16, 15], [28, 13], [22, 23], [30, 27], [15, 29], [25, 33], [19, 19], [27, 35]];
      inner = '<path d="' + SHIRT_PATH + '" fill="#ffffff"/>' +
        dots.map(d => '<circle cx="' + d[0] + '" cy="' + d[1] + '" r="2.6" fill="#E30613"/>').join('');"""

new = """    } else if (kind === 'polka') {
      const rows = [11.0, 17.3, 23.6, 29.9, 36.2];
      const dots = [];
      rows.forEach((y, ri) => {
        const off = ri % 2 === 0 ? 0 : 3.3;
        for (let x = 10.8 + off; x <= 37.5; x += 6.6) dots.push([x, y]);
      });
      inner = '<path d="' + SHIRT_PATH + '" fill="#ffffff"/>' +
        '<clipPath id="pk-shirt-clip"><path d="' + SHIRT_PATH + '"/></clipPath>' +
        '<g clip-path="url(#pk-shirt-clip)">' +
        dots.map(d => '<circle cx="' + d[0].toFixed(1) + '" cy="' + d[1].toFixed(1) + '" r="2.2" fill="#E30613"/>').join('') +
        '</g>';"""

if s.count(old) != 1:
    raise SystemExit('anchor miss: polka block')
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('polka fixed bytes=' + str(len(s)))
