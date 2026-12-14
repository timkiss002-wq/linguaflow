import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { SWITCHES, playClick, setSoundPrefs, setTypingSound, soundPrefs, typingSoundOn, type SoundPrefs } from '@/lib/ui/typing-sound';
import { cn } from '@/lib/utils';

/** Everything about the keyboard sound, used in Settings and behind the keyboard button. Kept in this browser. */
export function TypingSoundPanel() {
  const [on, setOn] = useState(typingSoundOn);
  const [prefs, setPrefs] = useState(soundPrefs);
  const change = (patch: Partial<SoundPrefs>) => {
    setSoundPrefs(patch);
    setPrefs(soundPrefs());
  };
  const row = (label: string, checked: boolean, set: (v: boolean) => void) => (
    <label className="flex items-center justify-between gap-3 text-sm font-medium">
      {label}
      <Switch checked={checked} onCheckedChange={set} aria-label={label} />
    </label>
  );

  return (
    <div className="space-y-4">
      {row('Tiếng gõ phím', on, (next) => {
        setTypingSound(next);
        setOn(next);
      })}
      <fieldset disabled={!on} className={cn('space-y-4', !on && 'opacity-50')}>
        <label className="block text-sm font-medium">
          <span className="flex justify-between">
            Âm lượng <span className="tabular-nums text-muted-foreground">{prefs.volume}%</span>
          </span>
          <input type="range" min={0} max={100} step={5} value={prefs.volume} onChange={(e) => change({ volume: Number(e.target.value) })} onPointerUp={() => playClick()} className="mt-2 w-full accent-[hsl(var(--primary))]" />
        </label>
        <div>
          <p className="text-sm font-medium">Loại phím cơ</p>
          <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Loại phím cơ">
            {SWITCHES.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={prefs.type === s.id}
                onClick={() => {
                  change({ type: s.id });
                  playClick();
                }}
                className={cn('rounded-lg border px-2 py-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', prefs.type === s.id ? 'border-primary bg-accent' : 'hover:bg-muted')}
              >
                <span className="block text-sm font-semibold">{s.name}</span>
                <span className="block text-xs text-muted-foreground">{s.note}</span>
              </button>
            ))}
          </div>
        </div>
        {row('Tiếng nhả phím', prefs.release, (release) => change({ release }))}
        {row('Space và Enter trầm hơn', prefs.bigKeys, (bigKeys) => change({ bigKeys }))}
        <Input type="text" placeholder="Gõ thử ở đây…" aria-label="Gõ thử tiếng phím" />
      </fieldset>
    </div>
  );
}
