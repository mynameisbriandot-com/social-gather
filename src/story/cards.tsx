// Builds the story cards from one year's numbers, in the 8-step order agreed in the plan:
// 1 your year · 2 what you consumed · 3 your interests · 4 your people · 5 patterns · 6 how you changed
// 7 your personality · 8 something you might not have noticed · then the poster.
// A card only appears when its data is strong enough; wording adapts to the numbers.

import type { InterestYear, YearMeasures } from '../engine/measure';
import { TOPICS, type TopicId } from '../engine/topics';
import { discover } from '../engine/discover';
import { personality } from '../engine/personality';
import { matchCharacter } from '../engine/characters';
import { habitLine } from '../engine/habits';
import { compareYears, headline } from '../engine/compare';
import { insights, rhythmRoast, tookRoast } from '../engine/insights';
import { couldHave } from '../engine/worldfacts';
import { charges, sentence } from '../engine/charges';
import { quip } from '../engine/quips';
import { ideas, resolutions } from '../engine/nextyear';
import { SHARED, TWIN_CLOSERS, TWIN_OPENERS, twoGoodThings, TYPE_LINES } from '../engine/praise';
import { pickOne } from '../engine/pick';
import { predictions } from '../engine/predict';
import { EVENTS_CHECKED, goodNews } from '../engine/events';
import { stack, timeLike } from '../engine/fun';
import type { Challenge, ChallengeResult } from '../engine/challenges';
import type { Capsule } from './local';
import { Bar, Framed, Hero, Note, Pair, Slip, Stitch, StitchIn, Strip } from '../art/parts';
import type { Photo, Stitched } from '../art/art';
import type { ReactNode } from 'react';
import { fitSize, tornPaper, u } from '../art/torn';
import { Big, Clock, Columns, Flow, InterestRows, LANDMARK, Radar, TYPE_PHOTO, place, splitLabel, TypeHero } from './pieces';
import type { Card } from './Player';

/** what this browser remembers about the user, for the come-back cards */
export interface Extras {
  capsule?: Capsule | null;
  /** last year's challenges, checked against this year */
  past?: { year: number; results: ChallengeResult[] } | null;
  /** challenges for next year */
  next?: Challenge[];
  /** how many different years they have opened Social Gather, this one included */
  visits?: number;
  /** top interests of every year in the export, oldest first */
  interests?: InterestYear[];
  /** days between the first and last thing in the export */
  spanDays?: number;
  /** the export starts when the account does: it's short because the account is new, not because they chose "last year" */
  sinceJoining?: boolean;
}
const ORD = ['', '1st', '2nd', '3rd'];
const ordinal = (k: number) => ORD[k] ?? `${k}th`;
const AWARD = {
  talker: { icon: 'talk' as Stitched, title: 'The Talker', what: (v: number) => `${n(v)} messages` },
  night_owl: { icon: 'owl' as Stitched, title: 'The Night Owl', what: (v: number) => `${Math.round(v * 100)}% after 11 PM` },
  reels: { icon: 'clapper' as Stitched, title: 'The Reel Dealer', what: (v: number) => `${n(v)} reels and posts shared` },
  starter: { icon: 'wave' as Stitched, title: 'The Conversation Starter', what: (v: number) => `started ${n(v)} chats` },
  ghost: { icon: 'ghost' as Stitched, title: 'The Ghost', what: (v: number) => (v ? `only ${n(v)} messages` : 'not a single message') },
};

const n = (x: number) => Math.round(x).toLocaleString('en-IN');
const pct = (x: number) => `${Math.round(x * 100)}%`;
const hour = (h: number) => (h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`);
const first = (name: string) => name.split(/\s+/)[0];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG: Record<string, string> = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' };

const CHRONO_LINE = {
  night_owl: "When everyone's asleep, you're still scrolling.",
  early_bird: 'Up before the alarm. Your phone knows it.',
  evening: 'Prime time is your time.',
  daytime: 'You keep it to daylight hours. Respect.',
};

/** things that get a marigold garland, like a new scooter in India. Never animals, food or shoes. */
const GARLAND = new Set<Photo>(['cars', 'travel', 'tech', 'gaming', 'photography', 'music', 'study', 'quotes', 'fitness', 'cricket', 'sports', 'money', 'art', 'space', 'home']);

/** a torn sheet of paper on the dark blue: certificates and court papers */
function Sheet({ seed, children }: { seed: number; children: ReactNode }) {
  return (
    <div className="sheet">
      <div className="sheet-shadow"><div className="sheet-paper" style={{ clipPath: tornPaper(seed, 2.2, 44, 60) }} /></div>
      <div className="sheet-in">{children}</div>
    </div>
  );
}

const SHAREABLE = new Set(['charges', 'resolutions', 'bigday', 'insta_file', 'collections_top', 'interests_years_0', 'interests_quarters', 'stack', 'group', 'challenges', 'past_challenges', 'messages', 'time', 'interests', 'clock', 'vs_headline', 'dimensions', 'archetype', 'character', 'predictions', 'good_news', 'years', 'poster']);

export function buildCards(m: YearMeasures, username: string, prev: YearMeasures | null = null, years: Array<{ year: number; n: number }> = [], extras: Extras = {}): Card[] {
  // a "last year" export made mid-year touches two calendar years, so go by its length in days too
  const short = !extras.sinceJoining && (years.length <= 1 || (extras.spanDays !== undefined && extras.spanDays <= 400));
  const t = m.totals;
  const cards: Card[] = [];
  const scrolled = m.scroll.estimated ?? m.scroll.counted;
  // every slide gets its funny line, on a torn note
  const ctx = { m, short, stackMetres: stack(scrolled).metres };
  const joke = (id: string) => quip(id, ctx);
  const moments = t.consumed + t.created + t.messagesReceived;

  // 1. this was your year
  cards.push({
    id: 'intro', step: 1, theme: 'ink', lightTop: true, seconds: 5,
    body: (
      <>
        <Hero h={356} seed={11} paper={[340, 322]} band={[176, 150, 276, 252]} sun={[52, 60]} photos={[
          { p: 'photography', x: -26, y: 66, w: 168, r: -9 }, { p: 'memes', x: 208, y: 54, w: 164 }, { p: 'music', x: -46, y: 158, w: 236, r: -5 }, { p: 'travel', x: 140, y: 200, w: 232, r: 3 },
        ]} />
        <Flow top={360} gap={7} justify="space-evenly">
          <p className="kicker reveal">{username ? `@${username}` : 'Your year'}</p>
          <h1 className="bigtype reveal" style={{ fontSize: u(56) }}>This was<br /><span className="hot">your {m.year}.</span></h1>
          <p className="sub reveal">{n(moments)} moments on Instagram, across {n(m.activeDays)} days. Let's see what they say about you.</p>
          <Note seed={4}>{joke('intro')}</Note>
        </Flow>
      </>
    ),
  });

  // a note they left themselves last year
  const cap = extras.capsule;
  if (cap && cap.year < m.year && cap.text.trim()) {
    cards.push({
      id: 'capsule', step: 1, theme: 'paper', seconds: 8,
      body: (
        <Flow top={60} justify="center" gap={16}>
          <Stitch s="rosette" w={70} r={-4} className="reveal" />
          <p className="kicker reveal">A message from you, {cap.year}</p>
          <Slip seed={21} className="reveal"><p className="letter">“{cap.text.trim()}”</p></Slip>
          <p className="sub reveal">You wrote this a year ago. Let's see if it came true.</p>
        </Flow>
      ),
    });
  }

  // 2. what you consumed
  if (t.consumed > 0) {
    const max = Math.max(1, ...m.monthly.map((x) => x.likes + x.saves));
    const peak = m.monthly.reduce((a, b) => (b.likes + b.saves > a.likes + a.saves ? b : a));
    cards.push({
      id: 'consumed', step: 2, theme: 'ink', seconds: 7,
      body: (
        <Flow justify="space-between" gap={6}>
          <p className="kicker reveal">What you took in</p>
          <div className="onheart">
            <Stitch s="heart" w={196} r={-5} className="reveal beat" />
            <Big w={300} max={92}>{n(t.likes)}</Big>
          </div>
          <h2 className="title reveal">double taps. And {n(t.saves)} posts saved for later.</h2>
          <Columns h={98} items={m.monthly.map((x) => ({ key: x.m, label: x.m[0], size: (x.likes + x.saves) / max, peak: x === peak }))} />
          <p className="small reveal">{MONTH_LONG[peak.m]} was your hungriest month.</p>
          {tookRoast(m, MONTH_LONG[peak.m]) && <Note seed={8} r={1}>{tookRoast(m, MONTH_LONG[peak.m])}</Note>}
        </Flow>
      ),
    });
  }

  // 2b. stack it up: posts as phone screens, next to famous heights (Klaus's idea)
  if (scrolled >= 300) {
    const S = stack(scrolled);
    const icons = Math.min(12, Math.floor(S.times));
    const icon = LANDMARK[S.landmark] ?? 'everest';
    cards.push({
      id: 'stack', step: 2, theme: 'ink', seconds: 8,
      body: (
        <>
          <Framed h={640} q={{ p: 'space', x: 270, y: 66, w: 62 }} box={[250, 74, 100, 104]}>
            <Stitch s="flame" w={98} className="flame" />
            <Stitch s="star" w={22} className="star-a" /><Stitch s="star" w={17} className="star-b" /><Stitch s="cloud" w={78} className="cloud-a" />
          </Framed>
          <Strip />
          <Flow right={122} bottom={48} gap={6} justify="space-between">
            <p className="kicker reveal">Stack it up</p>
            <div>
              <Big w={214} max={88} className="hot">{S.label}</Big>
              <h2 className="title reveal" style={{ fontSize: u(23) }}>of reels and posts</h2>
            </div>
            <p className="sub is-tight reveal">
              {m.scroll.estimated ? <>This year you scrolled past about <b>{n(scrolled)}</b> reels and posts{m.scroll.reels && m.scroll.posts ? <>: {n(m.scroll.reels)} reels and {n(m.scroll.posts)} posts</> : null}.</> : <>You liked, saved and shared <b>{n(scrolled)}</b> posts this year.</>}{' '}
              Stack them like phone screens, 14.4 cm each, and the pile is <b>{S.label}</b> tall.
            </p>
            <div>
              <h2 className="title reveal sun" style={{ fontSize: u(25) }}>{S.compare[0].toUpperCase() + S.compare.slice(1)}</h2>
              <div className="icons reveal" aria-hidden="true">
                {Array.from({ length: Math.max(1, icons) }, (_, k) => <StitchIn key={k} s={icon} w={icons > 6 ? 30 : 38} h={icons > 6 ? 26 : 36} />)}
              </div>
            </div>
            <Note seed={14} r={-2.5} className="is-small">{joke('stack')}</Note>
            {m.scroll.estimated ? <p className="tiny reveal">How we worked it out: Instagram only keeps your last few weeks of viewing. In those {m.scroll.windowDays} days you saw about {n(m.scroll.perDay ?? 0)} a day, and you opened Instagram on {n(m.activeDays)} days this year. {n(m.scroll.perDay ?? 0)} × {n(m.activeDays)} ≈ {n(scrolled)}.</p> : null}
          </Flow>
        </>
      ),
    });
  }

  // 3. your interests
  const found = discover(m);
  const strong = m.topics.top.filter((x) => x.share >= 0.03);
  const topics = (found.lead ? [found.lead, ...strong.filter((x) => x.id !== found.lead!.id)] : strong).slice(0, 4);
  if (topics.length && m.topics.evidence >= 30) {
    const lead = topics[0];
    const [word, rest] = splitLabel(lead.label);
    cards.push({
      id: 'interests', step: 3, theme: 'ink', lightTop: true,
      body: (
        <>
          <Hero h={406} seed={2} paper={[392, 368]} band={[212, 178, 326, 302]} sun={[55, 60]} photos={[place(lead.id, 184, 264, 392, 252)]} garland={GARLAND.has(lead.id) ? { y: 316 } : undefined}>
            <p className="kicker on-paper">{found.behind ? 'Hiding behind all those memes' : 'Your feed had a favourite'}</p>
            <Big as="h2" w={322} max={rest ? 72 : 88} className="on-hero hot-paper">{word}</Big>
          </Hero>
          {rest && <p className="tag tag-rest reveal">{rest}</p>}
          <Flow top={GARLAND.has(lead.id) ? 426 : 410} bottom={14} gap={4} justify="space-between">
            <div className="lead-row">
              <div><p className="bigtype sun reveal" style={{ fontSize: u(56) }}>{pct(lead.share)}</p><p className="sub is-tight reveal">{found.behind ? <>of your interests. Memes came first with {pct(found.behind.share)}, but that's everyone.</> : <>of everything we could read pointed here{topics.length > 1 ? ', with a few side quests.' : '. No contest.'}</>}</p></div>
              <Note seed={6} r={2.5} className="is-small">{joke('interests')}</Note>
            </div>
            {topics.length > 1 && <div className="others reveal">{topics.slice(1).map((x) => <div key={x.id}><StitchIn s={x.id} w={40} h={34} /><span>{splitLabel(x.label)[0]} <b>{pct(x.share)}</b></span></div>)}</div>}
            <p className="tiny reveal">Mostly from what you liked, plus your saves, searches and shares.</p>
          </Flow>
        </>
      ),
    });
  }
  // things to try because of what they love (took the place of "most liked accounts", which told them little)
  const I = ideas(m);
  const topicOf = (label: string | null | undefined) => (Object.keys(TOPICS) as TopicId[]).find((id) => TOPICS[id].label === label);
  cards.push({
    id: 'ideas', step: 3, theme: 'paper', seconds: 9,
    body: (
      <Flow justify="space-between" gap={10}>
        <div className="head-row">
          <div><p className="kicker reveal">Picked for you</p>
            <h2 className="title is-large reveal">{I.lead ? I.hidden ? <>You're into <span className="hot">{I.lead.label.toLowerCase()}</span> more than you think.</> : <>You clearly love <span className="hot">{I.lead.label.toLowerCase()}</span>. Try this next.</> : 'Three things worth trying next.'}</h2></div>
          <div className="reveal"><StitchIn s={I.lead?.id ?? 'kite'} w={108} h={108} r={5} /></div>
        </div>
        <div className="slips reveal">
          {I.items.map((x, k) => (
            <Slip key={x.text} seed={31 + k} r={[-0.8, 0.7, -0.5][k % 3]}>
              <div className="numbered"><i>{k + 1}</i><span>{x.text}{x.because && x.because !== I.lead?.label ? <small>For your {x.because.toLowerCase()} side</small> : null}</span>{topicOf(x.because) && x.because !== I.lead?.label ? <StitchIn s={topicOf(x.because)!} w={34} h={34} /> : null}</div>
            </Slip>
          ))}
        </div>
        <Note seed={9} yellow r={1.5}>{pickOne(['Do one, then tell us next year how it went.', 'Pick the one that scares you a little.', 'Take a friend along. It counts double.', 'The best posts start with a real day out.'], m, 'ideas')}</Note>
      </Flow>
    ),
  });

  // top 3 collections: what's in them (reels or posts, and what about)
  if (m.folders.count >= 2) {
    const top3 = m.folders.list.filter((c) => c.items > 0).slice(0, 3);
    const reels = top3.reduce((a, c) => a + c.reels, 0), all = top3.reduce((a, c) => a + c.items, 0);
    const byTopic = new Map<string, number>();
    for (const c of top3) if (c.topic) byTopic.set(c.topic, (byTopic.get(c.topic) || 0) + c.items);
    const lead = [...byTopic].sort((a, b) => b[1] - a[1])[0]?.[0];
    const kind = (c: { reels: number; posts: number }) => (c.reels > c.posts * 1.5 ? 'mostly reels' : c.posts > c.reels * 1.5 ? 'mostly posts' : 'reels and posts');
    const TEASE: Record<string, string> = {
      'Food and cooking': "You'll cook all of these. Someday. Probably.",
      Travel: "A travel plan for every long weekend till 2040.",
      Fitness: 'The workouts are saved. The gym visits, not so much.',
      'Fashion and beauty': 'A whole wardrobe, saved one post at a time.',
      'Cars and bikes': 'Dream garage: fully planned. Budget: pending.',
      'Learning and study': 'Saved to learn later. Later is still loading.',
      'Money and business': "Saving finance tips: the only saving that's happening.",
      'Home and interiors': 'Your dream home is ready. In your saved tab.',
      'Memes and comedy': "Saved so you can send them at the perfect moment. You never do.",
    };
    if (top3.length >= 2 && all >= 10) {
      cards.push({
        id: 'collections_top', step: 3, theme: 'ink', seconds: 8,
        body: (
          <>
            <Hero h={226} seed={17} band={[110, 92, 186, 200]} sun={[50, 64]} photos={[place('chest', 180, 136, 236, 150)]} />
            <Flow top={222} gap={7} justify="space-between">
              <p className="kicker reveal">Your top collections</p>
              <h2 className="title reveal">{lead && byTopic.get(lead)! >= all * 0.5 ? <>Your saves say one thing: <span className="hot">{lead.toLowerCase()}</span>.</> : lead ? <>Mostly <span className="hot">{lead.toLowerCase()}</span>, with a side of everything.</> : <>Where your saves really go.</>}</h2>
              <div className="ranked reveal">
                {top3.map((c, k) => (
                  <div key={c.name}><i>{k + 1}</i><span><b>{c.name}</b><small>{n(c.items)} saved · {kind(c)}{c.topic && !c.named ? ` · looks like ${c.topic.toLowerCase()}` : ''}</small></span></div>
                ))}
              </div>
              <p className="small reveal">{m.folders.sortedShare >= 0.6 ? `${pct(m.folders.sortedShare)} of this year's saves went into a collection. You don't just save, you curate.` : m.folders.count >= 5 && m.folders.sortedShare < 0.35 ? `${m.folders.count} collections, yet ${pct(1 - m.folders.sortedShare)} of this year's saves never made it into one. Big plans.` : `${m.folders.count} collections in total.`}</p>
              <Note seed={12}>{(lead && TEASE[lead]) ?? (reels > all / 2 ? `${pct(reels / all)} of it is reels. You save videos you'll never rewatch. Classic.` : 'Organised enough to make collections. Not enough to open them.')}</Note>
            </Flow>
          </>
        ),
      });
    }
  }
  if ((m.folders.count > 0 || (t.saves >= 200 && m.folders.fileFound)) && !cards.some((c) => c.id === 'collections_top')) {
    const f = m.folders;
    const curator = f.count > 0 && f.sortedShare >= 0.6;
    const ambitious = f.count >= 5 && f.sortedShare < 0.35;
    cards.push({
      id: 'folders', step: 3, theme: 'paper',
      body: (
        <>
          <Hero h={330} seed={19} band={[150, 126, 262, 250]} sun={[50, 60]} photos={[place('chest', 180, 190, 300, 200)]} />
          <Flow top={330} gap={10} justify="space-evenly">
            <p className="kicker reveal">{f.count === 0 ? 'Saved posts' : 'Saved collections'}</p>
            {curator ? (
              <>
                <h2 className="title is-large reveal">You don't just save. You <span className="hot">curate.</span></h2>
                <p className="sub reveal"><b>{pct(f.sortedShare)}</b> of your saves went straight into a collection. "{f.biggest?.name}" is the biggest, with {n(f.biggest?.items || 0)} posts.</p>
              </>
            ) : ambitious ? (
              <>
                <h2 className="title is-large reveal">{f.count} collections. <span className="hot">Big plans.</span></h2>
                <p className="sub reveal">Then {pct(1 - f.sortedShare)} of your saves never made it into one. The ambitious organiser.</p>
              </>
            ) : f.count === 0 ? (
              <>
                <h2 className="title is-large reveal"><span className="hot">{n(t.saves)}</span> saves. Zero collections.</h2>
                <p className="sub reveal">You're keeping everything, just in case. A true digital hoarder.</p>
              </>
            ) : (
              <>
                <h2 className="title is-large reveal">"{f.biggest?.name}" is where your saves live.</h2>
                <p className="sub reveal">{n(f.biggest?.items || 0)} posts in it, across {f.count} collections.</p>
              </>
            )}
            <Note seed={13} yellow>{joke('folders')}</Note>
          </Flow>
        </>
      ),
    });
  }
  if (m.soundtrack && m.soundtrack.songs.length >= 3) {
    const s = m.soundtrack;
    cards.push({
      id: 'soundtrack', step: 3, theme: 'ink',
      body: (
        <>
          <Hero h={262} seed={23} band={[104, 86, 206, 222]} sun={[50, 60]} photos={[{ p: 'cassette', x: 46, y: 66, w: 268, r: -4 }]} />
          <p className="tape-label">{m.year} on repeat</p>
          <Flow top={264} gap={8} justify="space-between">
            <h2 className="title is-large reveal">Your soundtrack</h2>
            <div className="ranked is-plain reveal">
              {s.songs.slice(0, 5).map((x, k) => (
                <div key={k}><i>{k + 1}</i><span><b>{x.title}</b><small>{x.artist}</small></span></div>
              ))}
            </div>
            <Note seed={15} r={1.5}>{joke('soundtrack')}</Note>
          </Flow>
        </>
      ),
    });
  }

  // 4. your people: how much you talked
  const sentAll = m.messagesAllTime.sent, recAll = m.messagesAllTime.received;
  if (t.messagesSent + t.messagesReceived >= 50) {
    const share = t.messagesSent / (t.messagesSent + t.messagesReceived);
    const sinceYear = m.messagesAllTime.since ? new Date(m.messagesAllTime.since).getFullYear() : m.year;
    cards.push({
      id: 'messages', step: 4, theme: 'paper', seconds: 7,
      body: (
        <>
          <Hero h={424} seed={27} band={[196, 150, 330, 300]} sun={[78, 58]} photos={[{ p: 'postbox', x: 224, y: 58, w: 118 }]} />
          <Flow right={136} gap={6}>
            <p className="kicker reveal">Your inbox in {m.year}</p>
            <div style={{ marginTop: u(18) }}><Big w={194} max={64}>{n(t.messagesSent)}</Big><p className="sub is-tight reveal"><b>messages sent</b></p></div>
          </Flow>
          <Flow top={326} right={136}>
            <div className="on-tear"><Slip seed={41} r={-1.5} className="reveal"><Big w={168} max={56} className="hot">{n(t.messagesReceived)}</Big><p className="sub is-tight"><b>messages received</b></p></Slip></div>
          </Flow>
          <Flow top={428} gap={5} justify="space-between">
            <div className="split reveal" aria-hidden="true"><Bar t="ink" size={share * 100} /><Bar t="red" size={100 - share * 100} /></div>
            <p className="sub reveal">{share >= 0.55 ? 'You talk more than you listen. Main character energy.' : share <= 0.45 ? 'People talk, you listen. The friend everyone texts.' : 'Almost perfectly even. A rare, balanced texter.'}</p>
            {sinceYear < m.year && sentAll + recAll > t.messagesSent + t.messagesReceived && (
              <p className="small reveal">Since {sinceYear}: {n(sentAll)} sent and {n(recAll)} received. That's {n(sentAll + recAll)} messages in total.</p>
            )}
            <Note seed={16} yellow>{joke('messages')}</Note>
          </Flow>
        </>
      ),
    });
  }

  // 4b. group chat wrapped
  const G = m.group;
  if (G && G.awards.length >= 2) {
    cards.push({
      id: 'group', step: 4, theme: 'ink', seconds: 9,
      body: (
        <Flow gap={8} justify="space-between">
          <div className="head-row">
            <div><p className="kicker reveal">Group chat wrapped</p><h2 className="title is-large reveal">{G.title}</h2>
              <p className="sub reveal" style={{ marginTop: u(8) }}>{n(G.messages)} messages, {G.members} people. You sent {pct(G.mineShare)}{G.myRank ? `, #${G.myRank} in the group` : ''}.</p></div>
            <Stitch s="trophy" w={106} r={6} className="reveal" />
          </div>
          <div className="awards reveal">
            {G.awards.map((a) => (
              <div key={a.id}><StitchIn s={AWARD[a.id].icon} w={46} h={44} /><span><small>{AWARD[a.id].title}</small><b>{a.name === 'You' ? 'You!' : first(a.name)}</b></span><em>{AWARD[a.id].what(a.value)}</em></div>
            ))}
          </div>
          <Note seed={18} r={1.5}>{joke('group')}</Note>
        </Flow>
      ),
    });
  }

  // 4. your people ("Your person" slide removed at Klaus's request; the poster still names them)
  const person = m.chats.top.find((c) => !c.group);
  if (m.oldestFriend && m.oldestFriend.years >= 1) {
    const o = m.oldestFriend;
    const since = new Date(o.since).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    cards.push({
      id: 'oldest', step: 4, theme: 'ink', lightTop: true,
      body: (
        <>
          <Hero h={318} seed={33} paper={[300, 282]} band={[146, 122, 232, 214]} sun={[50, 56]} photos={[{ p: 'food', x: -52, y: 96, w: 234, r: -4 }, { p: 'sports', x: 400, y: 0, w: 1 }, { p: 'food', x: 178, y: 72, w: 226, flip: true }].filter((q) => q.p === 'food') as never} />
          <Flow top={318} gap={8} justify="space-evenly">
            <p className="kicker reveal">Your oldest friendship</p>
            <Big className="hot" max={84}>{`${Math.floor(o.years)} year${Math.floor(o.years) === 1 ? '' : 's'}`}</Big>
            <h2 className="title reveal">You and <span className="sun">{first(o.name)}</span> have been talking since {since}.</h2>
            <p className="sub reveal">And still going: {n(o.messagesThisYear)} messages this year.</p>
            <Note seed={20}>{joke('oldest')}</Note>
          </Flow>
        </>
      ),
    });
  }
  if (m.chats.starts.all >= 30) {
    const share = m.chats.starts.mine / m.chats.starts.all;
    cards.push({
      id: 'starter', step: 4, theme: 'paper',
      body: (
        <>
          <Hero h={286} seed={35} band={[128, 104, 218, 200]} sun={[50, 58]} photos={[{ p: 'tech', x: 30, y: 82, w: 300, r: -6 }]} />
          <Flow top={284} gap={8} justify="space-evenly">
            <p className="kicker reveal">Who texts first?</p>
            <Big className="hot" max={112}>{pct(share)}</Big>
            <h2 className="title reveal">{share >= 0.55 ? 'of conversations were started by you. Somebody has to.' : share <= 0.4 ? 'of conversations were started by you. People come to you.' : 'of conversations were started by you. Fair and square.'}</h2>
            {m.chats.groupShare >= 0.3 && <p className="sub reveal">And {pct(m.chats.groupShare)} of your messages were in group chats.</p>}
            <Note seed={22} yellow r={1.5}>{joke('starter')}</Note>
          </Flow>
        </>
      ),
    });
  }

  // 5. patterns
  if (m.chronotype) {
    const c = m.chronotype;
    cards.push({
      id: 'clock', step: 5, theme: 'ink',
      body: (
        <>
          <Hero h={640} seed={37} band={[300, 270, 420, 396]} sun={[74, 56]} photos={[c.kind === 'night_owl' || c.kind === 'evening' ? { p: 'owl', x: 226, y: 214, w: 132 } : c.kind === 'early_bird' ? { p: 'rooster', x: 172, y: 236, w: 214 } : { p: 'pets', x: 214, y: 250, w: 168 }]} />
          <Flow gap={7} justify="space-between">
            <div>
              <p className="kicker reveal">Your clock</p>
              <Big as="h2" max={76}>{`${c.label}.`}</Big>
              <p className="sub reveal" style={{ marginTop: u(8) }}>{CHRONO_LINE[c.kind]} You're busiest around {hour(c.peakHour)}.</p>
            </div>
            <Clock hourly={m.hourly} peak={c.peakHour} />
            <Note seed={24} r={1.5}>{joke('clock')}</Note>
          </Flow>
        </>
      ),
    });
  }
  if (m.time && m.time.hours >= 5) {
    const T = m.time;
    const days = Math.floor(T.hours / 24);
    const hrs = Math.floor(T.minutesPerActiveDay / 60), mins = T.minutesPerActiveDay % 60;
    const daily = hrs ? `${hrs} hr ${mins} min` : `${mins} min`;
    const longest = T.longestDay ? new Date(`${T.longestDay}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' }) : null;
    cards.push({
      id: 'time', step: 5, theme: 'paper', seconds: 9,
      body: (
        <>
          <Hero h={420} seed={39} band={[206, 176, 318, 294]} sun={[80, 58]} photos={[{ p: 'hourglass', x: 212, y: 62, w: 146 }]} />
          <Flow gap={8} bottom={222} right={146} justify="space-between">
            <div><p className="kicker reveal">Time on Instagram</p>
              <Big w={184} max={50} className="hot">{daily}</Big>
              <h2 className="title reveal" style={{ fontSize: u(23) }}>a day, on average.</h2></div>
            <div className="on-tear"><Slip seed={43} r={-1.5} className="reveal"><p className="sub is-tight"><b>{n(T.hours)} hours in {m.year}{days >= 1 ? `: ${days} full day${days === 1 ? '' : 's'}` : ''}.</b></p></Slip></div>
          </Flow>
          <Flow top={430} gap={7} justify="space-between">
            {timeLike(T.hours).length > 0 && <p className="sub is-tight reveal">That's like {timeLike(T.hours).join(', or ')}.{longest && T.longestMinutes >= 30 && T.longestMinutes < 240 ? ` Longest sitting: about ${T.longestMinutes} minutes on ${longest}.` : ''}</p>}
            <Note seed={26} yellow>{joke('time')}</Note>
            <p className="tiny reveal">
              {T.method === 'viewing'
                ? `How we worked it out: your last ${T.windowDays} days of viewing history show about ${T.windowMinutesPerDay} minutes a day, ${T.factor}x what your likes, saves and messages alone show. We scaled the rest of your year by the same amount.${(T.windowMinutesPerDay ?? 0) >= T.minutesPerActiveDay * 2 ? ' Those weeks were much busier than the rest of your year.' : ''}`
                : 'Counted from your likes, saves, messages and posts. Quiet scrolling isn\'t recorded in the export, so the real number is probably higher.'}
            </p>
          </Flow>
        </>
      ),
    });
  }
  if (m.peakMonth && m.longestStreak >= 3) {
    cards.push({
      id: 'rhythm', step: 5, theme: 'ink', seconds: 7,
      body: (
        <>
          <Strip />
          <Flow gap={10} bottom={56} justify="space-between">
            <p className="kicker reveal">Your rhythm</p>
            <div className="onflame"><Stitch s="flame" w={176} r={180} className="reveal beat" /><Big w={250} max={150}>{String(m.longestStreak)}</Big></div>
            <h2 className="title is-large reveal">days in a row without a break.</h2>
            {rhythmRoast(m) && <Note seed={28} r={-2}>{rhythmRoast(m)}</Note>}
            <p className="small reveal">{MONTH_LONG[m.peakMonth.m]} was your loudest month{m.quietMonth ? `, ${MONTH_LONG[m.quietMonth.m]} the quietest` : ''}.</p>
          </Flow>
        </>
      ),
    });
  }

  if (m.busiestDay && m.activeDays >= 30) {
    const B = m.busiestDay;
    const normal = Math.max(1, Math.round(m.weekday.reduce((a, x) => a + x.n, 0) / m.activeDays));
    const wk = [...m.weekday].sort((a, b) => b.n - a.n)[0];
    const LONG: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
    if (B.n >= normal * 1.5 && B.n >= 20) {
      cards.push({
        id: 'bigday', step: 5, theme: 'paper', seconds: 7,
        body: (
          <Flow gap={10} justify="space-between">
            <p className="kicker reveal">Your wildest day</p>
            <div className="dayleaf reveal">
              <Stitch s="bang" w={150} className="leaf-bang" />
              <div className="leaf"><p>{new Date(`${B.day}T12:00:00`).toLocaleDateString('en-IN', { month: 'long' })}</p><b>{Number(B.day.slice(8))}</b></div>
            </div>
            <h2 className="title is-large reveal">{n(B.n)} likes, saves and messages in one day.</h2>
            <p className="sub reveal">Your normal day is about {n(normal)}. Your favourite day of the week is {LONG[wk.d] ?? wk.d}.</p>
            <Note seed={30} yellow r={1.5}>{joke('bigday')}</Note>
          </Flow>
        ),
      });
    }
  }

  // 6a. an All time export: every year at a glance
  if (years.length >= 3) {
    const ys = [...years].sort((a, b) => a.year - b.year);
    const maxN = Math.max(...ys.map((y) => y.n));
    const peakY = ys.find((y) => y.n === maxN)!;
    const fav = found.lead;
    const facts = couldHave(fav?.id, ys.length, ys[0].year, m.totals.likes + m.activeDays * 7 + m.longestStreak);
    cards.push({
      id: 'years', step: 6, theme: 'ink', seconds: 10,
      body: (
        <Flow gap={8} justify="space-between">
          <p className="kicker reveal">Your Instagram years</p>
          <h2 className="title is-large reveal">You've been here since {ys[0].year}. That's <span className="hot">{ys.length} years</span> of you.</h2>
          <Columns h={facts.length === 2 ? 150 : 260} items={ys.map((y) => ({ key: String(y.year), label: `'${String(y.year).slice(2)}`, size: y.n / maxN, peak: y === peakY }))} />
          <p className="sub reveal">{peakY.year === m.year ? `And ${m.year} was your biggest year yet.` : `${peakY.year} was your biggest year.`}</p>
          {facts.length === 2 && (
            <div className="slips reveal">
              <p className="small">In those {ys.length} years{fav ? `, for someone into ${fav.label.toLowerCase()}` : ''}:</p>
              {facts.map((f, k) => <Slip key={f} seed={51 + k} r={k ? 0.7 : -0.7}><p className="sub is-tight">{f}</p></Slip>)}
            </div>
          )}
        </Flow>
      ),
    });
  }

  // 6b. you vs last year (needs an export that covers last year)
  const C6 = prev ? compareYears(m, prev) : null;
  const H6 = C6 ? headline(C6, m) : null;
  if (C6 && H6) {
    cards.push({
      id: 'vs_headline', step: 6, theme: 'ink', seconds: 6,
      body: (
        <>
          <div className="wide-pair reveal"><Pair p={m.topics.top[0]?.id ?? 'pets'} w={360} h={268} left={String(C6.prevYear)} right={String(m.year)} /></div>
          <Flow top={326} gap={12} justify="space-evenly">
            <p className="kicker reveal">{C6.prevYear} vs {m.year}</p>
            <h2 className="title is-large reveal">{H6.line}</h2>
            <p className="sub reveal">{H6.why}</p>
            <Note seed={32}>{joke('vs_headline')}</Note>
          </Flow>
        </>
      ),
    });
    const list = C6.changes.slice(0, 4);
    if (list.length >= 2) {
      cards.push({
        id: 'vs_list', step: 6, theme: 'paper', seconds: 7,
        body: (
          <Flow gap={12} justify="space-between">
            <div><p className="kicker reveal">Compared with {C6.prevYear}</p>
            <h2 className="title is-large reveal">What changed the most</h2></div>
            <div className="slips reveal">
              {list.map((x, k) => (
                <Slip key={x.key} seed={61 + k} r={k % 2 ? 0.5 : -0.5}>
                  <div className="numbered"><Stitch s={x.up ? 'up' : 'down'} w={32} /><span>{x.line[0].toUpperCase() + x.line.slice(1)}<small>{x.why}</small></span></div>
                </Slip>
              ))}
            </div>
            {(C6.person || C6.clock) ? (
              <p className="sub reveal">
                {C6.person ? `Your person went from ${C6.person.from} to ${C6.person.to}. ` : ''}
                {C6.clock ? `Your clock went from ${C6.clock.from.toLowerCase()} to ${C6.clock.to.toLowerCase()}.` : ''}
              </p>
            ) : <span />}
          </Flow>
        ),
      });
    }
  }

  // 7. your digital personality
  const P = personality(m);
  const sureEnough = P.confidence >= 0.35;
  if (sureEnough) {
    const shown = P.dims;
    const topDim = [...shown].filter((d) => d.confidence >= 0.35).sort((a, b) => b.score - a.score)[0];
    cards.push({
      id: 'dimensions', step: 7, theme: 'ink', seconds: 7,
      body: (
        <>
          <Strip />
          <Flow gap={8} bottom={54} justify="space-between">
            <div><p className="kicker reveal">Your digital personality</p>
            <h2 className="title is-large reveal">Six sides of you, measured from {m.year}.</h2></div>
            <Radar dims={shown} />
            <p className="sub reveal">Strongest: <b className="sun">{topDim.label.toLowerCase()} ({topDim.score}/100)</b>. Based on your behaviour, not a test.</p>
            <Note seed={34} r={1.2}>{joke('dimensions')}</Note>
          </Flow>
        </>
      ),
    });
    cards.push({
      id: 'archetype', step: 7, theme: 'ink', lightTop: true, seconds: 8,
      body: (
        <>
          <TypeHero id={P.archetype.id} name={P.archetype.name} />
          <Flow top={400} gap={8} justify="space-evenly">
            <h2 className="title is-large reveal">aka <span className="sun">{P.archetype.aka}</span></h2>
            <p className="sub reveal">{pickOne(TYPE_LINES[P.archetype.id] ?? [P.archetype.line], m, 'type')}{P.modifier ? ` Also ${P.modifier}.` : ''}</p>
            <div className="labels reveal">{P.stamps.map((x, k) => <span key={x} style={{ rotate: `${[-1.5, 1, -0.6, 1.4][k % 4]}deg` }}>{x}</span>)}</div>
          </Flow>
        </>
      ),
    });
    const C = matchCharacter(m, P);
    const both = C.shared[0];
    // the same habit in the person and the character, with the person's own number: the reason it feels right
    const bond = C.link ? habitLine(C.link, m) : both ? pickOne(SHARED[both.dim][both.how], m, 'twin') : pickOne(TWIN_OPENERS, m, 'twin');
    const good = twoGoodThings(m, C.link?.id);
    const called = /^(Nikumbh|Vishnu|Uncle|Dr\.|Sachiv|Jeetu|Sandeep|Munna|Babu|Majnu|MC|Doc|Baby|Snow)\b/.test(C.character.name) ? C.character.name : first(C.character.name);
    cards.push({
      id: 'character', step: 7, theme: 'ink', seconds: 11,
      shareText: `My screen twin is ${C.character.name} from ${C.character.from}. Who's yours? Find out on Social Gather.`,
      body: (
        <Sheet seed={71}>
          <h3 className="cert-title reveal">Character Certificate</h3>
          <div className="reveal"><Pair p={C.topic?.id ?? TYPE_PHOTO[P.archetype.id] ?? 'pets'} w={292} h={142} left="You" right={called} /></div>
          <p className="typed reveal">This certifies that your screen twin is</p>
          <Big as="h2" w={290} max={46} className="hot-paper twin-name">{C.character.name}</Big>
          <p className="cert-from reveal">of {C.character.from}{C.topic ? `, because you love ${C.topic.label.toLowerCase()}` : ''}</p>
          <p className="cert-why reveal">{C.character.why[0].toUpperCase() + C.character.why.slice(1)}.</p>
          <p className="cert-bond reveal">{bond}</p>
          <div className="cert-good reveal">
            <p>Two good things about you</p>
            {good.map((g) => <div key={g.id}><b>{g.line}</b><span>{g.proof}</span></div>)}
          </div>
          <div className="cert-sign reveal">
            <Stitch s="rosette" w={38} r={-4} />
            <div><i>Your Thumb</i><small>{pickOne(TWIN_CLOSERS, m, 'closer')}</small></div>
            <em className="stamp">Verified</em>
          </div>
        </Sheet>
      ),
    });
  } else {
    cards.push({
      id: 'personality', step: 7, theme: 'ink', seconds: 5,
      body: (
        <>
          <Hero h={330} seed={45} band={[140, 116, 236, 220]} sun={[42, 58]} photos={[place('padlock', 180, 188, 250, 236)]} />
          <Flow top={334} gap={12} justify="space-evenly">
            <p className="kicker reveal">Your digital personality</p>
            <h2 className="title is-large reveal">Not enough activity this year to read your personality honestly.</h2>
            <p className="sub reveal">Try an "All time" export, or a busier year.</p>
          </Flow>
        </>
      ),
    });
  }

  // 8. things you might not have noticed, then next year
  insights(m, 2).filter((x) => x.id !== 'streak').slice(0, 1).forEach((x, k) => {
    cards.push({
      id: `noticed_${x.id}`, step: 8, theme: 'paper', seconds: 7,
      body: (
        <Flow gap={16} justify="center">
          <Stitch s="eye" w={210} r={-3} className="reveal" />
          <p className="kicker reveal">{k === 0 ? 'Something you might not have noticed' : 'And one more thing'}</p>
          <h2 className="title is-large reveal">{x.line}</h2>
          <p className="sub reveal">{x.why}</p>
        </Flow>
      ),
    });
  });
  const L = m.labels;
  if (L.count >= 5 && L.topics.length >= 2) {
    cards.push({
      id: 'insta_file', step: 8, theme: 'ink', seconds: 8,
      body: (
        <>
          <Hero h={262} seed={47} band={[118, 98, 204, 190]} sun={[50, 56]} photos={[{ p: 'cabinet', x: 26, y: 66, w: 308, r: -2 }]} />
          <Flow top={256} gap={8} justify="space-between">
            <p className="kicker reveal">Instagram's file on you</p>
            <Big className="hot" max={84}>{n(L.count)}</Big>
            <h2 className="title reveal">labels Instagram has quietly stuck on you.</h2>
            <div className="labels reveal">{L.topics.map((x, k) => <span key={x.id} style={{ rotate: `${[-1.5, 1, -0.6, 1.4][k % 4]}deg` }}>{x.label}</span>)}</div>
            {L.odd && <p className="sub is-tight reveal">{L.odd}? Barely anything you did this year says so. Not our guess, theirs.</p>}
            <Note seed={36} r={1.5}>{joke('insta_file')}</Note>
          </Flow>
        </>
      ),
    });
  }
  const C = charges(m);
  if (C.length >= 2) {
    cards.push({
      id: 'charges', step: 8, theme: 'ink', seconds: 11,
      body: (
        <Sheet seed={73}>
          <div className="court-head reveal"><p className="typed">Case no. {m.year}/THUMB</p><Stitch s="thumb" w={50} r={8} /></div>
          <h2 className="title is-large reveal">The people vs. your thumb</h2>
          <ol className="court reveal">
            {C.map((x) => <li key={x.id}><b>{x.title}</b><small>{x.proof}</small></li>)}
          </ol>
          <em className="stamp is-big reveal">Guilty</em>
          <Note seed={38} yellow r={-1.5}>Sentence: {sentence(m)}</Note>
        </Sheet>
      ),
    });
  }
  const past = extras.past;
  if (past && past.results.length) {
    const won = past.results.filter((r) => r.done).length;
    cards.push({
      id: 'past_challenges', step: 8, theme: 'paper', seconds: 9,
      body: (
        <Flow gap={14} justify="center">
          <p className="kicker reveal">Your {past.year} challenges</p>
          <h2 className="title is-large reveal">{won === past.results.length ? 'You did all of them. Legend.' : won ? `${won} out of ${past.results.length}. Not bad.` : 'None this time. There is always next year.'}</h2>
          <div className="slips reveal">
            {past.results.map((r, k) => <Slip key={r.id} seed={81 + k}><div className="numbered"><Stitch s={r.done ? 'star' : 'down'} w={24} /><span>{r.text}</span></div></Slip>)}
          </div>
        </Flow>
      ),
    });
  }
  const preds = predictions(m, C6);
  if (preds.length) {
    cards.push({
      id: 'predictions', step: 8, theme: 'paper', seconds: 9,
      body: (
        <>
          <Hero h={300} seed={49} band={[164, 118, 246, 226]} sun={[76, 62]} photos={[{ p: 'parrot', x: 204, y: 60, w: 164 }]} />
          <Flow gap={6} right={150} bottom={350}>
            <p className="kicker reveal">Predictions for {m.year + 1}</p>
            <h2 className="title is-large reveal">If your habits hold…</h2>
          </Flow>
          <Flow top={262} gap={9} justify="space-between">
            <div className="slips reveal">
              {preds.map((x, k) => (
                <Slip key={x.id} seed={85 + k} r={[-1, 0.8, -0.5][k % 3]}><div className="numbered"><i>{k + 1}</i><span>{x.line}<small>{x.why}</small></span></div></Slip>
              ))}
            </div>
            <Note seed={40} yellow>{joke('predictions')}</Note>
          </Flow>
        </>
      ),
    });
  }
  if (extras.next?.length) {
    cards.push({
      id: 'challenges', step: 8, theme: 'paper', seconds: 9,
      body: (
        <Flow gap={14} justify="center">
          <p className="kicker reveal">Your {m.year + 1} challenges</p>
          <h2 className="title is-large reveal">Made from your own numbers. We'll check them next year.</h2>
          <div className="slips reveal">
            {extras.next.map((c, k) => <Slip key={c.id} seed={91 + k}><div className="numbered"><Stitch s="star" w={24} /><span>{c.text}</span></div></Slip>)}
          </div>
          <p className="small reveal">Saved in this browser. Come back with next year's export to see how you did.</p>
        </Flow>
      ),
    });
  }
  const news = goodNews(found.lead ? [found.lead, ...m.topics.top.filter((x) => x.id !== found.lead!.id)] : []);
  if (news.length) {
    const lead = news[0].because; // their top interest; then show the list in calendar order
    news.sort((a, b) => a.month.localeCompare(b.month));
    cards.push({
      id: 'good_news', step: 8, theme: 'ink', seconds: 9,
      body: (
        <Flow gap={9} justify="space-between">
          <div className="head-row">
            <div><p className="kicker reveal">Good news for {m.year + 1}</p>
              <h2 className="title is-large reveal">Coming up for a <span className="hot">{TOPICS[lead].label.toLowerCase()}</span> fan like you</h2></div>
            <div className="reveal"><StitchIn s={lead} w={news.length > 2 ? 84 : 108} h={news.length > 2 ? 84 : 108} r={5} /></div>
          </div>
          <div className="dates reveal">
            {news.map((x, k) => (
              <div key={x.title}><span className="leaf is-mini" style={{ rotate: `${k % 2 ? 2 : -2}deg` }}><p>{m.year + 1}</p><b>{x.month.slice(5) ? MONTH_SHORT[Number(x.month.slice(5)) - 1] : 'Soon'}</b></span>
                <span><b>{x.title}</b><small>{x.when[0].toUpperCase() + x.when.slice(1)}. {x.note}{x.because !== lead ? ` For your ${TOPICS[x.because].label.toLowerCase()} side.` : ''}</small></span></div>
            ))}
          </div>
          <Note seed={42} r={1.5}>{joke('good_news')}</Note>
          <p className="tiny reveal">Dates as announced on {EVENTS_CHECKED}. They can change.</p>
        </Flow>
      ),
    });
  }

  // everyone leaves with resolutions: one or two for what they love, one habit to drop
  const R = resolutions(m);
  const list = R.drop ? [R.love, R.drop] : [R.love, R.second];
  cards.push({
    id: 'resolutions', step: 8, theme: 'paper', seconds: 11,
    shareText: `My ${m.year + 1} resolution: ${R.love.text}. What's yours? Made with Social Gather.`,
    body: (
      <Flow gap={10} justify="space-between">
        <div className="head-row">
          <div><p className="kicker reveal">Your {m.year + 1} resolutions</p>
            <h2 className="title is-large reveal">{pickOne([`${m.year + 1} is yours. Start here.`, 'New year. Same you, a little better.', 'Two promises worth keeping.', `Dear ${m.year + 1} you, about time.`], m, 'reshead')}</h2></div>
          <div className="reveal"><Stitch s="kite" w={82} r={10} /></div>
        </div>
        <div className="slips reveal">
          {list.map((x, k) => <Slip key={x.id} seed={95 + k} r={k ? 0.8 : -0.8}><div className="promise"><small>{x === R.drop ? 'Leave behind' : x.id === 'hidden' ? 'Take it seriously' : x.id === 'love' ? 'Do more of' : 'And also'}</small><b>{x.text}</b><span>{x.why}</span></div></Slip>)}
        </div>
        <Note seed={44} yellow r={1.5}>{R.drop ? pickOne(['You can do this. You never miss a day here, imagine that energy there.', 'Small change, big year.', 'Start on 1 January. Or tonight, if you are brave.', 'Tell a friend. Promises said out loud last longer.'].slice(m.longestStreak >= 60 ? 0 : 1), m, 'resend') : 'No bad habit found. Honestly, well done.'}</Note>
      </Flow>
    ),
  });

  // how your interests changed: across years (All time) and across this year, right before the poster
  const iy = (extras.interests ?? []).filter((x) => x.year <= m.year);
  if (iy.length >= 2) {
    const firstY = iy[0], lastY = iy[iy.length - 1];
    const same = firstY.top[0].id === lastY.top[0].id;
    // one colour per interest across all the year slides
    const colours = [...new Set(iy.flatMap((y) => y.top.map((t) => t.id)))];
    const chunks: InterestYear[][] = [];
    // one love all along: a single slide says it, no need for two
    const per = iy.length <= 10 && iy.every((y) => y.top[0].id === lastY.top[0].id && y.top[0].share >= 0.7) ? 10 : 5;
    for (let k = 0; k < iy.length; k += per) chunks.push(iy.slice(k, k + per));
    // keep the last slide from holding a single lonely year
    if (chunks.length > 1 && chunks.at(-1)!.length === 1) chunks[chunks.length - 1].unshift(chunks[chunks.length - 2].pop()!);
    chunks.forEach((chunk, k) => {
      cards.push({
        id: `interests_years_${k}`, step: 8, theme: 'ink', seconds: 9,
        body: (
          <Flow gap={12} justify="space-between">
            <div><p className="kicker reveal">How your interests changed{chunks.length > 1 ? ` · ${k + 1} of ${chunks.length}` : ''}</p>
            <h2 className="title is-large reveal">
              {k > 0 ? `${chunk[0].year} to ${chunk.at(-1)!.year}` : same ? <>{lastY.top[0].label}, every year since {firstY.year}. True love.</> : <>From <span className="hot">{firstY.top[0].label.toLowerCase()}</span> in {firstY.year} to <span className="sun">{lastY.top[0].label.toLowerCase()}</span> in {lastY.year}.</>}
            </h2></div>
            <InterestRows rows={chunk.map((y) => ({ label: String(y.year), top: y.top }))} colours={colours} />
            {chunk[0].top[0].id !== chunk.at(-1)!.top[0].id && <div className="from-to reveal"><span><StitchIn s={chunk[0].top[0].id} w={62} h={56} /><b>{chunk[0].year}</b></span><Stitch s="up" w={26} r={90} /><span><StitchIn s={chunk.at(-1)!.top[0].id} w={62} h={56} /><b>{chunk.at(-1)!.year}</b></span></div>}
          </Flow>
        ),
      });
    });
  }
  const qs = m.topics.byQuarter;
  const filled = qs.filter((q) => q.length).length;
  const sameAllYear = qs.every((q) => !q.length || (q[0].id === m.topics.top[0]?.id && q[0].share >= 0.85));
  if (filled >= 2 && m.topics.evidence >= 30 && !sameAllYear && iy.length < 2) { // the yearly slides already tell this
    const Q = ['Jan–Mar', 'Apr–Jun', 'Jul–Sep', 'Oct–Dec'];
    const firstQ = qs.find((q) => q.length)!, lastQ = [...qs].reverse().find((q) => q.length)!;
    const moved = firstQ[0].id !== lastQ[0].id;
    cards.push({
      id: 'interests_quarters', step: 8, theme: 'ink', seconds: 9,
      body: (
        <Flow gap={12} justify="space-between">
          <div><p className="kicker reveal">Your {m.year}, season by season</p>
          <h2 className="title is-large reveal">{moved ? <>You started the year into <span className="hot">{firstQ[0].label.toLowerCase()}</span> and ended it into <span className="sun">{lastQ[0].label.toLowerCase()}</span>.</> : <>{firstQ[0].label} from January to December. No distractions.</>}</h2></div>
          <InterestRows rows={qs.map((q, k) => ({ label: Q[k], top: q })).filter((r) => r.top.length)} />
          {firstQ[0].id !== lastQ[0].id && <div className="from-to reveal"><span><StitchIn s={firstQ[0].id} w={62} h={56} /></span><Stitch s="up" w={26} r={90} /><span><StitchIn s={lastQ[0].id} w={62} h={56} /></span></div>}
        </Flow>
      ),
    });
  }

  // the rest of the story, for exports that only cover this year
  if (short) {
    cards.push({
      id: 'unlock', step: 8, theme: 'paper', seconds: 12,
      body: (
        <Flow gap={10} justify="space-between">
          <div className="head-row">
            <h2 className="title is-large reveal">There's more to your story.</h2>
            <div className="reveal"><Stitch s="lock" w={70} r={6} /></div>
          </div>
          <div className="slips reveal">
            <Slip seed={101} r={-0.6}><p className="sub is-tight"><b>{m.year - 1} vs {m.year}: how you changed</b></p></Slip>
            <Slip seed={102} r={0.6}><p className="sub is-tight"><b>Your Instagram years, since day one</b></p></Slip>
            <Slip seed={103} r={-0.4}><p className="sub is-tight"><b>How far back your oldest friendship goes</b></p></Slip>
          </div>
          <ol className="steps reveal">
            <li>Instagram, Settings, Accounts Centre</li>
            <li>Your information and permissions, Export your information, Create export</li>
            <li><span>Pick Date range: <b>All time</b> and Format: <b>JSON</b></span></li>
            <li>When it's ready, drop the zip here again</li>
          </ol>
        </Flow>
      ),
    });
  }

  // the end: one line, right before the poster, so people share it
  cards.push({
    id: 'the_end', step: 9, theme: 'ink', lightTop: true, seconds: 6,
    body: (
      <>
        <Hero h={386} seed={53} paper={[366, 344]} band={[176, 146, 268, 246]} sun={[50, 56]} photos={[{ p: 'postbox', x: 0, y: 0, w: 0 }, { p: 'mic', x: 112, y: 56, w: 146, r: 6 }].filter((q) => q.w > 0) as never} />
        <Flow top={388} gap={8} justify="space-evenly">
          <p className="kicker reveal">The end. Almost.</p>
          <h2 className="title is-large reveal">Your friends have seen your Reels. <span className="hot">Now show them the damage.</span></h2>
          <Note seed={46} r={-2}>{joke('the_end')}</Note>
        </Flow>
      </>
    ),
  });

  // poster
  /** one number or name on the poster, as large as its half of the slide allows */
  const cell = (value: string, label: string) => <div><b style={{ fontSize: u(fitSize(value, 146, 22, 12)) }}>{value}</b><span>{label}</span></div>;
  cards.push({
    id: 'poster', step: 9, theme: 'ink', lightTop: true, seconds: 30,
    body: (
      <>
        <Hero h={250} seed={55} paper={[238, 220]} band={[124, 100, 204, 186]} sun={[50, 58]} photos={[place(topics[0]?.id ?? 'travel', 180, 142, 300, 178)]} />
        <Strip />
        <Flow top={246} bottom={50} gap={8} justify="space-between">
          <div><p className="kicker reveal">Social Gather · {m.year}</p>
            <Big as="h2" max={44}>{username ? `@${username}` : 'Your year'}</Big></div>
          <div className="poster reveal">
            {cell(n(t.likes), 'likes')}
            {cell(n(t.messagesSent), 'messages sent')}
            {cell(topics[0] ? splitLabel(topics[0].label)[0] : '—', found.behind ? 'hidden interest' : 'top interest')}
            {cell(sureEnough ? P.archetype.aka : '—', 'your type')}
            {cell(m.chronotype?.label ?? '—', 'your clock')}
            {cell(person ? first(person.name) : '—', 'your person')}
            {cell(sureEnough ? matchCharacter(m, P).character.name : '—', 'your screen twin')}
            {cell(m.time ? n(m.time.hours) : '—', 'hours here')}
          </div>
          {(extras.visits ?? 0) >= 2 && <p className="small reveal"><b>{ordinal(extras.visits!)} year on Social Gather</b></p>}
          <p className="tiny reveal">Made on your device. Nothing was uploaded.</p>
        </Flow>
      </>
    ),
  });

  for (const c of cards) if (SHAREABLE.has(c.id)) c.shareable = true;
  return cards;
}
