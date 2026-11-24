export type CardColor = 'red' | 'blue' | 'green' | 'yellow' | 'wild';
export type ChosenColor = 'red' | 'blue' | 'green' | 'yellow';
export type CardType = 'number' | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4';

export interface Card {
  id: string;
  color: CardColor;
  type: CardType;
  value?: number; // 0-9 for number cards
  points: number; // 0-9 for numbers, 20 for action, 50 for wild
}

export const CARD_COLORS: ChosenColor[] = ['red', 'blue', 'green', 'yellow'];

export const COLOR_NAMES_AR: Record<CardColor, string> = {
  red: 'أحمر',
  blue: 'أزرق',
  green: 'أخضر',
  yellow: 'أصفر',
  wild: 'ألوان متعددة'
};

export const CARD_TYPE_NAMES_AR: Record<CardType, string> = {
  number: 'رقم',
  skip: 'تخطي',
  reverse: 'عكس الاتجاه',
  draw2: 'اسحب 2 (+2)',
  wild: 'تغيير اللون (بري)',
  wild4: 'اسحب 4 (+4)'
};
