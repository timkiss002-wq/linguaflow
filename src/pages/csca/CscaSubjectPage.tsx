import { ArrowRight, ClipboardCheck, FileDown, RotateCcw, ScrollText } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { LessonMap, type MapNode } from '@/components/LessonMap';
import { Button } from '@/components/ui/button';
import { Tex, Vi } from '@/features/csca/Rich';
import { useCsca } from '@/features/csca/store';
import { Bar, PageBanner } from '@/features/hub/Hub';
import { ANGLES, NUMBERS, subjectBySlug, testQuestions, WORDS, type Stage } from '@/lib/csca/content';
import { dueCsca, openFixes, partKey, testKey } from '@/lib/csca/progress';

/** /zh/csca/tieng-trung and /zh/csca/toan — the 14 stages of a subject, its long test and the PDF. */
export default function CscaSubjectPage() {
  const s = subjectBySlug(useParams().subject);
  const p = useCsca();
  if (!s) return <Navigate to="/zh/csca/tieng-trung" replace />;
  const base = `/zh/csca/${s.slug}`;
  const doneParts = (t: Stage) => t.parts.filter((x) => p.parts[partKey(s.id, t.n, x.id)]).length;
  const next = s.stages.find((t) => doneParts(t) < t.parts.length);
  const finished = s.stages.filter((t) => doneParts(t) === t.parts.length).length;
  const total = testQuestions(s).length;
  const test = p.parts[testKey(s.id)];
  const due = dueCsca(p).length;
  const fixes = openFixes(p).length;
  const words = WORDS.filter((w) => w.subject === s.id);
  const learnt = words.filter((w) => p.cards[w.id]).length;
  const nodes: MapNode[] = s.stages.map((t) => {
    const done = doneParts(t);
    return {
      id: t.n,
      n: t.n,
      title: t.title,
      sub: t.zh,
      subLang: 'zh',
      hint: `Chặng ${t.n}: ${t.title} · ${done}/${t.parts.length} phần`,
      to: `${base}/${t.n}`,
      state: done === t.parts.length ? 'done' : t.n === next?.n ? 'current' : 'open',
      progress: { done, total: t.parts.length },
    };
  });
  return (
    <div className="space-y-5">
      <PageBanner
        icon={ScrollText}
        tone="sky"
        title={`Luyện thi CSCA · ${s.name}`}
        description={
          <>
            <span lang="zh">{s.zh}</span>. 14 chặng, học tới đâu làm bài tới đó: {s.id === 'zh' ? '10 từ → điền 10 câu, thêm 10 từ → điền 10 câu, rồi câu hỏi dạng đề thi.' : '10 thuật ngữ và công thức → nối nghĩa, rồi 8 câu trắc nghiệm đề tiếng Trung.'}
          </>
        }
        aside={`${finished}/${s.stages.length} chặng`}
      />
      <div className="flex flex-wrap gap-2">
        <Button asChild size="lg">
          <Link to={next ? `${base}/${next.n}` : `${base}/de-thi`}>
            {next ? `Học chặng ${next.n}: ${next.title}` : `Làm ${s.test.name.toLowerCase()}`} <ArrowRight />
          </Link>
        </Button>
        {due + fixes > 0 && (
          <Button asChild size="lg" variant="outline">
            <Link to="/zh/csca/on-tu">
              <RotateCcw /> Ôn {[due && `${due} từ`, fixes && `${fixes} câu sai`].filter(Boolean).join(' và ')}
            </Link>
          </Button>
        )}
        <Button asChild size="lg" variant="outline">
          <a href={s.pdf} download>
            <FileDown /> Tải PDF để in
          </a>
        </Button>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <LessonMap label={`Các chặng ${s.name}`} nodes={nodes} perRow={5} rowTitle={(a, b) => `Chặng ${a.n}–${b.n}`} />
        <aside className="space-y-5">
          <section className="space-y-3 rounded-2xl border bg-card p-5 shadow-soft" aria-label="Đề thi">
            <h2 className="flex items-center gap-2 font-bold">
              <ClipboardCheck className="size-5 text-primary" aria-hidden /> {s.test.name}
            </h2>
            <p className="text-sm text-muted-foreground">
              {total} câu, {s.test.minutes} phút. {s.test.note} Nên làm sau khi xong 14 chặng.
            </p>
            {test && (
              <p className="text-sm font-medium">
                Tốt nhất: {Math.round((test.score / test.total) * 100)} điểm ({test.score}/{test.total} câu)
              </p>
            )}
            <Button asChild variant={next ? 'outline' : 'default'} size="sm">
              <Link to={`${base}/de-thi`}>{test ? 'Làm lại' : 'Làm đề'} <ArrowRight /></Link>
            </Button>
          </section>
          <section className="rounded-2xl border bg-card p-5 shadow-soft" aria-label="Tiến độ">
            <Bar label={s.id === 'zh' ? 'Từ đã học' : 'Thuật ngữ đã học'} note={`${learnt}/${words.length}`} value={learnt} max={words.length} />
            <p className="mt-3 text-xs text-muted-foreground">Từ CSCA nằm ở Sổ từ CSCA riêng, không vào Sổ từ HSK và không tính vào mục tiêu từ mới mỗi ngày.</p>
          </section>
        </aside>
      </div>
      {s.id === 'toan' && <NumberTables />}
    </div>
  );
}

function NumberTables() {
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft" aria-labelledby="csca-numbers">
      <div>
        <h2 id="csca-numbers" className="font-bold">Bảng số cần thuộc</h2>
        <p className="text-sm text-muted-foreground">Phòng thi không cho dùng máy tính cầm tay.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-center">
          <tbody>
            {ANGLES.map((row, i) => (
              <tr key={i} className="border-b last:border-0">
                {row.map((c, k) => (k ? <td key={k} className="p-2"><Vi text={c} /></td> : <th key={k} scope="row" className="p-2"><Vi text={c} /></th>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {NUMBERS.map((g) => (
        <div key={g.title}>
          <h3 className="text-sm font-semibold">{g.title}</h3>
          <p className="flex flex-wrap gap-x-6 gap-y-1">
            {g.items.map((x) => <Tex key={x} tex={x.slice(1, -1)} />)}
          </p>
        </div>
      ))}
    </section>
  );
}
