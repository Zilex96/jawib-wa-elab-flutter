import { Category } from '../types/questions.js';

export const GAME_RULES = {
  INITIAL_HAND_SIZE: 7,
  MIN_PLAYERS: 2,
  MAX_PLAYERS: 8,

  QUESTION_TIMEOUT_SECONDS: 20,
  CARD_PLAY_TIMEOUT_SECONDS: 10,
  CHALLENGE_TIMEOUT_SECONDS: 5,
  LAST_CARD_CATCH_WINDOW_SECONDS: 2,
  RECONNECT_GRACE_PERIOD_SECONDS: 60,

  POINTS: {
    SKIP: 20,
    REVERSE: 20,
    DRAW_TWO: 20,
    WILD: 50,
    WILD_DRAW_FOUR: 50,
  },

  PENALTIES: {
    MISSED_LAST_CARD: 2,
    CHALLENGE_FAILED: 6, // 4 normal + 2 penalty
    CHALLENGE_SUCCESS_BLUFFER: 4, // bluffer draws 4
    DRAW_TWO: 2,
  }
};

export const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'social_history',
    nameAr: 'الاجتماعيات والتاريخ',
    nameEn: 'Social Studies & History',
    descriptionAr: 'أسئلة في التاريخ العربي والإسلامي، الجغرافيا، والشخصيات المؤثرة والأحداث التاريخية.',
    icon: 'Landmark',
    color: '#3B82F6', // blue
    enabled: true
  },
  {
    id: 'riddles_logic',
    nameAr: 'الألغاز والمنطق',
    nameEn: 'Riddles & Logic',
    descriptionAr: 'ألغاز ذكاء، أحاجي رياضية وحسابية، وتفكير منطقي حاسم وسريع.',
    icon: 'Brain',
    color: '#8B5CF6', // purple
    enabled: true
  },
  {
    id: 'movies',
    nameAr: 'الأفلام',
    nameEn: 'Movies',
    descriptionAr: 'سينما عربية وعالمية، مخرجون، جوائز كبرى، واقتباسات سينمائية شهيرة.',
    icon: 'Film',
    color: '#EC4899', // pink
    enabled: true
  },
  {
    id: 'series',
    nameAr: 'المسلسلات',
    nameEn: 'TV Series',
    descriptionAr: 'أشهر المسلسلات العربية والعالمية، حبكات درامية، وشخصيات درامية بارزة.',
    icon: 'Tv',
    color: '#F59E0B', // amber
    enabled: true
  },
  {
    id: 'anime',
    nameAr: 'الأنيمي',
    nameEn: 'Anime',
    descriptionAr: 'عوالم الأنيمي والمانغا، القدرات، المعارك الأسطورية، وشخصيات محبوبة.',
    icon: 'Sparkles',
    color: '#10B981', // emerald
    enabled: true
  },
  {
    id: 'hussaini_heritage',
    nameAr: 'العزاء والتراث الحسيني',
    nameEn: 'Hussaini Heritage & Mourning',
    descriptionAr: 'تراث واقعة الطف والشعائر والقصائد الحسينية الموثقة وفق المذهب الشيعي الجعفري بدقة واحترام.',
    icon: 'Moon',
    color: '#065F46', // deep green
    enabled: true
  }
];
