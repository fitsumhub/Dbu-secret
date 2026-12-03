import { readJson, writeJson } from './storage';

export type AvatarThemeId = 'moss' | 'ember' | 'dusk' | 'sky' | 'rose' | 'gold' | 'violet' | 'ocean';

export interface AvatarLook {
  emoji: string;
  theme: AvatarThemeId;
}

export interface AvatarTheme {
  id: AvatarThemeId;
  en: string;
  am: string;
  a: string;
  b: string;
}

export const AVATAR_THEMES: AvatarTheme[] = [
  { id: 'moss', en: 'Moss', am: 'ሙስ', a: '#2f6b4f', b: '#8fc7a8' },
  { id: 'ember', en: 'Ember', am: 'እምበር', a: '#c2542c', b: '#f0a06a' },
  { id: 'dusk', en: 'Dusk', am: 'ዱስክ', a: '#4b4f8a', b: '#9aa0d8' },
  { id: 'sky', en: 'Sky', am: 'ሰማይ', a: '#2f6fa8', b: '#8fc3e8' },
  { id: 'rose', en: 'Rose', am: 'ሮዝ', a: '#b0416a', b: '#ef9ab4' },
  { id: 'gold', en: 'Gold', am: 'ወርቅ', a: '#a9761a', b: '#e6c178' },
  { id: 'violet', en: 'Violet', am: 'ቫዮሌት', a: '#6a4b9e', b: '#b79ae6' },
  { id: 'ocean', en: 'Ocean', am: 'ውቅያኖስ', a: '#176a72', b: '#7fc9cd' },
];

export const AVATAR_EMOJIS = [
  '🦊', '🐼', '🦉', '🐺', '🦁', '🐯',
  '🐨', '🐸', '🐙', '🦄', '🐧', '🦋',
  '🐝', '🌹', '🌸', '💖', '💫', '🌙',
  '⭐', '🔥', '🌊', '☕', '🎧', '🎮',
];

export const DEFAULT_LOOK: AvatarLook = { emoji: '🦊', theme: 'moss' };

export function themeById(id: AvatarThemeId): AvatarTheme {
  return AVATAR_THEMES.find((theme) => theme.id === id) ?? AVATAR_THEMES[0]!;
}

function isThemeId(value: unknown): value is AvatarThemeId {
  return AVATAR_THEMES.some((theme) => theme.id === value);
}

export function readAvatarLook(): AvatarLook {
  const raw = readJson<Partial<AvatarLook> | null>('avatar-look', null);
  if (!raw || typeof raw !== 'object') return DEFAULT_LOOK;
  const emoji = typeof raw.emoji === 'string' && AVATAR_EMOJIS.includes(raw.emoji) ? raw.emoji : DEFAULT_LOOK.emoji;
  const theme = isThemeId(raw.theme) ? raw.theme : DEFAULT_LOOK.theme;
  return { emoji, theme };
}

export function writeAvatarLook(look: AvatarLook): void {
  writeJson('avatar-look', look);
}

export function avatarHandle(name: string): string {
  return `@${name.toLowerCase().replace(/\s+/g, '.')}`;
}
