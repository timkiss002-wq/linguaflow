#!/usr/bin/env python3
"""Builds content/ko/topik1.json from content/ko/topik1/*.txt, examples/*.txt and replies.txt, and tests.json from tests.txt.

Source format (one file holds several sessions):
  === 3 | 이게 뭐예요? | Đồ vật quanh ta
  W:
  책 | sách
  G: 이/그/저 N | 이,그,저 | explanation (Vietnamese)
  이 [책]은 ...|dịch          <- every example; [x] marks the part that becomes a quiz blank
  D:
  가: 안녕하세요?|Xin chào?
The blank's options are the 2nd field of the G line; the marked part must be one of them.
"""
import glob, json, re, sys, collections

PER_SESSION_WORDS = (18, 32)
errors, lessons = [], []

def err(n, msg):
    errors.append(f'session {n}: {msg}')

for path in sorted(glob.glob('content/ko/topik1/*.txt')):
    cur, mode, g = None, None, None
    for raw in open(path, encoding='utf-8'):
        line = raw.rstrip('\n')
        if not line.strip() or line.startswith('#'):
            continue
        if line.startswith('==='):
            n, ko, vi = [x.strip() for x in line[3:].split('|')]
            cur = {'n': int(n), 'title': ko, 'vi': vi, 'words': [], 'grammar': [], 'dialogue': []}
            lessons.append(cur)
            mode = None
            continue
        if line.startswith('W:'):
            mode = 'w'; continue
        if line.startswith('D:'):
            mode = 'd'; continue
        if line.startswith('G:'):
            mode = 'g'
            parts = [x.strip() for x in line[2:].split('|')]
            if len(parts) != 3:
                err(cur['n'], f'bad G line: {line[:40]}'); continue
            g = {'pattern': parts[0], 'explain': parts[2], 'examples': [], 'quiz': [], '_opts': [o.strip() for o in parts[1].split(',') if o.strip()]}
            cur['grammar'].append(g)
            continue
        if mode == 'w':
            ko, vi = [x.strip() for x in line.split('|', 1)]
            cur['words'].append({'id': f"ko-t{cur['n']:02d}-{len(cur['words']) + 1:02d}", 'ko': ko, 'vi': vi})
        elif mode == 'g':
            ko, vi = [x.strip() for x in line.rsplit('|', 1)]
            m = re.findall(r'\[([^\]]+)\]', ko)
            plain = re.sub(r'\[([^\]]+)\]', r'\1', ko)
            g['examples'].append({'ko': plain, 'vi': vi})
            if len(m) == 1 and g['_opts']:
                if m[0] not in g['_opts']:
                    err(cur['n'], f"'{m[0]}' not in options of {g['pattern']}")
                else:
                    g['quiz'].append({'q': ko.replace(f'[{m[0]}]', '___'), 'options': g['_opts'], 'answer': g['_opts'].index(m[0]), 'vi': vi})
        elif mode == 'd':
            who, rest = line.split(':', 1)
            ko, vi = [x.strip() for x in rest.rsplit('|', 1)]
            cur['dialogue'].append({'who': who.strip(), 'ko': ko, 'vi': vi})

seen_pat, seen_word = {}, {}
lessons.sort(key=lambda l: l['n'])
for l in lessons:
    n = l['n']
    if not PER_SESSION_WORDS[0] <= len(l['words']) <= PER_SESSION_WORDS[1]:
        err(n, f"{len(l['words'])} words")
    if not 1 <= len(l['grammar']) <= 3:
        err(n, f"{len(l['grammar'])} grammar patterns")
    for g in l['grammar']:
        if len(g['examples']) < 3:
            err(n, f"{g['pattern']}: <3 examples")
        if len(g['quiz']) < 3:
            err(n, f"{g['pattern']}: only {len(g['quiz'])} quiz items")
        if g['pattern'] in seen_pat:
            err(n, f"pattern {g['pattern']} repeated from session {seen_pat[g['pattern']]}")
        seen_pat[g['pattern']] = n
        del g['_opts']
    if len(l['dialogue']) < 4:
        err(n, f"{len(l['dialogue'])} dialogue lines")
    for w in l['words']:
        if w['ko'] in seen_word:
            err(n, f"word {w['ko']} repeated from session {seen_word[w['ko']]}")
        seen_word[w['ko']] = n

# content/ko/examples/*.txt: after "# session", one line "sentence|nghĩa" per word, in the order of the session's words
ex, cur = collections.defaultdict(list), 0
for path in sorted(glob.glob('content/ko/examples/*.txt')):
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if line.startswith('#'):
            cur = int(line[1:])
        elif line:
            ex[cur].append([x.strip() for x in line.split('|')])
# content/ko/replies.txt: after "# session", one line per reply of the learner, "câu sai | câu sai": replies that do not fit
wrong, cur = collections.defaultdict(list), 0
for line in open('content/ko/replies.txt', encoding='utf-8'):
    line = line.strip()
    if line.startswith('#'):
        cur = int(line[1:])
    elif line:
        wrong[cur].append([x.strip() for x in line.split('|')])
for l in lessons:
    n = l['n']
    if len(ex[n]) != len(l['words']) or any(len(e) != 2 or not all(e) for e in ex[n]):
        err(n, f"{len(ex[n])} examples for {len(l['words'])} words")
    for w, e in zip(l['words'], ex[n]):
        w['ex'], w['exVi'] = e
    me = l['dialogue'][1]['who']  # the learner answers, so speaks second
    mine = [d for d in l['dialogue'] if d['who'] == me]
    if len(mine) != len(wrong[n]) or any(len(w) != 2 or not all(w) for w in wrong[n]):
        err(n, f"{len(wrong[n])} lines of replies for {len(mine)} lines of {me}")
    for d, w in zip(mine, wrong[n]):
        d['wrong'] = w
        if d['ko'] in w:
            err(n, f"wrong reply is the right one: {d['ko']}")
ns = [l['n'] for l in lessons]
if ns != list(range(1, len(ns) + 1)):
    err(0, f'sessions not consecutive from 1: {ns}')
# content/ko/tests.txt: practice papers; "L|R | kind | text (lines split by " / ") | *right | wrong | wrong | wrong | vì sao"
tests = []
for line in open('content/ko/tests.txt', encoding='utf-8'):
    line = line.strip()
    if line.startswith('#'):
        tests.append({'n': int(line[1:]), 'items': []})
    elif line:
        c = line.split('|')
        right = [o[1:] for o in c[3:7] if o.startswith('*')]
        if len(c) != 8 or not all(c) or len(right) != 1 or len(set(c[3:7])) != 4 or c[0] not in 'LR':
            err(0, f'bad test line: {line[:60]}'); continue
        tests[-1]['items'].append({'part': 'listen' if c[0] == 'L' else 'read', 'kind': c[1], 'text': c[2].split(' / '), 'options': right + [o for o in c[3:7] if not o.startswith('*')], 'why': c[7]})
if [t['n'] for t in tests] != list(range(1, 7)) or any(len(t['items']) != 20 for t in tests):
    err(0, 'tests: 6 papers of 20 questions expected')
if errors:
    print('\n'.join(errors)); sys.exit(1)
json.dump({'tests': tests}, open('content/ko/tests.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump({'lessons': lessons}, open('content/ko/topik1.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f"{len(lessons)} sessions, {sum(len(l['words']) for l in lessons)} words, {sum(len(l['grammar']) for l in lessons)} patterns")
