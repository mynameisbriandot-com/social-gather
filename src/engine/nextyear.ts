// Two slides that look forward: things to try because of what they love, and New Year resolutions.
// Suggestions are things to do, not accounts or products, so they don't go out of date.
import { discover } from './discover';
import { n, pct } from './format';
import type { YearMeasures } from './measure';
import { pickOne, pickSome } from './pick';
import type { TopicId } from './topics';

interface Plan { try: readonly string[]; resolve: readonly string[] }
export const PLANS: Record<TopicId, Plan> = {
  travel: { try: ['Take a train with a window seat and no plan', 'See one place in your own city you always skip', 'Do one trip with only a backpack', 'Catch a sunrise from a hill, not a hotel', 'Visit a state whose food you have never tried', 'Go to a small town the reels missed'], resolve: ['Visit 4 new places, one every 3 months', 'Turn one saved travel reel into a real ticket by March', 'Take one trip with the people you always say "let\'s plan" to'] },
  food: { try: ["Learn one dish from your mother or grandmother, properly", 'Cook a dish from a state you have never visited', 'Do a street food walk with three friends', 'Bake bread once, just for the smell', 'Try one new cuisine every month', 'Host a dinner where everyone brings one dish'], resolve: ['Cook one new recipe every Sunday', 'Cook 12 of the dishes you liked, one a month', 'Learn 5 dishes so well that you stop checking the recipe'] },
  fitness: { try: ['Sign up for a 5K, even if you walk half of it', 'Try a new sport for one month', 'Do a sunrise workout outdoors', 'Learn one proper pull-up', 'Take a friend along, you will both show up more', 'Try a week of yoga before bed'], resolve: ['Move for 30 minutes, 4 days a week', 'Run your first (or fastest) 10K by December', 'Do 20 push-ups before opening Instagram each morning'] },
  fashion: { try: ['Style one old piece three new ways', 'Visit a local handloom or block print market', 'Build a 10-piece wardrobe for one week', 'Get one outfit stitched to your own design', 'Try a colour you always avoid', 'Swap clothes with a friend for a week'], resolve: ['Buy less, choose better: one good piece a month', 'Find your signature look and wear it proudly', 'Rewear every outfit at least five times'] },
  cars: { try: ['Learn to do one bit of maintenance yourself', 'Plan a dawn drive on an empty road', 'Visit a motor show or a vintage car rally', 'Try a go-karting track with friends', 'Photograph a car at golden hour', 'Take a safe-riding or driving course'], resolve: ['Take one proper road trip every season', 'Start a dream-ride fund and add to it every month', 'Learn how an engine really works, part by part'] },
  cricket: { try: ['Watch one match live in a stadium', 'Start a Sunday gully match again', 'Go and cheer for a women\'s match', 'Learn to score a match by hand', 'Try bowling with your other arm', 'Watch a full day of Test cricket, no phone'], resolve: ['Play once a week, not only watch', 'See one match from the stands this year', 'Teach a younger kid your favourite shot'] },
  sports: { try: ['Join a weekend five-a-side game', 'Watch a sport you know nothing about', 'Go to a local final and pick a side', 'Learn one trick shot properly', 'Try badminton at 6 AM once', 'Get your old school team back together'], resolve: ['Play one real game every week', 'Pick one skill and train it for 100 days', 'Join a local league or club by February'] },
  movies: { try: ['Watch a film in a language you do not speak', 'See an old classic on the biggest screen you can', 'Make a one-minute film on your phone', 'Ask your parents for their favourite film, and watch it with them', 'Watch one film with no phone in the room', 'Go to a film festival, even online'], resolve: ['Watch 12 great films you have been putting off', 'Write three lines about every film you see', 'Make one short film with your friends'] },
  music: { try: ['Go to one small live gig', 'Listen to a full album, start to end', 'Learn four chords, that is hundreds of songs', 'Make a playlist for someone you love', 'Try music from a state or country you do not know', 'Sing at karaoke, badly and proudly'], resolve: ['Learn one instrument for 15 minutes a day', 'Discover one new artist every week', 'Go to three live shows this year'] },
  memes: { try: ['Go to an open mic night', 'Write down one funny thing that happens each day', 'Do five minutes of stand-up for your friends', 'Watch a live improv show', 'Make a meme only your group will get', 'Call the friend you always send memes to'], resolve: ['Make someone laugh out loud every day, in person', 'Try an open mic once before December', 'Meet the friends you only send reels to'] },
  tech: { try: ['Build one tiny tool that fixes your own problem', 'Teach someone older one useful phone trick', 'Take apart an old gadget', 'Go to a local meetup or hackathon', 'Automate one boring thing you do each week', 'Contribute one fix to an open project'], resolve: ['Finish one project and show it to people', 'Learn one new skill every quarter', 'Write or build something for 30 minutes a day'] },
  gaming: { try: ['Play a small indie game nobody told you about', 'Host a game night with real snacks', 'Try making a simple game yourself', 'Finish the game you left at 80%', 'Play a co-op game with family', 'Learn chess openings between matches'], resolve: ['Finish 6 games before buying a new one', 'Make a small game of your own', 'Play more with friends, less with strangers'] },
  photography: { try: ['Shoot a whole day in black and white', 'Take portraits of five people in your lane', 'Wake up for one blue hour before sunrise', 'Shoot one place in all four seasons', 'Use only one lens (or no zoom) for a week', 'Print your best photo and hang it up'], resolve: ['Print 12 photos this year, one every month', 'Shoot one photo a day for 100 days', 'Hold a tiny exhibition, even in your living room'] },
  art: { try: ['Draw the same cup for seven days', 'Visit a museum with only a sketchbook', 'Try a craft from your own state', 'Paint something bigger than you are used to', 'Swap a drawing with another artist', 'Learn a few letters of calligraphy'], resolve: ['Fill one sketchbook by June', 'Make something small every Sunday', 'Show your work to one new person a month'] },
  study: { try: ['Teach a friend something you just learned', 'Read one book outside your subject', 'Visit a library and stay two hours', 'Learn 10 words of a new language', 'Write one page about what you learned this week', 'Go to a free public lecture'], resolve: ['Read 12 books, one a month', 'Study for 45 minutes before opening any app', 'Learn one thing well enough to teach it'] },
  money: { try: ['Track every rupee for one month', 'Talk about money with your parents, properly', 'Sell one thing you no longer use', 'Read one classic book on saving', 'Try a no-spend weekend', 'Test a small business idea with ten people'], resolve: ['Save a little first, on the day money comes in', 'Build a safety fund, one month at a time', 'Start that side idea, small, by March'] },
  space: { try: ['Find Saturn or Jupiter with binoculars', 'Drive away from city lights for one night', 'Watch a rocket launch live', 'Learn to spot five constellations', 'Visit a planetarium', 'Stay up for one meteor shower'], resolve: ['Look up on one clear night every month', 'Learn the night sky well enough to guide a friend', 'See a planet through a telescope this year'] },
  pets: { try: ['Spend a morning at an animal shelter', 'Keep a bowl of water out for birds and strays', 'Go birdwatching once, early', 'Teach a dog one new trick', 'Visit a wildlife park, slowly', 'Help fund a street dog\'s vaccination'], resolve: ['Help one animal every month', 'Volunteer at a shelter four times this year', 'Learn the birds on your street by name'] },
  home: { try: ['Rearrange one room without buying anything', 'Grow one herb on your windowsill', 'Fix the thing you have ignored all year', 'Make one piece of decor by hand', 'Give one shelf a theme', 'Visit a local pottery or furniture market'], resolve: ['Finish one corner of your home each month', 'Keep three plants alive until December', 'Let go of one thing for every thing you bring in'] },
  anime: { try: ['Read the manga of your favourite show', 'Draw your favourite character once a week', 'Go to a comic con, in costume', 'Learn 20 words of Japanese', 'Introduce one friend to the perfect first anime', 'Watch a classic from before you were born'], resolve: ['Finish the long series you keep postponing', 'Learn to read hiragana by April', 'Make one piece of fan art every month'] },
  dance: { try: ['Take one class in a style you have never tried', 'Learn a folk dance from your state', 'Dance at a wedding before anyone asks', 'Film yourself in January and again in June', 'Join a garba or bhangra group', 'Teach someone a hook step'], resolve: ['Dance for 10 minutes every day', 'Perform once in front of real people', 'Learn one full routine every month'] },
  quotes: { try: ['Write one line a day in a notebook', 'Send a kind message to someone who helped you', 'Go to a poetry or shayari evening', 'Read one biography', 'Write a letter to yourself for next December', 'Learn one poem by heart'], resolve: ['Live one quote for a whole month', 'Write one honest page every Sunday', 'Tell one person a week what they mean to you'] },
};
const ANYONE: Plan = {
  try: ['Try one thing you have never done, every month', 'Call an old friend instead of liking their post', 'Take one photo a week you never post', 'Go somewhere new within an hour of home', 'Read ten pages before you scroll', 'Learn one skill from a video, then do it for real'],
  resolve: ['Try 12 new things, one every month', 'Meet one old friend every month', 'Turn one saved idea into a real one by March'],
};

export interface Ideas { lead: { id: TopicId; label: string } | null; /** the lead is an interest behind their number one */ hidden: boolean; items: Array<{ text: string; because: string | null }> }
/** three things to try, mostly from the interests behind their number one: they already know about that one */
export function ideas(m: YearMeasures): Ideas {
  const { lead, hidden: [a, b] } = discover(m);
  if (!lead) return { lead: null, hidden: false, items: pickSome(ANYONE.try, 3, m, 'try').map((text) => ({ text, because: null })) };
  const from = (t: { id: TopicId; label: string }, k: number, salt: string): Ideas['items'] => pickSome(PLANS[t.id].try, k, m, salt).map((text) => ({ text, because: t.label }));
  if (!a) return { lead: { id: lead.id, label: lead.label }, hidden: false, items: from(lead, 3, 'try') };
  const other = b ?? (lead.id !== a.id ? lead : null);
  return { lead: { id: a.id, label: a.label }, hidden: true, items: other ? [...from(a, 2, 'try'), ...from(other, 1, 'try2')] : from(a, 3, 'try') };
}

export interface Resolution { id: string; text: string; why: string }
/** the habit most worth dropping, if their year shows one. Kind, practical, and about phone use only */
export function badHabit(m: YearMeasures): Resolution | null {
  const t = m.totals, c = m.chronotype, T = m.time, out: Array<Resolution & { w: number }> = [];
  const add = (id: string, w: number, texts: readonly string[], why: string) => out.push({ id, w, text: pickOne(texts, m, `habit-${id}`), why });
  if (c && c.n >= 200 && c.nightShare >= 0.25) add('night', 0.5 + c.nightShare, ['Leave the phone outside the bedroom', 'Phone down by 11 PM, five nights a week', 'Swap the last scroll of the day for ten pages of a book'], `${pct(c.nightShare)} of your activity was between 10 PM and 4 AM. Sleep will thank you.`);
  if (T && T.minutesPerActiveDay >= 75) add('time', 0.45 + Math.min(0.5, T.minutesPerActiveDay / 480), ['Scroll 30 minutes less a day', 'Set a daily limit 30 minutes below today\'s', 'Keep the first 30 minutes of your day phone-free'], `You average about ${n(T.minutesPerActiveDay)} minutes a day. 30 fewer gives you back about 182 hours in a year.`);
  if (t.saves >= 200) add('saves', 0.55, ['Use one saved post every week', 'Open your saved tab every Sunday and do one thing in it', 'For every ten posts you save, try one'], `You saved ${n(t.saves)} posts this year. Some of them deserve to happen.`);
  const r = m.chats.replyMinutes;
  if (r.me !== null && r.them !== null && r.me >= 60 && r.me > r.them * 2 && t.messagesSent >= 200) add('reply', 0.6, ['Reply the same day, even with one line', 'Clear your unread chats every evening', 'Call the person you keep forgetting to answer'], `You take about ${n(r.me)} minutes to reply. They take ${n(Math.max(1, r.them))}.`);
  if (m.longestStreak >= 150) add('streak', 0.55, ['Take one day a week off Instagram', 'Keep Sundays app-free', 'Plan one offline weekend every month'], `You didn't miss a day for ${n(m.longestStreak)} days. A short break won't hurt.`);
  const best = out.sort((x, y) => y.w - x.w)[0];
  return best ? { id: best.id, text: best.text, why: best.why } : null;
}

export function resolutions(m: YearMeasures): { love: Resolution; second: Resolution; drop: Resolution | null } {
  const { lead, hidden: [a] } = discover(m);
  const love: Resolution = a
    ? { id: 'hidden', text: pickOne(PLANS[a.id].resolve, m, 'res'), why: `${a.label} made up ${pct(a.share)} of your interests. Time to take it off the screen.` }
    : lead
      ? { id: 'love', text: pickOne(PLANS[lead.id].resolve, m, 'res'), why: `Because ${lead.label.toLowerCase()} is what you love most.` }
      : { id: 'love', text: pickOne(ANYONE.resolve, m, 'res'), why: 'A good one for anybody.' };
  const second: Resolution = lead && a && lead.id !== a.id
    ? { id: 'second', text: pickOne(PLANS[lead.id].resolve, m, 'res2'), why: `Because ${lead.label.toLowerCase()} is what you love most.` }
    : { id: 'second', text: pickOne(['Share what you love with one new person a month', 'Meet a friend in person every week', 'Call someone you miss, every Sunday'], m, 'res2'), why: 'Good things are better with people.' };
  return { love, second, drop: badHabit(m) };
}
