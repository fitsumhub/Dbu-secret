export interface TgUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}

interface TgThemeParams {
  bg_color?: string;
  secondary_bg_color?: string;
  text_color?: string;
  hint_color?: string;
  link_color?: string;
  button_color?: string;
  button_text_color?: string;
  header_bg_color?: string;
  accent_text_color?: string;
  section_bg_color?: string;
  section_header_text_color?: string;
  subtitle_text_color?: string;
  destructive_text_color?: string;
}

interface TgWebApp {
  initData: string;
  initDataUnsafe?: { user?: TgUser; start_param?: string };
  colorScheme: 'light' | 'dark';
  themeParams: TgThemeParams;
  viewportStableHeight?: number;
  ready(): void;
  expand(): void;
  isExpanded: boolean;
  disableVerticalSwipes?(): void;
  openTelegramLink?(url: string): void;
  openLink?(url: string): void;
  setHeaderColor?(color: string): void;
  setBackgroundColor?(color: string): void;
  showAlert?(message: string): void;
  close?(): void;
  HapticFeedback?: {
    impactOccurred(style: 'light' | 'medium' | 'heavy'): void;
    notificationOccurred(type: 'error' | 'success' | 'warning'): void;
    selectionChanged(): void;
  };
  MainButton?: {
    text: string;
    isVisible: boolean;
    show(): void;
    hide(): void;
    setText(text: string): void;
    enable(): void;
    disable(): void;
    showProgress?(leaveActive?: boolean): void;
    hideProgress?(): void;
    onClick(cb: () => void): void;
    offClick(cb: () => void): void;
  };
  BackButton?: {
    isVisible: boolean;
    show(): void;
    hide(): void;
    onClick(cb: () => void): void;
    offClick(cb: () => void): void;
  };
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TgWebApp };
  }
}

export const webApp: TgWebApp | undefined = window.Telegram?.WebApp;

export const inTelegram = Boolean(webApp?.initData);

export const tgUser: TgUser | undefined = webApp?.initDataUnsafe?.user;

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim());
  return m ? [parseInt(m[1]!, 16), parseInt(m[2]!, 16), parseInt(m[3]!, 16)] : null;
}
void hexToRgb;

let schemeOverride: 'light' | 'dark' | null = null;

export function applyScheme(scheme: 'light' | 'dark'): void {
  // Quiet Commons holds its own palette; the scheme only picks the variant.
  document.documentElement.dataset.scheme = scheme;
  const chrome = scheme === 'dark' ? '#221f19' : '#f6f1e8';
  webApp?.setHeaderColor?.(chrome);
  webApp?.setBackgroundColor?.(chrome);
}

// An explicit choice from the theme toggle wins over Telegram's colour scheme.
export function setScheme(scheme: 'light' | 'dark'): void {
  schemeOverride = scheme;
  applyScheme(scheme);
}

export function applyTelegramTheme(): void {
  if (schemeOverride) {
    applyScheme(schemeOverride);
    return;
  }
  applyScheme((webApp?.colorScheme ?? 'light') === 'dark' ? 'dark' : 'light');
}

export function initTelegram(): void {
  if (!webApp) {
    applyTelegramTheme();
    return;
  }
  webApp.ready();
  webApp.expand();
  webApp.disableVerticalSwipes?.();
  applyTelegramTheme();
  document.documentElement.style.setProperty(
    '--tg-viewport',
    `${webApp.viewportStableHeight ?? window.innerHeight}px`,
  );
}

export function haptic(kind: 'tap' | 'success' | 'error' = 'tap'): void {
  const h = webApp?.HapticFeedback;
  if (!h) return;
  if (kind === 'tap') h.selectionChanged();
  else h.notificationOccurred(kind);
}
