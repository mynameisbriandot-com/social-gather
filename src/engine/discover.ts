// The interest worth telling someone about. Almost everybody likes memes, so when memes come first they are
// named, but the spotlight goes to what's hiding behind them (Klaus and a friend, 23 Dec).
import type { TopicScore, YearMeasures } from './measure';
import type { TopicId } from './topics';

/** topics so common that they say little about a person */
const COMMON: ReadonlySet<TopicId> = new Set<TopicId>(['memes']);
/** below this share of their year, a topic is noise and not an interest */
const REAL = 0.05;

export interface Discovery {
  /** the interest the story is about */
  lead: TopicScore | null;
  /** the common topic that really came first, when the lead was hiding behind it */
  behind: TopicScore | null;
  /** up to two real interests that were not their number one: the ones they may not have noticed */
  hidden: TopicScore[];
}
export function discover(m: YearMeasures): Discovery {
  const top = m.topics.evidence >= 30 ? m.topics.top : [];
  if (!top.length) return { lead: null, behind: null, hidden: [] };
  const hidden = top.slice(1).filter((t) => !COMMON.has(t.id) && t.share >= REAL).slice(0, 2);
  const behind = COMMON.has(top[0].id) && hidden.length ? top[0] : null;
  return { lead: behind ? hidden[0] : top[0], behind, hidden };
}
