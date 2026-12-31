import { ArrowRight, AudioLines, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { SoundCards } from '@/features/de/SoundCards';
import { useDeProgress } from '@/features/de/store';
import { PageBanner } from '@/features/hub/Hub';
import { LETTERS, SOUND_LESSONS } from '@/lib/de/sounds';

/** /de/phat-am — the alphabet and how each group of letters sounds, for a Vietnamese speaker. */
export default function DeSoundsPage() {
  const p = useDeProgress();
  const speech = useSpeech('de');
  return (
    <div className="space-y-6">
      <PageBanner icon={AudioLines} tone="sky" title="Phát âm tiếng Đức" description="Bấm vào từ để nghe. 4 bài, mỗi bài khoảng 10 phút. Cách đọc ghi bằng tiếng Việt chỉ là gần đúng, hãy nghe rồi bắt chước." />
      {speech.error && <SpeechErrorNotice error={speech.error} language="de" />}
      {SOUND_LESSONS.map((l) => (
        <section key={l.n} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              Bài {l.n}: {l.title} {p.parts[`s${l.n}`] && <CheckCircle2 className="size-5 text-success" aria-label="Đã học" />}
            </h2>
            <Button asChild size="sm" variant={p.parts[`s${l.n}`] ? 'outline' : 'default'}>
              <Link to={`/de/phat-am/${l.n}`}>
                {p.parts[`s${l.n}`] ? 'Luyện lại' : 'Học bài này'} <ArrowRight />
              </Link>
            </Button>
          </div>
          <SoundCards lesson={l} />
        </section>
      ))}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Bảng chữ cái</h2>
        <p className="text-sm text-muted-foreground">Tên từng chữ, dùng khi phải đánh vần tên của bạn.</p>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-10">
          {LETTERS.map(([l, name]) => (
            <li key={l}>
              <button type="button" onClick={() => void speech.play(`l:${l}`, l, 0.8)} className="w-full rounded-xl border bg-card p-2 text-center hover:border-primary/50 hover:bg-accent" aria-label={`Nghe chữ ${l}`}>
                <span className="block text-2xl font-bold" lang="de">
                  {l}
                </span>
                <span className="text-xs text-muted-foreground">{name}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
