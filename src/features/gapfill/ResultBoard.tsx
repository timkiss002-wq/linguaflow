import { Fragment } from 'react';
import { STRUCTURES, type Store } from '@/lib/gapfill';
import { ResultList } from './ResultList';

/**
 * Every sentence already answered, by topic (grammar structure). Right means right at the first check of the latest
 * time the sentence came up (box > 0); fixing it after a mistake does not count.
 */
export function ResultBoard({ store }: { store: Store }) {
  const groups = STRUCTURES.map((st) => ({
    id: st.id,
    name: st.name,
    rows: st.items.flatMap((it) => {
      const card = store.cards[it.id];
      const text = it.parts.map((p, i) => <Fragment key={i}>{typeof p === 'string' ? p : <b>{p.a[0]}</b>}</Fragment>);
      return card ? [{ id: it.id, vi: it.vi, text, right: card.box > 0 }] : [];
    }),
  })).filter((g) => g.rows.length);
  return <ResultList groups={groups} lang="en" />;
}
