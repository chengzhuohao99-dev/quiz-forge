# -*- coding: utf-8 -*-
"""CI 自检：解析构建产物，断言结构与关键能力存在（不依赖浏览器）"""
import io, json, os, re, sys

def check(path, expect_min_questions=3):
    html = io.open(path, encoding='utf-8').read()
    m = re.search(r'<script id="qbank" type="application/json">([\s\S]*?)</script>', html)
    assert m, '缺少题库 JSON'
    data = json.loads(m.group(1))
    total = data['meta']['total']
    assert total >= expect_min_questions, '题数异常: %s' % total
    bad = 0
    for g in data['groups']:
        for q in g['questions']:
            if len(q.get('opts') or []) < 2 or not q.get('ans'):
                bad += 1
    assert bad == 0, '有 %d 题缺选项或缺答案' % bad

    # 关键能力字符串（防止有人改坏主逻辑）
    for token, name in [
        ('renderHistory', '练习回顾'),
        ('recordSession', '历史记录写入'),
        ('endAt', '题目区间'),
        ('qstrip', '回看题号条'),
        ('.gcell.wrong', '错题红色标识'),
        ('correctDisp', '选项乱序判分'),
        ('dqkt-v3', '本地存储键'),
    ]:
        assert token in html, '缺少能力: %s (%s)' % (name, token)

    print('OK  %-28s 题目 %d / 作业 %d / 章节 %d' % (
        os.path.basename(path), total, data['meta']['sessions'], data['meta']['chapters']))

if __name__ == '__main__':
    targets = sys.argv[1:] or ['build/index.html']
    for t in targets:
        check(t)
    print('全部通过')
