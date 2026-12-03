import { useEffect, useMemo, useState } from 'react';
import type { Audience, BroadcastRecord, QueueItem } from '../adminData';
import { activity7d, audiences, demoBroadcasts, demoQueue, demoReports, rejectReasons } from '../adminData';
import { readJson, writeJson } from '../storage';
import { haptic } from '../telegram';
import { DEFAULT_PROGRAM, readProgram, readReferral, writeProgram, type ReferralProgram } from '../referral';
import { IconBell, IconCheck, IconChevron, IconClose, IconGlobe, IconLock, IconSearch, IconSend, IconShield, IconSparkle, IconTrend } from './Icons';

type Lang = 'en' | 'am';
type Section = 'overview' | 'queue' | 'reports' | 'broadcast' | 'referral';
type Filter = 'queue' | 'reported' | 'decided';
type Decision = 'approved' | 'rejected';

interface Props {
  lang: Lang;
  onClose: () => void;
  onToast: (message: string) => void;
}

interface DecisionRecord {
  id: string;
  decision: Decision;
  reason?: string;
  at: string;
}

const MAX_BROADCAST = 4096;

const t = {
  en: {
    title: 'Admin',
    sub: 'Staff console · Debre Birhan University',
    back: 'Back',
    sections: { overview: 'Overview', queue: 'Queue', reports: 'Reports', broadcast: 'Broadcast', referral: 'Invites' },
    referral: {
      title: 'Referral programme',
      hint: 'Opens or pauses the Invite friends screen for everyone on this build.',
      open: 'Open',
      paused: 'Paused',
      toggle: 'Invite programme',
      toggleHelp: 'When paused, users keep their codes and points but cannot share, confirm friends or claim rewards.',
      points: 'Points per confirmed friend',
      bonus: 'Join bonus',
      share: 'Points per share',
      rewardAt: 'Friends needed for the reward',
      rewardName: 'Reward',
      rewardValue: 'Campus Insider badge frame + priority review',
      save: 'Save settings',
      saved: 'Referral settings saved',
      reset: 'Reset to defaults',
      resetToast: 'Referral defaults restored',
      device: 'This device',
      statPoints: 'points',
      statFriends: 'friends',
      statShares: 'shares',
      previewAt: (n: number) => `Reward unlocks at ${n} confirmed friends`,
    },
    pending: 'Pending',
    approved: 'Approved',
    reported: 'Reports',
    subscribers: 'Subscribers',
    reason: 'Why is this being rejected?',
    cancel: 'Cancel',
    undo: 'Undo',
    undid: 'Decision reverted',
    flagged: 'Needs attention',
    reportsLabel: (n: number) => `${n} report${n === 1 ? '' : 's'}`,
    media: { image: 'Photo attached', video: 'Video attached' },
    sla: 'Target: reviewed within an hour',
    search: 'Search text, number or category',
    clearSearch: 'Clear search',
    allCats: 'All categories',
    sortOldest: 'Oldest first',
    sortReported: 'Most reported',
    shortcuts: 'J/K move · A approve · R reject',
    selectAll: 'Select all',
    selectedCount: (n: number) => `${n} selected`,
    approveSelected: (n: number) => `Approve ${n}`,
    clearSelection: 'Clear',
    noMatch: 'No confessions match',
    noMatchHint: 'Try another search or clear the filters.',
    clearFilters: 'Clear filters',
    oldestWaiting: (v: string) => `Oldest waiting ${v} · target 1 hour`,
    bulkToast: (n: number) => `${n} approved`,
    selectItem: (num: string) => `Select ${num}`,
    queue: 'Queue',
    decided: 'Reviewed',
    empty: 'Queue is clear',
    emptyHint: 'New confessions will appear here for review.',
    emptyDecided: 'Nothing reviewed yet',
    emptyDecidedHint: 'Approved and rejected posts will be listed here.',
    approve: 'Approve',
    reject: 'Reject',
    approvedToast: (n: string) => `${n} approved and queued for publication`,
    rejectedToast: (n: string) => `${n} rejected`,
    // overview
    weekTitle: 'Confessions this week',
    weekSub: 'Received by the bot, all categories',
    attention: 'Needs attention',
    attentionEmpty: 'Nothing flagged right now',
    attentionHint: 'Reported and flagged confessions appear here.',
    reviewNow: 'Review',
    lastBroadcast: 'Last broadcast',
    noBroadcast: 'No broadcasts yet',
    openBroadcast: 'Open broadcast studio',
    // reports
    reportsTitle: 'Open reports',
    reportsSub: 'Reports are grouped by confession',
    noReports: 'No open reports',
    noReportsHint: 'Everything reported has been reviewed.',
    dismiss: 'Dismiss',
    remove: 'Remove post',
    dismissToast: 'Report dismissed',
    removeToast: 'Post removed and report closed',
    // broadcast
    broadcastTitle: 'Broadcast',
    broadcastSub: 'Send a channel post to your audience',
    message: 'Message',
    placeholder: 'Write an announcement for the channel…',
    audience: 'Audience',
    options: 'Delivery',
    silent: 'Send silently',
    silentHint: 'Subscribers get no sound or badge',
    pin: 'Pin in channel',
    pinHint: 'Stays at the top of the feed',
    preview: 'Preview',
    channelName: 'DBU Confessions',
    sendNow: 'Send now',
    schedule: 'Schedule',
    scheduleHint: 'Pick a time to publish',
    scheduled: 'Scan scheduled queue',
    confirmTitle: 'Send this broadcast?',
    confirmBody: (n: string, count: string) => `It will be delivered to ${count} ${n}.`,
    confirmSend: 'Send',
    cancelSend: 'Cancel',
    sentToast: 'Broadcast sent',
    scheduledToast: 'Broadcast scheduled',
    emptyMessage: 'Write a message first',
    history: 'Recent broadcasts',
    noHistory: 'No broadcasts yet',
    statusSent: 'Sent',
    statusScheduled: 'Scheduled',
  },
  am: {
    title: 'አስተዳደር',
    sub: 'የሠራተኞች ፓነል · ደብረ ብርሃን ዩኒቨርሲቲ',
    back: 'ተመለስ',
    sections: { overview: 'አጠቃላይ', queue: 'ወረፋ', reports: 'ቅሬታዎች', broadcast: 'ስርጭት', referral: 'ግብዣዎች' },
    referral: {
      title: 'የግብዣ ፕሮግራም',
      hint: 'በዚህ ግንባታ ላይ ላሉ ሁሉም ሰዎች የግብዣ ገጹን ይከፍታል ወይም ያቆማል።',
      open: 'ክፍት',
      paused: 'ተቆሟል',
      toggle: 'የግብዣ ፕሮግራም',
      toggleHelp: 'ሲቆም፣ ተጠቃሚዎች ኮዳቸውንና ነጥቦቻቸውን ይይዛሉ ግን ማጋራት፣ ጓደኛ ማረጋገጥ ወይም ሽልማት መውሰድ አይችሉም።',
      points: 'ለእያንዳንዱ የተረጋገጠ ጓደኛ ነጥብ',
      bonus: 'የመቀላቀል ጉርሻ',
      share: 'ለእያንዳንዱ ግንዛቤ ነጥብ',
      rewardAt: 'ለሽልማቱ የሚያስፈልጉ ጓደኞች',
      rewardName: 'ሽልማት',
      rewardValue: 'የካምፓስ ኢንሳይደር ባጅ ማዕቀፍ + ቅድሚያ ግምገማ',
      save: 'ቅንብሮችን አስቀምጥ',
      saved: 'የግብዣ ቅንብሮች ተቀምጠዋል',
      reset: 'ወደ ነባሪ መልስ',
      resetToast: 'የግብዣ ነባሪዎች ተመልሰዋል',
      device: 'ይህ መሣሪያ',
      statPoints: 'ነጥብ',
      statFriends: 'ጓደኞች',
      statShares: 'ግንዛቤዎች',
      previewAt: (n: number) => `ሽልማቱ በ${n} የተረጋገጡ ጓደኞች ይከፈታል`,
    },
    pending: 'በመጠባበቅ',
    approved: 'የጸደቀ',
    reported: 'ቅሬታዎች',
    subscribers: 'ተመዝጋቢዎች',
    reason: 'ለምን ይንቀዳል?',
    cancel: 'ሰርዝ',
    undo: 'መልስ',
    undid: 'ውሳኔው ተመልሷል',
    flagged: 'ትኩረት ይፈልጋል',
    reportsLabel: (n: number) => `${n} ቅሬታ`,
    media: { image: 'ፎቶ ተያይዟል', video: 'ቪዲዮ ተያይዟል' },
    sla: 'ዒላማ፡ በአንድ ሰዓት ውስጥ ግምገማ',
    search: 'ጽሑፍ፣ ቁጥር ወይም ምድብ ይፈልጉ',
    clearSearch: 'ፍለጋውን አጽዳ',
    allCats: 'ሁሉም ምድቦች',
    sortOldest: 'በቅድሚያ የቆዩ',
    sortReported: 'ብዙ ቅሬታ',
    shortcuts: 'J/K ይንቀሳቀሱ · A አጽድቅ · R አትስማማ',
    selectAll: 'ሁሉንም ምረጥ',
    selectedCount: (n: number) => `${n} ተመርጠዋል`,
    approveSelected: (n: number) => `${n} አጽድቅ`,
    clearSelection: 'አጽዳ',
    noMatch: 'የሚመሳሰል ልጥፍ የለም',
    noMatchHint: 'ሌላ ፍለጋ ይሞክሩ ወይም ማጣሪያዎቹን ያጽዱ።',
    clearFilters: 'ማጣሪያዎችን አጽዳ',
    oldestWaiting: (v: string) => `በቅድሚያ የቆየው ${v} · ዒላማ 1 ሰዓት`,
    bulkToast: (n: number) => `${n} ጸድቀዋል`,
    selectItem: (num: string) => `${num} ምረጥ`,
    queue: 'ወረፋ',
    decided: 'የተገመገመ',
    empty: 'ወረፋው ጸድቷል',
    emptyHint: 'አዲስ ማሳወቂያዎች ለግምገማ እዚህ ይታያሉ።',
    emptyDecided: 'እስካሁን አልተገመገመም',
    emptyDecidedHint: 'የጸደቁና የተነገሱ ልጥፎች እዚህ ይዘረዘራሉ።',
    approve: 'አጽድቅ',
    reject: 'አትስማማ',
    approvedToast: (n: string) => `${n} ጸድቆ ለህትመት ተዘጋጅቷል`,
    rejectedToast: (n: string) => `${n} ተነግዷል`,
    weekTitle: 'በዚህ ሳምንት የተላኩ',
    weekSub: 'በቦቱ የተቀበለው',
    attention: 'ትኩረት ይፈልጋል',
    attentionEmpty: 'አሁን ምንም አልተመለከተም',
    attentionHint: 'የተቀረቡና የተመለከቱ ልጥፎች እዚህ ይታያሉ።',
    reviewNow: 'ገምግም',
    lastBroadcast: 'የመጨረሻ ስርጭት',
    noBroadcast: 'እስካሁን ስርጭት የለም',
    openBroadcast: 'የስርጭት ክፍል ክፈት',
    reportsTitle: 'ክፍት ቅሬታዎች',
    reportsSub: 'ቅሬታዎች በልጥፍ ተመድበዋል',
    noReports: 'ክፍት ቅሬታ የለም',
    noReportsHint: 'ሁሉም ቅሬታዎች ተገምግመዋል።',
    dismiss: 'ውድቅ አድርግ',
    remove: 'ልጥፉን አስወግድ',
    dismissToast: 'ቅሬታው ተዘግቷል',
    removeToast: 'ልጥፉ ተወግዶ ቅሬታው ተዘግቷል',
    broadcastTitle: 'ስርጭት',
    broadcastSub: 'ለተከታዮችዎ የቻናል ልጥፍ ይላኩ',
    message: 'መልእክት',
    placeholder: 'ለቻናሉ ማስታወቂያ ይጻፉ…',
    audience: 'ተቀባዮች',
    options: 'አሰራር',
    silent: 'በዝምታ ላክ',
    silentHint: 'ተቀባዮች ድምጽ አይሰሙም',
    pin: 'በቻናሉ ላይ ሰካ',
    pinHint: 'በላይኛው ላይ ይቆያል',
    preview: 'ቅድመ እይታ',
    channelName: 'DBU ምስጢሮች',
    sendNow: 'አሁን ላክ',
    schedule: 'መርሐ ግብር',
    scheduleHint: 'የሚታተምበትን ሰዓት ይምረጡ',
    scheduled: 'የተያዘ ወረፋ',
    confirmTitle: 'ይህን ስርጭት ይላክ?',
    confirmBody: (n: string, count: string) => `ለ${count} ${n} ይደርሳል።`,
    confirmSend: 'ላክ',
    cancelSend: 'ሰርዝ',
    sentToast: 'ስርጭቱ ተልኳል',
    scheduledToast: 'ስርጭቱ ተያዘ',
    emptyMessage: 'መጀመሪያ መልእክት ይጻፉ',
    history: 'የቅርብ ስርጭቶች',
    noHistory: 'እስካሁን ስርጭት የለም',
    statusSent: 'ተልኳል',
    statusScheduled: 'ተይዟል',
  },
};

const DECISIONS_KEY = 'moderation-decisions';
const REPORTS_KEY = 'reports-resolved';
const BROADCASTS_KEY = 'admin-broadcasts';

function nowLabel() {
  const d = new Date();
  return `${d.toLocaleString('en-GB', { weekday: 'short' })}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

export function Admin({ lang, onClose, onToast }: Props) {
  const copy = t[lang];
  const [section, setSection] = useState<Section>('overview');
  const [decisions, setDecisions] = useState<DecisionRecord[]>(() =>
    readJson<DecisionRecord[]>(DECISIONS_KEY, []),
  );
  const [filter, setFilter] = useState<Filter>('queue');
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('all');
  const [sort, setSort] = useState<'oldest' | 'reported'>('oldest');
  const [selected, setSelected] = useState<string[]>([]);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<QueueItem | null>(null);
  const [last, setLast] = useState<DecisionRecord | null>(null);
  const [resolvedReports, setResolvedReports] = useState<string[]>(() =>
    readJson<string[]>(REPORTS_KEY, []),
  );
  const [broadcasts, setBroadcasts] = useState<BroadcastRecord[]>(() =>
    readJson<BroadcastRecord[]>(BROADCASTS_KEY, demoBroadcasts),
  );
  const [program, setProgram] = useState<ReferralProgram>(() => readProgram());
  const [programDraft, setProgramDraft] = useState(() => {
    const p = readProgram();
    return {
      pointsPerReferral: String(p.pointsPerReferral),
      joinBonus: String(p.joinBonus),
      sharePoints: String(p.sharePoints),
      rewardAt: String(p.rewardAt),
    };
  });
  const [userReferral, setUserReferral] = useState(() => readReferral());
  const [text, setText] = useState('');
  const [audience, setAudience] = useState<BroadcastRecord['audience']>('subscribers');
  const [silent, setSilent] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [scheduleAt, setScheduleAt] = useState('');

  useEffect(() => {
    writeJson(DECISIONS_KEY, decisions);
  }, [decisions]);

  useEffect(() => {
    writeJson(REPORTS_KEY, resolvedReports);
  }, [resolvedReports]);

  useEffect(() => {
    writeJson(BROADCASTS_KEY, broadcasts);
  }, [broadcasts]);

  const decidedIds = useMemo(() => new Set(decisions.map((d) => d.id)), [decisions]);
  const pending = demoQueue.filter((item) => !decidedIds.has(item.id));
  const reported = pending.filter((item) => item.reports > 0);
  const scoped = filter === 'reported' ? reported : pending;

  const ageMinutes = (label: string) => {
    const match = /^(\d+)([mh])$/.exec(label);
    if (!match) return Number.MAX_SAFE_INTEGER;
    return Number(match[1]) * (match[2] === 'h' ? 60 : 1);
  };

  const needle = query.trim().toLowerCase();
  const visible = scoped
    .filter((item) => cat === 'all' || item.category === cat)
    .filter((item) => {
      if (!needle) return true;
      const num = String(item.number).padStart(4, '0');
      return (
        item.content.toLowerCase().includes(needle) ||
        item.category.toLowerCase().includes(needle) ||
        item.categoryAm.includes(needle) ||
        num.includes(needle)
      );
    })
    .sort((a, b) =>
      sort === 'reported'
        ? b.reports - a.reports || ageMinutes(b.submitted) - ageMinutes(a.submitted)
        : ageMinutes(b.submitted) - ageMinutes(a.submitted),
    );

  const cats = Array.from(new Set(demoQueue.map((item) => item.category)));
  const oldest = pending.reduce<QueueItem | null>(
    (best, item) => (!best || ageMinutes(item.submitted) > ageMinutes(best.submitted) ? item : best),
    null,
  );
  const allSelected = visible.length > 0 && visible.every((item) => selected.includes(item.id));
  const filtersOn = Boolean(needle) || cat !== 'all';

  const clearFilters = () => {
    setQuery('');
    setCat('all');
  };
  const reviewed = decisions
    .map((record) => ({ record, item: demoQueue.find((q) => q.id === record.id) }))
    .filter((entry): entry is { record: DecisionRecord; item: QueueItem } => Boolean(entry.item));

  const openReports = demoReports.filter((report) => !resolvedReports.includes(report.id));
  const weekTotal = activity7d.reduce((sum, day) => sum + day.value, 0);
  const weekMax = Math.max(...activity7d.map((day) => day.value));
  const activeAudience = (audiences.find((a) => a.id === audience) ?? audiences[0]) as Audience;

  const decide = (item: QueueItem, decision: Decision, reason?: string) => {
    const record: DecisionRecord = {
      id: item.id,
      decision,
      reason,
      at: new Date().toISOString(),
    };
    setDecisions((current) => [record, ...current]);
    setLast(record);
    setRejecting(null);
    haptic(decision === 'approved' ? 'success' : 'tap');
    const label = `#${String(item.number).padStart(4, '0')}`;
    onToast(decision === 'approved' ? copy.approvedToast(label) : copy.rejectedToast(label));
  };

  const undo = () => {
    if (!last) return;
    setDecisions((current) => current.filter((record) => record.id !== last.id));
    setLast(null);
    onToast(copy.undid);
  };

  const approveMany = (ids: string[]) => {
    const items = visible.filter((item) => ids.includes(item.id));
    if (items.length === 0) return;
    const at = new Date().toISOString();
    setDecisions((current) => [
      ...items.map((item) => ({ id: item.id, decision: 'approved' as Decision, at })),
      ...current,
    ]);
    setSelected([]);
    setFocusId(null);
    setLast(null);
    haptic('success');
    onToast(copy.bulkToast(items.length));
  };

  const toggleSelected = (id: string) => {
    haptic('tap');
    setSelected((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  };

  useEffect(() => {
    if (section !== 'queue' || rejecting) return;
    const onKey = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      if (event.metaKey || event.ctrlKey || event.altKey || visible.length === 0) return;
      const index = visible.findIndex((item) => item.id === focusId);
      const key = event.key.toLowerCase();
      const at = index >= 0 ? index : 0;
      if (key === 'j' || key === 'arrowdown') {
        event.preventDefault();
        setFocusId(visible[Math.min(at + 1, visible.length - 1)]!.id);
      } else if (key === 'k' || key === 'arrowup') {
        event.preventDefault();
        setFocusId(visible[Math.max(at - 1, 0)]!.id);
      } else if (key === 'a') {
        const target = visible[at];
        if (!target) return;
        event.preventDefault();
        decide(target, 'approved');
      } else if (key === 'r') {
        const target = visible[at];
        if (!target) return;
        event.preventDefault();
        haptic('tap');
        setRejecting(target);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [section, rejecting, visible, focusId, copy]);

  useEffect(() => {
    if (!focusId) return;
    document.querySelector(`[data-queue-id="${focusId}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [focusId]);

  const resolveReport = (id: string, remove: boolean) => {
    setResolvedReports((current) => [...current, id]);
    haptic(remove ? 'success' : 'tap');
    onToast(remove ? copy.removeToast : copy.dismissToast);
  };

  const publish = (scheduled: boolean) => {
    const value = text.trim();
    if (!value) {
      onToast(copy.emptyMessage);
      haptic('error');
      return;
    }
    const record: BroadcastRecord = {
      id: `b-${Date.now()}`,
      text: value,
      audience,
      at: scheduled && scheduleAt
        ? `${new Date(scheduleAt).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}`
        : nowLabel(),
      status: scheduled ? 'scheduled' : 'sent',
      pinned,
      silent,
    };
    setBroadcasts((current) => [record, ...current]);
    setText('');
    setScheduleAt('');
    setConfirming(false);
    haptic('success');
    onToast(scheduled ? copy.scheduledToast : copy.sentToast);
  };

  const queueCard = (item: QueueItem) => {
    const num = `#${String(item.number).padStart(4, '0')}`;
    const isSelected = selected.includes(item.id);
    return (
      <article
        className="mod-card"
        key={item.id}
        data-queue-id={item.id}
        data-flagged={item.flags.length > 0 || item.reports > 0}
        data-selected={isSelected}
        data-focused={focusId === item.id}
        onClick={(event) => {
          if (!(event.target as HTMLElement).closest('button, input, a')) setFocusId(item.id);
        }}
      >
        <div className="mod-card-top">
          <input
            type="checkbox"
            className="mod-check"
            checked={isSelected}
            onChange={() => toggleSelected(item.id)}
            aria-label={copy.selectItem(num)}
          />
          <span className="num-badge">{num}</span>
          <span className="cat-tag">{lang === 'am' ? item.categoryAm : item.category}</span>
          <span className="mod-time">{item.submitted}</span>
        </div>
        <p className="mod-text">{item.content}</p>
        {item.media && <span className="mod-media">{copy.media[item.media]}</span>}
        {(item.flags.length > 0 || item.reports > 0) && (
          <div className="mod-flags">
            <span className="mod-flag mod-flag-warn">
              <IconShield width={12} height={12} /> {copy.flagged}
            </span>
            {item.reports > 0 && <span className="mod-flag">{copy.reportsLabel(item.reports)}</span>}
            {item.flags.map((flag) => (
              <span className="mod-flag" key={flag}>{flag}</span>
            ))}
          </div>
        )}
        <div className="mod-actions">
          <button className="mod-btn mod-btn-reject" onClick={() => { haptic('tap'); setRejecting(item); }}>
            {copy.reject}
          </button>
          <button className="mod-btn mod-btn-approve" onClick={() => decide(item, 'approved')}>
            <IconCheck width={15} height={15} /> {copy.approve}
          </button>
        </div>
      </article>
    );
  };

  const overview = (
    <>
      <div className="admin-stats admin-stats-4">
        <div className="admin-stat">
          <b>{pending.length}</b>
          <span>{copy.pending}</span>
        </div>
        <div className="admin-stat">
          <b>{decisions.filter((d) => d.decision === 'approved').length}</b>
          <span>{copy.approved}</span>
        </div>
        <div className="admin-stat" data-warn={openReports.length > 0}>
          <b>{openReports.length}</b>
          <span>{copy.reported}</span>
        </div>
        <div className="admin-stat">
          <b>{audiences[0]?.count.toLocaleString() ?? '0'}</b>
          <span>{copy.subscribers}</span>
        </div>
      </div>

      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2>{copy.weekTitle}</h2>
            <span>{copy.weekSub}</span>
          </div>
          <span className="admin-card-value">{weekTotal}</span>
        </div>
        <div className="admin-chart" role="img" aria-label={`${copy.weekTitle}: ${weekTotal}`}>
          {activity7d.map((day) => (
            <div className="admin-bar-col" key={day.day}>
              <div className="admin-bar-track">
                <div className="admin-bar" style={{ height: `${Math.round((day.value / weekMax) * 100)}%` }} />
              </div>
              <span>{day.day}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2>{copy.attention}</h2>
            <span>{reported.length ? copy.attentionHint : copy.attentionEmpty}</span>
          </div>
          <IconShield width={16} height={16} />
        </div>
        <div className="admin-list">
          {openReports.slice(0, 3).map((report) => (
            <button
              className="admin-list-row"
              key={report.id}
              onClick={() => { haptic('tap'); setSection('reports'); }}
            >
              <span className="num-badge">#{String(report.number).padStart(4, '0')}</span>
              <span className="admin-list-text">{report.content}</span>
              <IconChevron width={14} height={14} />
            </button>
          ))}
          {openReports.length === 0 && (
            <p className="admin-note">{copy.attentionEmpty}</p>
          )}
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2>{copy.lastBroadcast}</h2>
            <span>{broadcasts[0]?.at ?? copy.noBroadcast}</span>
          </div>
          <IconBell width={16} height={16} />
        </div>
        {broadcasts[0] ? (
          <p className="admin-quote">“{broadcasts[0].text}”</p>
        ) : (
          <p className="admin-note">{copy.noBroadcast}</p>
        )}
        <button className="admin-cta" onClick={() => { haptic('tap'); setSection('broadcast'); }}>
          <IconSend width={15} height={15} /> {copy.openBroadcast}
        </button>
      </section>
    </>
  );

  const queueSection = (
    <>
      <div className="admin-stats">
        <div className="admin-stat">
          <b>{pending.length}</b>
          <span>{copy.pending}</span>
        </div>
        <div className="admin-stat">
          <b>{decisions.filter((d) => d.decision === 'approved').length}</b>
          <span>{copy.approved}</span>
        </div>
        <div className="admin-stat" data-warn={reported.length > 0}>
          <b>{reported.length}</b>
          <span>{copy.reported}</span>
        </div>
      </div>

      <p className="admin-sla" data-stale={oldest ? ageMinutes(oldest.submitted) > 60 : false}>
        {copy.oldestWaiting(oldest ? oldest.submitted : '—')}
      </p>

      <div className="mod-toolbar">
        <div className="mod-search">
          <IconSearch width={15} height={15} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.search}
            aria-label={copy.search}
          />
          {query && (
            <button className="mod-search-clear" onClick={() => setQuery('')} aria-label={copy.clearSearch}>
              <IconClose width={13} height={13} />
            </button>
          )}
        </div>
        <div className="mod-filters">
          <select value={cat} onChange={(event) => setCat(event.target.value)} aria-label={copy.allCats}>
            <option value="all">{copy.allCats}</option>
            {cats.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
          <div className="mod-sort" role="group" aria-label={sort === 'oldest' ? copy.sortOldest : copy.sortReported}>
            <button
              aria-pressed={sort === 'oldest'}
              onClick={() => { haptic('tap'); setSort('oldest'); }}
            >
              {copy.sortOldest}
            </button>
            <button
              aria-pressed={sort === 'reported'}
              onClick={() => { haptic('tap'); setSort('reported'); }}
            >
              {copy.sortReported}
            </button>
          </div>
          <button
            className="mod-selectall"
            onClick={() => {
              haptic('tap');
              setSelected(allSelected ? [] : visible.map((item) => item.id));
            }}
            aria-pressed={allSelected}
            disabled={visible.length === 0}
          >
            {allSelected ? copy.clearSelection : copy.selectAll}
          </button>
        </div>
      </div>

      <p className="mod-shortcuts">{copy.shortcuts}</p>

      <div className="admin-seg" role="tablist" aria-label={copy.queue}>
        {(['queue', 'reported', 'decided'] as Filter[]).map((key) => (
          <button
            key={key}
            role="tab"
            aria-selected={filter === key}
            className="admin-seg-btn"
            onClick={() => { haptic('tap'); setFilter(key); setSelected([]); }}
          >
            {key === 'queue' ? copy.queue : key === 'reported' ? copy.reported : copy.decided}
            <span className="admin-seg-count">
              {key === 'queue' ? pending.length : key === 'reported' ? reported.length : decisions.length}
            </span>
          </button>
        ))}
      </div>

      {selected.length > 0 && (
        <div className="mod-bulk" role="status">
          <span>{copy.selectedCount(selected.length)}</span>
          <button className="mod-bulk-clear" onClick={() => setSelected([])}>{copy.clearSelection}</button>
          <button className="mod-btn mod-btn-approve" onClick={() => approveMany(selected)}>
            <IconCheck width={15} height={15} /> {copy.approveSelected(selected.length)}
          </button>
        </div>
      )}

      {filter !== 'decided' && visible.length === 0 && scoped.length > 0 && (
        <div className="admin-empty">
          {filtersOn ? (
            <>
              <span className="admin-empty-mark"><IconSearch width={17} height={17} /></span>
              <strong>{copy.noMatch}</strong>
              <p>{copy.noMatchHint}</p>
              <button className="admin-empty-action" onClick={clearFilters}>{copy.clearFilters}</button>
            </>
          ) : (
            <>
              <span className="admin-empty-mark"><IconCheck width={18} height={18} /></span>
              <strong>{copy.empty}</strong>
              <p>{copy.emptyHint}</p>
            </>
          )}
        </div>
      )}

      {filter !== 'decided' && visible.length === 0 && scoped.length === 0 && (
        <div className="admin-empty">
          <span className="admin-empty-mark"><IconCheck width={18} height={18} /></span>
          <strong>{copy.empty}</strong>
          <p>{copy.emptyHint}</p>
        </div>
      )}

      {filter === 'decided' && reviewed.length === 0 && (
        <div className="admin-empty">
          <span className="admin-empty-mark"><IconTrend width={17} height={17} /></span>
          <strong>{copy.emptyDecided}</strong>
          <p>{copy.emptyDecidedHint}</p>
        </div>
      )}

      {filter !== 'decided' && visible.map(queueCard)}

      {filter === 'decided' &&
        reviewed.map(({ record, item }) => (
          <div className="mod-decided" key={record.id}>
            <span className={`mod-outcome mod-outcome-${record.decision}`}>
              {record.decision === 'approved' ? copy.approve : copy.reject}
            </span>
            <span className="mod-decided-num">#{String(item.number).padStart(4, '0')}</span>
            <span className="mod-decided-text">{item.content.slice(0, 70)}…</span>
          </div>
        ))}
    </>
  );

  const reportsSection = (
    <>
      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2>{copy.reportsTitle}</h2>
            <span>{copy.reportsSub}</span>
          </div>
          <span className="admin-card-value">{openReports.length}</span>
        </div>
        <div className="admin-list">
          {openReports.map((report) => (
            <div className="report-row" key={report.id}>
              <div className="report-top">
                <span className="num-badge">#{String(report.number).padStart(4, '0')}</span>
                <span className="report-reason">{lang === 'am' ? report.reasonAm : report.reason}</span>
                <span className="mod-time">{report.submitted}</span>
              </div>
              <p className="report-text">{report.content}</p>
              <div className="report-meta">
                <span>{copy.reportsLabel(report.count)}</span>
                <span>·</span>
                <span>{report.category}</span>
              </div>
              <div className="report-actions">
                <button className="mod-btn mod-btn-reject" onClick={() => resolveReport(report.id, false)}>
                  {copy.dismiss}
                </button>
                <button className="mod-btn mod-btn-approve" onClick={() => resolveReport(report.id, true)}>
                  <IconClose width={14} height={14} /> {copy.remove}
                </button>
              </div>
            </div>
          ))}
          {openReports.length === 0 && (
            <div className="admin-empty">
              <span className="admin-empty-mark"><IconCheck width={18} height={18} /></span>
              <strong>{copy.noReports}</strong>
              <p>{copy.noReportsHint}</p>
            </div>
          )}
        </div>
      </section>
    </>
  );

  const broadcastSection = (
    <>
      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2>{copy.broadcastTitle}</h2>
            <span>{copy.broadcastSub}</span>
          </div>
          <IconSend width={16} height={16} />
        </div>

        <label className="admin-field">
          <span className="admin-field-label">{copy.message}</span>
          <textarea
            className="admin-textarea"
            rows={4}
            maxLength={MAX_BROADCAST}
            value={text}
            placeholder={copy.placeholder}
            onChange={(event) => setText(event.target.value)}
            aria-label={copy.message}
          />
          <span className="admin-counter">{text.length} / {MAX_BROADCAST}</span>
        </label>

        <div className="admin-field">
          <span className="admin-field-label">{copy.audience}</span>
          <div className="admin-chips">
            {audiences.map((option) => (
              <button
                key={option.id}
                className="admin-chip"
                aria-pressed={audience === option.id}
                onClick={() => { haptic('tap'); setAudience(option.id); }}
              >
                {lang === 'am' ? option.am : option.en}
                <i>{option.count.toLocaleString()}</i>
              </button>
            ))}
          </div>
        </div>

        <div className="admin-field">
          <span className="admin-field-label">{copy.options}</span>
          <button
            className="admin-toggle"
            aria-pressed={silent}
            onClick={() => { haptic('tap'); setSilent((v) => !v); }}
          >
            <IconBell width={15} height={15} />
            <span>
              <b>{copy.silent}</b>
              <small>{copy.silentHint}</small>
            </span>
            <i aria-hidden="true" />
          </button>
          <button
            className="admin-toggle"
            aria-pressed={pinned}
            onClick={() => { haptic('tap'); setPinned((v) => !v); }}
          >
            <IconLock width={15} height={15} />
            <span>
              <b>{copy.pin}</b>
              <small>{copy.pinHint}</small>
            </span>
            <i aria-hidden="true" />
          </button>
        </div>

        {(text.trim() || silent || pinned) && (
          <div className="admin-preview" aria-label={copy.preview}>
            <span className="admin-field-label">{copy.preview}</span>
            <div className="preview-post">
              <div className="preview-head">
                <span className="preview-avatar">DBU</span>
                <div>
                  <b>{copy.channelName}</b>
                  <small>4,812 subscribers</small>
                </div>
                {pinned && <span className="preview-pin">PINNED</span>}
              </div>
              <p>{text.trim() || copy.placeholder}</p>
            </div>
          </div>
        )}

        <div className="admin-field">
          <span className="admin-field-label">{copy.scheduleHint}</span>
          <input
            className="admin-input"
            type="datetime-local"
            value={scheduleAt}
            aria-label={copy.scheduleHint}
            onChange={(event) => setScheduleAt(event.target.value)}
          />
        </div>

        <div className="admin-actions-row">
          <button
            className="admin-cta admin-cta-ghost"
            onClick={() => {
              if (!text.trim()) { onToast(copy.emptyMessage); haptic('error'); return; }
              publish(true);
            }}
          >
            {copy.schedule}
          </button>
          <button
            className="admin-cta"
            disabled={!text.trim()}
            onClick={() => { haptic('tap'); if (text.trim()) setConfirming(true); }}
          >
            <IconSend width={15} height={15} /> {copy.sendNow}
          </button>
        </div>
      </section>

      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2>{copy.history}</h2>
            <span>{broadcasts.length} total</span>
          </div>
          <IconTrend width={16} height={16} />
        </div>
        <div className="admin-list">
          {broadcasts.map((record) => (
            <div className="broadcast-row" key={record.id}>
              <span className={`broadcast-status broadcast-${record.status}`}>
                {record.status === 'sent' ? copy.statusSent : copy.statusScheduled}
              </span>
              <div className="broadcast-body">
                <p>{record.text}</p>
                <small>
                  {record.at} · {audiences.find((a) => a.id === record.audience)?.count.toLocaleString()} recipients
                  {record.pinned ? ' · pinned' : ''}
                  {record.silent ? ' · silent' : ''}
                </small>
              </div>
            </div>
          ))}
          {broadcasts.length === 0 && <p className="admin-note">{copy.noHistory}</p>}
        </div>
      </section>
    </>
  );

  const saveProgram = () => {
    const next = writeProgram({
      pointsPerReferral: Number(programDraft.pointsPerReferral) || 0,
      joinBonus: Number(programDraft.joinBonus) || 0,
      sharePoints: Number(programDraft.sharePoints) || 0,
      rewardAt: Number(programDraft.rewardAt) || 1,
    });
    setProgram(next);
    setUserReferral(readReferral());
    haptic('success');
    onToast(copy.referral.saved);
  };

  const syncDraft = (next: ReferralProgram) => {
    setProgramDraft({
      pointsPerReferral: String(next.pointsPerReferral),
      joinBonus: String(next.joinBonus),
      sharePoints: String(next.sharePoints),
      rewardAt: String(next.rewardAt),
    });
  };

  const referralSection = (
    <section className="admin-ref">
      <div className="admin-ref-head">
        <div>
          <h2>{copy.referral.title}</h2>
          <p className="admin-note">{copy.referral.hint}</p>
        </div>
        <button
          type="button"
          className={`admin-switch${program.enabled ? ' is-on' : ''}`}
          role="switch"
          aria-checked={program.enabled}
          aria-label={copy.referral.toggle}
          onClick={() => {
            haptic('tap');
            const next = writeProgram({ enabled: !program.enabled });
            setProgram(next);
            setUserReferral(readReferral());
            onToast(`${copy.referral.toggle}: ${next.enabled ? copy.referral.open : copy.referral.paused}`);
          }}
        >
          <span className="admin-switch-thumb" aria-hidden="true" />
          <span className="admin-switch-label">{program.enabled ? copy.referral.open : copy.referral.paused}</span>
        </button>
      </div>
      <p className="admin-note">{copy.referral.toggleHelp}</p>

      <div className="admin-ref-stats">
        <div>
          <b>{userReferral.points}</b>
          <span>{copy.referral.statPoints}</span>
        </div>
        <div>
          <b>{userReferral.confirmed.length}</b>
          <span>{copy.referral.statFriends}</span>
        </div>
        <div>
          <b>{userReferral.shares}</b>
          <span>{copy.referral.statShares}</span>
        </div>
      </div>
      <p className="admin-note admin-ref-device">{copy.referral.device} · {userReferral.code}</p>

      <form
        className="admin-ref-form"
        onSubmit={(event) => {
          event.preventDefault();
          saveProgram();
        }}
      >
        {([
          ['pointsPerReferral', copy.referral.points],
          ['joinBonus', copy.referral.bonus],
          ['sharePoints', copy.referral.share],
          ['rewardAt', copy.referral.rewardAt],
        ] as const).map(([key, label]) => (
          <label key={key} className="admin-ref-field">
            <span>{label}</span>
            <input
              inputMode="numeric"
              pattern="[0-9]*"
              value={programDraft[key]}
              onChange={(event) =>
                setProgramDraft({ ...programDraft, [key]: event.target.value.replace(/[^0-9]/g, '') })
              }
            />
          </label>
        ))}
        <div className="admin-ref-reward">
          <span>{copy.referral.rewardName}</span>
          <strong>{lang === 'am' ? program.rewardAm : program.rewardEn}</strong>
        </div>
        <div className="admin-ref-actions">
          <button type="submit" className="admin-ref-save">{copy.referral.save}</button>
          <button
            type="button"
            className="admin-ref-reset"
            onClick={() => {
              const next = writeProgram(DEFAULT_PROGRAM);
              setProgram(next);
              syncDraft(next);
              setUserReferral(readReferral());
              haptic('tap');
              onToast(copy.referral.resetToast);
            }}
          >
            {copy.referral.reset}
          </button>
        </div>
      </form>
      <p className="admin-note">{copy.referral.previewAt(Number(programDraft.rewardAt) || program.rewardAt)}</p>
    </section>
  );

  return (
    <div className="admin-panel" role="dialog" aria-modal="true" aria-label={copy.title}>
      <header className="admin-head">
        <button className="icon-btn" onClick={onClose} aria-label={copy.back}>
          <IconChevron width={18} height={18} style={{ transform: 'rotate(180deg)' }} />
        </button>
        <div className="admin-head-text">
          <h1>{copy.title}</h1>
          <span>{copy.sub}</span>
        </div>
        <span className="admin-role">Admin</span>
      </header>

      <nav className="admin-nav" aria-label={copy.title}>
        {(['overview', 'queue', 'reports', 'broadcast', 'referral'] as Section[]).map((key) => (
          <button
            key={key}
            className="admin-nav-btn"
            aria-current={section === key}
            onClick={() => { haptic('tap'); setSection(key); }}
          >
            {key === 'overview' && <IconTrend width={15} height={15} />}
            {key === 'queue' && <IconShield width={15} height={15} />}
            {key === 'reports' && <IconGlobe width={15} height={15} />}
            {key === 'broadcast' && <IconSend width={15} height={15} />}
            {key === 'referral' && <IconSparkle width={15} height={15} />}
            {copy.sections[key]}
            {key === 'queue' && pending.length > 0 && <i>{pending.length}</i>}
            {key === 'reports' && openReports.length > 0 && <i>{openReports.length}</i>}
          </button>
        ))}
      </nav>

      <div className="admin-body">
        {section === 'overview' && overview}
        {section === 'queue' && queueSection}
        {section === 'reports' && reportsSection}
        {section === 'broadcast' && broadcastSection}
        {section === 'referral' && referralSection}
      </div>

      {last && section === 'queue' && (
        <div className="admin-undo" role="status">
          <span>{lang === 'am' ? 'ውሳኔ ተመዝግቧል' : 'Decision saved'}</span>
          <button onClick={undo}>{copy.undo}</button>
        </div>
      )}

      {rejecting && (
        <div className="reject-sheet" role="dialog" aria-modal="true" aria-label={copy.reason}>
          <div className="reject-card">
            <div className="reject-head">
              <strong>{copy.reason}</strong>
              <button className="icon-btn" onClick={() => setRejecting(null)} aria-label={copy.cancel}>
                <IconClose width={16} height={16} />
              </button>
            </div>
            <p className="reject-ref">#{String(rejecting.number).padStart(4, '0')}</p>
            <div className="reject-options">
              {rejectReasons.map((reason) => (
                <button
                  key={reason.id}
                  className="reject-option"
                  onClick={() => decide(rejecting, 'rejected', reason.id)}
                >
                  {lang === 'am' ? reason.am : reason.en}
                  <IconChevron width={14} height={14} />
                </button>
              ))}
            </div>
            <button className="reject-cancel" onClick={() => setRejecting(null)}>{copy.cancel}</button>
          </div>
        </div>
      )}

      {confirming && (
        <div className="reject-sheet" role="dialog" aria-modal="true" aria-label={copy.confirmTitle}>
          <div className="reject-card">
            <div className="reject-head">
              <strong>{copy.confirmTitle}</strong>
              <button className="icon-btn" onClick={() => setConfirming(false)} aria-label={copy.cancelSend}>
                <IconClose width={16} height={16} />
              </button>
            </div>
            <p className="confirm-body">
              {copy.confirmBody(lang === 'am' ? activeAudience.am : activeAudience.en.toLowerCase(), activeAudience.count.toLocaleString())}
            </p>
            <p className="confirm-quote">“{text.trim().slice(0, 120)}{text.trim().length > 120 ? '…' : ''}”</p>
            <div className="confirm-actions">
              <button className="mod-btn mod-btn-reject" onClick={() => setConfirming(false)}>{copy.cancelSend}</button>
              <button className="mod-btn mod-btn-approve" onClick={() => publish(false)}>
                <IconSend width={14} height={14} /> {copy.confirmSend}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
