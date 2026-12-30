import type { IconName } from '@/domain/categories';

export const iconPaths = {
  rest: 'M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1-3 3-3 6v3h3v9',
  cart: 'M3 4h2l2.4 11h10.2L20 7H6.2M9 20h.01M17 20h.01',
  car: 'M5 16v-5l2-5h10l2 5v5M3 16h18M7 19v-3M17 19v-3M5 11h14',
  bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  shop: 'M6 7h12l-1 14H7zM9 7a3 3 0 0 1 6 0',
  health: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  fun: 'M4 5h16v12H4zM10 9l4 2-4 2zM8 21h8',
  sub: 'M4 7h16v12H4zM4 11h16M8 15h3',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  cash: 'M3 7h18v10H3zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6 10v4M18 10v4',
  income: 'M12 4v12M7 11l5 5 5-5M5 20h14',
  home: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
  gift: 'M4 9h16v4H4zM6 13v8h12v-8M12 9v12M12 9c-1.5-4-6-4-6-1.5S10 9 12 9c2 0 6 1 6-1.5S13.5 5 12 9',
  book: 'M5 5a2 2 0 0 1 2-2h12v15H7a2 2 0 0 0-2 2zM5 20a2 2 0 0 0 2 1h12v-3',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  plane: 'M3 12l18-8-7 17-3-7zM11 14l4-4',
  coffee: 'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3',
  pet: 'M8 17.5c0-2.5 1.8-4.5 4-4.5s4 2 4 4.5c0 1.5-1.8 2.5-4 2.5s-4-1-4-2.5zM6 11.5a1.5 1.5 0 1 0 0-.01M18 11.5a1.5 1.5 0 1 0 0-.01M9.5 7a1.5 1.5 0 1 0 0-.01M14.5 7a1.5 1.5 0 1 0 0-.01',
  tool: 'M14.5 4.5a4 4 0 0 0 5 5L11 18a2.1 2.1 0 0 1-3-3l8.5-8.5a4 4 0 0 0-2-2z',
  phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  school: 'M3 9l9-5 9 5-9 5zM7 11.2V16c3 2 7 2 10 0v-4.8M21 9v5',
  question: 'M12 8v5M12 16v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  message: 'M4 5h16v11H8l-4 4z',
  plus: 'M12 5v14M5 12h14',
  settings:
    'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  chevronForward: 'M15 6l-6 6 6 6',
  chevronBack: 'M9 6l6 6-6 6',
  tabHome: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',
  tabAnalytics: 'M5 20V10M12 20V4M19 20v-7',
  tabBudgets: 'M12 3a9 9 0 1 0 9 9h-9zM15 3.5A9 9 0 0 1 20.5 9H15z',
  tabRecurring: 'M4 7h16v13H4zM4 11h16M9 3v4M15 3v4',
} as const;

export type AppIconName = keyof typeof iconPaths;

const categoryIconCheck: Record<IconName, string> = iconPaths;
void categoryIconCheck;
