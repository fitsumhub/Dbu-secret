export type ReactionKind = 'like' | 'dislike' | 'haha' | 'sad' | 'cry';

export type Reactions = Record<ReactionKind, number>;

export interface CommentMedia {
  kind: 'photo' | 'voice';
  url: string;
  duration?: number;
}

export interface CommentItem {
  id: string;
  content: string;
  createdAt: string;
  mine?: boolean;
  /** Display name of the comment this replies to (flat thread, one level deep). */
  replyTo?: string;
  /** Id of the parent comment when this is a reply. */
  parentId?: string;
  /** Written by the anonymous confessor who posted the confession. */
  asConfessor?: boolean;
  /** A photo or voice note attached to the reply. */
  media?: CommentMedia;
}

export interface Confession {
  id: string;
  number: number;
  content: string;
  category: string;
  categoryAm: string;
  createdAt: string;
  reactions: Reactions;
  comments: number;
  media?: { type: 'image' | 'video'; url: string };
  /** 18+ boards stay hidden until the reader confirms their age. */
  mature?: boolean;
}

export interface Category {
  slug: string;
  en: string;
  am: string;
  emoji: string;
  mature?: boolean;
}

export const categories: Category[] = [
  { slug: 'crush', en: 'Crush', am: 'የልብ ስሜት', emoji: '💘' },
  { slug: 'love-relationships', en: 'Love & Relationships', am: 'ፍቅር', emoji: '💌' },
  { slug: 'sex', en: 'Love & Sex · 18+', am: 'ፍቅርና ጾታ · 18+', emoji: '🔥', mature: true },
  { slug: 'friendship', en: 'Friendship', am: 'ጓደኝነት', emoji: '🤝' },
  { slug: 'school', en: 'School', am: 'ትምህርት', emoji: '📚' },
  { slug: 'career', en: 'Career', am: 'ሙያ', emoji: '💼' },
  { slug: 'personal', en: 'Personal', am: 'የግል', emoji: '🌱' },
  { slug: 'family', en: 'Family', am: 'ቤተሰብ', emoji: '🏠' },
  { slug: 'money', en: 'Money', am: 'ገንዘብ', emoji: '💸' },
  { slug: 'faith', en: 'Faith', am: 'እምነት', emoji: '🕊️' },
  { slug: 'funny', en: 'Funny', am: 'አስቂኝ', emoji: '😂' },
  { slug: 'other', en: 'Other', am: 'ሌላ', emoji: '🗂️' },
];

export const categoryBySlug = (slug: string) => categories.find((c) => c.slug === slug);

export const categoryOf = (post: Pick<Confession, 'category' | 'categoryAm'>) =>
  categories.find((c) => c.en === post.category || c.am === post.categoryAm) ?? categoryBySlug('other');

export const isMature = (post: Pick<Confession, 'category' | 'categoryAm' | 'mature'>) =>
  post.mature === true || categoryOf(post)?.mature === true;

/** Shown only when the API is unreachable, always labelled as demo. */
export const demoFeed: Confession[] = [
  {
    id: 'demo-long-1',
    number: 134,
    content:
      'Last night the library guard turned the lights off twice and I still did not move. I had four pages of notes, one half-finished essay, and a message from home asking whether I had eaten. I said yes. I had not. Somewhere around midnight a girl at the next table slid a packet of biscuits across without looking up, the way you feed a stray cat you have decided to befriend but not discuss. We never spoke. She packed up at two and left a note under my laptop: "Sleep is part of the degree." I want to say I went home after that. I finished the essay at four, fell asleep on it, and woke up with a keyboard print on my cheek. But I have been thinking about that note all week. I do not know her name, I will probably never thank her, and still it is the kindest thing anyone has done for me this semester. So this is my confession: I am not surviving university because I am strong. I am surviving because strangers keep quietly deciding to be kind, and I keep quietly accepting it.',
    category: 'School',
    categoryAm: 'ትምህርት',
    createdAt: '1m',
    reactions: { like: 268, dislike: 4, haha: 19, sad: 88, cry: 7 },
    comments: 3,
  },
  {
    id: 'demo-long-2',
    number: 133,
    content:
      'ወደ ቤት ስደውል ሁልጊዜ ድምፄን አስተካክላለሁ። እናቴ እንደምትጠይቀኝ "እንዴት ነህ?" ስትል ሁልጊዜ "ደህና ነኝ" እላለሁ። እውነቱ ግን ይህ ሳምንት በጣም ከባድ ነበር። አንድ ፈተና ጠፋብኝ፣ የቡድን ስራችን ተበታተነ፣ እና ለሁለት ቀናት ከአልጋዬ ላይ ሳልወጣ ብቻ ተኛሁ። ጓደኞቼ "ምን ሆነህ?" ሲሉኝ "ደክሜኛል" እላለሁ፣ ነገር ግን ደክሞኝ አይደለም። ብቻ ተስፋ ቆርጬ ነበር። ለምን እንደሆነ አላውቅም። ሁሉም ሰው እየተጣደፈ ይመስላል፣ እኔ ደግሞ በቦታዬ ቆሜ አያለሁ። ይህን ለማንም አልኩትም። ዛሬ ግን ለመጀመሪያ ጊዜ እውነቱን ልጽፍ ወሰንኩ። ምናልባት የሚያነበው አንተም ሳታውቅ ተመሳሳይ ነገር እያለፈብህ ሊሆን ይችላል። አንድ ሰው ቢያውቅ ብቻ ቀላል ይሆናል ብዬ አላምንም፣ ግን መጻፉ ትንሽ አቃለለኝ።',
    category: 'Personal',
    categoryAm: 'የግል',
    createdAt: '3m',
    reactions: { like: 143, dislike: 2, haha: 3, sad: 96, cry: 4 },
    comments: 2,
  },
  {
    id: 'demo-photo-4',
    number: 132,
    content:
      'Recorded the walk between classes today. Somebody was playing music near the big tree, three people were late, one was running with a projector cable. This is the whole university in seven seconds.',
    category: 'Friendship',
    categoryAm: 'ጓደኝነት',
    createdAt: '2m',
    reactions: { like: 349, dislike: 2, haha: 41, sad: 4, cry: 2 },
    comments: 2,
    media: { type: 'video', url: '/stock/demo-campus-clip.mp4' },
  },
  {
    id: 'demo-photo-1',
    number: 131,
    content:
      'Three hours in the library and I read one page, wrote half a sentence and had the best nap of my life. The silence in here is either peace or a warning. It is always both.',
    category: 'School',
    categoryAm: 'ትምህርት',
    createdAt: '5m',
    reactions: { like: 187, dislike: 3, haha: 54, sad: 6, cry: 3 },
    comments: 2,
    media: { type: 'image', url: '/stock/demo-library.jpg' },
  },
  {
    id: 'demo-photo-2',
    number: 130,
    content:
      'Canteen at 12:05. Front of the line: a normal Tuesday. Back of the line: a different semester. I have attached evidence so you believe me.',
    category: 'Funny',
    categoryAm: 'አስቂኝ',
    createdAt: '26m',
    reactions: { like: 431, dislike: 4, haha: 209, sad: 5, cry: 11 },
    comments: 3,
    media: { type: 'image', url: '/stock/demo-canteen.jpg' },
  },
  {
    id: 'demo-photo-3',
    number: 129,
    content:
      'We met on the first day as three strangers who got put in the same group project. Last week we walked home at midnight still arguing about one slide. Nobody warned me that this is the part I would remember.',
    category: 'Friendship',
    categoryAm: 'ጓደኝነት',
    createdAt: '1h',
    reactions: { like: 612, dislike: 5, haha: 18, sad: 34, cry: 6 },
    comments: 2,
    media: { type: 'image', url: '/stock/demo-campus.jpg' },
  },
  {
    id: 'demo-1',
    number: 128,
    content:
      "To the girl who always sits by the window in the Engineering block — I've been trying to find the courage to say hi for three semesters. This is the closest I've gotten. You probably won't know it's you, but if you do… hi.",
    category: 'Love & Relationships',
    categoryAm: 'ፍቅር',
    createdAt: '12m',
    reactions: { like: 298, dislike: 7, haha: 16, sad: 21, cry: 4 },
    comments: 3,
  },
  {
    id: 'demo-2',
    number: 127,
    content:
      'The library closes at 10 but the guard lets us stay until 10:30 if we all pretend not to notice each other. Shout out to that man. He is carrying this whole campus.',
    category: 'Funny',
    categoryAm: 'አስቂኝ',
    createdAt: '48m',
    reactions: { like: 742, dislike: 5, haha: 168, sad: 3, cry: 3 },
    comments: 2,
  },
  {
    id: 'demo-3',
    number: 126,
    content:
      "I failed two courses last semester and told my mother they were 'under review'. Tomorrow I go home and tell her the truth. I'm not scared of the extra year. I'm scared of her face when I say it.",
    category: 'Personal',
    categoryAm: 'የግል',
    createdAt: '2h',
    reactions: { like: 402, dislike: 8, haha: 5, sad: 189, cry: 9 },
    comments: 2,
  },
  {
    id: 'demo-4',
    number: 125,
    content:
      'Our department has 41 students and one projector that works. If everyone brings 20 birr we can fix the second one before finals. Small things, but they add up.',
    category: 'School',
    categoryAm: 'ትምህርት',
    createdAt: '4h',
    reactions: { like: 215, dislike: 6, haha: 8, sad: 4, cry: 2 },
    comments: 1,
  },
  {
    id: 'demo-5',
    number: 124,
    content:
      "I got my first internship offer yesterday. I haven't told anyone yet because I keep thinking they'll realise it was a mistake and take it back. If you know me — say nothing, just smile at me on Monday.",
    category: 'Career',
    categoryAm: 'ሙያ',
    createdAt: '7h',
    reactions: { like: 470, dislike: 5, haha: 9, sad: 28, cry: 5 },
    comments: 2,
  },
  {
    id: 'demo-6',
    number: 123,
    content:
      'Why do we line up for the canteen like it’s a graduation ceremony? The people at the front are having a completely different day from the people at the back. Walk with me on this.',
    category: 'Funny',
    categoryAm: 'አስቂኝ',
    createdAt: '11h',
    reactions: { like: 198, dislike: 5, haha: 66, sad: 2, cry: 3 },
    comments: 2,
  },
  {
    id: 'demo-7',
    number: 122,
    content:
      'Shout out to the friend who noticed I stopped coming to class and showed up at my dorm with mandazi instead of questions. I didn’t know how to say I needed that. So I’m saying it here.',
    category: 'Friendship',
    categoryAm: 'ጓደኝነት',
    createdAt: '1d',
    reactions: { like: 703, dislike: 9, haha: 12, sad: 62, cry: 8 },
    comments: 1,
  },
  {
    id: 'demo-8',
    number: 121,
    content:
      'Three years here and I still don’t know what I want to do after graduation. Everyone talks like they have a plan. If you’re pretending too, this is your sign that you’re not the only one.',
    category: 'Career',
    categoryAm: 'ሙያ',
    createdAt: '1d',
    reactions: { like: 851, dislike: 15, haha: 27, sad: 201, cry: 14 },
    comments: 2,
  },
  {
    id: 'demo-crush-1',
    number: 120,
    content:
      'You hold the door for everyone but you only smile at me. I have decided that means something. I will not be taking questions at this time.',
    category: 'Crush',
    categoryAm: 'የልብ ስሜት',
    createdAt: '2d',
    reactions: { like: 512, dislike: 6, haha: 74, sad: 9, cry: 5 },
    comments: 4,
  },
  {
    id: 'demo-sex-1',
    number: 119,
    content:
      'Nobody tells you how awkward the first time is. We laughed more than anything else and honestly that made it better. If you are nervous, that is normal — talk to each other first.',
    category: 'Love & Sex · 18+',
    categoryAm: 'ፍቅርና ጾታ · 18+',
    createdAt: '2d',
    reactions: { like: 688, dislike: 22, haha: 41, sad: 12, cry: 7 },
    comments: 6,
    mature: true,
  },
  {
    id: 'demo-money-1',
    number: 118,
    content:
      'My roommate survives on 900 birr a month and still splits bread with me when I am broke. Wealth is not what is in the account.',
    category: 'Money',
    categoryAm: 'ገንዘብ',
    createdAt: '3d',
    reactions: { like: 397, dislike: 3, haha: 8, sad: 33, cry: 3 },
    comments: 2,
  },
  {
    id: 'demo-family-1',
    number: 117,
    content:
      'First in my family to reach university, and every phone call home sounds like a performance review. I love them. I just wish they could ask how I am before asking about my marks.',
    category: 'Family',
    categoryAm: 'ቤተሰብ',
    createdAt: '3d',
    reactions: { like: 934, dislike: 5, haha: 6, sad: 288, cry: 16 },
    comments: 5,
  },
];

/** Demo threads, used only alongside the demo feed. */
export const demoComments: Record<string, CommentItem[]> = {
  'demo-long-1': [
    { id: 'cl1-1', content: 'The biscuit girl is the real hero of this university.', createdAt: '1m' },
    { id: 'cl1-2', content: 'Sleep is part of the degree. I needed that note too.', createdAt: 'just now' },
    { id: 'cl1-3', content: 'Strangers keeping us alive quietly — that is the whole campus.', createdAt: 'just now' },
  ],
  'demo-long-2': [
    { id: 'cl2-1', content: 'እኔም ተመሳሳይ ነገር አለብኝ። መጻፍህ አቃለለኝ።', createdAt: '2m' },
    { id: 'cl2-2', content: '“ደህና ነኝ” ማለት በጣም የሚከብድ ቃል ሆኗል።', createdAt: 'just now' },
  ],
  'demo-photo-4': [
    { id: 'cp4-1', content: 'The projector cable run is the most accurate thing ever posted here.', createdAt: '1m' },
    { id: 'cp4-2', content: 'ሰላም ያለው ግቢ ግን አሁንም ይመቻል።', createdAt: '30s' },
  ],
  'demo-photo-1': [
    { id: 'cp1-1', content: 'The nap is the only part of the session that counts. Everyone knows this.', createdAt: '4m' },
    { id: 'cp1-2', content: 'ቤተ መጻሕፍቱ ላይ ያደረግኩት ብቸኛው ነገር መተኛት ነው።', createdAt: '2m' },
  ],
  'demo-photo-2': [
    { id: 'cp2-1', content: 'The photo does not capture how long that line actually was.', createdAt: '22m' },
    { id: 'cp2-2', content: 'Front of the line is a myth. Nobody has ever reached it.', createdAt: '18m' },
    { id: 'cp2-3', content: 'Frame this. Campus heritage.', createdAt: '11m' },
  ],
  'demo-photo-3': [
    { id: 'cp3-1', content: 'Group projects give you friends you would never have chosen, and somehow that works.', createdAt: '50m' },
    { id: 'cp3-2', content: 'Midnight arguments over one slide is the real graduation requirement.', createdAt: '36m' },
  ],
  'demo-1': [
    { id: 'c1-1', content: 'The window seat is taken, but the courage is all yours. Go say hi.', createdAt: '9m' },
    { id: 'c1-2', content: 'Three semesters is long enough. Monday. Do it.', createdAt: '6m' },
    { id: 'c1-3', content: 'ይህን ብቻ ነው የምናገረው — ሂድ።', createdAt: '3m' },
  ],
  'demo-2': [
    { id: 'c2-1', content: 'That guard deserves an honorary degree.', createdAt: '40m' },
    { id: 'c2-2', content: 'We all silently agreed. Best unspoken contract on campus.', createdAt: '31m' },
  ],
  'demo-3': [
    { id: 'c3-1', content: 'Telling the truth is the hard part. You are already braver than most.', createdAt: '1h' },
    { id: 'c3-2', content: 'She will be upset and then she will still be your mother. Go.', createdAt: '1h' },
  ],
  'demo-4': [
    { id: 'c4-1', content: 'Count me in for 20 birr. Who is collecting?', createdAt: '3h' },
  ],
  'demo-5': [
    { id: 'c5-1', content: 'You earned it. Impostor feelings are not evidence.', createdAt: '6h' },
    { id: 'c5-2', content: 'Smiling at you on Monday. Taking this seriously.', createdAt: '5h' },
  ],
  'demo-6': [
    { id: 'c6-1', content: 'Front of the line thinks this is a normal Tuesday.', createdAt: '9h' },
    { id: 'c6-2', content: 'The canteen has two speeds: wait and wait longer.', createdAt: '8h' },
  ],
  'demo-7': [
    { id: 'c7-1', content: 'Mandazi over questions. That friend knew exactly what to do.', createdAt: '20h' },
  ],
  'demo-8': [
    { id: 'c8-1', content: 'Nobody has a plan. Some people are just better at sounding like they do.', createdAt: '1d' },
    { id: 'c8-2', content: 'Needed this today. Thank you for posting it.', createdAt: '1d' },
  ],
};

export const reactionMeta: { kind: ReactionKind; en: string; am: string }[] = [
  { kind: 'like', en: 'Like', am: 'ወደድኩት' },
  { kind: 'dislike', en: 'Dislike', am: 'አልወደድኩትም' },
  { kind: 'haha', en: 'Haha', am: 'አስቂኝ' },
  { kind: 'sad', en: 'Sad', am: 'አሳዘነኝ' },
  { kind: 'cry', en: 'Cry', am: 'አለቀስኩ' },
];

export function emptyReactions(): Reactions {
  return { like: 0, dislike: 0, haha: 0, sad: 0, cry: 0 };
}
