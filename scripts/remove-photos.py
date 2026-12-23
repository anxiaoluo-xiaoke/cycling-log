# -*- coding: utf-8 -*-
# 从 index.html 移除照片墙：导航入口、照片墙 section、灯箱 DOM、photo-data 数据块、
# 相关 CSS、照片墙/灯箱 JS 与事件绑定、renderPhotos 调用、失效 og 封面标签。
# 由 remove-photos 工作流在仓库内执行；任一锚点未命中则报错退出、不提交。
import io, re

p = 'index.html'
s = io.open(p, encoding='utf-8').read()

def cut_one(label, pattern, flags=re.S):
    global s
    m = re.search(pattern, s, flags)
    if not m:
        raise SystemExit('锚点未命中: ' + label)
    s = s[:m.start()] + s[m.end():]
    print('removed: ' + label)

# 1. og:image / twitter:image 失效封面标签
for pat in [r'<meta property="og:image"[^>]*>\n',
            r'<meta property="og:image:width"[^>]*>\n',
            r'<meta property="og:image:height"[^>]*>\n',
            r'<meta name="twitter:image"[^>]*>\n']:
    cut_one('og/twitter image', pat)

# 2. CSS 照片墙块：从照片墙注释到走过的城市注释前
cut_one('css pwall', r'/\* ===== 照片墙 ===== \*/[\s\S]*?(?=/\* ===== 走过的城市 ===== \*/)')

# 3. 导航照片入口
cut_one('nav photos', r'      <a href="#photos">照片</a>\n')

# 4. 照片墙 section（section 内无嵌套 section）
cut_one('pwall section', r'  <section class="pwall" id="photos"[\s\S]*?</section>\n')

# 5. 灯箱 DOM（内部 lb-cap 为自闭合 div，外层再闭合一次）
cut_one('lightbox dom', r'<div class="lb" id="lb"[\s\S]*?</div>\s*</div>\n')

# 6. photo-data 数据块整行
cut_one('photo-data block', r'<script type="application/json" id="photo-data">[\s\S]*?</script>\n')

# 7. JS 照片墙/灯箱函数段（注释行到 closeLightbox 结束）
cut_one('js photo fns', r'  // ---------- 照片墙 ----------[\s\S]*?  function closeLightbox\(\) \{\n    \$\(\'#lb\'\)\.hidden = true;\n    \$\(\'#lb-img\'\)\.removeAttribute\(\'src\'\);\n    document\.body\.style\.overflow = \'\';\n  \}\n\n')

# 8. JS 照片墙交互事件段
cut_one('js photo events', r'  // 照片墙交互\n  const trackEl = \$\(\'#pw-track\'\);[\s\S]*?  \}\n\n')

# 9. renderPhotos() 调用行
cut_one('renderPhotos call', r'    renderPhotos\(\);\n')

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('patched ok, bytes=' + str(len(s)))
