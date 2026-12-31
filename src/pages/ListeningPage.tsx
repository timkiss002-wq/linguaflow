import { ArrowRight, CheckCircle2, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { ListenPicture } from '@/features/listening/ListenPicture';
import { KIND_NAME, LESSONS, PART_NAME, SESSIONS, TRAPS, listeningDone, readStore, sessionState, trapStats, wrongIds, type Lesson } from '@/lib/listening';
import { todayKey } from '@/lib/roadmap/plan';

/** What the test asks in each part. */
const PARTS: { part: Lesson['part']; asks: string }[] = [
  { part: 1, asks: 'Hai người nói chuyện, bạn điền biểu mẫu hoặc ghi chú. Hay gài tên đánh vần và con số bị sửa lại.' },
  { part: 2, asks: 'Một người nói. Có chọn đáp án, nối thông tin và tìm chỗ trên bản đồ.' },
  { part: 3, asks: 'Hai sinh viên bàn bài. Phải nghe ra họ chốt điều gì sau khi nhắc nhiều ý.' },
  { part: 4, asks: 'Một bài giảng. Bạn điền ghi chú, mỗi chỗ một từ, băng nói liền không nghỉ.' },
];

/** Other sites, opened there: their recordings are theirs. */
const OUTSIDE = [
  { name: 'IELTS Mate', what: 'Đề nghe theo từng Part, có chấm điểm. Cần đăng ký miễn phí để luyện đầy đủ.', url: 'https://www.ielmate.com/vi/practice/listening/vol-7/test-1/section-2' },
  { name: 'IELTS-Blog · Part 3', what: 'Hai sinh viên bàn về máy nước nóng năng lượng mặt trời. Có lời thoại và đáp án.', url: 'https://www.ielts-blog.com/?p=25135' },
  { name: 'British Council · đề nghe IELTS', what: 'Từng dạng câu hỏi, có lời thoại và đáp án dạng PDF.', url: 'https://takeielts.britishcouncil.org/take-ielts/prepare/free-ielts-practice-tests/listening-2/section-3' },
  { name: 'British Council · nghe B1', what: '12 bài hội thoại và phỏng vấn, dễ hơn đề thi.', url: 'https://learnenglish.britishcouncil.org/free-resources/listening/b1' },
];

/** /luyen-nghe — today's listening, every lesson by part, and where to find more. */
export default function ListeningPage() {
  const store = readStore();
  const today = todayKey();
  const done = Boolean(store.days[today]) && listeningDone(today, today);
  const wrong = wrongIds(store).length;
  const trap = trapStats(store)[0];
  return (
    <>
      <PageHeader
        title="Listening"
        description={`Nghe từng đoạn ngắn, trả lời ngay, rồi xem lời thoại. Mỗi ngày nửa bài, khoảng 15 phút.${wrong ? ` Còn ${wrong} đoạn chưa nghe ra, sẽ quay lại trong những bài sau.` : ''}`}
        actions={
          <Button asChild variant={done ? 'outline' : 'default'}>
            <Link to={`/luyen-nghe/${today}`}>
              {done ? 'Xem bài hôm nay' : 'Nghe bài hôm nay'} <ArrowRight />
            </Link>
          </Button>
        }
      />
      <div className="space-y-8">
        {trap && (
          <p className="rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3">
            <b className="font-semibold">Bẫy bạn hay mắc nhất: {TRAPS[trap.kind].name.toLowerCase()}</b> (sai {trap.wrong}/{trap.total} đoạn). {TRAPS[trap.kind].tip}
          </p>
        )}
        {PARTS.map(({ part, asks }) => (
          <section key={part} aria-labelledby={`part-${part}`}>
            <h2 id={`part-${part}`} className="text-lg font-semibold">
              Part {part} · {PART_NAME[part]}
            </h2>
            <p className="mb-3 text-sm text-muted-foreground">{asks}</p>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {LESSONS.filter((l) => l.part === part).map((l) => (
                <li key={l.id} className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft">
                  <ListenPicture lesson={l} speaker={null} className="h-36" />
                  <div className="flex-1 space-y-1 p-4">
                    <h3 className="font-semibold leading-snug">{l.title}</h3>
                    <p className="text-sm text-muted-foreground">{l.intro}</p>
                  </div>
                  <div className="grid grid-cols-2 divide-x border-t text-sm">
                    {SESSIONS.filter((s) => s.lesson.id === l.id).map((s) => {
                      const st = sessionState(store, s);
                      return (
                        <Link key={s.id} to={`/luyen-nghe/bai/${s.id}`} aria-label={`${l.title}, nửa ${s.half}: ${KIND_NAME[s.paper.kind]}`} className="px-3 py-2.5 hover:bg-accent/60">
                          <span className="flex items-center gap-1 font-medium">
                            Nửa {s.half} {st.right === st.total && <CheckCircle2 className="size-3.5 text-success" aria-hidden />}
                          </span>
                          <span className="block text-xs text-muted-foreground">{KIND_NAME[s.paper.kind]}</span>
                          <span className="block text-xs text-muted-foreground">{st.heard ? `đúng ${st.right}/${st.total}` : 'chưa nghe'}</span>
                        </Link>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section aria-labelledby="outside">
          <h2 id="outside" className="text-lg font-semibold">
            Nghe thêm ở trang khác
          </h2>
          <p className="mb-3 text-sm text-muted-foreground">Mở ở tab mới. Kết quả làm ở đó không tính vào LinguaFlow.</p>
          <ul className="grid gap-3 sm:grid-cols-2">
            {OUTSIDE.map((o) => (
              <li key={o.url}>
                <a href={o.url} target="_blank" rel="noreferrer" className="flex h-full items-start justify-between gap-3 rounded-xl border bg-card p-4 hover:border-primary/40 hover:bg-accent/50">
                  <span>
                    <span className="font-medium">{o.name}</span>
                    <span className="block text-sm text-muted-foreground">{o.what}</span>
                  </span>
                  <ExternalLink className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
