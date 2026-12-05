import { SpeakRunner } from '@/features/speaking/SpeakRunner';
import { recordAnswers } from '@/lib/exam';
import type { SpeakLine } from '@/lib/speaking';

export interface KeyedLine extends SpeakLine {
  key: string;
}

/**
 * Translation of a list of sentences for the exam sprint: the first answer counts, a wrong sentence has to be typed
 * again right away; the first answers are kept (wrong ones stay on the list until right on a first try).
 */
export function ExamRunner({ lines, hint, onFinish }: { lines: KeyedLine[]; hint: 'request' | 'initials' | 'none'; onFinish: (score: number, total: number) => void }) {
  return (
    <SpeakRunner
      lines={lines}
      mode="translate"
      hint={hint}
      onFinish={(score, total, wrong) => {
        recordAnswers(
          lines.map((l) => l.key),
          wrong.map((i) => lines[i]!.key),
        );
        onFinish(score, total);
      }}
    />
  );
}
