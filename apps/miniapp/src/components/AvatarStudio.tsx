import { useEffect, useState, type CSSProperties } from 'react';
import {
  AVATAR_EMOJIS,
  AVATAR_THEMES,
  themeById,
  type AvatarLook,
  type AvatarThemeId,
} from '../avatar';
import { haptic } from '../telegram';
import { IconCheck, IconClose, IconSparkle } from './Icons';

const copy = {
  en: {
    title: 'Your avatar',
    sub: 'Pick a character and a colour. It becomes your profile theme.',
    look: 'Character',
    theme: 'Theme',
    preview: 'Preview',
    save: 'Save avatar',
    cancel: 'Cancel',
    saved: 'Avatar saved',
    hint: 'Your avatar and theme stay on this device. Nobody sees your photo or Telegram name.',
    emojiName: (emoji: string) => `Avatar ${emoji}`,
    pick: (name: string) => `${name} theme`,
  },
  am: {
    title: 'የእርስዎ ምስል',
    sub: 'ተወዳጅ ምልክትና ቀለም ይምረጡ። ይህ የመገለጫ ገጽዎ ገጽታ ይሆናል።',
    look: 'ምልክት',
    theme: 'ቀለም',
    preview: 'ቅድመ እይታ',
    save: 'ምስል አስቀምጥ',
    cancel: 'ተወው',
    saved: 'ምስል ተቀምጧል',
    hint: 'ምስልዎና ቀለምዎ በዚህ መሣሪያ ላይ ብቻ ይቆያሉ። ፎቶዎን ወይም የቴሌግራም ስምዎን ማንም አያይም።',
    emojiName: (emoji: string) => `ምስል ${emoji}`,
    pick: (name: string) => `የ${name} ቀለም`,
  },
};

interface Props {
  lang: 'en' | 'am';
  look: AvatarLook;
  name: string;
  onClose: () => void;
  onSave: (look: AvatarLook) => void;
}

export function AvatarStudio({ lang, look, name, onClose, onSave }: Props) {
  const c = copy[lang];
  const [draft, setDraft] = useState<AvatarLook>(look);
  const theme = themeById(draft.theme);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const pickEmoji = (emoji: string) => {
    haptic('tap');
    setDraft((current) => ({ ...current, emoji }));
  };

  const pickTheme = (id: AvatarThemeId) => {
    haptic('tap');
    setDraft((current) => ({ ...current, theme: id }));
  };

  const save = () => {
    haptic('success');
    onSave(draft);
  };

  return (
    <div className="sheet-overlay" role="dialog" aria-modal="true" aria-label={c.title}>
      <div
        className="sheet avatar-sheet"
        data-avatar-theme={draft.theme}
        style={{ '--av-a': theme.a, '--av-b': theme.b } as CSSProperties}
      >
        <header className="privacy-head">
          <div>
            <h2>{c.title}</h2>
            <p>{c.sub}</p>
          </div>
          <button className="icon-btn icon-btn-tap" onClick={onClose} aria-label={lang === 'am' ? 'ዝጋ' : 'Close'}>
            <IconClose width={18} height={18} />
          </button>
        </header>

        <div className="sheet-body avatar-body">
          <div
            className="avatar-stage"
            data-avatar-theme={draft.theme}
            style={{ '--av-a': theme.a, '--av-b': theme.b } as CSSProperties}
          >
            <div className="avatar-stage-glow" aria-hidden="true" />
            <div className="avatar avatar-look avatar-lg" role="img" aria-label={c.emojiName(draft.emoji)}>
              <span className="avatar-sheen" aria-hidden="true" />
              <span key={`${draft.emoji}-${draft.theme}`} className="avatar-emoji" aria-hidden="true">
                {draft.emoji}
              </span>
            </div>
            <div className="avatar-stage-meta">
              <span className="avatar-stage-name">{name}</span>
              <span className="avatar-stage-theme">
                <IconSparkle width={12} height={12} /> {lang === 'am' ? theme.am : theme.en}
              </span>
            </div>
          </div>

          <section className="avatar-section">
            <div className="avatar-section-head">
              <h3>{c.look}</h3>
              <span>{AVATAR_EMOJIS.length}</span>
            </div>
            <div className="emoji-grid" role="group" aria-label={c.look}>
              {AVATAR_EMOJIS.map((emoji) => {
                const active = emoji === draft.emoji;
                return (
                  <button
                    key={emoji}
                    type="button"
                    className="emoji-choice"
                    aria-pressed={active}
                    aria-label={c.emojiName(emoji)}
                    onClick={() => pickEmoji(emoji)}
                  >
                    {emoji}
                    {active && (
                      <span className="emoji-check" aria-hidden="true">
                        <IconCheck width={11} height={11} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="avatar-section">
            <div className="avatar-section-head">
              <h3>{c.theme}</h3>
              <span>{lang === 'am' ? theme.am : theme.en}</span>
            </div>
            <div className="theme-grid" role="group" aria-label={c.theme}>
              {AVATAR_THEMES.map((item) => {
                const active = item.id === draft.theme;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="theme-choice"
                    aria-pressed={active}
                    aria-label={c.pick(item.en)}
                    onClick={() => pickTheme(item.id)}
                  >
                    <span
                      className="theme-swatch"
                      aria-hidden="true"
                      style={{ background: `linear-gradient(145deg, ${item.a}, ${item.b})` }}
                    >
                      {active && <IconCheck width={13} height={13} />}
                    </span>
                    <span className="theme-name">{lang === 'am' ? item.am : item.en}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <p className="avatar-hint">{c.hint}</p>
        </div>

        <footer className="avatar-foot">
          <button type="button" className="avatar-cancel" onClick={onClose}>
            {c.cancel}
          </button>
          <button type="button" className="avatar-save" onClick={save}>
            <IconCheck width={16} height={16} /> {c.save}
          </button>
        </footer>
      </div>
    </div>
  );
}
