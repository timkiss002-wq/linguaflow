import { toPinyin } from '@/lib/chinese/pinyin';
import { useHskBook } from './api';

/**
 * Under a Chinese sentence of the notebook: its pinyin, and the Vietnamese translation when it is one of the examples
 * written for the HSK list (with the words outside HSK explained). A sentence the learner added has its pinyin only.
 */
export function ZhGloss({ text, pinyin = true }: { text: string; pinyin?: boolean }) {
  const example = useHskBook().data?.examples.get(text);
  if (!pinyin && !example) return null;
  return (
    <span className="block text-muted-foreground" lang="vi">
      {pinyin && <span className="block text-[0.95em]">{toPinyin(text)}</span>}
      {example && <span className="block">{example.vi}</span>}
      {example?.notes?.map((n) => (
        <span key={n.w} className="block text-xs">
          <span lang="zh">{n.w}</span> ({n.py}): {n.vi}
        </span>
      ))}
    </span>
  );
}
