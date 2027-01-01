/** Every Korean and German line that is played from a recording, as JSON: [language, who, text]. Used by scripts/build-voices-ko-de.py. */
import { koTalk } from '../src/features/ko/course/talk';
import { deTalk } from '../src/features/de/talk-data';
import { COURSE as DE } from '../src/lib/de/course';
import { SOUND_LESSONS } from '../src/lib/de/sounds';
import { NARRATOR } from '../src/lib/speech/clips';
import { answerOf } from '../src/lib/grammar-ways';
import { COURSE as KO } from '../src/lib/ko/course';
import { DE_SCENES, KO_SCENES } from '../src/lib/talks/scenes';
import type { TalkData } from '../src/features/talk/data';

export function voiceLines(): ['ko' | 'de', string, string][] {
  const out: ['ko' | 'de', string, string][] = [];
  for (const s of [...KO_SCENES, ...DE_SCENES]) {
    const lang = s.lang as 'ko' | 'de';
    for (const t of s.turns) out.push([lang, s.look!, t.say], [lang, s.look!, t.recast], [lang, 'me', answerOf(t)]);
    out.push([lang, s.look!, s.end]);
    for (const p of s.patterns) out.push([lang, 'me', p.said], [lang, 'me', p.more]);
  }
  const talk = (t: TalkData) => t.lines.forEach((l) => out.push([t.lang, l.me ? 'me' : t.look, l.text]));
  KO.forEach((l) => talk(koTalk(l)));
  // the German site reads everything from recordings: few computers have a German voice
  for (const l of DE) {
    talk(deTalk(l));
    const say = (...x: string[]) => x.forEach((t) => out.push(['de', NARRATOR, t]));
    l.words.forEach((w) => say(w.de, w.ex));
    l.examples.forEach((e) => say(e.de));
    l.quiz.forEach((q) => say(q.q.replace('___', q.options[0]!)));
    l.mistakes.forEach((m) => say(`${m.before}${m.right}${m.after}`));
    l.talk.forEach((t) => say(t.de));
  }
  SOUND_LESSONS.forEach((l) => l.items.forEach((i) => i.words.forEach((w) => out.push(['de', NARRATOR, w.de]))));
  const seen = new Set<string>();
  return out.filter((x) => !seen.has(x.join('|')) && seen.add(x.join('|')));
}
if (process.env.VOICE_LINES) console.log(JSON.stringify(voiceLines()));
