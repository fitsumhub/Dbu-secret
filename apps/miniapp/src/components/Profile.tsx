import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { tgUser } from '../telegram';
import { ALIAS_MAX, aliasOwned, aliasTaken, ensureAlias, generateAnonName, readOwnConfessions, validateAlias, writeAlias } from '../storage';
import { DEFAULT_LOOK, readAvatarLook, themeById, writeAvatarLook, type AvatarLook } from '../avatar';
import { readReferral, readProgram, subscribeToProgram } from '../referral';
import { haptic } from '../telegram';
import { PrivacySheet } from './PrivacySheet';
import { AvatarStudio } from './AvatarStudio';
import { MyConfessions } from './MyConfessions';
import { ReferralSheet } from './Referral';
import { IconBell, IconChevron, IconComment, IconGlobe, IconLock, IconPencil, IconShield, IconCopy, IconSparkle, IconShare, IconDownload } from './Icons';

interface Props {
  lang: 'en' | 'am';
  onLang: (lang: 'en' | 'am') => void;
  onToast: (message: string) => void;
  onCompose: () => void;
  isAdmin: boolean;
  onOpenAdmin: () => void;
}

export function Profile({ lang, onLang, onToast, onCompose, isAdmin, onOpenAdmin }: Props) {
  const fallbackName = lang === 'am' ? 'አስተዋጽኦ አድራጊ' : 'Anonymous student';
  const [look, setLook] = useState<AvatarLook>(() => readAvatarLook());
  const [studioOpen, setStudioOpen] = useState(false);
  const [alias, setAlias] = useState<string | null>(() => ensureAlias());
  const [editingName, setEditingName] = useState(false);
  const [draft, setDraft] = useState('');
  const [nameError, setNameError] = useState<'empty' | 'long' | 'taken' | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [referralOpen, setReferralOpen] = useState(false);
  const [referral, setReferral] = useState(() => readReferral());
  const [program, setProgram] = useState(() => readProgram());

  useEffect(
    () =>
      subscribeToProgram(() => {
        setProgram(readProgram());
        setReferral(readReferral());
      }),
    [],
  );

  useEffect(() => {
    if (referralOpen) {
      setReferral(readReferral());
      setProgram(readProgram());
    }
  }, [referralOpen]);
  const [mineOpen, setMineOpen] = useState(false);
  const [myPosts, setMyPosts] = useState(() => readOwnConfessions());
  const nameRef = useRef<HTMLInputElement>(null);

  const name = alias ?? fallbackName;
  const theme = themeById(look.theme);
  const lookVars = { '--av-a': theme.a, '--av-b': theme.b } as CSSProperties;

  useEffect(() => {
    writeAvatarLook(look);
  }, [look]);

  useEffect(() => {
    writeAlias(alias);
  }, [alias]);

  useEffect(() => {
    if (editingName) nameRef.current?.focus();
  }, [editingName]);

  function startNameEdit() {
    haptic('tap');
    setDraft(alias ?? '');
    setNameError(null);
    setEditingName(true);
  }

  function saveName() {
    const result = validateAlias(draft);
    if (result.error) {
      setNameError(result.error);
      haptic('error');
      return;
    }
    if (!result.value) {
      setNameError('empty');
      haptic('error');
      return;
    }
    const current = (alias ?? '').toLowerCase();
    if (result.value.toLowerCase() !== current && aliasTaken(result.value) && !aliasOwned(result.value)) {
      setNameError('taken');
      haptic('error');
      return;
    }
    setAlias(result.value);
    setEditingName(false);
    onToast(lang === 'am' ? 'ስምዎ ተቀይሯል' : 'Anonymous name updated');
    haptic('success');
  }

  function clearName() {
    const fresh = generateAnonName();
    setAlias(fresh);
    setEditingName(false);
    onToast(lang === 'am' ? `አዲስ ስም፡ ${fresh}` : `New anonymous name: ${fresh}`);
    haptic('success');
  }

  function saveLook(next: AvatarLook) {
    setLook(next);
    setStudioOpen(false);
    onToast(lang === 'am' ? 'ምስልና ቀለም ተቀምጠዋል' : 'Avatar and theme saved');
  }

  const joined = 'Dec 2026';
  const anonPct = 100;

  const copyName = async () => {
    try {
      await navigator.clipboard.writeText(name);
      onToast(lang === 'am' ? 'ስም ተቀድቷል' : 'Anonymous name copied');
      haptic('success');
    } catch {
      onToast(lang === 'am' ? 'መቅዳት አልተቻለም' : 'Could not copy');
      haptic('error');
    }
  };

  const section = (label: string, rows: React.ReactNode) => (
    <section className="settings-group">
      <h2 className="settings-label">{label}</h2>
      <div className="rows">{rows}</div>
    </section>
  );

  return (
    <>
      <div className="you-theme" data-avatar-theme={look.theme} style={lookVars}>
      <div className="you-hero">
        <div className="you-hero-bg" aria-hidden="true" />
        <span className="you-hero-eyebrow">
          <IconShield width={12} height={12} />
          {lang === 'am' ? 'ማንነትህ ተጠብቋል' : 'Your identity is protected'}
        </span>
        <span className="you-hero-theme">
          <IconSparkle width={11} height={11} />
          {lang === 'am' ? theme.am : theme.en}
        </span>
      </div>

      <div className="profile-head">
        <div className="avatar-wrap">
          <button
            type="button"
            className="avatar avatar-look"
            aria-label={lang === 'am' ? 'ምስልና ቀለም ቀይር' : 'Change avatar and theme'}
            title={lang === 'am' ? 'ቀይር' : 'Change avatar'}
            onClick={() => {
              haptic('tap');
              setStudioOpen(true);
            }}
          >
            <span className="avatar-sheen" aria-hidden="true" />
            <span key={`${look.emoji}-${look.theme}`} className="avatar-emoji" aria-hidden="true">
              {look.emoji}
            </span>
          </button>
          <span className="avatar-edit" aria-hidden="true">
            <IconSparkle width={14} height={14} />
          </span>
        </div>
        <div className="profile-id">
          {editingName ? (
            <form
              className="name-form"
              onSubmit={(e) => {
                e.preventDefault();
                saveName();
              }}
            >
              <label className="name-label" htmlFor="alias-input">
                {lang === 'am' ? 'ስም-አልባ ስም' : 'Anonymous name'}
              </label>
              <div className="name-row">
                <input
                  id="alias-input"
                  ref={nameRef}
                  className="name-input"
                  value={draft}
                  maxLength={ALIAS_MAX}
                  placeholder={lang === 'am' ? 'ለምሳሌ፡ ጸጥተኛ ተማሪ' : 'e.g. Quiet Student'}
                  aria-invalid={nameError ? true : undefined}
                  aria-describedby={nameError ? 'alias-error' : 'alias-hint'}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    if (nameError) setNameError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setEditingName(false);
                  }}
                />
                <button type="submit" className="name-save">
                  {lang === 'am' ? 'አስቀምጥ' : 'Save'}
                </button>
                <button type="button" className="name-cancel" onClick={() => setEditingName(false)}>
                  {lang === 'am' ? 'ሰርዝ' : 'Cancel'}
                </button>
              </div>
              {nameError ? (
                <p className="name-hint name-error" id="alias-error" role="alert">
                  {nameError === 'empty'
                    ? lang === 'am'
                      ? 'ስም ያስፈልጋል'
                      : 'Pick a name first'
                    : nameError === 'taken'
                      ? lang === 'am'
                        ? 'ይህ ስም ተይዟል። ሌላ ይምረጡ።'
                        : 'That name is already taken. Try another.'
                      : lang === 'am'
                        ? `${ALIAS_MAX} ፊደል ብቻ`
                        : `Keep it under ${ALIAS_MAX} characters`}
                </p>
              ) : (
                <p className="name-hint" id="alias-hint">
                  {lang === 'am'
                    ? `በማስታወቂያዎችዎ ላይ የሚታየው ስም · ${ALIAS_MAX} ፊደል`
                    : `Shown instead of your Telegram name · up to ${ALIAS_MAX} characters`}
                </p>
              )}
            </form>
          ) : (
            <>
              <div className="name-line">
                <h1 className="profile-name">{name}</h1>
                <button
                  type="button"
                  className="name-edit"
                  aria-label={lang === 'am' ? 'ስምዎን ቀይር' : 'Edit your anonymous name'}
                  onClick={startNameEdit}
                >
                  <IconPencil width={13} height={13} />
                  <span>{lang === 'am' ? 'ቀይር' : 'Edit'}</span>
                </button>
              </div>
              <button
                className="name-copy"
                onClick={() => void copyName()}
                aria-label={lang === 'am' ? 'የስም መያዣውን ቅዳ' : 'Copy your anonymous handle'}
                title={lang === 'am' ? 'ቅዳ' : 'Copy handle'}
              >
                <span>{lang === 'am' ? 'ስም' : 'Handle'}</span>
                <code>@{name.toLowerCase().replace(/\s+/g, '.')}</code>
                <IconCopy width={12} height={12} />
              </button>
            </>
          )}
          <span className="profile-meta">
            {lang === 'am' ? 'ተማሪ' : 'Student'} · {lang === 'am' ? 'ከ' : 'Joined'} {joined}
            {tgUser?.username ? ` · @${tgUser.username}` : ''}
          </span>
          <div className="profile-links">
            {alias && !editingName && (
              <button type="button" className="name-reset" onClick={clearName} aria-label={lang === 'am' ? 'አዲስ ስም-አልባ ስም ይምረጡ' : 'Pick a new anonymous name'}>
                {lang === 'am' ? 'አዲስ ስም' : 'New name'}
              </button>
            )}
            <button type="button" className="avatar-remove" onClick={() => { haptic('tap'); setStudioOpen(true); }}>
              {lang === 'am' ? 'ምስልና ቀለም' : 'Avatar & theme'}
            </button>
          </div>
        </div>
      </div>
      </div>

      <div className="stats">
        <button
          className="stat stat-link"
          onClick={() => {
            haptic('tap');
            setMyPosts(readOwnConfessions());
            setMineOpen(true);
          }}
        >
          <b>{myPosts.length}</b>
          <span>{lang === 'am' ? 'የእኔ ኑዛዜዎች' : 'My confessions'}</span>
        </button>
        <div className="stat">
          <b>{myPosts.filter((post) => post.status === 'pending').length}</b>
          <span>{lang === 'am' ? 'በመጠባበቅ' : 'In review'}</span>
        </div>
        <div className="stat stat-accent">
          <b>{anonPct}%</b>
          <span>{lang === 'am' ? 'ስም-አልባ' : 'Anonymous'}</span>
        </div>
      </div>

      {section(
        lang === 'am' ? 'መለያ' : 'Account',
        <>
          <button
            className="row row-mine"
            onClick={() => {
              haptic('tap');
              setMyPosts(readOwnConfessions());
              setMineOpen(true);
            }}
          >
            <span className="row-icon"><IconComment width={17} height={17} /></span>
            <span className="row-text">
              {lang === 'am' ? 'የእኔ ኑዛዜዎች' : 'My confessions'}
              <small>{lang === 'am' ? 'ሁኔታና አስተያየቶች' : 'Status and comments'}</small>
            </span>
            <span className="row-value">{myPosts.length}</span>
            <IconChevron width={16} height={16} />
          </button>
          <button className={`row row-invite${program.enabled ? '' : ' row-paused'}`} onClick={() => { haptic('tap'); setReferralOpen(true); }}>
            <span className="row-icon row-icon-invite"><IconShare width={17} height={17} /></span>
            <span className="row-text">
              {lang === 'am' ? 'ጓደኞችን ጋብዝ' : 'Invite friends'}
              <small>
                {!program.enabled
                  ? (lang === 'am' ? 'በአስተዳዳሪ ተቆሟል' : 'Paused by moderators')
                  : (lang === 'am'
                      ? `ነጥብ ${referral.points} · ${referral.confirmed.length} ጓደኛ`
                      : `${referral.points} points · ${referral.confirmed.length} joined`)}
              </small>
            </span>
            {program.enabled ? (
              <span className="row-pill row-pill-invite">{referral.points} pts</span>
            ) : (
              <span className="row-pill row-pill-paused">{lang === 'am' ? 'ተቆሟል' : 'Paused'}</span>
            )}
            <IconChevron width={16} height={16} />
          </button>
          <button className="row" onClick={() => onLang(lang === 'en' ? 'am' : 'en')}>
            <span className="row-icon"><IconGlobe width={17} height={17} /></span>
            <span className="row-text">
              {lang === 'am' ? 'ቋንቋ' : 'Language'}
              <small>{lang === 'am' ? 'በመተግበሪያው ውስጥ የሚያዩት ቋንቋ' : 'The language you read the app in'}</small>
            </span>
            <span className="row-value">{lang === 'am' ? 'አማርኛ' : 'English'}</span>
            <IconChevron width={16} height={16} />
          </button>
          <button className="row" onClick={() => onToast(lang === 'am' ? 'ማሳወቂያዎች በቅርቡ' : 'Notifications are coming soon')}>
            <span className="row-icon"><IconBell width={17} height={17} /></span>
            <span className="row-text">
              {lang === 'am' ? 'ማሳወቂያዎች' : 'Notifications'}
              <small>{lang === 'am' ? 'አዲስ ምላሾችን ያውቁ' : 'Know when someone replies'}</small>
            </span>
            <span className="row-value">{lang === 'am' ? 'በቅርቡ' : 'Soon'}</span>
            <IconChevron width={16} height={16} />
          </button>
          <a className="row row-download" href="/dbu-confessions.zip" download>
            <span className="row-icon row-icon-download"><IconDownload width={17} height={17} /></span>
            <span className="row-text">
              {lang === 'am' ? 'ፕሮጀክቱን አውርድ' : 'Download the project'}
              <small>{lang === 'am' ? 'ሙሉ ምንጭ ኮድ (ZIP)' : 'Full source code as a ZIP'}</small>
            </span>
            <span className="row-pill row-pill-download">{lang === 'am' ? 'አውርድ' : 'Download'}</span>
          </a>
        </>,
      )}

      {section(
        lang === 'am' ? 'ግላዊነትና ደህንነት' : 'Privacy & safety',
        <>
          <button className="row row-privacy" onClick={() => { haptic('tap'); setPrivacyOpen(true); }}>
            <span className="row-icon"><IconLock width={17} height={17} /></span>
            <span className="row-text">
              {lang === 'am' ? 'ማንነት' : 'Identity'}
              <small>{lang === 'am' ? 'ስምህና ምስልህ በጭራሽ አይታተሙም' : 'Your name and avatar are never published'}</small>
            </span>
            <span className="row-pill">{lang === 'am' ? 'ተጠብቋል' : 'Protected'}</span>
            <IconChevron width={16} height={16} />
          </button>
          <button className="row row-rules" onClick={() => { haptic('tap'); setPrivacyOpen(true); }}>
            <span className="row-icon"><IconShield width={17} height={17} /></span>
            <span className="row-text">
              {lang === 'am' ? 'የማህበረሰብ ደንቦች' : 'Community rules'}
              <small>{lang === 'am' ? 'ምን ይታተማል፣ ምን አይታተምም' : 'What gets published and what does not'}</small>
            </span>
            <IconChevron width={16} height={16} />
          </button>
          {isAdmin && (
            <button className="row row-admin" onClick={() => { haptic('tap'); onOpenAdmin(); }}>
              <span className="row-icon"><IconShield width={17} height={17} /></span>
              <span className="row-text">
                {lang === 'am' ? 'ግምገማ' : 'Moderation queue'}
                <small>{lang === 'am' ? 'ማሳወቂያዎችን ገምግም' : 'Review incoming confessions'}</small>
              </span>
              <span className="row-badge">Admin</span>
              <IconChevron width={16} height={16} />
            </button>
          )}
        </>,
      )}

      <p className="note">DBU Confessions · v0.1 · Made for Debre Birhan University</p>

      {referralOpen && (
        <ReferralSheet
          lang={lang}
          onClose={() => {
            setReferralOpen(false);
            setReferral(readReferral());
          }}
          onToast={onToast}
          onProgramChange={(next) => setProgram(next)}
        />
      )}

      {privacyOpen && (
        <PrivacySheet
          lang={lang}
          onClose={() => setPrivacyOpen(false)}
          onCleared={() => {
            setLook(DEFAULT_LOOK);
            setAlias(ensureAlias());
            setPrivacyOpen(false);
            onToast(lang === 'am' ? 'የአካባቢ ውሂብ ጸድቷል' : 'Local data cleared');
          }}
        />
      )}

      {studioOpen && (
        <AvatarStudio
          lang={lang}
          look={look}
          name={name}
          onClose={() => setStudioOpen(false)}
          onSave={saveLook}
        />
      )}

      {mineOpen && (
        <MyConfessions
          lang={lang}
          onClose={() => {
            setMyPosts(readOwnConfessions());
            setMineOpen(false);
          }}
          onCompose={() => {
            setMineOpen(false);
            onCompose();
          }}
        />
      )}
    </>
  );
}
