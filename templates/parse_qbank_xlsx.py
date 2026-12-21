# -*- coding: utf-8 -*-
"""Excel 题库（.xlsx；扩展名写成 .xls 的老格式也能读）→ qbank.json

用法：
  python parse_qbank_xlsx.py 设备.xls qbank.json
  python parse_qbank_xlsx.py 设备.xls qbank.json --group 知识点 --unit 个知识点
  python parse_qbank_xlsx.py 设备.xls qbank.json --sheet 0 --score 分值

表头按别名自动识别（列顺序随便换）：
  序号: 序号/编号/题号
  题干: 题干/题目/试题/问题/内容
  题型: 题型/类型
  答案: 答案/参考答案/正确答案
  分组: 知识点/章节/分类/模块（默认按它切章；找不到就全塞一组）
  解析: 解析/说明/备注（可无）
  分值: 分值/分数（可无，缺省单选 1 / 多选 2 / 判断 1）
  选项: 选项A..选项H / A..H / A选项 …

产出 qbank.json 结构见 SKILL.md 第 3 节；group 额外带 label（显示名）与 hw（空）。
"""
import io, json, os, re, sys

try:
    from openpyxl import load_workbook
except ImportError:
    sys.exit('需要 openpyxl：pip install openpyxl')

ALIAS = {
    'no': ['序号', '编号', '题号', 'id'],
    'stem': ['题干', '题目', '试题', '问题', '内容'],
    'type': ['题型', '类型'],
    'ans': ['答案', '参考答案', '正确答案'],
    'group': ['知识点', '章节', '分类', '模块', '章'],
    'why': ['解析', '说明', '备注'],
    'score': ['分值', '分数', 'score'],
}
OPT_KEYS = list('ABCDEFGH')


def arg(name, default=None):
    if name in sys.argv:
        i = sys.argv.index(name)
        if i + 1 < len(sys.argv):
            return sys.argv[i + 1]
    return default


def norm(s):
    return re.sub(r'\s+', '', str(s or '')).strip()


def pick_col(header):
    """返回 {field: col_index}；选项列单独放 opts 列表。"""
    cols, opts = {}, {}
    for i, h in enumerate(header):
        t = norm(h)
        if not t:
            continue
        m = re.match(r'^选项([A-H])$', t) or re.match(r'^([A-H])选项$', t) or re.match(r'^([A-H])$', t) or re.match(r'^([A-H])项$', t)
        if m:
            opts[m.group(1)] = i
            continue
        for field, names in ALIAS.items():
            if field in cols:
                continue
            if t in names or any(t.endswith(n) and len(t) <= len(n) + 2 for n in names):
                cols[field] = i
                break
    cols['opts'] = [opts[k] for k in OPT_KEYS if k in opts]
    return cols


def norm_type(raw, n_opt, letters):
    t = norm(raw)
    if '判断' in t:
        return '判断题'
    if '多选' in t or '多项' in t:
        return '多选题'
    if '单选' in t or '单项' in t:
        return '单选题'
    if len(letters) > 1:
        return '多选题'
    return '单选题'


def norm_ans(raw, qtype, n_opt):
    """→ 'ABD' 形态（判断题 A=正确 B=错误）。返回 None 表示无法归一。"""
    s = norm(raw).replace('，', ',').replace('、', ',').replace('；', ',').replace(';', ',')
    s = s.upper()
    if qtype == '判断题':
        if s in ('A', '对', '正确', '是', 'T', 'TRUE', '√', 'V', 'Y', 'YES', '1'):
            return 'A'
        if s in ('B', '错', '错误', '否', 'F', 'FALSE', '×', 'X', 'N', 'NO', '0'):
            return 'B'
        if '正确' in s or '对' in s:
            return 'A'
        if '错误' in s or '错' in s:
            return 'B'
        return None
    letters = sorted({c for c in s if c in OPT_KEYS})
    if not letters:
        # 可能是 "1,3" 这类数字答案 → 映射成字母
        nums = re.findall(r'\d+', s)
        if nums:
            letters = sorted({OPT_KEYS[int(n) - 1] for n in nums if 1 <= int(n) <= max(1, n_opt)})
    return ''.join(letters) if letters else None


def to_rows(path, sheet):
    data = io.open(path, 'rb').read()
    if not data.startswith(b'PK'):
        sys.exit('这个文件不是 xlsx（老 BIFF 的 .xls 请先用 Excel 另存为 .xlsx）：%s' % path)
    wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    ws = wb.worksheets[0]
    if isinstance(sheet, str) and sheet.isdigit():
        ws = wb.worksheets[int(sheet)]
    elif isinstance(sheet, str) and sheet in wb.sheetnames:
        ws = wb[sheet]
    rows = [[('' if v is None else str(v).strip()) for v in r] for r in ws.iter_rows(values_only=True)]
    return ws.title, [r for r in rows if any(r)]


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    src, out = sys.argv[1], sys.argv[2]
    sheet_name, rows = to_rows(src, arg('--sheet', '0'))
    header, body = rows[0], rows[1:]
    cols = pick_col(header)
    missing = [k for k in ('stem', 'ans') if k not in cols]
    if missing:
        sys.exit('表头识别失败，缺列：%s\n实际表头：%s' % (missing, header))
    if not cols['opts']:
        sys.exit('没识别到选项列（需要「选项A」这种表头）：%s' % header)

    default_score = {'单选题': 1, '多选题': 2, '判断题': 1}
    order, buckets = [], {}
    skipped = []
    for r in body:
        def cell(field):
            i = cols.get(field)
            return r[i] if i is not None and i < len(r) else ''

        stem = str(cell('stem')).strip()
        if not stem:
            continue
        opt_vals = [(OPT_KEYS[k], str(r[i]).strip() if i < len(r) else '') for k, i in enumerate(cols['opts'])]
        opt_vals = [(k, v) for k, v in opt_vals if v]
        raw_ans = cell('ans')
        qtype = norm_type(cell('type'), len(opt_vals), norm(raw_ans))
        if qtype == '判断题' and not opt_vals:
            opt_vals = [('A', '正确'), ('B', '错误')]
        ans = norm_ans(raw_ans, qtype, len(opt_vals))
        if not ans or len(opt_vals) < 2:
            skipped.append((cell('no'), stem[:30], raw_ans, len(opt_vals)))
            continue
        if any(k not in [o[0] for o in opt_vals] for k in ans):
            skipped.append((cell('no'), stem[:30], raw_ans, len(opt_vals)))
            continue
        score = cell('score')
        try:
            score = float(score)
        except (TypeError, ValueError):
            score = default_score[qtype]
        gname = norm(cell('group')) or '全部题目'
        if gname not in buckets:
            buckets[gname] = []
            order.append(gname)
        why = cell('why')
        item = {
            'no': len(buckets[gname]) + 1,
            'type': qtype,
            'score': score,
            'stem': stem,
            'opts': [{'k': k, 't': v} for k, v in opt_vals],
            'ans': ans,
        }
        if why:
            item['exp'] = why          # 答案解析（页面答题后显示）
        buckets[gname].append(item)

    groups, chapters = [], []
    for gi, gname in enumerate(order, 1):
        qs = buckets[gname]
        chapters.append(gname)
        for qi, q in enumerate(qs, 1):
            q['id'] = '%d-%d' % (gi, qi)
        groups.append({
            'id': gi,
            'title': gname,
            'chapter': gname,
            'chapterIndex': gi,
            'hw': '',
            'label': gname if len(gname) <= 8 else gname,
            'count': len(qs),
            'questions': [{'id': q.pop('id'), **q} for q in qs],
        })

    total = sum(g['count'] for g in groups)
    type_cnt = {}
    for g in groups:
        for q in g['questions']:
            type_cnt[q['type']] = type_cnt.get(q['type'], 0) + 1

    out_data = {
        'meta': {
            'source': os.path.basename(src),
            'sheet': sheet_name,
            'total': total,
            'chapters': len(chapters),
            'sessions': len(groups),
            'unit': arg('--unit', '个知识点'),
            'types': type_cnt,
        },
        'chapters': chapters,
        'groups': groups,
    }
    io.open(out, 'w', encoding='utf-8').write(json.dumps(out_data, ensure_ascii=False, indent=1))
    print('已生成 %s' % out)
    print('题数 %d / 分组 %d / 题型 %s' % (total, len(groups), type_cnt))
    for g in groups:
        print('  [%d] %s — %d 题' % (g['id'], g['label'], g['count']))
    if skipped:
        print('跳过 %d 题（缺答案或缺选项）：' % len(skipped))
        for s in skipped[:10]:
            print('   ', s)


if __name__ == '__main__':
    main()