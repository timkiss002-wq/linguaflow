import { TalkRun } from '@/features/talk/TalkRun';
import type { DeLesson } from '@/lib/de/course';
import { deTalk } from './talk-data';

export const Talk = ({ lesson, onDone }: { lesson: DeLesson; onDone: () => void }) => <TalkRun talk={deTalk(lesson)} onDone={onDone} />;
