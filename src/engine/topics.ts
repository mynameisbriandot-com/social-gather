// The topic layer: a hand-built dictionary that maps hashtags, captions, searches, folder names and
// Instagram's own labels to about 20 categories. India-first. Fully local, explainable, no AI.
//
// Matching rules, to avoid "car" matching "cardio" or "skincare":
//  - keywords of 4 letters or fewer match a whole word, its plural, or the start of a joined hashtag
//    when followed by the plural ("cars" + "ofinstagram")
//  - longer keywords match anywhere inside a word ("supercar" in "supercarsdaily")
//
// Left out on purpose: generic words that show up on every kind of post (#explore, edit, aesthetic).
//
// Sensitive areas (health conditions, religion, politics, sexuality) are deliberately not categories:
// we never turn them into personality claims.

export const TOPICS = {
  travel: { label: 'Travel', words: ['travel', 'trip', 'wanderlust', 'backpack', 'roadtrip', 'trek', 'himalaya', 'mountains', 'beach', 'goa', 'ladakh', 'manali', 'kashmir', 'kerala', 'rajasthan', 'vacation', 'holiday', 'tourism', 'hiking', 'camping', 'flight', 'passport'] },
  food: { label: 'Food and cooking', words: ['food', 'recipe', 'cooking', 'foodie', 'chef', 'baking', 'cake', 'dessert', 'biryani', 'chai', 'coffee', 'streetfood', 'restaurant', 'cafe', 'pizza', 'burger', 'thali', 'paneer', 'momos', 'snack', 'kitchen', 'dinner', 'breakfast'] },
  fitness: { label: 'Fitness', words: ['fitness', 'gym', 'workout', 'yoga', 'running', 'runner', 'marathon', 'bodybuilding', 'calisthenics', 'protein', 'cardio', 'crossfit', 'abs', 'squat', 'deadlift', 'fitfam', 'cycling'] },
  fashion: { label: 'Fashion and beauty', words: ['fashion', 'outfit', 'ootd', 'style', 'streetwear', 'sneaker', 'saree', 'kurta', 'lehenga', 'makeup', 'skincare', 'beauty', 'hairstyle', 'nails', 'jewellery', 'jewelry', 'menswear', 'thrift'] },
  cars: { label: 'Cars and bikes', words: ['car', 'cars', 'supercar', 'automobile', 'automotive', 'motorsport', 'jdm', 'bmw', 'porsche', 'ferrari', 'lamborghini', 'mercedes', 'audi', 'mahindra', 'thar', 'bike', 'bikes', 'biker', 'motorcycle', 'royalenfield', 'ktm', 'drift', 'formula1', 'torque', 'dreamcar', 'mods'] },
  cricket: { label: 'Cricket', words: ['cricket', 'ipl', 'bcci', 'teamindia', 'viratkohli', 'kohli', 'dhoni', 'rohitsharma', 'csk', 'rcb', 'mumbaiindians', 'worldcup', 'testcricket', 't20'] },
  sports: { label: 'Football and other sports', words: ['football', 'soccer', 'messi', 'ronaldo', 'premierleague', 'laliga', 'nba', 'basketball', 'tennis', 'badminton', 'kabaddi', 'olympics', 'wwe', 'ufc', 'boxing', 'chess', 'sports'] },
  movies: { label: 'Movies and series', words: ['movie', 'movies', 'film', 'cinema', 'bollywood', 'hollywood', 'tollywood', 'kollywood', 'netflix', 'webseries', 'series', 'trailer', 'actor', 'srk', 'shahrukh', 'marvel', 'kdrama', 'ott'] },
  music: { label: 'Music', words: ['music', 'song', 'singer', 'rapper', 'hiphop', 'desihiphop', 'concert', 'guitar', 'piano', 'spotify', 'playlist', 'lofi', 'bollywoodsongs', 'arijit', 'dj', 'producer', 'band'] },
  memes: { label: 'Memes and comedy', words: ['meme', 'memes', 'funny', 'comedy', 'standup', 'lol', 'humor', 'humour', 'relatable', 'desimemes', 'sarcasm', 'jokes', 'troll'] },
  tech: { label: 'Tech and gadgets', words: ['tech', 'technology', 'gadget', 'iphone', 'android', 'smartphone', 'laptop', 'coding', 'programming', 'developer', 'startup', 'artificialintelligence', 'chatgpt', 'software', 'pcbuild', 'apple', 'samsung'] },
  gaming: { label: 'Gaming', words: ['gaming', 'gamer', 'bgmi', 'pubg', 'freefire', 'valorant', 'minecraft', 'playstation', 'xbox', 'esports', 'gta', 'fortnite', 'nintendo'] },
  photography: { label: 'Photography', words: ['photography', 'photo', 'photographer', 'camera', 'cameras', 'canon', 'nikon', 'sony', 'lens', 'portrait', 'streetphotography', 'goldenhour', 'filmphotography', 'shotoniphone'] },
  art: { label: 'Art and design', words: ['art', 'artist', 'drawing', 'painting', 'sketch', 'illustration', 'design', 'graphicdesign', 'calligraphy', 'digitalart', 'architecture', 'craft', 'pottery'] },
  study: { label: 'Learning and study', words: ['study', 'studytips', 'upsc', 'neet', 'jee', 'education', 'learn', 'learning', 'exam', 'student', 'notes', 'knowledge', 'facts', 'history', 'english', 'books', 'reading', 'science', 'psychology', 'productivity'] },
  money: { label: 'Money and business', words: ['finance', 'stock', 'stocks', 'investing', 'trading', 'crypto', 'sharemarket', 'mutualfund', 'business', 'entrepreneur', 'marketing', 'money', 'sidehustle', 'startupindia'] },
  space: { label: 'Space and science', words: ['space', 'nasa', 'isro', 'astronomy', 'astrophotography', 'galaxy', 'planet', 'rocket', 'spacex', 'universe', 'cosmos', 'physics', 'chandrayaan'] },
  pets: { label: 'Pets and animals', words: ['dog', 'dogs', 'puppy', 'cat', 'cats', 'kitten', 'pets', 'petsofinstagram', 'wildlife', 'animals', 'birds'] },
  home: { label: 'Home and interiors', words: ['interior', 'interiors', 'homedecor', 'decor', 'plants', 'gardening', 'diy', 'organizing'] },
  anime: { label: 'Anime and comics', words: ['anime', 'manga', 'naruto', 'onepiece', 'otaku', 'cosplay', 'comics', 'dragonball', 'demonslayer'] },
  dance: { label: 'Dance', words: ['dance', 'dancer', 'choreography', 'bharatanatyam', 'kathak', 'bhangra', 'garba', 'hiphopdance'] },
  quotes: { label: 'Quotes and motivation', words: ['quotes', 'motivation', 'motivational', 'inspiration', 'mindset', 'selflove', 'poetry', 'shayari', 'lifequotes', 'success'] },
} as const;

export type TopicId = keyof typeof TOPICS;
export const TOPIC_IDS = Object.keys(TOPICS) as TopicId[];

const short: Array<[string, TopicId]> = [];
const long: Array<[string, TopicId]> = [];
for (const id of TOPIC_IDS) for (const w of TOPICS[id].words) (w.length <= 4 ? short : long).push([w, id]);
const shortMap = new Map(short);

/** split text into lowercase words, keeping joined hashtags as one word */
export const wordsOf = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean);

const cache = new Map<string, TopicId[]>();

/** topics for one word or hashtag */
export function topicsOfWord(w: string): TopicId[] {
  const hit = cache.get(w);
  if (hit) return hit;
  const out = new Set<TopicId>();
  const exact = shortMap.get(w) ?? (w.endsWith('s') ? shortMap.get(w.slice(0, -1)) : undefined);
  if (exact) out.add(exact);
  for (const [k, id] of short) if (w.length > k.length + 1 && w.startsWith(k + 's')) out.add(id);
  if (w.length >= 5) for (const [k, id] of long) if (w.includes(k)) out.add(id);
  const res = [...out];
  if (cache.size < 50000) cache.set(w, res);
  return res;
}

/** topics for a phrase (a caption, a search, a folder name, an ad interest) */
export function topicsOf(text: string): TopicId[] {
  const out = new Set<TopicId>();
  for (const w of wordsOf(text)) for (const t of topicsOfWord(w)) out.add(t);
  return [...out];
}
