export interface QueueItem {
  id: string;
  number: number;
  category: string;
  categoryAm: string;
  submitted: string;
  content: string;
  media?: 'image' | 'video';
  reports: number;
  flags: string[];
}

export const demoQueue: QueueItem[] = [
  {
    id: 'q-1052',
    number: 1052,
    category: 'School',
    categoryAm: 'ትምህርት',
    submitted: '4m',
    content:
      'Our department has 41 students and one projector that works. If everyone brings 20 birr we can fix the second one before finals. Small things, but they add up.',
    reports: 0,
    flags: [],
  },
  {
    id: 'q-1051',
    number: 1051,
    category: 'Personal',
    categoryAm: 'የግል',
    submitted: '18m',
    content:
      'I failed two courses last semester and told my mother they were "under review". Tomorrow I go home and tell her the truth. I am not scared of the extra year — I am scared of her face when I say it.',
    reports: 2,
    flags: ['Possible family details'],
  },
  {
    id: 'q-1050',
    number: 1050,
    category: 'Love & Relationships',
    categoryAm: 'ፍቅር',
    submitted: '32m',
    content:
      'To the girl who always sits by the window in the Engineering block: I have been trying to find the courage to say hi for three semesters. If you read this and you know it is you, meet me at the library steps on Friday.',
    media: 'image',
    reports: 0,
    flags: ['Names a location and time'],
  },
  {
    id: 'q-1049',
    number: 1049,
    category: 'Career',
    categoryAm: 'ሙያ',
    submitted: '1h',
    content:
      'I got my first internship offer yesterday and I have told nobody, because I keep thinking they will realise it was a mistake and take it back.',
    reports: 0,
    flags: [],
  },
  {
    id: 'q-1048',
    number: 1048,
    category: 'Friendship',
    categoryAm: 'ወዳጅነት',
    submitted: '2h',
    content:
      'Shout out to the friend who noticed I stopped coming to class and showed up at my dorm with mandazi instead of questions. I did not know how to say I needed that.',
    media: 'video',
    reports: 1,
    flags: ['Review the attached clip'],
  },
];

export const rejectReasons = [
  { id: 'identifies', en: 'Identifies someone', am: 'ማንነት ይገልጻል' },
  { id: 'harmful', en: 'Harmful or abusive', am: 'ጎጂ ወይም ስድብ' },
  { id: 'spam', en: 'Spam or advertising', am: 'ስፓም ወይም ማስታወቂያ' },
  { id: 'offtopic', en: 'Off-topic', am: 'ከርዕስ ውጪ' },
];

export interface ReportItem {
  id: string;
  number: number;
  category: string;
  content: string;
  reason: string;
  reasonAm: string;
  submitted: string;
  count: number;
}

export const demoReports: ReportItem[] = [
  {
    id: 'r-1051',
    number: 1051,
    category: 'Personal',
    content: 'I failed two courses last semester and told my mother they were "under review"…',
    reason: 'Possible family details',
    reasonAm: 'የቤተሰብ ዝርዝር ሊሆን ይችላል',
    submitted: '18m',
    count: 2,
  },
  {
    id: 'r-1048',
    number: 1048,
    category: 'Friendship',
    content: 'Shout out to the friend who noticed I stopped coming to class and showed up at my dorm…',
    reason: 'Review the attached clip',
    reasonAm: 'የተያዘውን ቪዲዮ ይመልከቱ',
    submitted: '2h',
    count: 1,
  },
  {
    id: 'r-1042',
    number: 1042,
    category: 'Love & Relationships',
    content: 'The girl from the second row of the morning lecture — if you are reading this, everyone…',
    reason: 'Identifies someone',
    reasonAm: 'አንድ ሰውን ይገልጻል',
    submitted: '4h',
    count: 5,
  },
];

export const activity7d = [
  { day: 'Mon', value: 34 },
  { day: 'Tue', value: 52 },
  { day: 'Wed', value: 41 },
  { day: 'Thu', value: 68 },
  { day: 'Fri', value: 77 },
  { day: 'Sat', value: 45 },
  { day: 'Sun', value: 61 },
];

export interface Audience {
  id: 'subscribers' | 'discussion' | 'commenters';
  en: string;
  am: string;
  count: number;
}

export const audiences: Audience[] = [
  { id: 'subscribers', en: 'All subscribers', am: 'ሁሉም ተመዝጋቢዎች', count: 4812 },
  { id: 'discussion', en: 'Discussion group', am: 'የውይይት ቡድን', count: 3120 },
  { id: 'commenters', en: 'Active commenters', am: 'ንቁ አስተያየት ሰጪዎች', count: 684 },
];

export interface BroadcastRecord {
  id: string;
  text: string;
  audience: Audience['id'];
  at: string;
  status: 'sent' | 'scheduled';
  pinned: boolean;
  silent: boolean;
}

export const demoBroadcasts: BroadcastRecord[] = [
  {
    id: 'b-2',
    text: 'Finals week starts Monday. The feed stays open 24/7, and so does the moderation queue — replies may be slower after 11 pm.',
    audience: 'subscribers',
    at: 'Yesterday, 18:40',
    status: 'sent',
    pinned: true,
    silent: false,
  },
  {
    id: 'b-1',
    text: 'A reminder that posting names or dorm numbers will get a confession rejected. Keep each other safe.',
    audience: 'discussion',
    at: 'Mon, 09:15',
    status: 'sent',
    pinned: false,
    silent: true,
  },
];

