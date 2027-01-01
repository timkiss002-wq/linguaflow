import { TalkRun } from '@/features/talk/TalkRun';
import type { KoLesson } from '@/lib/ko/course';
import { koTalk } from './talk';

export const KoTalk = ({ lesson, onDone }: { lesson: KoLesson; onDone: () => void }) => <TalkRun talk={koTalk(lesson)} onDone={onDone} />;
