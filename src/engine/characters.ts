// Character match, in three layers:
//  1. the user's strongest interest picks the WORLD (a car fan gets car-movie characters); a second interest
//     that is nearly as strong adds its world too
//  2. their HABITS from the export (night owl, first to text, keeps friends for years, sorts every save…)
//     pull them towards characters known for the same thing; see habits.ts
//  3. the six personality scores decide between the rest
// With no clear interest, a general India-first list is used, matched on habits and scores only.
//
// Fictional characters only, by name and text: no posters, photos, real people or film versions of real people.
// Each character's six scores are our own hand judgement of how they come across (0..100) in this order:
//   curiosity, creativity, social, exploration, consistency, expression
// then the habits they are known for. "why" follows the name and must be something people are proud to share.

import { HABITS, habits, type Habit, type HabitHit } from './habits';
import type { YearMeasures } from './measure';
import { DIMENSIONS, DIMS, type Dim, type Personality, type Profile } from './personality';
import { seedOf } from './pick';
import type { TopicId } from './topics';

export interface Character { name: string; from: string; why: string; traits: Profile; habits: Habit[] }
type Row = [name: string, from: string, why: string, cur: number, cre: number, soc: number, exp: number, con: number, expr: number, habits: string];

const C = (rows: Row[]): Character[] =>
  rows.map(([name, from, why, curiosity, creativity, social, exploration, consistency, expression, hs]) => ({
    name, from, why, traits: { curiosity, creativity, social, exploration, consistency, expression },
    habits: hs.split(' ').map((h) => { if (!HABITS.includes(h as Habit)) throw new Error(`unknown habit ${h} on ${name}`); return h as Habit; }),
  }));

export const GENERAL = C([
  ['Rancho', '3 Idiots', 'asks why about everything and learns for the joy of it', 95, 80, 70, 75, 55, 70, 'explorer group reply'],
  ['Bunny', 'Yeh Jawaani Hai Deewani', 'always chasing the next place and the next story', 75, 55, 75, 95, 25, 70, 'explorer stories'],
  ['Naina', 'Yeh Jawaani Hai Deewani', 'quiet, steady, and notices everything', 60, 35, 35, 35, 85, 25, 'quiet listener loyal'],
  ['Geet', 'Jab We Met', 'says everything out loud and makes every chat livelier', 55, 60, 95, 70, 40, 95, 'starter commenter stories'],
  ['Sachiv ji', 'Panchayat', 'works by day, studies by night, and never gives up on his dream', 60, 30, 45, 35, 85, 30, 'night quiet'],
  ['Jeetu Bhaiya', 'Kota Factory', 'the steady one everyone comes to', 60, 40, 80, 35, 90, 55, 'reply listener group'],
  ['Munna Bhai', 'Munna Bhai M.B.B.S.', 'can fix almost anything with a hug', 45, 45, 95, 50, 60, 80, 'reply group starter'],
  ['Jai', 'Sholay', 'says little, and would do anything for a friend', 45, 40, 50, 45, 80, 25, 'loyal quiet'],
  ['Veeru', 'Sholay', 'loud, funny, and loyal to the very end', 45, 50, 90, 60, 55, 95, 'loyal commenter starter'],
  ['Piku', 'Piku', 'runs everything for the people she loves, and speaks her mind', 50, 45, 60, 40, 90, 70, 'reply streak'],
  ['Shashi', 'English Vinglish', 'quietly learned something new and surprised everyone', 75, 55, 45, 60, 75, 35, 'reinvent comeback quiet'],
  ['Kaira', 'Dear Zindagi', 'figures life out one honest talk at a time', 65, 85, 55, 65, 35, 65, 'maker reinvent night'],
  ['Monica Geller', 'Friends', 'everything has a place, and every friend has a seat', 45, 60, 75, 35, 95, 60, 'tidy streak group'],
  ['Chandler Bing', 'Friends', 'the funniest person in every group chat', 50, 55, 85, 40, 60, 80, 'sharer commenter group'],
  ['Phoebe Buffay', 'Friends', 'follows her own weird and wonderful path', 75, 85, 65, 80, 30, 75, 'maker reinvent'],
  ['Ross Geller', 'Friends', 'knows something about everything and loves to share it', 90, 40, 60, 45, 70, 70, 'devoted commenter saver'],
  ['Jim Halpert', 'The Office', 'watches everything with a smirk and says little', 55, 50, 60, 40, 60, 30, 'quiet sharer'],
  ['Leslie Knope', 'Parks and Recreation', 'gets everyone together, and already has a plan', 70, 65, 90, 45, 95, 85, 'tidy starter early'],
  ['Sherlock Holmes', 'Sherlock', 'notices the details nobody else does', 98, 55, 20, 70, 60, 40, 'night devoted'],
  ['Hermione Granger', 'Harry Potter', 'saves to learn and remembers everything', 90, 45, 55, 45, 85, 45, 'saver tidy loyal'],
  ['Samwise Gamgee', 'The Lord of the Rings', 'the friend who never leaves your side', 40, 40, 65, 40, 95, 40, 'loyal reply streak'],
  ['Bruce Wayne', 'Batman', 'works while the city sleeps and wants no credit', 80, 55, 25, 55, 85, 20, 'night quiet devoted'],
  ['Moana', 'Moana', 'heard the sea calling, and went', 75, 60, 60, 95, 60, 65, 'explorer comeback'],
  ['Elsa', 'Frozen', 'stopped hiding and became herself', 55, 90, 30, 60, 50, 50, 'reinvent maker quiet'],
]);

const W = (rows: Row[]) => C(rows);
export const WORLDS: Record<TopicId, { name: string; characters: Character[] }> = {
  cars: { name: 'car movies', characters: W([
    ['Dom Toretto', 'Fast & Furious', 'loyal to his crew and his car, every single time', 35, 45, 80, 30, 95, 55, 'loyal group devoted'],
    ['Lightning McQueen', 'Cars', 'loves the spotlight and always finds one more gear', 40, 70, 60, 50, 40, 95, 'stories comeback'],
    ["Brian O'Conner", 'Fast & Furious', 'always looking for the next road', 70, 50, 60, 90, 35, 50, 'explorer night'],
    ['Mater', 'Cars', 'friends with everyone in town', 35, 40, 95, 45, 70, 80, 'starter commenter reply'],
    ['Letty Ortiz', 'Fast & Furious', 'fearless, and always finds her way back', 50, 45, 55, 65, 75, 55, 'comeback loyal'],
    ['Han Lue', 'Fast & Furious', 'the calmest person in any garage', 60, 50, 45, 70, 60, 20, 'night quiet'],
    ['Doc Hudson', 'Cars', 'a legend who lets the road do the talking', 50, 40, 30, 25, 90, 25, 'quiet listener early'],
    ['Baby', 'Baby Driver', 'drives to his own soundtrack', 65, 80, 25, 50, 75, 25, 'devoted maker quiet'],
    ['Sonny Hayes', 'F1', 'still races for the love of it', 60, 50, 50, 85, 60, 45, 'comeback explorer'],
  ]) },
  cricket: { name: 'cricket films', characters: W([
    ['Bhuvan', 'Lagaan', 'brings the whole village together and never gives up', 60, 55, 90, 40, 90, 75, 'group starter'],
    ['Iqbal', 'Iqbal', 'quietly practises every day while others talk', 55, 40, 25, 35, 95, 20, 'quiet streak devoted'],
    ['Arjun Talwar', 'Jersey', 'comes back for the game he loves, and for his son', 45, 40, 50, 30, 90, 35, 'comeback loyal'],
    ['Ishaan', 'Kai Po Che!', 'passionate, loud, and all about the team', 50, 50, 85, 45, 60, 90, 'commenter group devoted'],
    ['Govind', 'Kai Po Che!', 'the planner who keeps the dream running', 65, 35, 50, 35, 90, 35, 'tidy listener'],
    ['Elizabeth', 'Lagaan', 'taught a whole team the game, just because it was right', 65, 45, 60, 65, 65, 45, 'listener sharer explorer'],
    ['Gattu', 'Patiala House', 'waited years for his chance, and took it', 45, 40, 45, 35, 90, 30, 'streak comeback'],
    ['Veera', 'Dil Bole Hadippa!', 'broke every rule to play the game she loves', 65, 75, 75, 75, 55, 90, 'stories devoted starter'],
    ['Mahima', 'Mr. & Mrs. Mahi', 'found her game late, and played it fearlessly', 60, 45, 45, 65, 70, 45, 'reinvent comeback'],
    ['Anina', 'Ghoomer', 'learned the whole game again, her own way', 70, 70, 45, 55, 95, 50, 'reinvent streak'],
    ['Rustom', 'Ferrari Ki Sawaari', 'honest to the last rupee, and all heart', 40, 40, 65, 30, 85, 45, 'reply loyal'],
  ]) },
  sports: { name: 'sports films and shows', characters: W([
    ['Kabir Khan', 'Chak De! India', 'builds a team out of strangers', 55, 45, 85, 40, 90, 70, 'group comeback devoted'],
    ['Ted Lasso', 'Ted Lasso', 'believes in everyone, out loud', 60, 55, 95, 45, 75, 90, 'starter reply commenter'],
    ['Roy Kent', 'Ted Lasso', 'few words, huge heart', 40, 35, 40, 25, 85, 40, 'quiet loyal'],
    ['Rocky Balboa', 'Rocky', 'gets up early and keeps going', 30, 30, 45, 25, 98, 35, 'early streak'],
    ['Komal Chautala', 'Chak De! India', 'small, fearless, and never backs down', 50, 45, 70, 45, 60, 90, 'commenter stories'],
    ['Jaya Nigam', 'Panga', 'came back when everyone said it was over', 45, 40, 65, 45, 85, 55, 'comeback early'],
    ['Beth Harmon', "The Queen's Gambit", 'sees ten moves ahead', 85, 65, 20, 45, 75, 30, 'night devoted'],
    ['Jess Bhamra', 'Bend It Like Beckham', 'follows her dream without letting go of home', 60, 45, 60, 65, 75, 45, 'devoted reinvent'],
  ]) },
  movies: { name: 'movies and series', characters: W([
    ['Om Prakash Makhija', 'Om Shanti Om', 'lives for cinema and dreams out loud', 70, 75, 75, 60, 55, 95, 'devoted commenter'],
    ['Abed Nadir', 'Community', 'sees life as a film, and gets every reference', 85, 75, 45, 60, 70, 40, 'saver explorer quiet'],
    ['Raj', 'Dilwale Dulhania Le Jayenge', 'charming, funny, and goes all the way for love', 50, 60, 85, 80, 55, 85, 'starter explorer'],
    ['Simran', 'Dilwale Dulhania Le Jayenge', 'writes poems and dreams with her whole heart', 60, 70, 40, 45, 65, 35, 'quiet maker'],
    ['Jack Dawson', 'Titanic', 'travels light and makes every day count', 70, 85, 75, 90, 30, 65, 'maker explorer'],
    ['Amélie', 'Amélie', 'finds joy in tiny things and gives it away quietly', 80, 80, 40, 60, 60, 25, 'sharer quiet listener'],
    ['Forrest Gump', 'Forrest Gump', 'keeps running, with the kindest heart in the room', 35, 30, 55, 55, 95, 40, 'streak loyal'],
    ['Ved', 'Tamasha', 'a storyteller hiding inside an ordinary day', 70, 95, 45, 65, 35, 70, 'reinvent maker'],
    ['Joey Tribbiani', 'Friends', 'lives for the stage and his friends', 30, 60, 90, 45, 60, 90, 'group stories'],
    ['Dustin Henderson', 'Stranger Things', 'knows a little of everything and never drops a friend', 95, 65, 80, 75, 65, 75, 'loyal reply night'],
  ]) },
  music: { name: 'music films', characters: W([
    ['Murad', 'Gully Boy', 'turns what he sees into something of his own', 70, 95, 50, 50, 70, 75, 'maker night comeback'],
    ['MC Sher', 'Gully Boy', 'lifts everyone up while he shines', 60, 80, 90, 55, 65, 85, 'starter group reply'],
    ['Jordan', 'Rockstar', 'pure feeling, never in one place for long', 60, 90, 50, 80, 25, 85, 'stories reinvent'],
    ['Sebastian Wilder', 'La La Land', 'devoted to the music he loves, no matter what', 55, 85, 40, 30, 95, 60, 'devoted night'],
    ['Miguel', 'Coco', 'follows the music and never forgets his family', 70, 75, 60, 70, 60, 60, 'loyal explorer'],
    ['Dewey Finn', 'School of Rock', 'can turn any room into a band', 50, 80, 95, 50, 40, 98, 'group commenter'],
    ['Aditya Shroff', 'Rock On!!', 'came back to the music that made him', 50, 65, 55, 35, 60, 50, 'comeback loyal'],
    ['Radhe', 'Bandish Bandits', 'up before sunrise, practising', 55, 70, 35, 30, 95, 35, 'early streak devoted'],
    ['Tamanna', 'Bandish Bandits', 'star energy, and the nerve to start again', 65, 80, 70, 70, 45, 90, 'reinvent stories'],
    ['Insia', 'Secret Superstar', 'shared her voice with the world from her bedroom', 60, 90, 35, 45, 70, 50, 'maker quiet'],
    ['Joe Gardner', 'Soul', 'hears music in the smallest things', 75, 75, 50, 50, 75, 45, 'saver listener'],
  ]) },
  memes: { name: 'comedy', characters: W([
    ['Babu Rao', 'Hera Pheri', 'makes everyone laugh just by walking in', 30, 50, 75, 30, 60, 95, 'commenter group'],
    ['Raju', 'Hera Pheri', 'has a new plan every day and a joke for the rest', 65, 70, 75, 85, 25, 85, 'starter explorer'],
    ['Circuit', 'Munna Bhai M.B.B.S.', 'the most loyal friend anyone could have', 35, 40, 85, 35, 90, 60, 'loyal reply'],
    ['Basanti', 'Sholay', 'never runs out of things to say', 50, 50, 95, 50, 60, 98, 'starter commenter'],
    ['Majnu Bhai', 'Welcome', 'a proud painter, whatever the critics say', 40, 85, 55, 40, 55, 85, 'maker devoted'],
    ['Chandler Bing', 'Friends', 'the funniest person in every group chat', 50, 55, 85, 40, 60, 80, 'sharer commenter loyal'],
    ['Jake Peralta', 'Brooklyn Nine-Nine', 'turns every day into a bit', 65, 70, 85, 65, 40, 90, 'stories comeback'],
    ['Michael Scott', 'The Office', 'just wants everyone to be one big family', 35, 60, 95, 35, 65, 98, 'group stories starter'],
    ['Jim Halpert', 'The Office', 'gets the biggest laugh with one look', 55, 55, 60, 40, 60, 25, 'quiet sharer'],
    ['Ron Swanson', 'Parks and Recreation', 'says three words and wins the scene', 40, 55, 20, 20, 95, 20, 'quiet early'],
    ['Genie', 'Aladdin', 'a thousand ideas a minute, and a friend for life', 70, 95, 80, 65, 45, 95, 'maker reply sharer'],
    ['Phil Dunphy', 'Modern Family', 'finds the fun in everything', 85, 75, 80, 60, 65, 85, 'sharer saver'],
    ['Joey Tribbiani', 'Friends', 'the easiest person in the world to love', 30, 45, 90, 45, 50, 80, 'night group'],
  ]) },
  tech: { name: 'tech stories', characters: W([
    ['Tony Stark', 'Iron Man', 'builds things, shows them off, then builds better ones', 90, 95, 60, 70, 50, 95, 'night maker stories'],
    ['Richard Hendricks', 'Silicon Valley', 'brilliant, original, always building', 90, 85, 35, 55, 75, 35, 'devoted comeback'],
    ['Shuri', 'Black Panther', 'curious about everything and makes it better', 95, 90, 70, 75, 65, 75, 'explorer maker reinvent'],
    ['Moss', 'The IT Crowd', 'brilliant, kind, and completely himself', 80, 50, 35, 40, 80, 40, 'quiet devoted'],
    ['Chitti', 'Enthiran (Robot)', 'learns everything and forgets nothing', 98, 60, 45, 60, 85, 60, 'saver streak'],
    ['Q', 'James Bond', 'hands you exactly the thing you need', 80, 80, 40, 40, 85, 35, 'tidy reply'],
    ['Hiro Hamada', 'Big Hero 6', 'builds things that help his friends', 85, 90, 65, 60, 60, 60, 'loyal group maker'],
    ['Peni Parker', 'Spider-Man: Into the Spider-Verse', 'small, cheerful, and faster than any machine', 75, 75, 65, 65, 60, 70, 'starter sharer'],
  ]) },
  gaming: { name: 'gaming stories', characters: W([
    ['Parzival', 'Ready Player One', 'finds every hidden detail in every world', 95, 55, 45, 90, 70, 40, 'explorer night saver'],
    ['Art3mis', 'Ready Player One', 'plays to change the world', 80, 65, 60, 80, 65, 75, 'commenter explorer'],
    ['Vanellope', 'Wreck-It Ralph', 'fearless, creative, and races her own way', 70, 85, 70, 70, 35, 85, 'maker stories'],
    ['Ralph', 'Wreck-It Ralph', 'big heart, sticks with his friends', 40, 40, 70, 35, 85, 55, 'loyal reinvent'],
    ['Vi', 'Arcane', 'hits hard, and protects even harder', 45, 40, 65, 50, 75, 70, 'reply comeback'],
    ['Ellie', 'The Last of Us', 'tough, funny, and full of bad puns', 75, 65, 50, 75, 65, 75, 'sharer commenter'],
    ['Mario', 'Super Mario Bros.', 'never stops running to the next castle', 50, 45, 80, 80, 95, 60, 'streak starter group'],
    ['Link', 'The Legend of Zelda', 'says nothing, saves everyone', 75, 50, 20, 95, 85, 10, 'quiet explorer devoted'],
  ]) },
  photography: { name: 'photographers and artists', characters: W([
    ['Farhan Qureshi', '3 Idiots', 'happiest behind a camera, chasing light', 75, 90, 60, 70, 65, 60, 'devoted maker reinvent'],
    ['Walter Mitty', 'The Secret Life of Walter Mitty', 'a quiet observer with a huge inner world', 80, 70, 30, 75, 70, 20, 'quiet reinvent'],
    ["Sean O'Connell", 'The Secret Life of Walter Mitty', 'sometimes skips the photo to enjoy the moment', 80, 80, 30, 98, 45, 25, 'explorer listener'],
    ['Sid', 'Dil Chahta Hai', 'sees the world like a painting and keeps it to himself', 75, 95, 40, 50, 60, 35, 'quiet maker loyal'],
    ['Peter Parker', 'Spider-Man', 'snaps photos, saves the day, tells no one', 85, 75, 55, 55, 75, 30, 'night reply'],
    ['Kaira', 'Dear Zindagi', 'sees the frame before the camera does', 65, 90, 55, 70, 35, 65, 'night reinvent stories'],
    ['Mahesh', 'Maheshinte Prathikaaram', 'small-town studio, big heart', 45, 65, 60, 30, 80, 45, 'comeback loyal devoted'],
    ['Rafi', 'Photograph', 'finds something special in an ordinary Mumbai day', 55, 65, 45, 35, 95, 30, 'streak listener'],
    ['Will Byers', 'Stranger Things', 'sees what everyone else misses', 75, 85, 40, 40, 65, 30, 'saver listener'],
  ]) },
  art: { name: 'artists', characters: W([
    ['Sid', 'Dil Chahta Hai', 'sees the world like a painting and keeps it to himself', 75, 95, 40, 50, 60, 35, 'quiet loyal'],
    ['Nikumbh Sir', 'Taare Zameen Par', 'sees the talent everyone else missed', 75, 85, 75, 50, 70, 70, 'listener reply commenter'],
    ['Ishaan Awasthi', 'Taare Zameen Par', 'a whole universe in one paintbox', 95, 98, 30, 70, 35, 40, 'comeback maker'],
    ['Rapunzel', 'Tangled', 'painted every wall, then went to see the world', 85, 90, 65, 85, 70, 70, 'streak explorer maker'],
    ['Miles Morales', 'Spider-Man: Into the Spider-Verse', 'makes his own art and his own rules', 75, 90, 65, 65, 50, 70, 'night reinvent'],
    ['Jack Dawson', 'Titanic', 'sketches the world as he travels through it', 70, 90, 70, 90, 30, 60, 'explorer starter'],
    ['Phoebe Buffay', 'Friends', 'follows her own weird and wonderful path', 75, 85, 65, 80, 30, 75, 'stories group'],
    ['Edna Mode', 'The Incredibles', 'a genius who knows exactly what works', 60, 95, 40, 35, 85, 85, 'devoted tidy commenter'],
    ['Belle', 'Beauty and the Beast', 'finds the beauty others overlook', 90, 60, 45, 60, 70, 45, 'saver listener'],
  ]) },
  travel: { name: 'road-trip films', characters: W([
    ['Bunny', 'Yeh Jawaani Hai Deewani', 'always chasing the next place and the next story', 75, 55, 75, 95, 25, 70, 'explorer stories maker'],
    ['Naina', 'Yeh Jawaani Hai Deewani', 'took one trip and came home a braver person', 60, 35, 35, 45, 85, 25, 'quiet listener'],
    ['Aditi', 'Yeh Jawaani Hai Deewani', 'the wild heart of every gang', 45, 50, 85, 65, 45, 90, 'commenter group'],
    ['Arjun', 'Zindagi Na Milegi Dobara', 'learned to say yes to the world', 60, 40, 50, 70, 80, 35, 'comeback streak'],
    ['Imraan', 'Zindagi Na Milegi Dobara', 'the poet and prankster of the trip', 65, 85, 85, 70, 40, 90, 'commenter maker'],
    ['Kabir', 'Zindagi Na Milegi Dobara', 'the one who finally gets the whole gang on the road', 55, 55, 90, 60, 75, 60, 'group tidy starter'],
    ['Laila', 'Zindagi Na Milegi Dobara', 'lives in the moment and takes everyone with her', 80, 60, 75, 95, 40, 65, 'explorer early'],
    ['Geet', 'Jab We Met', 'says everything out loud and makes every trip livelier', 55, 60, 95, 70, 40, 95, 'starter stories'],
    ['Rani', 'Queen', 'went alone and came back brand new', 65, 45, 60, 80, 55, 55, 'reinvent comeback'],
    ['Veera', 'Highway', 'found herself on the open road', 80, 55, 55, 90, 25, 70, 'reinvent night'],
    ['Akash', 'Dil Chahta Hai', 'keeps every trip fun and every friend close', 45, 50, 85, 65, 45, 85, 'sharer loyal'],
    ['Moana', 'Moana', 'heard the sea calling, and went', 75, 60, 60, 95, 65, 65, 'devoted explorer'],
    ['Walter Mitty', 'The Secret Life of Walter Mitty', 'stopped daydreaming and went to see it all', 75, 65, 30, 80, 70, 25, 'quiet saver'],
    ['Bilbo Baggins', 'The Hobbit', 'loves home, and still says yes to the adventure', 70, 60, 45, 70, 65, 35, 'saver reply'],
  ]) },
  food: { name: 'food films', characters: W([
    ['Remy', 'Ratatouille', 'cooks up something new every day, quietly brilliant', 85, 95, 40, 70, 70, 50, 'night maker explorer'],
    ['Monica Geller', 'Friends', 'everything has a place, and a recipe', 45, 60, 75, 35, 95, 60, 'tidy group streak'],
    ['Ila', 'The Lunchbox', 'says it all through food, not words', 55, 75, 30, 35, 85, 25, 'quiet listener'],
    ['Saajan Fernandes', 'The Lunchbox', 'few words, and every one of them matters', 45, 40, 25, 25, 95, 20, 'streak quiet reply'],
    ['Shashi', 'English Vinglish', 'makes the best laddoos, and then learned to shine', 70, 65, 50, 60, 80, 35, 'early reinvent comeback'],
    ['Carmy', 'The Bear', 'chases perfect, one plate at a time', 60, 85, 25, 35, 85, 35, 'devoted night'],
    ['Sydney', 'The Bear', 'full of new ideas and the courage to plate them', 80, 85, 50, 65, 75, 50, 'saver maker'],
    ['Roshan Kalra', 'Chef', 'left the big kitchen to cook what he loves', 60, 80, 65, 80, 50, 65, 'reinvent stories explorer'],
    ['Joey Tribbiani', 'Friends', 'never shares his food, shares everything else', 30, 40, 90, 45, 60, 85, 'sharer group commenter'],
    ['Po', 'Kung Fu Panda', 'big appetite, bigger heart', 55, 50, 80, 50, 60, 85, 'comeback commenter loyal'],
    ['Tiana', 'The Princess and the Frog', 'works hard for the dream only she could see', 50, 75, 60, 30, 98, 50, 'streak early starter'],
  ]) },
  fitness: { name: 'training films', characters: W([
    ['Rocky Balboa', 'Rocky', 'gets up early and keeps going', 30, 30, 45, 25, 98, 35, 'early streak'],
    ['Sultan', 'Sultan', 'comes back stronger and lets the world see it', 40, 40, 65, 30, 90, 80, 'comeback stories'],
    ['Aarfa', 'Sultan', 'set her goal and trained for it', 50, 35, 50, 35, 95, 60, 'devoted streak'],
    ['Steve Rogers', 'Captain America', 'disciplined, loyal, and never leaves anyone behind', 50, 35, 70, 35, 95, 45, 'loyal reply early'],
    ['Adonis Creed', 'Creed', 'builds his own name, round by round', 50, 45, 55, 50, 85, 65, 'stories devoted night'],
    ['Rock Lee', 'Naruto', 'no shortcuts, only hard work', 40, 35, 65, 35, 98, 85, 'streak commenter'],
    ['Po', 'Kung Fu Panda', 'nobody expected him, and he became the best', 60, 55, 80, 50, 50, 85, 'comeback group sharer'],
    ['Diana Prince', 'Wonder Woman', 'strong, and kind about it', 65, 50, 70, 65, 80, 55, 'reply listener'],
    ['Aziz', 'Toofaan', 'found his best self in the ring', 45, 35, 60, 50, 70, 60, 'reinvent starter'],
    ['Mulan', 'Mulan', 'trained until she outran everyone', 70, 60, 40, 65, 80, 35, 'reinvent quiet comeback'],
  ]) },
  fashion: { name: 'fashion films', characters: W([
    ['Poo', 'Kabhi Khushi Kabhie Gham', 'the outfit is the statement', 40, 75, 80, 50, 60, 98, 'stories commenter'],
    ['Andy Sachs', 'The Devil Wears Prada', 'learned the style world one look at a time', 75, 60, 55, 75, 70, 45, 'reinvent reply'],
    ['Miranda Priestly', 'The Devil Wears Prada', 'one look says it all', 60, 65, 20, 40, 95, 30, 'quiet early devoted'],
    ['Elle Woods', 'Legally Blonde', 'stylish, smart, and surprises everyone', 75, 75, 85, 60, 75, 85, 'comeback starter'],
    ['Blair Waldorf', 'Gossip Girl', 'always dressed for the plan', 55, 65, 65, 35, 90, 75, 'tidy loyal'],
    ['Aisha', 'Aisha', 'gives everyone a makeover, with love', 50, 65, 85, 45, 55, 75, 'sharer group starter'],
    ['Edna Mode', 'The Incredibles', 'no capes, only vision', 60, 95, 40, 35, 85, 85, 'devoted maker'],
    ['Cher Horowitz', 'Clueless', 'had a digital wardrobe before it was cool', 60, 65, 80, 50, 70, 75, 'saver tidy'],
    ['Rachel Green', 'Friends', 'started over and built a career out of style', 50, 60, 85, 60, 50, 70, 'reinvent group'],
    ['Emily Cooper', 'Emily in Paris', 'posts it, owns it, makes it work', 65, 80, 75, 85, 50, 90, 'stories maker explorer'],
    ['Carrie Bradshaw', 'Sex and the City', 'writes her life down, in great shoes', 65, 80, 75, 60, 55, 80, 'night loyal'],
    ['Cinderella', 'Cinderella', 'kind first, dazzling second', 40, 55, 45, 30, 85, 30, 'listener quiet streak'],
  ]) },
  study: { name: 'study and smarts', characters: W([
    ['Hermione Granger', 'Harry Potter', 'saves to learn and remembers everything', 90, 45, 55, 45, 85, 45, 'saver tidy loyal'],
    ['Rancho', '3 Idiots', 'asks why about everything and learns for the joy of it', 95, 80, 70, 75, 55, 70, 'explorer group'],
    ['Vaibhav', 'Kota Factory', 'head down, notes ready, every single day', 75, 35, 40, 35, 90, 25, 'streak devoted'],
    ['Jeetu Bhaiya', 'Kota Factory', 'the teacher everyone wishes they had', 60, 45, 80, 35, 85, 60, 'reply commenter'],
    ['Sachiv ji', 'Panchayat', 'works by day, studies by night', 60, 30, 45, 35, 85, 30, 'night quiet'],
    ['Sandeep Bhaiya', 'Aspirants', "puts other people's success next to his own", 60, 35, 70, 35, 90, 40, 'listener comeback'],
    ['Sherlock Holmes', 'Sherlock', 'notices the details nobody else does', 98, 55, 20, 70, 60, 40, 'night explorer'],
    ['Lisa Simpson', 'The Simpsons', 'smart, curious, and stands up for what is right', 90, 70, 50, 50, 80, 80, 'commenter early maker'],
    ['Rory Gilmore', 'Gilmore Girls', 'always has a book in the bag', 80, 50, 40, 40, 80, 30, 'saver quiet loyal'],
    ['Matilda', 'Matilda', 'small, brilliant, and always reading', 90, 65, 30, 50, 80, 35, 'quiet streak'],
    ['Shashi', 'English Vinglish', 'started learning late and shone the brightest', 75, 50, 50, 60, 75, 40, 'reinvent comeback'],
    ['Dustin Henderson', 'Stranger Things', 'knows a little of everything, and explains it best', 95, 65, 80, 75, 60, 80, 'sharer starter stories'],
  ]) },
  money: { name: 'hustle stories', characters: W([
    ['Bittoo Sharma', 'Band Baaja Baaraat', 'talks his way into every opportunity', 55, 60, 90, 65, 50, 85, 'starter commenter'],
    ['Shruti Kakkar', 'Band Baaja Baaraat', 'plans everything, executes everything', 65, 60, 70, 45, 95, 65, 'tidy streak'],
    ['Harpreet Singh Bedi', 'Rocket Singh', 'honest, hardworking, and builds a team on trust', 60, 55, 75, 45, 85, 45, 'group reply comeback'],
    ['Tony Stark', 'Iron Man', 'builds things, shows them off, then builds better ones', 90, 95, 60, 70, 50, 95, 'maker stories night'],
    ['Harvey Specter', 'Suits', 'walks in ready and walks out ahead', 60, 55, 55, 45, 85, 75, 'devoted early loyal'],
    ['Donna Paulsen', 'Suits', 'knows what you need before you do', 75, 55, 80, 40, 80, 60, 'listener reply'],
    ['Mike Ross', 'Suits', 'reads it once, remembers it forever', 95, 50, 50, 65, 55, 50, 'saver explorer'],
    ['Naveen Bansal', 'TVF Pitchers', 'bet on his own idea', 65, 70, 60, 65, 55, 55, 'reinvent night'],
    ['Govind', 'Kai Po Che!', 'quietly keeps the dream running', 60, 35, 45, 30, 90, 25, 'quiet sharer'],
  ]) },
  space: { name: 'space films', characters: W([
    ['Cooper', 'Interstellar', 'looks up and wonders what is out there', 90, 55, 45, 95, 60, 45, 'explorer loyal'],
    ['Murph', 'Interstellar', 'asked the question nobody else would', 95, 60, 35, 60, 80, 45, 'night devoted'],
    ['Mark Watney', 'The Martian', 'solves problems and jokes about it', 90, 80, 50, 70, 80, 80, 'stories commenter streak'],
    ['Rohit', 'Koi... Mil Gaya', 'makes friends with anyone, even from another planet', 75, 50, 85, 70, 55, 70, 'starter group reinvent'],
    ['Mohan Bhargava', 'Swades', 'reached for the stars and never forgot home', 75, 45, 60, 65, 70, 40, 'listener reinvent loyal'],
    ['Tara Shinde', 'Mission Mangal', 'solves rocket problems with kitchen ideas', 80, 85, 75, 45, 85, 65, 'early maker tidy'],
    ['Ryan Stone', 'Gravity', 'stayed calm and found her way home', 55, 45, 20, 45, 75, 25, 'comeback quiet'],
    ['WALL-E', 'WALL-E', 'collects little treasures and never stops caring', 80, 60, 30, 45, 95, 25, 'saver streak quiet'],
    ['PK', 'PK', 'asks the questions everyone forgot to ask', 98, 60, 65, 80, 45, 65, 'explorer sharer'],
    ['Spock', 'Star Trek', 'logic first, loyalty always', 90, 40, 30, 60, 90, 20, 'reply devoted'],
  ]) },
  anime: { name: 'anime', characters: W([
    ['Naruto', 'Naruto', 'never gives up and makes friends with everyone', 50, 55, 95, 60, 90, 90, 'starter comeback'],
    ['Hinata', 'Naruto', 'quiet, kind, and braver than anyone knew', 45, 45, 40, 30, 85, 20, 'quiet listener'],
    ['L', 'Death Note', 'thinks ten steps ahead', 98, 60, 15, 55, 75, 20, 'night devoted'],
    ['Luffy', 'One Piece', 'sails wherever adventure is, with his whole crew', 70, 50, 85, 98, 40, 90, 'explorer group'],
    ['Saitama', 'One Punch Man', 'calm, humble, and stronger than anyone knows', 25, 30, 35, 20, 95, 20, 'streak quiet'],
    ['Tanjiro', 'Demon Slayer', 'kind to everyone, stronger every day', 55, 45, 75, 45, 95, 45, 'listener loyal'],
    ['Nobara', 'Jujutsu Kaisen', 'stylish, loud, and completely herself', 50, 65, 70, 60, 50, 95, 'commenter stories'],
    ['Mikasa', 'Attack on Titan', 'says little, protects fiercely', 40, 35, 35, 25, 95, 25, 'loyal reply'],
    ['Goku', 'Dragon Ball', 'always training, always smiling', 45, 40, 70, 65, 85, 65, 'early streak comeback'],
    ['Anya', 'Spy x Family', 'knows more than anyone thinks', 85, 60, 65, 60, 40, 70, 'saver sharer'],
    ['Doraemon', 'Doraemon', 'has a gadget for every friend in trouble', 65, 80, 75, 45, 85, 50, 'reply tidy maker'],
    ['Ash Ketchum', 'Pokémon', 'keeps travelling, and gets better every season', 60, 45, 75, 90, 65, 70, 'reinvent explorer'],
  ]) },
  pets: { name: 'animal stories', characters: W([
    ['Hiccup', 'How to Train Your Dragon', 'made friends with the one everyone feared', 85, 85, 45, 70, 60, 40, 'maker reinvent listener'],
    ['Newt Scamander', 'Fantastic Beasts', 'shy with people, wonderful with creatures', 85, 60, 25, 85, 75, 20, 'quiet explorer saver'],
    ['Mowgli', 'The Jungle Book', 'at home with everyone in the jungle', 70, 60, 85, 80, 45, 65, 'group starter'],
    ['Tintin', 'The Adventures of Tintin', 'never starts an adventure without his Snowy', 95, 50, 50, 95, 75, 45, 'explorer early'],
    ['Dharma', '777 Charlie', 'let a dog change his whole life', 40, 40, 20, 45, 75, 25, 'loyal quiet comeback'],
    ['Hagrid', 'Harry Potter', 'the biggest heart on the grounds', 60, 45, 75, 40, 80, 65, 'reply commenter loyal'],
    ['Phoebe Buffay', 'Friends', 'stands up for every animal', 75, 85, 65, 80, 30, 80, 'stories commenter'],
    ['Shaggy', 'Scooby-Doo', 'best friend and snack partner, never far apart', 35, 35, 75, 45, 65, 60, 'sharer night'],
    ['Snow White', 'Snow White', 'even the birds come when she sings', 40, 55, 65, 30, 80, 50, 'devoted streak'],
  ]) },
  home: { name: 'homes on screen', characters: W([
    ['Monica Geller', 'Friends', 'made the flat everyone wants to live in', 45, 65, 80, 35, 95, 60, 'tidy group'],
    ['Carl Fredricksen', 'Up', 'filled a house with a lifetime of love', 40, 60, 25, 45, 90, 30, 'loyal saver'],
    ['Bilbo Baggins', 'The Hobbit', 'knows the value of a warm, well-kept home', 65, 60, 45, 55, 75, 35, 'saver quiet explorer'],
    ['Molly Weasley', 'Harry Potter', 'her door is always open and dinner is always ready', 40, 65, 90, 25, 90, 70, 'reply early commenter'],
    ['Claire Dunphy', 'Modern Family', 'keeps a whole house running', 50, 45, 75, 35, 90, 75, 'streak starter'],
    ['Amélie', 'Amélie', 'makes small corners feel like magic', 80, 85, 40, 60, 60, 25, 'sharer listener'],
    ['Rapunzel', 'Tangled', 'turned four walls into a work of art', 80, 95, 55, 60, 70, 70, 'maker stories devoted'],
    ['WALL-E', 'WALL-E', 'turns little finds into a home', 80, 65, 30, 45, 95, 25, 'night reinvent'],
  ]) },
  dance: { name: 'dance films', characters: W([
    ['Vishnu Sir', 'ABCD: Any Body Can Dance', 'turns a street crew into a family', 55, 80, 90, 45, 80, 65, 'group comeback'],
    ['Dia', 'Aaja Nachle', 'came home and got a whole town dancing', 60, 85, 80, 65, 75, 80, 'starter comeback'],
    ['Maya', 'Dil To Pagal Hai', 'feels every beat with her whole heart', 55, 85, 50, 45, 70, 50, 'devoted quiet'],
    ['Nisha', 'Dil To Pagal Hai', 'funny, fierce, and gives it everything', 50, 80, 80, 50, 60, 95, 'commenter loyal stories'],
    ['Suri', 'Rab Ne Bana Di Jodi', 'quiet by day, unstoppable on the dance floor', 45, 55, 30, 40, 85, 30, 'night quiet reinvent'],
    ['Billy Elliot', 'Billy Elliot', 'danced because he had to', 65, 90, 35, 55, 85, 55, 'devoted streak'],
    ['Baby Houseman', 'Dirty Dancing', 'took one chance and found her rhythm', 65, 60, 50, 65, 55, 40, 'reinvent listener'],
    ['Moose', 'Step Up', 'can turn any place into a dance floor', 75, 85, 80, 80, 45, 80, 'explorer maker sharer'],
  ]) },
  quotes: { name: 'wise characters', characters: W([
    ['John Keating', 'Dead Poets Society', 'reminds everyone to seize the day', 75, 80, 80, 55, 65, 90, 'commenter starter'],
    ['Imraan', 'Zindagi Na Milegi Dobara', 'has a poem for every feeling', 65, 90, 80, 70, 40, 85, 'maker stories'],
    ['Dr. Jehangir Khan', 'Dear Zindagi', 'asks the right question at the right time', 75, 55, 65, 45, 75, 45, 'listener reply'],
    ['Munna Bhai', 'Lage Raho Munna Bhai', 'Gandhigiri, hugs and hope', 50, 50, 95, 50, 60, 85, 'group reply'],
    ['Yoda', 'Star Wars', 'short sentences, lasting wisdom', 80, 50, 25, 30, 95, 15, 'quiet saver'],
    ['Uncle Iroh', 'Avatar: The Last Airbender', 'tea, kindness, and the perfect line', 65, 55, 70, 45, 85, 45, 'sharer early loyal'],
    ['Anand', 'Anand', 'taught everyone to live big, not long', 60, 65, 95, 55, 50, 95, 'starter stories'],
    ['Dumbledore', 'Harry Potter', 'finds the light even in dark times', 90, 70, 50, 55, 80, 40, 'night explorer'],
    ['Forrest Gump', 'Forrest Gump', 'keeps running, with the kindest heart in the room', 35, 30, 55, 50, 95, 40, 'streak devoted'],
    ['Shashi', 'English Vinglish', 'proved it is never too late to begin', 75, 50, 45, 60, 75, 35, 'reinvent comeback'],
  ]) },
};

export interface CharacterMatch {
  character: Character;
  world: string | null;
  topic: { id: TopicId; label: string; share: number } | null;
  /** the habit from the export that this person and the character share most clearly */
  link: HabitHit | null;
  /** the 2 dimensions the person and the character share most clearly */
  shared: Array<{ dim: Dim; label: string; how: 'high' | 'low' }>;
  closeness: number;
}

export function matchCharacter(m: YearMeasures, p: Personality): CharacterMatch {
  const conf = Object.fromEntries(p.dims.map((d) => [d.dim, d.confidence])) as Record<Dim, number>;
  const mine = new Map(habits(m).map((h) => [h.id, h]));

  // which worlds are open: the top interest, plus the second one when it is nearly as strong
  type Topic = NonNullable<CharacterMatch['topic']>;
  const [a, b] = m.topics.top;
  const open: Array<{ topic: Topic | null; pool: Character[]; cost: number }> = [];
  if (a && a.share >= 0.25 && m.topics.evidence >= 30) {
    open.push({ topic: a, pool: WORLDS[a.id].characters, cost: 0 });
    if (b && b.share >= 0.2 && b.share >= a.share * 0.75) open.push({ topic: b, pool: WORLDS[b.id].characters, cost: 5 });
  } else open.push({ topic: null, pool: GENERAL, cost: 0 });

  const scored = open.flatMap(({ topic, pool, cost }) => pool.map((c) => {
    // weighted distance on the six scores; dimensions we're unsure about count less
    let sum = 0, w = 0;
    for (const d of DIMS) {
      const wt = 0.2 + conf[d];
      sum += Math.abs(c.traits[d] - p.profile[d]) * wt;
      w += wt;
    }
    // habits in common count for a lot: that is what makes someone say "that's so me"
    const both = c.habits.map((h) => mine.get(h)).filter((h): h is HabitHit => !!h).sort((x, y) => y.strength - x.strength);
    const bonus = (both[0]?.strength ?? 0) * 16 + (both[1]?.strength ?? 0) * 8;
    return { c, topic, link: both[0] ?? null, dist: sum / w, score: 100 - sum / w + bonus - cost };
  })).sort((x, y) => y.score - x.score);
  // practically tied characters fit equally well: the person's own numbers choose, so friends differ
  const tied = scored.filter((x) => x.score >= scored[0].score - 2.5 && (!scored[0].link || x.link));
  const best = tied[seedOf(m, 'twin-pick') % tied.length];

  const shared = DIMS.map((d) => {
    const u = p.profile[d], c = best.c.traits[d];
    const how: 'high' | 'low' | null = u >= 60 && c >= 60 ? 'high' : u <= 40 && c <= 40 ? 'low' : null;
    return { dim: d, label: DIMENSIONS[d].label, how, strength: Math.abs(u - 50) + Math.abs(c - 50) };
  }).filter((x) => x.how).sort((x, y) => y.strength - x.strength).slice(0, 2).map(({ dim, label, how }) => ({ dim, label, how: how! }));

  return {
    character: best.c,
    world: best.topic ? WORLDS[best.topic.id].name : null,
    topic: best.topic ? { id: best.topic.id, label: best.topic.label, share: best.topic.share } : null,
    link: best.link,
    shared,
    closeness: Math.round(100 - best.dist),
  };
}
