import { useEffect, useRef, useState } from 'react';
import './styles.css';
import { Feed } from './components/Feed';
import { Explore } from './components/Explore';
import { Profile } from './components/Profile';
import { Composer } from './components/Composer';
import { Admin } from './components/Admin';
import { TabBar, type Tab } from './components/TabBar';
import { IconGlobe, IconMoon, IconSun } from './components/Icons';
import { applyTelegramTheme, haptic, initTelegram, inTelegram, setScheme, webApp } from './telegram';
import { readJson, writeJson, ensureAlias } from './storage';
import { captureIncomingReferral } from './referral';

export default function App() {
  const [tab, setTab] = useState<Tab>(() => {
    const param = webApp?.initDataUnsafe?.start_param ?? new URLSearchParams(window.location.search).get('tab');
    if (param === 'browse') return 'explore';
    if (param === 'profile') return 'profile';
    return 'feed';
  });
  const [composing, setComposing] = useState(() => {
    const param = webApp?.initDataUnsafe?.start_param ?? new URLSearchParams(window.location.search).get('compose');
    return param === 'write' || param === '1';
  });
  const [lang, setLang] = useState<'en' | 'am'>(() => readJson<'en' | 'am'>('lang', 'en'));
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = readJson<'light' | 'dark' | null>('theme', null);
    if (saved === 'light' || saved === 'dark') return saved;
    if (webApp?.colorScheme === 'dark') return 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  useState(() => ensureAlias());
  useEffect(() => {
    captureIncomingReferral();
  }, []);
  const [toast, setToast] = useState<string | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toastTimer = useRef<number | undefined>(undefined);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initTelegram();
    // Theme may arrive after the SDK script loads.
    const t = window.setTimeout(() => applyTelegramTheme(), 300);
    const onTheme = () => applyTelegramTheme();
    window.addEventListener('focus', onTheme);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('focus', onTheme);
    };
  }, []);

  useEffect(() => {
    if (webApp?.BackButton) webApp.BackButton.hide();
  }, [tab]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 8);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    writeJson('lang', lang);
    document.documentElement.lang = lang === 'am' ? 'am' : 'en';
  }, [lang]);

  useEffect(() => {
    writeJson('theme', theme);
    setScheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    haptic('tap');
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  };

  const showToast = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  };

  const changeTab = (next: Tab) => {
    haptic('tap');
    setTab(next);
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Staff only: moderators are listed in VITE_ADMIN_IDS. Outside Telegram the
  // panel is visible so the flow can be reviewed in a normal browser.
  const adminIds = (import.meta.env.VITE_ADMIN_IDS ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  const isAdmin = !inTelegram || adminIds.includes(String(webApp?.initDataUnsafe?.user?.id ?? ''));

  return (
    <div className="app">
      <header className="topbar" data-scrolled={scrolled || undefined}>
        <div className="brand-mark" aria-hidden="true">
          <img src="/mark.svg" alt="" width={26} height={26} />
        </div>
        <div>
          <div className="brand-title">Confessions</div>
          <div className="brand-sub">
            <span className="status-dot" aria-hidden="true" />
            {inTelegram ? 'Telegram · Debre Birhan University' : 'Debre Birhan University'}
          </div>
        </div>
        <div className="topbar-actions">
          <button
            className="pill-btn theme-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={theme === 'dark'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          >
            {theme === 'dark' ? <IconSun width={16} height={16} aria-hidden="true" /> : <IconMoon width={16} height={16} aria-hidden="true" />}
          </button>
          <button
            className="pill-btn lang-btn"
            onClick={() => setLang(lang === 'en' ? 'am' : 'en')}
            aria-label={lang === 'en' ? 'Switch language, currently English' : 'Switch language, currently Amharic'}
          >
            <IconGlobe width={15} height={15} aria-hidden="true" />
            {lang === 'en' ? 'EN' : 'አማ'}
          </button>
        </div>
      </header>

      <div className="screen" ref={scrollRef}>
        {tab === 'feed' && (
          <Feed
            lang={lang}
            onCompose={() => {
              haptic('tap');
              setComposing(true);
            }}
            onToast={showToast}
          />
        )}
        {tab === 'explore' && <Explore lang={lang} onToast={showToast} />}
        {tab === 'profile' && (
          <Profile
            lang={lang}
            onLang={setLang}
            onToast={showToast}
            onCompose={() => setComposing(true)}
            isAdmin={isAdmin}
            onOpenAdmin={() => setAdminOpen(true)}
          />
        )}
      </div>

      <TabBar tab={tab} onChange={changeTab} onCompose={() => setComposing(true)} lang={lang} />

      {composing && (
        <Composer
          lang={lang}
          onClose={() => setComposing(false)}
        />
      )}

      {adminOpen && (
        <Admin lang={lang} onClose={() => setAdminOpen(false)} onToast={showToast} />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
