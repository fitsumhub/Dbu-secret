import { useMemo, useRef, useState } from 'react';
import { categories, demoFeed, isMature, type Confession } from '../data';
import { readAdultOk } from '../storage';
import { ConfessionCard } from './ConfessionCard';
import { IconChevron, IconClose, IconComment, IconHeart, IconSearch, IconShield, IconSparkle, IconTrend } from './Icons';
import { haptic } from '../telegram';

interface Props {
  lang: 'en' | 'am';
  onToast: (message: string) => void;
}

type Sort = 'latest' | 'top';

const totalReactions = (c: Confession) =>
  c.reactions.like + c.reactions.dislike + c.reactions.haha + c.reactions.sad;

const TRENDING = ['exam', 'dorm', 'friend', 'love', 'internship'];

/** Splits text around the first case-insensitive match so it can be highlighted. */
function snippet(text: string, query: string, width = 120): { before: string; match: string; after: string } {
  if (!query) {
    const trimmed = text.length > width ? `${text.slice(0, width)}…` : text;
    return { before: trimmed, match: '', after: '' };
  }
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) {
    const trimmed = text.length > width ? `${text.slice(0, width)}…` : text;
    return { before: trimmed, match: '', after: '' };
  }
  const start = Math.max(0, index - 32);
  const before = `${start > 0 ? '…' : ''}${text.slice(start, index)}`;
  const match = text.slice(index, index + query.length);
  const afterEnd = Math.min(text.length, index + query.length + 72);
  const after = `${text.slice(index + query.length, afterEnd)}${afterEnd < text.length ? '…' : ''}`;
  return { before, match, after };
}

export function Explore({ lang, onToast }: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('latest');
  const [cat, setCat] = useState<string | null>(null);
  const [openPost, setOpenPost] = useState<Confession | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const copy = lang === 'am'
    ? {
        title: 'ምድቦች',
        searchLabel: 'ማሳወቂያዎችን ፈልግ',
        placeholder: 'በቃል፣ በምድብ ወይም በቁጥር ፈልግ…',
        clear: 'አጽዳ',
        latest: 'አዲስ',
        top: 'ተወዳጅ',
        trending: 'በመብዛት የሚነሱ',
        all: 'ሁሉም',
        results: (n: number) => `${n} ውጤት`,
        noResults: 'ውጤት አልተገኘም',
        noResultsHint: 'ሌላ ቃል ይሞክሩ ወይም ምድቡን ያጽዱ።',
        reset: 'ማጣሪያውን አጽዳ',
        rules: 'የማህበረሰብ ደንቦች',
        tap: 'ለማየት ይንኩ',
        anon: 'ስለ ማንነት ጥበቃ',
        anonCopy: 'ስምህ ከማሳወቂያው ጋር አይታተምም። አስተዳዳሪው ጽሑፉን ያነባል።',
        demo: 'የማሳያ ውጤቶች',
      }
    : {
        title: 'Browse by mood',
        searchLabel: 'Search confessions',
        placeholder: 'Search by word, category or number…',
        clear: 'Clear',
        latest: 'Latest',
        top: 'Most loved',
        trending: 'Trending now',
        all: 'All',
        results: (n: number) => `${n} result${n === 1 ? '' : 's'}`,
        noResults: 'No results',
        noResultsHint: 'Try another word, or clear the filters.',
        reset: 'Clear filters',
        rules: 'Community rules',
        tap: 'Tap to read',
        anon: 'How anonymity works',
        anonCopy: 'Your name is never shown with a post. Moderators read the text before it goes live.',
        demo: 'Demo results',
      };

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    const matched = demoFeed.filter((post) => {
      const catName = categories.find((c) => c.en === post.category)?.slug ?? 'other';
      if (cat && catName !== cat) return false;
      if (!q) return true;
      return (
        post.content.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.categoryAm.includes(q) ||
        String(post.number).includes(q)
      );
    });
    const sorted = [...matched].sort((a, b) =>
      sort === 'top' ? totalReactions(b) - totalReactions(a) : b.number - a.number,
    );
    return sorted;
  }, [cat, q, sort]);

  const searching = q.length > 0 || cat !== null;
  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const post of demoFeed) {
      const slug = categories.find((c) => c.en === post.category)?.slug ?? 'other';
      map[slug] = (map[slug] ?? 0) + 1;
    }
    return map;
  }, []);

  const reset = () => {
    setQuery('');
    setCat(null);
    haptic('tap');
    inputRef.current?.focus();
  };

  const useTag = (tag: string) => {
    setQuery(tag);
    haptic('tap');
  };

  return (
    <>
      <div className="browse-search">
        <div className="search-field">
          <IconSearch width={17} height={17} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') setQuery(''); }}
            placeholder={copy.placeholder}
            aria-label={copy.searchLabel}
            enterKeyHint="search"
          />
          {query && (
            <button className="search-clear" onClick={() => setQuery('')} aria-label={copy.clear}>
              <IconClose width={14} height={14} />
            </button>
          )}
        </div>

        <div className="browse-toolbar">
          <div className="sort-switch" role="group" aria-label={copy.latest}>
            <button aria-pressed={sort === 'latest'} onClick={() => { haptic('tap'); setSort('latest'); }}>
              {copy.latest}
            </button>
            <button aria-pressed={sort === 'top'} onClick={() => { haptic('tap'); setSort('top'); }}>
              {copy.top}
            </button>
          </div>
          {searching && results.length > 0 && (
            <span className="browse-count">{copy.results(results.length)}</span>
          )}
        </div>

        <div className="chips browse-chips">
          <button className="chip" data-active={cat === null} onClick={() => { haptic('tap'); setCat(null); }}>
            {copy.all}
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              className="chip"
              data-active={cat === c.slug}
              onClick={() => { haptic('tap'); setCat(cat === c.slug ? null : c.slug); }}
            >
              {lang === 'am' ? c.am : c.en}
              <span className="chip-count">{counts[c.slug] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {!q && (
        <>
          <div className="section-head">
            <h2 className="section-title">
              <IconTrend width={16} height={16} style={{ verticalAlign: '-2px', marginRight: 6 }} />
              {copy.trending}
            </h2>
          </div>
          <div className="tag-row">
            {TRENDING.map((tag) => (
              <button className="tag-pill" key={tag} onClick={() => useTag(tag)}>#{tag}</button>
            ))}
          </div>
        </>
      )}

      <div className="section-head">
        <h2 className="section-title">{searching ? copy.results(results.length) : copy.title}</h2>
        <span className="section-meta">{copy.demo}</span>
      </div>

      {results.length === 0 ? (
        <div className="browse-empty">
          <span className="browse-empty-mark"><IconSearch width={22} height={22} /></span>
          <strong>{copy.noResults}</strong>
          <p>{copy.noResultsHint}</p>
          <button className="browse-reset" onClick={reset}>{copy.reset}</button>
        </div>
      ) : (
        <div className="search-results">
          {results.map((post) => {
            const locked = isMature(post) && !readAdultOk();
            const parts = snippet(post.content, q);
            const slug = categories.find((c) => c.en === post.category)?.slug ?? 'other';
            return (
              <button
                key={post.id}
                className="result-row"
                data-cat={slug}
                onClick={() => { haptic('tap'); setOpenPost(post); }}
              >
                <span className="result-top">
                  <span className="num-badge">#{String(post.number).padStart(4, '0')}</span>
                  <span className="cat-tag" data-cat={slug}>{lang === 'am' ? post.categoryAm : post.category}</span>
                  {isMature(post) && <span className="mature-badge">18+</span>}
                  <span className="result-time">{post.createdAt}</span>
                </span>
                <span className="result-text">
                  {locked ? (lang === 'am' ? '🔒 18+ — ለማንበብ ይንኩ' : '🔒 18+ — tap to review this post') : (
                    <>
                      {parts.before}
                      {parts.match && <mark>{parts.match}</mark>}
                      {parts.after}
                    </>
                  )}
                </span>
                <span className="result-foot">
                  <span className="result-metric">
                    <IconHeart width={14} height={14} aria-hidden="true" />
                    <span className="sr-only">{lang === 'am' ? 'ምላሾች' : 'reactions'}</span>
                    {totalReactions(post)}
                  </span>
                  <span className="result-metric">
                    <IconComment width={14} height={14} aria-hidden="true" />
                    <span className="sr-only">{lang === 'am' ? 'አስተያየቶች' : 'comments'}</span>
                    {post.comments}
                  </span>
                  <span className="result-open" aria-hidden="true">
                    <IconChevron width={14} height={14} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!searching && (
        <>
          <div className="section-head">
            <h2 className="section-title">{copy.rules}</h2>
            <IconShield width={18} height={18} />
          </div>
          <ul className="rules">
            {[
              {
                id: 'names',
                en: ['No names, no identifying details.', 'Confessions about a specific person by name, dorm room or class section get rejected.'],
                am: ['ስሞች አይፈቀዱም።', 'የሚለይ መረጃ ያለው ማሳወቂያ አይታተምም።'],
              },
              {
                id: 'harm',
                en: ['Harassment and threats are removed.', 'Anything that could hurt someone gets escalated, not published.'],
                am: ['ጥቃትና ማስፈራሪያ ይወገዳል።', 'ሰውን የሚጎዳ ነገር አይታተምም።'],
              },
              {
                id: 'review',
                en: ['Everything is reviewed first.', 'A moderator reads each confession before it reaches the channel.'],
                am: ['ሁሉም ከመታተሙ በፊት ይታያል።', 'አስተዳዳሪው ከሰርጡ በፊት ያነባል።'],
              },
            ].map((rule, i) => (
              <li key={rule.id} onClick={() => setOpen(open === rule.id ? null : rule.id)}>
                <span className="dot">{i + 1}</span>
                <span>
                  <b>{(lang === 'am' ? rule.am : rule.en)[0]}</b>
                  <br />
                  {open === rule.id
                    ? (lang === 'am' ? rule.am : rule.en)[1]
                    : copy.tap}
                </span>
              </li>
            ))}
          </ul>

          <div className="hero anon-card">
            <h3 className="hero-title">
              <IconSparkle width={18} height={18} />
              {copy.anon}
            </h3>
            <p className="hero-copy" style={{ marginBottom: 0 }}>{copy.anonCopy}</p>
          </div>
        </>
      )}

      {openPost && (
        <div className="search-open" role="dialog" aria-modal="true" aria-label={`#${openPost.number}`}>
          <div className="search-open-head">
            <button className="icon-btn" onClick={() => setOpenPost(null)} aria-label={copy.clear}>
              <IconChevron width={18} height={18} style={{ transform: 'rotate(180deg)' }} />
            </button>
            <span className="section-title">#{String(openPost.number).padStart(4, '0')}</span>
          </div>
          <div className="search-open-body">
            <ConfessionCard confession={openPost} lang={lang} onToast={onToast} />
          </div>
        </div>
      )}
    </>
  );
}
