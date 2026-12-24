#!/usr/bin/env python3
"""
Extract HSK 1 PDFs (read-only) -> src/data/hsk1.json

Pipeline (each stage works on one text file, so a long PDF can be split with
`pdftotext -f N -l M` and the parsed lists concatenated before assembly):
  1. pdftotext -layout (poppler)  -> one .txt per PDF in a work dir
  2. parse_* functions turn each .txt into records
  3. scripts/manual/*.json (hand-transcribed from page images where the PDF text layer is
     scrambled or missing) are merged in and flagged needsReview
  4. assemble lessons[] + summary and write src/data/hsk1.json

Usage:  python3 scripts/extract_hsk1.py [--data data/hsk-1] [--out src/data/hsk1.json]

Nothing is invented: every string comes from the PDFs (or the hand transcription of their
page images, always flagged needsReview).
"""
import argparse, json, os, re, subprocess, tempfile, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CJK = re.compile(r'[\u4e00-\u9fff]')
LATIN = re.compile(r'[A-Za-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]')
FOOTER = re.compile(r'hoc-ba\.edu\.vn|Hệ thống giáo dục Hán Ngữ')
TONED = 'āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'
LEVEL = 'hsk1'


def clean(s):
    s = s.replace('\u200b', '').replace('\x0c', '')
    s = s.replace('ı̌', 'ǐ').replace('ı̀', 'ì').replace('ı́', 'í').replace('ı̄', 'ī')
    return unicodedata.normalize('NFC', s)


def fix_pinyin(s):
    """Repair pdftotext artefacts such as 'yǒ u', 'hǎ ochī' (stray space after a toned vowel)."""
    s = clean(s)
    s = re.sub(r'([%s]) (?=(?:o|u|ao|ou|ei|ai|i|ü|ng)(?:[a-zü%s]|\b))' % (TONED, TONED), r'\1', s)
    return re.sub(r'\s+', ' ', s).strip()


def segs(line):
    return [(m.start(), m.group(0)) for m in re.finditer(r'\S+(?: \S+)*', line)]


# ------------------------------------------------------------------ vocabulary
def vocab_events(path, left_max):
    ev = []
    for raw in open(path, encoding='utf-8').read().split('\n'):
        s = clean(raw).rstrip()
        if not s.strip() or FOOTER.search(s) or 'TỪ VỰNG HSK 1' in s:
            continue
        if re.match(r'\s*(Tiếng\s{2,}Tiếng|STT\s|Trung\s{2,}Việt\s*$)', s):
            continue
        col = len(s) - len(s.lstrip())
        toks = [x for t in re.split(r'\s{2,}', s.strip()) for x in re.split(r'\s(?=/[^\s/])', t)]
        if re.fullmatch(r'\d{1,3}', toks[0]) and len(toks) >= 2 and CJK.search(toks[1]):
            j, parts = 1, []
            while j < len(toks) and CJK.search(toks[j]) and not re.search(r'[A-Za-z]{2,}', toks[j]):
                parts.append(toks[j].replace(' ', '')); j += 1
            hanzi, rest, pinyin = ''.join(parts), toks[j:], ''
            if not parts:  # "大学生 dàxuéshēng" in a single token
                m = re.match(r'^([\u4e00-\u9fff]+)\s+(\S.*)$', toks[1])
                if m:
                    hanzi, pinyin, rest = m.group(1), m.group(2), toks[2:]
            elif rest and not rest[0].startswith('/'):
                pinyin = rest.pop(0)
                if ' ' in pinyin:  # pinyin and meaning separated by a single space
                    pinyin, extra = pinyin.split(' ', 1)
                    rest.insert(0, extra)
            sp, vi = '', []
            for t in rest:
                if t.startswith('/'):
                    sp = t.strip('/ ').strip()
                else:
                    vi.append(t)
            ev.append(('N', {'n': int(toks[0]), 'hanzi': hanzi, 'pinyin': pinyin, 'vi': vi, 'P': sp}))
        elif CJK.search(s) and col >= 30:
            ev.append(('H', s.strip()))
        elif s.strip().startswith('/'):
            ev.append(('P', s.strip().strip('/ ').strip()))
        elif re.search(r'\s{2,}/', s) and col < left_max:  # meaning fragment + pinyin sentence on one line
            a, b = re.split(r'\s{2,}(?=/)', s.strip(), maxsplit=1)
            ev.append(('L', a)); ev.append(('P', b.strip('/ ').strip()))
        else:
            ev.append(('L' if col < left_max else 'R', s.strip()))
    return ev


def parse_vocab(path, left_max=40):
    """Entry = N row (word) + H/P/R triple (example). A block closes at the first 'R' after a 'P'."""
    blocks, cur = [], []
    for t, v in vocab_events(path, left_max):
        cur.append((t, v))
        if t == 'R' and any(x[0] == 'P' or (x[0] == 'N' and x[1]['P']) for x in cur):
            blocks.append(cur); cur = []
    if cur:
        blocks.append(cur)
    out = []
    for b in blocks:
        ns = [v for t, v in b if t == 'N']
        if len(ns) != 1:
            continue
        e = dict(ns[0])
        e['H'] = ' '.join(v for t, v in b if t == 'H')
        ps = [v for t, v in b if t == 'P']
        if ps and not e['P']:
            e['P'] = ps[0]
        e['vi'] = e['vi'] + [v for t, v in b if t == 'L']
        idx = max(i for i, (t, v) in enumerate(b) if t == 'P' or (t == 'N' and v['P']))
        e['V'] = ' '.join(v for t, v in b[idx + 1:] if t == 'R')
        out.append(e)
    return out


# ------------------------------------------------------------------ phrases (300+ câu)
def parse_phrases(path):
    lines = [clean(l).rstrip() for l in open(path, encoding='utf-8').read().split('\n')]
    sections, sec, row, cols = [], None, None, None

    def flush():
        nonlocal row
        if row and sec is not None:
            sec['items'].append(row)
        row = None

    for s in lines:
        if re.search(r'Học Bá Education|✪', s):
            break  # trailing advertisement
        if not s.strip() or FOOTER.search(s) or re.match(r'^\s*STT', s):
            continue
        if re.match(r'^\s*\d+\.\s+30 mẫu', s):
            flush()
            mm = re.match(r'^\s*(\d+)\.\s+(.*)$', s)
            sec = {'n': int(mm.group(1)), 'title': mm.group(2).strip(), 'items': []}
            sections.append(sec); continue
        sg = segs(s)
        if not sg or sec is None:
            continue
        if re.fullmatch(r'\d{1,3}', sg[0][1]) and sg[0][0] < 14 and len(sg) >= 2:
            flush()
            if len(sg) >= 3 and sg[2][1].startswith('/'):
                cols = [sg[1][0], sg[2][0], sg[3][0] if len(sg) > 3 else sg[2][0] + 30]
            row = {'n': int(sg[0][1]), 'h': [], 'p': [], 'v': []}
            body = sg[1:]
        elif row is not None:
            body = sg
        else:
            if not sec['items'] and sg[0][0] < 14:
                sec['title'] += ' ' + s.strip()  # wrapped section title
            continue
        if cols is None:
            continue
        for c, t in body:
            (row['h'] if c < cols[1] - 2 else row['p'] if c < cols[2] - 2 else row['v']).append(t)
    flush()
    res = []
    for sc in sections:
        items = []
        for r in sc['items']:
            py = ' '.join(r['p']).strip()
            py = re.sub(r'^\s*/|/\s*$', '', py).strip()
            hz = ''.join(r['h']).replace(' ', '')
            if '/' in hz and not py:  # hanzi and /pinyin/ glued together in the layout
                hz, py = hz.split('/', 1)
                py = py.strip('/ ')
            items.append({'n': r['n'], 'hanzi': hz, 'pinyin': fix_pinyin(py),
                          'vi': ' '.join(r['v']).strip()})
        res.append({'n': sc['n'], 'title': sc['title'], 'items': items})
    return res


# ------------------------------------------------------------------ grammar

VIET = re.compile(r'[ăâêôơưđạảãấầẩẫậắằẳẵặẹẻẽếềểễệỉĩịọỏốồổỗộớờởỡợụủứừửữựỳýỷỹỵ]')
TONEMARK = re.compile('[%s]' % TONED)


def is_pinyin(t):
    t = t.strip()
    return bool(t) and not CJK.search(t) and not VIET.search(t) and (bool(TONEMARK.search(t)) or t.startswith('('))


def grammar_example(body, L, i):
    """Return (example, consumed_lines) or (None, 0). Supports: inline 'hanzi pinyin - vi',
    inline 'hanzi pinyin' + vi on next line, and 3-line hanzi / pinyin / vi."""
    m = re.match(r'^([^A-Za-z]*?[\u4e00-\u9fff][^A-Za-z]*?)\s*((?:\(|[A-Za-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]).*)$', body)
    if m and is_pinyin(m.group(2)):
        hz, rest = m.group(1).strip(), m.group(2).strip()
        parts = re.split(r'\s+(?:—|–|-|=>)\s+|\)\s+(?=[A-ZÀ-ỹ])', rest, maxsplit=1)
        if len(parts) == 2:
            return {'hanzi': hz, 'pinyin': parts[0].strip('() '), 'vi': parts[1].strip()}, 1
        j = i + 1
        while j < len(L) and not L[j]:
            j += 1
        if j < len(L) and not CJK.search(L[j]) and not re.match(r'^\d+\.', L[j]) and LATIN.search(L[j]):
            return {'hanzi': hz, 'pinyin': rest.strip('() '), 'vi': L[j]}, j - i + 1
        return None, 0
    if not LATIN.search(body):
        nxt, j = [], i + 1
        while j < len(L) and len(nxt) < 2:
            if L[j]:
                nxt.append(L[j])
            j += 1
        if len(nxt) == 2 and is_pinyin(nxt[0]) and not re.match(r'^\d+\.', nxt[0]) and not CJK.search(nxt[1]):
            return {'hanzi': body.strip(), 'pinyin': nxt[0].strip('() '), 'vi': nxt[1]}, j - i
    return None, 0

def parse_grammar(path):
    lines = clean(open(path, encoding='utf-8').read()).split('\n')
    pts, cur = [], None
    for l in lines:
        if FOOTER.search(l):
            continue
        m = re.match(r'^ {0,6}(\d{1,2})\.\s+(\S.*)$', l)
        if m and (cur is None or int(m.group(1)) == cur['n'] + 1):
            cur = {'n': int(m.group(1)), 'title': m.group(2).strip(), 'lines': []}
            pts.append(cur); continue
        if cur is not None:
            cur['lines'].append(l.rstrip())
    out = []
    for p in pts:
        L = [re.sub(r'^[\s●○]+', '', x).strip() for x in p['lines']]
        exs, expl, i, table_like = [], [], 0, False
        while i < len(L):
            x = L[i]
            if not x:
                i += 1; continue
            if re.search(r'\S {5,}\S.*\S {5,}\S', p['lines'][i]):
                table_like = True
            mm = re.match(r'^\d+\.\s*(.*)$', x)
            body = mm.group(1) if mm else x
            if mm and CJK.search(body):
                ex, used = grammar_example(body, L, i)
                if ex:
                    exs.append(ex); i += used; continue
            expl.append(x)
            i += 1
        for e in exs:
            e['hanzi'] = re.sub(r'\s*/\s*$', '', e['hanzi']).strip()
            e['vi'] = re.sub(r'^[➔→\s]+', '', e['vi']).strip()
        out.append({'n': p['n'], 'title': p['title'], 'explanation': '\n'.join(expl).strip(),
                    'examples': exs, 'tableLike': table_like})
    return out


# ------------------------------------------------------------------ translation exercises
def parse_translation(path):
    groups, g, item = [], None, None
    for raw in open(path, encoding='utf-8').read().split('\n'):
        s = clean(raw).rstrip()
        if not s.strip() or FOOTER.search(s):
            continue
        m = re.match(r'^\s*Nhóm\s+(\d+):\s*(.+)$', s)
        if m:
            g = {'n': int(m.group(1)), 'title': m.group(2).strip(), 'items': []}
            groups.append(g); item = None; continue
        m = re.match(r'^\s*(\d+)\.\s+(.+)$', s)
        if m and g is not None and not CJK.search(m.group(2)):
            item = {'n': int(m.group(1)), 'vi': m.group(2).strip(), 'hanzi': '', 'pinyin': ''}
            g['items'].append(item); continue
        if item is not None:
            t = s.strip()
            if CJK.search(t) and not item['hanzi']:
                item['hanzi'] = t
            elif not item['pinyin'] and not CJK.search(t):
                item['pinyin'] = fix_pinyin(t)
    return groups


# ------------------------------------------------------------------ sentence ordering
def parse_ordering(path):
    parts, part, ans, mode = [], None, {}, 'q'
    for raw in clean(open(path, encoding='utf-8').read()).split('\n'):
        s = raw
        if re.search(r'Học Bá Education|✪', s):
            break  # trailing advertisement
        if FOOTER.search(s) or not s.strip():
            continue
        if re.match(r'^\s*Đáp án\s*$', s):
            mode = 'a'; continue
        if mode == 'q':
            m = re.match(r'^\s*Phần\s+(\d+)\s*-\s*(.+)$', s)
            if m:
                part = {'n': int(m.group(1)), 'title': m.group(2).strip(), 'qs': []}; parts.append(part); continue
            m = re.match(r'^\s*Câu\s+(\d+)\.\s*(.+)$', s)
            if m and part is not None:
                toks = []
                for seg in m.group(2).split(' / '):
                    mm = re.match(r'^\s*(.+?)\s*\((.+?)\)\s*$', seg)
                    if mm:
                        toks.append({'hanzi': mm.group(1).strip(), 'pinyin': mm.group(2).strip()})
                part['qs'].append({'n': int(m.group(1)), 'tokens': toks})
        else:
            m = re.match(r'^\s*Câu\s+(\d+):\s*(.+)$', s)
            if m:
                last = int(m.group(1)); ans[last] = m.group(2).strip()
            elif ans and not re.match(r'^\s*(Học Bá|✪|Hãy liên hệ)', s) and s.startswith(' '):
                ans[last] += ' ' + s.strip()  # wrapped answer line
    return parts, ans


def split_answer(a):
    """'我是学生。(Wǒ shì xuésheng.) : Tôi là học sinh.' (alternatives separated by ' / ')"""
    m = re.match(r'^(.*)\)\s*:\s*(\S.*)$', a)
    left, vi = (m.group(1) + ')', m.group(2)) if m else (a, '')
    sol = []
    for alt in re.split(r'\s+/\s+', left):
        mm = re.match(r'^(.+?)\s*\((.+)\)\s*$', alt.strip())
        sol.append({'hanzi': mm.group(1).strip(), 'pinyin': mm.group(2).strip()} if mm else {'hanzi': alt.strip(), 'pinyin': ''})
    return sol, vi


# ------------------------------------------------------------------ exam
def parse_key(path):
    part1 = clean(open(path, encoding='utf-8').read()).split('Phần 2')[0]
    return {int(n): a for n, a in re.findall(r'\b(\d{1,2})\s+([A-D])\b', part1)}


CJK_RUNS = re.compile(r'[\u4e00-\u9fff]+(?:\s[\u4e00-\u9fff]+)*')


def parse_exam_ordering(layout_path):
    sec = clean(open(layout_path, encoding='utf-8').read()).split('Phần 2: Sắp xếp câu')[1].split('Phần 3')[0]
    lines, res = sec.split('\n'), {}
    for i, l in enumerate(lines):
        m = re.search(r'Câu\s+(\d+)\.', l)
        if not m:
            continue
        block, j = [lines[i - 1] if i > 0 else '', l], i + 1
        while j < len(lines) and not lines[j].strip().startswith('....') and not re.search(r'Câu\s+\d+\.', lines[j]):
            block.append(lines[j]); j += 1
        res[int(m.group(1))] = CJK_RUNS.findall('\n'.join(block))
    return res


def split_note(text):
    m = re.search(r'[\u4e00-\u9fff]', text)
    # a trailing explanation that starts with hanzi (e.g. '太原 (Tàiyuán) ở đây là ...')
    if m and m.start() > 0 and text[:m.start()].rstrip()[-1:] in '.?!。':
        return {'answer': text[:m.start()].strip(), 'note': text[m.start():].strip()}
    return {'answer': text}


# ------------------------------------------------------------------ assemble
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--data', default=os.path.join(ROOT, 'data', 'hsk-1'))
    ap.add_argument('--out', default=os.path.join(ROOT, 'src', 'data', 'hsk1.json'))
    ap.add_argument('--work', default=None, help='directory for intermediate .txt (default: temp)')
    ap.add_argument('--chunk', type=int, default=19, help='vocabulary words per lesson')
    args = ap.parse_args()
    work = args.work or tempfile.mkdtemp(prefix='hsk1-')
    os.makedirs(work, exist_ok=True)

    def find(pattern):
        for dp, _, fs in os.walk(args.data):
            for f in sorted(fs):
                if re.search(pattern, unicodedata.normalize('NFC', f)) and f.lower().endswith('.pdf'):
                    return os.path.join(dp, f)
        raise SystemExit('missing PDF matching %s in %s' % (pattern, args.data))

    srcs = {
        'vocab2': find(r'^TỪ VỰNG HSK 1 \(3\.0\) kèm ví dụ Phần 2'),
        'vocab1': find(r'^Từ vựng HSK 1 \(3\.0\) Phần 1'),
        'phrases': find(r'^300\+'),
        'grammar': find(r'ngữ pháp'),
        'translate': find(r'luyện dịch'),
        'order': find(r'sắp xếp câu'),
        'exam': find(r'Đề ôn tập'),
        'key': find(r'^Đáp án'),
        'dialogue': find(r'Hội thoại'),
        'reading': find(r'Luyện đọc'),
        'radicals': find(r'bộ thủ'),
    }
    txt = {}
    for k, p in srcs.items():
        txt[k] = os.path.join(work, k + '.txt')
        subprocess.run(['pdftotext', '-layout', p, txt[k]], check=True)
    rel = {k: os.path.relpath(p, ROOT) for k, p in srcs.items()}

    manual = json.load(open(os.path.join(ROOT, 'scripts', 'manual', 'hsk1_manual.json'), encoding='utf-8'))
    exam_manual = json.load(open(os.path.join(ROOT, 'scripts', 'manual', 'exam_manual.json'), encoding='utf-8'))

    lessons = []

    def new_lesson(kind, th, tp, tv, **kw):
        n = len(lessons) + 1
        l = {'id': 'l%02d' % n, 'level': LEVEL, 'lessonNumber': n, 'kind': kind, 'titleHanzi': th,
             'titlePinyin': tp, 'titleVi': tv, 'vocabulary': [], 'grammar': [], 'dialogues': [],
             'exercises': [], 'reading': []}
        l.update(kw)
        lessons.append(l)
        return l

    # ---------- vocabulary: Part 2 (with examples) is a superset of Part 1
    v2 = parse_vocab(txt['vocab2'], 40)
    v1 = parse_vocab(txt['vocab1'], 45)
    for e in v2:
        if e['n'] == 114:  # layout wraps pinyin/hanzi of this row
            e['hanzi'], e['pinyin'], e['vi'] = '干什么', 'gàn shénme', ['làm gì']
        if e['n'] == 39:   # pinyin wrapped ("chángchán" + "g")
            e['pinyin'], e['vi'] = 'chángcháng', ['thường xuyên']
    have = {e['n'] for e in v2}
    v1_extra = [e['n'] for e in v1 if e['n'] not in have]
    vocab = []
    for e in sorted(v2, key=lambda x: x['n']):
        frag = [t for t in e['vi'] if t in ('g', 'i', 'n', 'ng', 'r', 'u')]  # pinyin tail wrapped onto next line
        e['pinyin'] += ''.join(frag)
        e['vi'] = [t for t in e['vi'] if t not in frag]
        py, vi, notes = fix_pinyin(e['pinyin']), clean(' '.join(e['vi'])).strip(), []
        if not (e['hanzi'] and py and vi):
            notes.append('thiếu trường (hanzi/pinyin/nghĩa) sau khi tách bảng')
        if not (e.get('H') and e.get('P') and e.get('V')):
            notes.append('thiếu câu ví dụ')
        it = {'id': 'v%03d' % e['n'], 'level': LEVEL, 'no': e['n'], 'hanzi': e['hanzi'], 'pinyin': py, 'vi': vi,
              'example': {'hanzi': clean(e.get('H', '')), 'pinyin': fix_pinyin(e.get('P', '')), 'vi': clean(e.get('V', ''))}}
        if notes:
            it['needsReview'] = True; it['notes'] = '; '.join(notes)
        vocab.append(it)
    ch = args.chunk
    for i in range((len(vocab) + ch - 1) // ch):
        part = vocab[i * ch:(i + 1) * ch]
        l = new_lesson('vocab', '词汇 %d' % (i + 1), 'Cíhuì %d' % (i + 1),
                       'Từ vựng %d (%s → %s)' % (i + 1, part[0]['hanzi'], part[-1]['hanzi']), source=rel['vocab2'])
        for it in part:
            l['vocabulary'].append(dict(it, lessonId=l['id']))
        if any(x.get('needsReview') for x in l['vocabulary']):
            l['needsReview'] = True; l['notes'] = 'Có mục vựng bị tách bảng chưa sạch — xem từng mục.'

    # ---------- grammar: 30 points -> 3 lessons
    gram = parse_grammar(txt['grammar'])
    for gi in range(0, len(gram), 10):
        grp, k = gram[gi:gi + 10], gi // 10 + 1
        l = new_lesson('grammar', '语法 %d' % k, 'Yǔfǎ %d' % k, 'Ngữ pháp %d–%d' % (grp[0]['n'], grp[-1]['n']), source=rel['grammar'])
        for p in grp:
            rec = {'id': 'g%02d' % p['n'], 'level': LEVEL, 'lessonId': l['id'], 'no': p['n'], 'title': p['title'],
                   'explanation': p['explanation'], 'examples': p['examples']}
            notes = []
            if p['tableLike'] or re.search(r'[Bb]ảng', p['explanation']):
                notes.append('có bảng/sơ đồ trong PDF — nội dung bảng có thể bị lệch cột')
            if not p['examples']:
                notes.append('không tách được ví dụ có cấu trúc (xem explanation)')
            if 'lỗi phông' in p['title']:
                notes.append('tiêu đề gốc ghi chú lỗi phông hiển thị chữ 口')
            if notes:
                rec['needsReview'] = True; rec['notes'] = '; '.join(notes)
            l['grammar'].append(rec)
        if any(g.get('needsReview') for g in l['grammar']):
            l['needsReview'] = True
            l['notes'] = 'Một số mục có bảng/sơ đồ hoặc ví dụ không tách tự động được — xem từng mục.'

    # ---------- dialogues
    l = new_lesson('dialogue', '对话', 'Duìhuà', 'Hội thoại HSK 1', source=rel['dialogue'], needsReview=True,
                   notes='Lớp chữ Hán của PDF bị xáo trộn ở 5/7 trang; chữ Hán chép tay từ ảnh trang. Không có audio gốc.')
    for d in manual['dialogues']:
        l['dialogues'].append(dict(d, level=LEVEL, lessonId=l['id'], id='d%02d' % int(d['id'].split('-')[1])))

    # ---------- reading
    l = new_lesson('reading', '阅读', 'Yuèdú', 'Luyện đọc HSK 1', source=rel['reading'], needsReview=True,
                   notes='PDF chỉ chứa ảnh (không có lớp văn bản); chữ Hán/pinyin/nghĩa chép tay từ ảnh — cần đối chiếu. Pinyin giữ nguyên như PDF (có thể có lỗi chính tả).')
    for r in manual['reading']:
        l['reading'].append(dict(r, level=LEVEL, lessonId=l['id'], needsReview=True))

    # ---------- phrases: 13 sections -> 13 lessons (vocabulary items with kind=phrase)
    for sc in parse_phrases(txt['phrases']):
        l = new_lesson('phrases', '会话 %d' % sc['n'], 'Huìhuà %d' % sc['n'], sc['title'], source=rel['phrases'])
        bad = 0
        for it in sc['items']:
            rec = {'id': 'p%02d-%02d' % (sc['n'], it['n']), 'level': LEVEL, 'lessonId': l['id'], 'kind': 'phrase',
                   'no': it['n'], 'hanzi': it['hanzi'], 'pinyin': it['pinyin'], 'vi': it['vi']}
            if not (it['hanzi'] and it['pinyin'] and it['vi']):
                rec['needsReview'] = True; rec['notes'] = 'thiếu trường sau khi tách bảng'; bad += 1
            l['vocabulary'].append(rec)
        if len(sc['items']) != 30 or bad:
            l['needsReview'] = True
            l['notes'] = 'PDF ghi 30 mẫu câu; trích xuất được %d, %d dòng thiếu trường.' % (len(sc['items']), bad)

    # ---------- practice: translation Việt -> Trung
    l = new_lesson('practice', '翻译练习', 'Fānyì liànxí', 'Luyện dịch Việt → Trung', source=rel['translate'])
    for g in parse_translation(txt['translate']):
        for it in g['items']:
            ex = {'id': 'tr%02d' % it['n'], 'level': LEVEL, 'lessonId': l['id'], 'type': 'translate_vi_zh',
                  'group': g['title'], 'prompt': it['vi'], 'answer': {'hanzi': it['hanzi'], 'pinyin': it['pinyin']}}
            if not it['hanzi']:
                ex['needsReview'] = True; ex['notes'] = 'thiếu đáp án chữ Hán'
            l['exercises'].append(ex)

    # ---------- practice: sentence ordering
    parts, ans = parse_ordering(txt['order'])
    l = new_lesson('practice', '排序练习', 'Páixù liànxí', 'Sắp xếp câu', source=rel['order'])
    miss = 0
    for p in parts:
        for q in p['qs']:
            ex = {'id': 'so%02d' % q['n'], 'level': LEVEL, 'lessonId': l['id'], 'type': 'order',
                  'group': 'Phần %d - %s' % (p['n'], p['title']), 'tokens': q['tokens']}
            a = ans.get(q['n'])
            if a:
                sol, vi = split_answer(a)
                ex['solutions'], ex['answerVi'] = sol, vi
                have_ = sorted(''.join(t['hanzi'].replace(' ', '') for t in q['tokens']))
                want_ = sorted(re.sub(r'[。！？，,.!?\s]', '', sol[0]['hanzi']))
                if have_ != want_:
                    ex['needsReview'] = True
                    ex['notes'] = 'các từ đề bài không khớp hoàn toàn với đáp án (đáp án theo PDF)'
            else:
                ex['needsReview'] = True; ex['notes'] = 'không tìm thấy đáp án'; miss += 1
            l['exercises'].append(ex)
    if miss:
        l['needsReview'] = True; l['notes'] = '%d câu không có đáp án' % miss

    # ---------- exam (100 câu)
    key = parse_key(txt['key'])
    mcq = exam_manual['mcq']
    assert len(key) == 54 and len(mcq) == 54, 'exam key/mcq mismatch: %d/%d' % (len(key), len(mcq))
    l = new_lesson('exam', '模拟考试', 'Mónǐ kǎoshì', 'Đề ôn tổng hợp HSK 1 (3.0) — 100 câu', source=rel['exam'],
                   needsReview=True,
                   notes='Phần trắc nghiệm dựng lại từ lớp văn bản bị xáo trộn của PDF; đáp án lấy từ Đáp án.pdf. Đối chiếu câu 1–54 với đề gốc.')
    for i, (stem, py, opts) in enumerate(mcq, start=1):
        l['exercises'].append({'id': 'ex%03d' % i, 'level': LEVEL, 'lessonId': l['id'], 'type': 'mcq',
                               'group': 'Phần 1 - Trắc nghiệm', 'no': i, 'prompt': stem, 'pinyin': py, 'options': opts,
                               'answer': 'ABCD'.index(key[i]), 'needsReview': True,
                               'notes': 'đề dựng lại từ PDF bị lỗi bố cục'})
    key_txt = clean(open(txt['key'], encoding='utf-8').read())
    ordq = exam_manual['ordering_tokens']
    ans_map = {int(m.group(1)): (m.group(2).strip(), m.group(3).strip(), m.group(4).strip())
               for m in re.finditer(r'Câu\s+(\d+)\.\s*(.+?)\n\s*(.+?)\n\s*→\s*(.+)', key_txt)}
    for n in range(55, 68):
        h, p_, v = ans_map[n]
        toks = ordq[str(n)]
        ok = sorted(''.join(toks)) == sorted(re.sub(r'[。！？，]', '', h))
        ex = {'id': 'ex%03d' % n, 'level': LEVEL, 'lessonId': l['id'], 'type': 'order', 'group': 'Phần 2 - Sắp xếp câu',
              'no': n, 'tokens': [{'hanzi': t, 'pinyin': ''} for t in toks], 'solutions': [{'hanzi': h, 'pinyin': p_}],
              'answerVi': v}
        if not ok:
            ex['needsReview'] = True; ex['notes'] = 'các từ đề tách từ layout PDF không khớp đáp án'
        l['exercises'].append(ex)
    for m in re.finditer(r'Câu\s+(\d+)\.\s*(.+?)\u200b?\n\s*→\s*(.+?)\u200b?\n\s*(.+?)(?:\n\s*Hoặc:\s*(.+?))?\n', key_txt):
        n = int(m.group(1))
        if 68 <= n <= 80:
            ex = {'id': 'ex%03d' % n, 'level': LEVEL, 'lessonId': l['id'], 'type': 'translate_vi_zh',
                  'group': 'Phần 3 - Dịch Việt → Trung', 'no': n, 'prompt': m.group(2).strip(),
                  'answer': {'hanzi': m.group(3).strip(), 'pinyin': m.group(4).strip()}}
            if m.group(5):
                ex['alternatives'] = [m.group(5).strip()]
            l['exercises'].append(ex)
    part4 = clean(open(txt['exam'], encoding='utf-8').read()).split('Phần 4')[1].split('Phần 5')[0]
    for m in re.finditer(r'Câu\s+(\d+)\.\s+([^\n]*?[\u4e00-\u9fff][^\n]*?)\n\s*→\s*(.+?)(?=\n\s*Câu\s+\d|\n\s*Phần|\nHệ thống|\Z)', key_txt, re.S):
        n = int(m.group(1))
        if 81 <= n <= 90:
            mp = re.search(r'Câu\s+%d\.\s+.*?\((.+?)\)\s*\n\.{5,}' % n, part4, re.S)
            l['exercises'].append({
                'id': 'ex%03d' % n, 'level': LEVEL, 'lessonId': l['id'], 'type': 'translate_zh_vi',
                'group': 'Phần 4 - Dịch Trung → Việt', 'no': n,
                'prompt': {'hanzi': m.group(2).strip(), 'pinyin': re.sub(r'\s*\n\s*', ' ', mp.group(1)).strip() if mp else ''},
                **split_note(re.sub(r'\s*\n\s*', ' ', m.group(3)).strip())})
    for r in exam_manual['reading']:
        l['reading'].append(dict(r, level=LEVEL, lessonId=l['id'], needsReview=True))

    # ---------- radicals: not extractable
    new_lesson('radicals', '部首', 'Bùshǒu', 'Học từ vựng qua bộ thủ', source=rel['radicals'], needsReview=True, skipped=True,
               notes='PDF dạng thẻ nhiều cột; văn bản trích xuất bị đảo thứ tự nên chưa nhập dữ liệu. Cần nhập thủ công hoặc OCR.')

    def count_nr(o):
        if isinstance(o, dict):
            return (1 if o.get('needsReview') else 0) + sum(count_nr(v) for v in o.values())
        if isinstance(o, list):
            return sum(count_nr(v) for v in o)
        return 0

    nv = lambda l: [v for v in l['vocabulary'] if v.get('kind') != 'phrase']
    summary = {
        'level': LEVEL, 'sources': rel,
        'counts': {
            'lessons': len(lessons),
            'vocabulary': sum(len(nv(l)) for l in lessons),
            'phrases': sum(len(l['vocabulary']) - len(nv(l)) for l in lessons),
            'grammar': sum(len(l['grammar']) for l in lessons),
            'dialogues': sum(len(l['dialogues']) for l in lessons),
            'exercises': sum(len(l['exercises']) for l in lessons),
            'reading': sum(len(l['reading']) for l in lessons),
        },
        'needsReviewCount': count_nr(lessons),
        'notes': [
            'Từ vựng: PDF "Phần 2 kèm ví dụ" chỉ có 135 STT (133 mục thực, thiếu STT 69 và 113 ngay trong PDF); HSK 1 (3.0) chuẩn có ~500 từ — nguồn bị cắt, cần bổ sung PDF còn lại.',
            'PDF "Từ vựng Phần 1" là phần đầu của Phần 2 nên không nhân đôi dữ liệu.',
            'Luyện đọc (7 bài) và chữ Hán của 5/7 hội thoại: chép tay từ ảnh trang.',
            'Bộ thủ: chưa trích xuất được.',
        ],
        'vocabPart1NotInPart2': v1_extra,
    }
    doc = {'level': LEVEL, 'title': 'HSK 1 (3.0)', 'lessons': lessons, 'summary': summary}
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, 'w', encoding='utf-8') as f:
        json.dump(doc, f, ensure_ascii=False, indent=1)
    print('wrote', args.out)
    print(json.dumps(summary['counts'], ensure_ascii=False), 'needsReview:', summary['needsReviewCount'])


if __name__ == '__main__':
    main()
