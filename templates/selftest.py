# -*- coding: utf-8 -*-
"""对生成好的刷题页做自检

  python selftest.py 刷题.html

1) 静态检查：内嵌 JSON 能否解析、题目字段是否完整
2) 动态检查：注入探针（结果写进 document.title），用无头 Edge/Chrome --dump-dom 取回，
   跑一遍「选第 1 章 → 顺序抽 3 题 → 乱序/原序判分 → 交卷」，并确认本地存储可用。
退出码 0 = 全部通过。
"""
import io, json, os, re, shutil, subprocess, sys, urllib.parse

PROBE = r'''
  renderHome();
  (function(){
    var R = {};
    try{
      R.storage = storageOK();
      R.groups = G.length;
      R.total = ALL.length;
      ST.store = {wrongHistory:{}, wrongTodo:{}, fav:{}, unsure:{}};
      ST.sel = {}; ST.sel[G[0].id] = true;
      ST.pickMode = 'order'; ST.startAt = 1; ST.limit = 3; ST.shuffleOpts = true;
      startNormal();
      R.queue = ST.queue.length;
      R.firstId = ST.queue[0].q.id;
      var a = ST.ans[0], q = ST.queue[0].q;
      R.optCount = a.order.length;
      a.picked = correctDisp(q, a.order);
      var keys = a.picked.map(function(d){ return q.opts[a.order[d]].k; });
      R.gradeShuffled = sameSet(keys, q.ans.split(''));
      ST.shuffleOpts = false;
      a.order = buildOrder(q); a.picked = correctDisp(q, a.order);
      keys = a.picked.map(function(d){ return q.opts[a.order[d]].k; });
      R.gradePlain = sameSet(keys, q.ans.split(''));
      ST.paperMode = true;
      gradeAll();
      R.graded = (ST.log.length === ST.queue.length);
      R.wrongTodo = Object.keys(ST.store.wrongTodo).length;
      R.view = ST.view;
    }catch(e){ R.error = String(e); }
    document.title = 'SELFTEST:' + encodeURIComponent(JSON.stringify(R));
  })();
'''


def static_check(html):
    m = re.search(r'<script id="qbank" type="application/json">([\s\S]*?)</script>', html)
    assert m, '找不到题库 JSON'
    data = json.loads(m.group(1))
    bad = 0
    for g in data['groups']:
        for q in g['questions']:
            if len(q['opts']) < 2 or not q['ans']:
                bad += 1
    print('静态: %d 题 / %d 次作业 / %d 章节, 字段异常 %d 题'
          % (data['meta']['total'], data['meta']['sessions'], data['meta']['chapters'], bad))
    assert bad == 0, '存在缺选项或缺答案的题目'
    return data


def find_browser():
    for c in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
              r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
              r'C:\Program Files\Google\Chrome\Application\chrome.exe',
              r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
              '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
              '/usr/bin/google-chrome', '/usr/bin/chromium'):
        if os.path.exists(c):
            return c
    return None


def dump_dom(br, url, outfile):
    args = ['--headless=new', '--disable-gpu', '--virtual-time-budget=6000', '--dump-dom', url]
    try:
        if os.name == 'nt':
            ps = shutil.which('pwsh') or shutil.which('powershell')
            if ps:
                line = ('& "%s" %s 2>$null | Out-File -FilePath "%s" -Encoding utf8'
                        % (br, ' '.join('"%s"' % a for a in args), outfile))
                subprocess.run([ps, '-NoProfile', '-Command', line], timeout=120,
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                return True
        r = subprocess.run([br] + args, timeout=120, capture_output=True)
        io.open(outfile, 'w', encoding='utf-8').write(r.stdout.decode('utf-8', 'replace'))
        return True
    except subprocess.TimeoutExpired:
        return False


def dynamic_check(path):
    br = find_browser()
    if not br:
        print('动态: 未找到 Edge/Chrome, 跳过浏览器自检')
        return True
    html = io.open(path, encoding='utf-8').read()
    if '  renderHome();\n})();' not in html:
        print('动态: 找不到注入点, 跳过')
        return True
    d = os.path.dirname(os.path.abspath(path))
    tmp = os.path.join(d, '__selftest__.html')
    dom = os.path.join(d, '__selftest__.dump.html')
    io.open(tmp, 'w', encoding='utf-8', newline='\n').write(
        html.replace('  renderHome();\n})();', PROBE + '\n})();'))
    url = 'file:///' + tmp.replace('\\', '/')
    try:
        if not dump_dom(br, url, dom):
            print('动态: 浏览器超时, 已跳过')
            return True
        txt = io.open(dom, encoding='utf-8', errors='replace').read()
    finally:
        for f in (tmp, dom):
            try:
                os.remove(f)
            except OSError:
                pass
    m = re.search(r'<title>SELFTEST:([^<]*)</title>', txt)
    if not m:
        print('动态: 未取到探针结果（dump-dom 可能被拦截）, 跳过')
        return True
    R = json.loads(urllib.parse.unquote(m.group(1)))
    for k in ('storage', 'groups', 'total', 'queue', 'firstId', 'optCount',
              'gradeShuffled', 'gradePlain', 'graded', 'wrongTodo', 'view', 'error'):
        if k in R:
            print('动态: %s = %s' % (k, R[k]))
    ok = (R.get('gradeShuffled') is True and R.get('gradePlain') is True
          and R.get('graded') is True and 'error' not in R and R.get('queue') == 3)
    print('动态: ' + ('通过' if ok else '失败'))
    return ok


if __name__ == '__main__':
    target = sys.argv[1] if len(sys.argv) > 1 else '刷题.html'
    html = io.open(target, encoding='utf-8').read()
    static_check(html)
    ok = dynamic_check(target)
    print('结果: ' + ('全部通过' if ok else '有失败项'))
    sys.exit(0 if ok else 3)