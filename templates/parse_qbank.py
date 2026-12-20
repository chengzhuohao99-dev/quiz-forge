# -*- coding: utf-8 -*-
"""把题库（docx / pdf）解析成 qbank.json

用法：
  python parse_qbank.py 题库.docx qbank.json
  python parse_qbank.py 题库.pdf  qbank.json --merge

题目格式（题库导出常见格式）：
  1.(3.4分) 多选题  题干 A  选项1  B  选项2  C  选项3  D  选项4  参考答案： A B C
  8.(1分) 判断题  ×××（ ） A) 正确 B) 错误 参考答案： B
非题目行视为「章节/作业」标题（例如：绪论（第一次作业）、电气主接线）。
"""
import io, json, os, re, sys

QRE = re.compile(r'^\s*(\d+)[.、．]\((\d+(?:\.\d+)?)\s*分\)\s*(单选题|多选题|判断题|单选|多选|判断)\s*(.*)$', re.S)
ANS_RE = re.compile(r'参考答案[：:]\s*([A-H][A-H\s\u00a0\u2003]*)\s*$', re.S)
TYPES = {'单选': '单选题', '多选': '多选题', '判断': '判断题',
         '单选题': '单选题', '多选题': '多选题', '判断题': '判断题'}


def read_lines(path):
    low = path.lower()
    if low.endswith('.docx'):
        from docx import Document
        return [p.text for p in Document(path).paragraphs]
    if low.endswith('.pdf'):
        from pypdf import PdfReader
        out = []
        for page in PdfReader(path).pages:
            txt = page.extract_text() or ''
            out.extend(txt.split('\n'))
        return out
    return io.open(path, encoding='utf-8').read().split('\n')


def clean(s):
    s = s.replace('\u00a0', ' ').replace('\u2003', ' ').replace('\u3000', ' ')
    return re.sub(r'[ \t]+', ' ', s).strip()


def split_options(qtype, body):
    """返回 (题干, [{'k','t'}...])"""
    stem, opts = '', []
    if qtype == '判断题':
        marks = [(m.start(), m.end(), m.group(1)) for m in re.finditer(r'([A-B])[)）]\s*', body)]
        if len(marks) < 2:
            return '', []
        stem = body[:marks[0][0]].strip()
        for i, (a, b, letter) in enumerate(marks):
            end = marks[i + 1][0] if i + 1 < len(marks) else len(body)
            opts.append({'k': letter, 't': clean(body[b:end])})
        return stem, opts
    cand = [(m.start(), m.end(), m.group(1)) for m in re.finditer(r'(?<=\s)([A-H])\s', body)]
    expect, seq = 'A', []
    for a, b, letter in cand:
        if letter == expect:
            seq.append((a, b, letter))
            expect = chr(ord(expect) + 1)
    if len(seq) < 2:
        return '', []
    stem = body[:seq[0][0]].strip()
    for i, (a, b, letter) in enumerate(seq):
        end = seq[i + 1][0] if i + 1 < len(seq) else len(body)
        opts.append({'k': letter, 't': clean(body[b:end])})
    return stem, opts


def split_title(title):
    m = re.match(r'^(.*?)[（(](第[一二三四五六七八九十百\d]+次作业)[）)]\s*$', title)
    if m:
        return m.group(1).strip(), m.group(2)
    return title, None


def parse(lines, merge=False):
    groups, cur, buf = [], None, None

    def flush():
        nonlocal buf
        if not buf:
            return
        block = buf
        buf = None
        m = QRE.match(block)
        if not m:
            return
        num, score, raw_type, rest = m.group(1), m.group(2), m.group(3), m.group(4)
        qtype = TYPES.get(raw_type, '单选题')
        am = ANS_RE.search(rest)
        answer = re.sub(r'[\s\u00a0\u2003]', '', am.group(1)) if am else ''
        body = rest[:am.start()] if am else rest
        stem, opts = split_options(qtype, body.strip())
        if not opts or not answer:
            print('  [跳过] 无法解析：', block[:70])
            return
        grp = cur or (groups[-1] if groups else None)
        if grp is None:
            return
        grp['questions'].append({
            'id': '%s-%s' % (grp['order'], num),
            'no': int(num), 'type': qtype, 'score': float(score),
            'stem': clean(stem), 'opts': opts, 'ans': answer,
        })

    for raw in lines:
        s = raw.strip()
        if not s:
            continue
        m = QRE.match(s)
        if m:
            flush()
            buf = s
            continue
        if merge and buf is not None:
            # PDF 断行：续接到当前题
            buf += ' ' + s
            continue
        # 标题行
        flush()
        cur = {'title': clean(s), 'order': len(groups) + 1, 'questions': []}
        groups.append(cur)

    flush()
    # 章节归并
    chapters = []
    for g in groups:
        ch, hw = split_title(g['title'])
        g['chapter'], g['hw'] = ch, hw
        if ch not in chapters:
            chapters.append(ch)
    for g in groups:
        g['chapterIndex'] = chapters.index(g['chapter']) + 1
        g['count'] = len(g['questions'])
    return {
        'meta': {'source': os.path.basename(globals().get('SRC_PATH', '题库')),
                 'total': sum(g['count'] for g in groups),
                 'chapters': len(chapters), 'sessions': len(groups)},
        'chapters': chapters,
        'groups': [{'id': g['order'], 'title': g['title'], 'chapter': g['chapter'],
                    'chapterIndex': g['chapterIndex'], 'hw': g.get('hw'),
                    'count': g['count'], 'questions': g['questions']} for g in groups],
    }


if __name__ == '__main__':
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    SRC_PATH = sys.argv[1]
    OUT_PATH = sys.argv[2]
    merge = '--merge' in sys.argv or SRC_PATH.lower().endswith('.pdf')
    data = parse(read_lines(SRC_PATH), merge=merge)
    if not data['groups']:
        print('未解析到任何题目，检查题库格式')
        sys.exit(2)
    io.open(OUT_PATH, 'w', encoding='utf-8').write(
        json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    print('作业 %d · 章节 %d · 题目 %d → %s (%d bytes)' % (
        data['meta']['sessions'], data['meta']['chapters'], data['meta']['total'],
        OUT_PATH, os.path.getsize(OUT_PATH)))
    for g in data['groups']:
        print('  第%d次 | %s | %s | %d题' % (g['id'], g['chapter'], g['title'], g['count']))