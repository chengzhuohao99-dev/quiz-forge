# -*- coding: utf-8 -*-
"""把 qbank.json + template.html + app.js 合成单文件刷题网页

用法：
  python build.py --qbank qbank.json --out 刷题.html
  python build.py --src 题库.docx --out 刷题.html      # 一步到位（内部调 parse_qbank）

产出：
  目标 html（双击即用，无外部依赖）+ 同目录 index.html（手机用）+ shuati.html（微信传手机用）
"""
import io, os, shutil, subprocess, sys, json

HERE = os.path.dirname(os.path.abspath(__file__))


def arg(name, default=None):
    if name in sys.argv:
        i = sys.argv.index(name)
        if i + 1 < len(sys.argv):
            return sys.argv[i + 1]
    return default


def main():
    qbank = arg('--qbank')
    src = arg('--src')
    out = arg('--out', '刷题.html')
    title = arg('--title')          # 可选：题库名，替换页面标题与 logo 文字
    if not qbank and src:
        qbank = os.path.join(os.path.dirname(os.path.abspath(out)),
                             os.path.basename(src).rsplit('.', 1)[0] + '.qbank.json')
        subprocess.check_call([sys.executable, os.path.join(HERE, 'parse_qbank.py'), src, qbank])
    if not qbank:
        print(__doc__)
        sys.exit(1)

    data = io.open(qbank, encoding='utf-8').read()
    payload = data.replace('</', '<\\/')          # 防止 JSON 里出现 </script>
    tpl = io.open(os.path.join(HERE, 'template.html'), encoding='utf-8').read()
    js = io.open(os.path.join(HERE, 'app.js'), encoding='utf-8').read()

    if title:
        short = title[:2]
        js = js.replace('电气设备题库', title)
        tpl = tpl.replace('电气设备题库', title).replace('>电气</div>', '>%s</div>' % short)

    html = tpl.replace('__DATA__', payload).replace('__JS__', js)
    outdir_pre = os.path.dirname(os.path.abspath(out))
    if outdir_pre and not os.path.isdir(outdir_pre):
        os.makedirs(outdir_pre, exist_ok=True)      # CI 里 build/ 可能不存在
    io.open(out, 'w', encoding='utf-8').write(html)

    d = json.loads(data)
    outdir = os.path.dirname(os.path.abspath(out))
    idx = os.path.join(outdir, 'index.html')
    sht = os.path.join(outdir, 'shuati.html')
    if os.path.abspath(out) != os.path.abspath(idx):
        shutil.copy2(out, idx)
    if os.path.abspath(out) != os.path.abspath(sht):
        shutil.copy2(out, sht)
    print('生成 %s（%.0f KB）· %d 题 / %d 次作业 / %d 章节' % (
        out, os.path.getsize(out) / 1024.0, d['meta']['total'], d['meta']['sessions'], d['meta']['chapters']))
    print('已同步 index.html、shuati.html 到同目录')


if __name__ == '__main__':
    main()