import { useEffect, useMemo, useState } from 'react';
import { loadFeed } from '../api';
import { categories, type Confession } from '../data';
import { ConfessionCard } from './ConfessionCard';
import { IconChevron, IconSend, IconSparkle } from './Icons';
import { haptic } from '../telegram';

const JUMP_THRESHOLD = 50;

function totalReactions(c: Confession): number {
  const r = c.reactions;
  return (r?.like ?? 0) + (r?.dislike ?? 0) + (r?.haha ?? 0) + (r?.sad ?? 0) + (r?.cry ?? 0);
}

interface Props {
  lang: 'en' | 'am';
  onCompose: () => void;
  onToast: (message: string) => void;
}

export function Feed({ lang, onCompose, onToast }: Props) {
  const [active, setActive] = useState<string | null>(null);
  const [items, setItems] = useState<Confession[]>([]);
  const [source, setSource] = useState<'live' | 'demo' | 'preview' | null>(null);
  const [loading, setLoading] = useState(true);
  const [nonce, setNonce] = useState(0);
  const [atTop, setAtTop] = useState(true);
  const [sort, setSort] = useState<'new' | 'loved'>('new');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    void loadFeed(active ?? undefined).then((page) => {
      if (!alive) return;
      setItems(page.items);
      setSource(page.source);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [active, nonce]);

  const filtered = active
    ? items.filter((c) => slugFor(c.category) === active)
    : items;

  const ordered = useMemo(() => {
    if (sort === 'new') return filtered;
    return [...filtered].sort((a, b) => totalReactions(b) - totalReactions(a));
  }, [filtered, sort]);

  const totals = useMemo(() => {
    let comments = 0;
    for (const c of filtered) comments += c.comments ?? 0;
    return { comments };
  }, [filtered]);

  const hottest = useMemo(() => {
    let best: { confession: Confession; total: number } | null = null;
    for (const c of filtered) {
      const total = totalReactions(c);
      if (!best || total > best.total) best = { confession: c, total };
    }
    return best && best.total >= JUMP_THRESHOLD ? best : null;
  }, [filtered]);

  useEffect(() => {
    const scroller = document.querySelector<HTMLElement>('.screen');
    const read = () => {
      const y = scroller ? scroller.scrollTop : window.scrollY;
      setAtTop(y < 320);
    };
    read();
    const target: EventTarget = scroller ?? window;
    target.addEventListener('scroll', read, { passive: true });
    return () => target.removeEventListener('scroll', read);
  }, [loading]);

  function jump() {
    haptic('tap');
    if (atTop && hottest) {
      document.getElementById(`confession-${hottest.confession.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      const scroller = document.querySelector<HTMLElement>('.screen');
      if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <>
      <section className="hero">
        <div className="hero-top">
          <span className="hero-eyebrow">
            DBU Confessions
            <i aria-hidden="true" />
            ደብረ ብርሃን
          </span>
          <span className="hero-stamp">Anonymous</span>
        </div>

        <h1 className="hero-title">
          {lang === 'am' ? (
            <>
              ተናገር።
              <em>ማንነትህ ሴረዘ።</em>
            </>
          ) : (
            <>
              Say it.
              <em>Nobody knows it was you.</em>
            </>
          )}
        </h1>

        <p className="hero-copy">
          {lang === 'am'
            ? 'አንድ ማሳወቂያ በቀን ወደ አናቱ ይወጣል። በጸጥታ ያንብቡ፣ በአንድ ንክኪ ምላሽ ይስጡ።'
            : 'One confession a day rises to the top of the feed. Read quietly, react with one tap, or send your own in under a minute.'}
        </p>

        <div className="hero-actions">
          <button className="hero-cta" onClick={onCompose}>
            <IconSend width={17} height={17} />
            {lang === 'am' ? 'ማሳወቂያ ላክ' : 'Write a confession'}
          </button>
          <p className="hero-assure">
            {lang === 'am' ? 'ስምም ፎቶም የለም።' : 'No names. No photos. Just words.'}
          </p>
        </div>

        <dl className="hero-stats">
          <div>
            <dt>{lang === 'am' ? 'ማሳወቂያዎች' : 'Confessions'}</dt>
            <dd>{filtered.length}</dd>
          </div>
          <div>
            <dt>{lang === 'am' ? 'ምላሾች' : 'Replies'}</dt>
            <dd>{totals.comments}</dd>
          </div>
          <div>
            <dt>{lang === 'am' ? 'ምድቦች' : 'Boards'}</dt>
            <dd>{categories.length}</dd>
          </div>
        </dl>
      </section>

      <div className="chips" role="tablist" aria-label="Categories">
        <button className="chip" role="tab" aria-selected={active === null} data-active={active === null} onClick={() => { haptic('tap'); setActive(null); }}>
          {lang === 'am' ? 'ሁሉም' : 'All'}
        </button>
        {categories.map((c) => (
          <button
            key={c.slug}
            className="chip"
            role="tab"
            aria-selected={active === c.slug}
            data-active={active === c.slug}
            onClick={() => {
              haptic('tap');
              setActive(active === c.slug ? null : c.slug);
            }}
          >
            {lang === 'am' ? c.am : c.en}
          </button>
        ))}
      </div>

      {source === 'demo' && !loading && (
        <div className="state-banner">
          <IconSparkle width={15} height={15} />
          <span>
            {lang === 'am'
              ? 'የናሙና ይዘት — ከአገልግሎቱ ጋር አልተገናኘም።'
              : 'Demo confessions — the live service is unreachable.'}
          </span>
          <button className="state-retry" onClick={() => { haptic('tap'); setNonce((n) => n + 1); }}>
            {lang === 'am' ? 'እንደገና' : 'Retry'}
          </button>
        </div>
      )}

      {source === 'preview' && !loading && (
        <div className="state-banner">
          <IconSparkle width={15} height={15} />
          <span>
            {lang === 'am'
              ? 'የናሙና ይዘት — በቴሌግራም ውስጥ ይክፈቱ።'
              : 'Preview with sample confessions. Open in Telegram for today’s live feed.'}
          </span>
        </div>
      )}

      <div className="section-head">
        <div className="section-lead">
          <h2 className="section-title">
            {active
              ? lang === 'am'
                ? 'በዚህ ምድብ'
                : (categories.find((c) => c.slug === active)?.en ?? 'This category')
              : lang === 'am'
                ? 'የቅርብ ጊዜ'
                : 'Fresh confessions'}
          </h2>
          <span className="section-meta">
            {loading
              ? '…'
              : lang === 'am'
                ? `${filtered.length} ግጥሞች · ${totals.comments} አስተያየቶች`
                : `${filtered.length} ${filtered.length === 1 ? 'post' : 'posts'} · ${totals.comments} ${totals.comments === 1 ? 'comment' : 'comments'}`}
          </span>
        </div>
        <div className="sort" role="group" aria-label={lang === 'am' ? 'ደረጃ' : 'Sort feed'}>
          <button
            data-active={sort === 'new'}
            aria-pressed={sort === 'new'}
            onClick={() => {
              haptic('tap');
              setSort('new');
            }}
          >
            {lang === 'am' ? 'አዲስ' : 'Newest'}
          </button>
          <button
            data-active={sort === 'loved'}
            aria-pressed={sort === 'loved'}
            onClick={() => {
              haptic('tap');
              setSort('loved');
            }}
          >
            {lang === 'am' ? 'የተወደዱ' : 'Most loved'}
          </button>
        </div>
      </div>

      <div className="feed">
        {loading &&
          [0, 1, 2].map((i) => (
            <div className="skel-card" key={i} aria-hidden="true">
              <span className="skel skel-meta" />
              <span className="skel skel-line" />
              <span className="skel skel-line short" />
              <span className="skel skel-actions" />
            </div>
          ))}
        {!loading && filtered.length === 0 && (
          <div className="empty">
            <span className="empty-mark" aria-hidden="true">
              <IconSparkle width={22} height={22} />
            </span>
            <p className="empty-title">
              {lang === 'am' ? 'እስካሁን በዚህ ምድብ ምንም የለም።' : 'Nothing here yet.'}
            </p>
            <p className="empty-copy">
              {lang === 'am' ? 'የመጀመሪያው ሁን።' : 'Be the first to say something real.'}
            </p>
            <div className="empty-actions">
              <button className="empty-cta" onClick={onCompose}>
                <IconSend width={16} height={16} />
                {lang === 'am' ? 'ማሳወቂያ ጻፍ' : 'Write a confession'}
              </button>
              {active && (
                <button
                  className="empty-clear"
                  onClick={() => {
                    haptic('tap');
                    setActive(null);
                  }}
                >
                  {lang === 'am' ? 'ሁሉንም አሳይ' : 'Show all confessions'}
                </button>
              )}
            </div>
          </div>
        )}
        {!loading &&
          ordered.map((c) => (
            <ConfessionCard
              key={c.id}
              confession={c}
              lang={lang}
              onToast={onToast}
              anchorId={`confession-${c.id}`}
            />
          ))}

        {!loading && ordered.length > 2 && (
          <p className="feed-end">
            <span aria-hidden="true" />
            {lang === 'am' ? 'ሁሉንም አይተዋል' : "You're all caught up"}
            <span aria-hidden="true" />
          </p>
        )}
      </div>

      {!loading && hottest && (
        <button
          type="button"
          className="jump"
          onClick={jump}
          aria-label={
            atTop
              ? lang === 'am'
                ? `ወደ ትልቁ ማሳወቂያ ውረድ (#${hottest.confession.number})`
                : `Jump to the most-reacted confession (#${hottest.confession.number})`
              : lang === 'am'
                ? 'ወደ ላይ ተመለስ'
                : 'Back to the top'
          }
        >
          <IconChevron width={15} height={15} className={atTop ? 'jump-arrow jump-down' : 'jump-arrow jump-up'} />
          <span>{atTop ? `#${hottest.confession.number} · ${hottest.total}` : lang === 'am' ? 'ላይ' : 'Top'}</span>
        </button>
      )}
    </>
  );
}

function slugFor(category: string): string {
  const match = categories.find((c) => c.en === category || c.am === category);
  return match?.slug ?? 'other';
}
