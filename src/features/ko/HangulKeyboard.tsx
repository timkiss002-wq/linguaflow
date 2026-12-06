import { Delete } from 'lucide-react';
import { compose, decompose } from '@/lib/ko/hangul';
import { cn } from '@/lib/utils';

/**
 * On-screen Korean keyboard (standard 2-set layout, Shift row for ㅃㅉㄸㄲㅆㅒㅖ), for when no Korean keyboard is
 * installed. Letters are composed into blocks as they are typed: ㅎ ㅏ ㄴ → 한.
 */
const ROWS = [
  ['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'],
  ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'],
  ['ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ'],
  ['ㅃ', 'ㅉ', 'ㄸ', 'ㄲ', 'ㅆ', 'ㅒ', 'ㅖ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅢ'],
];

export function HangulKeyboard({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const press = (j: string) => onChange(compose([...decompose(value), j]));
  const back = () => onChange(compose(decompose(value).slice(0, -1)));
  return (
    <div className="space-y-1.5 rounded-xl border bg-muted/40 p-2" aria-label="Bàn phím tiếng Hàn trên màn hình">
      {ROWS.map((row, i) => (
        <div key={i} className={cn('flex flex-wrap justify-center gap-1', i === 3 && 'border-t pt-1.5')}>
          {row.map((j) => (
            <button
              key={j}
              type="button"
              disabled={disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => press(j)}
              className="h-9 min-w-9 rounded-md border bg-card px-2 text-lg shadow-sm hover:bg-accent disabled:opacity-50"
              lang="ko"
            >
              {j}
            </button>
          ))}
          {i === 2 && (
            <button type="button" disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={back} aria-label="Xoá" className="flex h-9 items-center rounded-md border bg-card px-3 shadow-sm hover:bg-accent disabled:opacity-50">
              <Delete className="size-4" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
