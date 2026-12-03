import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { CommentItem, Confession, ReactionKind } from '../data';
import { categories, demoComments, isMature } from '../data';
import { reactTo } from '../api';
import { CommentsSheet } from './CommentsSheet';
import { ConfessionMedia } from './ConfessionMedia';
import { IconChevron, IconComment, IconShare } from './Icons';
import { ReactionBadge } from './Reactions';
import { haptic, webApp } from '../telegram';
import { localReactionCounts, readAdultOk, readReaction, writeAdultOk, writeReaction } from '../storage';

interface Props {
  confession: Confession;
  lang: 'en' | 'am';
  onToast: (message: string) => void;
  anchorId?: string;
}

const REACTIONS: { kind: ReactionKind; label: string; labelAm: string }[] = [
  { kind: 'like', label: 'Like', labelAm: 'ወደድኩት' },
  { kind: 'dislike', label: 'Dislike', labelAm: 'አልወደድኩትም' },
  { kind: 'haha', label: 'Haha', labelAm: 'አስቂኝ' },
  { kind: 'sad', label: 'Sad', labelAm: 'አሳዘነኝ' },
  { kind: 'cry', label: 'Cry', labelAm: 'አለቀስኩ' },
];

export function ConfessionCard({ confession, lang, onToast, anchorId }: Props) {
  const [mine, setMine] = useState<ReactionKind | null>(() => readReaction(confession.id));
  const [counts, setCounts] = useState(() => localReactionCounts(confession.id, confession.reactions));
  const [comments, setComments] = useState(confession.comments);
  const [openComments, setOpenComments] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [popping, setPopping] = useState<ReactionKind | null>(null);
  const long = confession.content.length > 220;
  const thread = demoComments[confession.id] ?? [];
  const ethiopic = /[\u1200-\u137F]/;
  const preferred = thread.filter((item) => ethiopic.test(item.content) === (lang === 'am'));
  const latest = (preferred.at(-1) ?? thread.at(-1)) as CommentItem | undefined;

  const toggle = async (kind: ReactionKind) => {
    const previous = mine;
    const next = previous === kind ? null : kind;

    // Optimistic: one reaction per confession, so switching moves the count.
    setCounts((current) => {
      const draft = { ...current };
      if (previous) draft[previous] = Math.max(0, draft[previous] - 1);
      if (next) draft[next] += 1;
      return draft;
    });
    setMine(next);
    writeReaction(confession.id, next);
    setPopping(kind);
    window.setTimeout(() => setPopping(null), 520);
    haptic(next ? 'success' : 'tap');

    if (confession.id.startsWith('demo-')) return;

    try {
      const result = await reactTo(confession.id, kind);
      setCounts(result.reactions);
      setMine(result.active ? kind : null);
      writeReaction(confession.id, result.active ? kind : null);
    } catch {
      onToast(lang === 'am' ? 'በዚህ መሣሪያ ላይ ተቀምጧል' : 'Saved on this device');
    }
  };

  const share = () => {
    haptic('tap');
    const text = `Confession #${String(confession.number).padStart(4, '0')}\n\n${confession.content}`;
    if (navigator.share) {
      void navigator.share({ title: 'DBU Confessions', text }).catch(() => undefined);
    } else if (webApp?.openTelegramLink) {
      webApp.openTelegramLink(`https://t.me/share/url?url=&text=${encodeURIComponent(text)}`);
    } else {
      void navigator.clipboard?.writeText(text).then(() => onToast(lang === 'am' ? 'ተቀድቷል' : 'Copied to clipboard'));
    }
  };

  const slug = categories.find((c) => c.en === confession.category || c.am === confession.category)?.slug ?? 'other';
  const mature = isMature(confession);
  const [revealed, setRevealed] = useState(() => readAdultOk());
  const locked = mature && !revealed;

  return (
    <article className="card" id={anchorId} data-cat={slug} data-mature={mature || undefined}>
      <div className="card-top">
        <span className="num-badge">#{String(confession.number).padStart(4, '0')}</span>
        <span className="cat-tag" data-cat={slug}>{lang === 'am' ? confession.categoryAm : confession.category}</span>
        {mature && <span className="mature-badge">18+</span>}
        <span className="time">{confession.createdAt}</span>
      </div>

      {locked ? (
        <div className="mature-gate">
          <strong>{lang === 'am' ? 'ለ18+ ብቻ' : 'For 18+'}</strong>
          <p>
            {lang === 'am'
              ? 'ይህ ልጥፍ የፍቅርና ጾታ ርዕስ አለው። ለማንበብ 18 ዓመት መሙላትዎን ያረጋግጡ።'
              : 'This post is on the Love & Sex board and may contain mature content.'}
          </p>
          <button
            className="mature-reveal"
            onClick={() => {
              writeAdultOk();
              setRevealed(true);
              haptic('tap');
            }}
          >
            {lang === 'am' ? '18 ዓመት ሞልቻለሁ — አሳይ' : 'I am 18 or older — show post'}
          </button>
        </div>
      ) : (
        <>
          <p className="card-body" data-expanded={expanded}>
            {confession.content}
          </p>
          {long && !expanded && (
            <button className="more-btn" onClick={() => setExpanded(true)}>
              {lang === 'am' ? 'ተጨማሪ አሳይ' : 'Read more'}
            </button>
          )}
        </>
      )}

      {confession.media && <ConfessionMedia key={confession.media.url} media={confession.media} description={`Attachment for confession #${confession.number}`} />}

      {!locked && latest && (
        <button
          className="card-latest"
          onClick={() => {
            haptic('tap');
            setOpenComments(true);
          }}
          aria-label={lang === 'am' ? 'አስተያየቶችን ክፈት' : 'Open the comments'}
        >
          <span className="card-latest-icon" aria-hidden="true">
            <IconComment width={14} height={14} />
          </span>
          <span className="card-latest-body">
            <small>{lang === 'am' ? 'የመጨረሻው አስተያየት' : 'Latest reply'}</small>
            <span>{latest.content}</span>
          </span>
          <IconChevron width={15} height={15} />
        </button>
      )}

      <div className="react-row" role="group" aria-label={lang === 'am' ? 'ምላሾች' : 'Reactions'}>
        {REACTIONS.map(({ kind, label, labelAm }) => {
          const active = mine === kind;
          return (
            <button
              key={kind}
              className="react"
              data-kind={kind}
              data-active={active}
              data-pop={popping === kind}
              data-zero={counts[kind] === 0}
              aria-pressed={active}
              aria-label={`${lang === 'am' ? labelAm : label}, ${counts[kind]}`}
              title={active ? (lang === 'am' ? 'ለመሻር ይንኩ' : 'Tap to undo') : lang === 'am' ? labelAm : label}
              onClick={() => void toggle(kind)}
            >
              <ReactionBadge kind={kind} />
              <span className="react-count">{counts[kind]}</span>
              {popping === kind && (
                <span className="react-sparks" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <i key={i} style={{ '--i': i } as CSSProperties} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="card-actions">
        <button className="act" onClick={() => { haptic('tap'); setOpenComments(true); }} aria-label={lang === 'am' ? 'አስተያየቶች' : 'Comments'}>
          <IconComment width={18} height={18} />
          <span>
            {comments} {lang === 'am' ? 'አስተያየቶች' : comments === 1 ? 'comment' : 'comments'}
          </span>
        </button>
        <button className="act" onClick={share} aria-label="Share">
          <IconShare width={18} height={18} />
          <span>{lang === 'am' ? 'አጋራ' : 'Share'}</span>
        </button>
      </div>

      {openComments && (
        <CommentsSheet
          confession={confession}
          lang={lang}
          onClose={() => setOpenComments(false)}
          onCount={setComments}
        />
      )}
    </article>
  );
}
