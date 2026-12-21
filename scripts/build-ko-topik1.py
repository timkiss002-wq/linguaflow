#!/usr/bin/env python3
"""Builds content/ko/topik1.json from content/ko/topik1/*.txt.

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

PER_SESSION_WORDS = (18, 30)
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
ns = [l['n'] for l in lessons]
if ns != list(range(1, len(ns) + 1)):
    err(0, f'sessions not consecutive from 1: {ns}')
if errors:
    print('\n'.join(errors)); sys.exit(1)
json.dump({'lessons': lessons}, open('content/ko/topik1.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f"{len(lessons)} sessions, {sum(len(l['words']) for l in lessons)} words, {sum(len(l['grammar']) for l in lessons)} patterns")
