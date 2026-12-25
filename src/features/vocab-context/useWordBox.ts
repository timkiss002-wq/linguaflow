import { useEffect, useState } from 'react';
import { clearGap, putAnswer } from '@/lib/vocab-context';

/** The words of a box have the letters A, B, C … */
export const LETTERS = 'ABCDEFGHIJKLMNOP';

/**
 * Words that are moved from a box into numbered gaps: drag a word into a gap, or click the word and then the gap (or the
 * gap first), or press its letter; ← → choose a gap, Backspace empties the chosen one. `locked` gaps keep their word;
 * `off`: nothing can be moved (the answers are shown).
 */
export function useWordBox({ gaps, words, locked, off }: { gaps: number[]; words: string[]; locked: number[]; off: boolean }) {
  const [placed, setPlaced] = useState<Record<number, string>>({});
  // the gap clicked before any word: the next word goes there
  const [gap, setGap] = useState<number | null>(null);
  // the word clicked, or being dragged
  const [held, setHeld] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const empty = gaps.filter((n) => !placed[n]);
  const isUsed = (word: string) => Object.values(placed).includes(word);

  const put = (n: number, word: string) => {
    if (locked.includes(n)) return;
    setPlaced((p) => putAnswer(p, n, word));
    setHeld(null);
    setGap(null);
    setOver(null);
  };
  const pressWord = (word: string) => {
    if (isUsed(word)) return;
    if (gap !== null) put(gap, word);
    else setHeld((h) => (h === word ? null : word));
  };
  const pressGap = (n: number) => {
    if (locked.includes(n)) return;
    if (held) return put(n, held);
    if (placed[n]) setPlaced((p) => clearGap(p, n));
    setGap((g) => (g === n && !placed[n] ? null : n));
  };
  /** dropped back into the box */
  const takeBack = (word: string) => {
    const n = gaps.find((k) => placed[k] === word);
    if (n !== undefined && !locked.includes(n)) setPlaced((p) => clearGap(p, n));
  };
  const letGo = () => {
    setHeld(null);
    setGap(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (off || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable))) return;
      const open = gaps.filter((n) => !locked.includes(n));
      const letter = e.key.length === 1 ? LETTERS.indexOf(e.key.toUpperCase()) : -1;
      const word = letter >= 0 ? words[letter] : undefined;
      if (word) {
        const to = gap ?? empty[0];
        if (to !== undefined && !isUsed(word)) put(to, word);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const at = gap === null ? (e.key === 'ArrowRight' ? -1 : 0) : open.indexOf(gap);
        setGap(open[(at + (e.key === 'ArrowRight' ? 1 : -1) + open.length) % open.length] ?? null);
      } else if (e.key === 'Backspace' && gap !== null) {
        // only a chosen gap: a Vietnamese keyboard sends its own Backspace when two letters become one (a + j → ạ)
        setPlaced((p) => clearGap(p, gap));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return { words, placed, setPlaced, empty, gap, setGap, held, setHeld, over, setOver, put, pressWord, pressGap, takeBack, letGo, isUsed };
}
export type WordBox = ReturnType<typeof useWordBox>;
