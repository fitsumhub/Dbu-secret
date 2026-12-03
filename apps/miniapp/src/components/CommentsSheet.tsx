import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CommentItem, Confession } from '../data';
import { demoThread, loadComments, postComment } from '../api';
import { appendComment, readAlias, readComments } from '../storage';
import { IconCamera, IconClose, IconMic, IconPlay, IconReply, IconSend } from './Icons';
import { haptic } from '../telegram';

async function compressPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = 1080;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no-canvas');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas.toDataURL('image/jpeg', 0.72);
}

function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

interface Props {
  confession: Confession;
  lang: 'en' | 'am';
  onClose: () => void;
  onCount: (count: number) => void;
}

function avatarHue(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) % 360;
  return hash;
}

function humanTime(value: string, am: boolean): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return am ? 'አሁን' : 'just now';
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  return date.toLocaleDateString(am ? 'am-ET' : 'en-GB', { day: 'numeric', month: 'short' });
}

export function CommentsSheet({ confession, lang, onClose, onCount }: Props) {
  const [items, setItems] = useState<CommentItem[]>([]);
  const [source, setSource] = useState<'live' | 'local'>('live');
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [asConfessor, setAsConfessor] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [voice, setVoice] = useState<{ url: string; seconds: number } | null>(null);
  const [recording, setRecording] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedRef = useRef(0);

  const demo = confession.id.startsWith('demo-');
  const num = confession.number > 0 ? `#${String(confession.number).padStart(4, '0')}` : lang === 'am' ? 'በግምገማ ላይ' : 'In review';
  const youName = readAlias() ?? (lang === 'am' ? 'እርስዎ' : 'You');
  const confessorName = confession.number > 0 ? `${num} confessor` : lang === 'am' ? 'ጸሐፊው' : 'The confessor';

  const t = lang === 'am'
    ? {
        title: 'አስተያየቶች',
        sub: (n: number) => `${n} ምላሾች · ስም የለም`,
        emptyTitle: 'እስካሁን አስተያየት የለም',
        empty: 'መጀመሪያውን ምላሽ ይስጡ። ማንነትዎ አይታወቅም።',
        placeholder: 'በራስዎ ስም ያለ አስተያየት…',
        send: 'ላክ',
        failed: 'አልተላከም። እንደገና ይሞክሩ።',
        local: 'በዚህ መሣሪያ ላይ ተቀምጧል',
        reply: 'መልስ',
        replying: 'ለ',
        cancelReply: 'ሰርዝ',
        confessor: 'ጸሐፊ',
        visitor: 'ጎብኚ',
        anon: 'ስም-የለሽ',
        author: 'ጸሐፊው',
        you: 'እርስዎ',
        close: 'ዘጋ',
        addPhoto: 'ፎቶ አክል',
        record: 'ድምጽ ቅረጽ',
        recording: 'በመቅረጽ ላይ… ለማቆም ይንኩ',
        stop: 'ቅረጽ አቁም',
        photoAlt: 'የተያያዘ ፎቶ',
        voiceLabel: 'የድምጽ መልእክት',
        remove: 'አስወግድ',
        micDenied: 'ማይክሮፎኑ አልተፈቀደም። በአሳሹ ቅንብር ይፍቀዱ።',
        badPhoto: 'ይህ ፎቶ አልተስማማም። ሌላ ይምረጡ።',
        bigPhoto: 'ፎቶው በጣም ትልቅ ነው። ትንሹን ይምረጡ።',
        photoOnly: 'ፎቶ',
        voiceOnly: 'ድምጽ',
      }
    : {
        title: 'Comments',
        sub: (n: number) => `${n} ${n === 1 ? 'reply' : 'replies'} · everyone anonymous`,
        emptyTitle: 'No comments yet',
        empty: 'Start the conversation. Nobody sees who you are.',
        placeholder: 'Write a comment, no names…',
        send: 'Send',
        failed: 'Could not send. Try again.',
        local: 'Saved on this device',
        reply: 'Reply',
        replying: 'Replying to',
        cancelReply: 'Cancel',
        confessor: 'confessor',
        visitor: 'visitor',
        anon: 'Anonymous',
        author: 'Author',
        you: 'You',
        close: 'Close',
        addPhoto: 'Add a photo',
        record: 'Record a voice note',
        recording: 'Recording… tap to stop',
        stop: 'Stop recording',
        photoAlt: 'Attached photo',
        voiceLabel: 'Voice note',
        remove: 'Remove',
        micDenied: 'Microphone access was refused. Allow it in the browser settings.',
        badPhoto: 'That photo could not be used. Pick another.',
        bigPhoto: 'That photo is too large. Pick a smaller one.',
        photoOnly: 'Photo',
        voiceOnly: 'Voice',
      };

  const anonNumber = new Map<string, number>();
  for (const item of items) {
    if (!item.mine && !item.asConfessor) anonNumber.set(item.id, anonNumber.size + 1);
  }

  const authorOf = (item: CommentItem): string => {
    if (item.asConfessor) return `${num} ${t.confessor}`;
    if (item.mine) return readAlias() ?? t.you;
    const n = anonNumber.get(item.id) ?? 1;
    return `${t.anon} ${n}`;
  };

  const roots = items.filter((item) => !item.parentId || !items.some((p) => p.id === item.parentId));
  const repliesOf = (id: string) => items.filter((item) => item.parentId === id);

  useEffect(() => {
    let alive = true;
    const local = readComments(confession.id);

    if (demo) {
      setItems([...demoThread(confession.id), ...local]);
      setSource('local');
      setLoading(false);
      return;
    }

    loadComments(confession.id)
      .then((live) => {
        if (!alive) return;
        setItems([...live, ...local]);
        setSource('live');
      })
      .catch(() => {
        if (!alive) return;
        setItems([...demoThread(confession.id), ...local]);
        setSource('local');
      })
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, [confession.id, demo]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [items.length]);

  const startReply = (item: CommentItem) => {
    setReplyTo(item);
    setAsConfessor(false);
    haptic('tap');
    inputRef.current?.focus();
  };

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setNote(t.badPhoto);
      return;
    }
    try {
      const url = await compressPhoto(file);
      if (url.length > 1_500_000) {
        setNote(t.bigPhoto);
        return;
      }
      setPhoto(url);
      setVoice(null);
      setNote(null);
      haptic('tap');
    } catch {
      setNote(t.badPhoto);
      haptic('error');
    }
  };

  const toggleRecording = async () => {
    const recorder = recorderRef.current;
    if (recording && recorder) {
      recorder.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setNote(t.micDenied);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (event) => {
        if (event.data.size) chunksRef.current.push(event.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        recorderRef.current = null;
        const seconds = Math.max(1, Math.round((Date.now() - startedRef.current) / 1000));
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          setVoice({ url: String(reader.result), seconds });
          setPhoto(null);
          setRecording(false);
          haptic('success');
        };
        reader.readAsDataURL(blob);
      };
      startedRef.current = Date.now();
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
      setNote(null);
      haptic('tap');
      window.setTimeout(() => {
        if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
      }, 60000);
    } catch {
      setNote(t.micDenied);
      haptic('error');
    }
  };

  useEffect(() => () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }, []);

  const send = async () => {
    const content = draft.trim();
    const media = photo
      ? ({ kind: 'photo', url: photo } as const)
      : voice
        ? ({ kind: 'voice', url: voice.url, duration: voice.seconds } as const)
        : undefined;
    if ((!content && !media) || sending) return;
    setSending(true);
    setNote(null);
    const parent = replyTo;
    const identity = {
      asConfessor,
      replyTo: parent ? authorOf(parent) : undefined,
      parentId: parent ? parent.id : undefined,
    };

    const optimistic: CommentItem = {
      id: `local-${Date.now()}`,
      content,
      createdAt: lang === 'am' ? 'አሁን' : 'just now',
      mine: !asConfessor,
      media,
      ...identity,
    };

    try {
      if (source === 'local' || media) throw new Error('local');
      const saved = await postComment(confession.id, content);
      const next = [...items, { ...saved, ...identity }];
      setItems(next);
      onCount(next.length);
      haptic('success');
    } catch {
      appendComment(confession.id, {
        id: optimistic.id,
        content,
        createdAt: new Date().toISOString(),
        replyTo: identity.replyTo,
        parentId: identity.parentId,
        asConfessor: identity.asConfessor,
        media,
      });
      const next = [...items, optimistic];
      setItems(next);
      onCount(next.length);
      setNote(oursLocal());
      haptic('tap');
    } finally {
      setDraft('');
      setPhoto(null);
      setVoice(null);
      setReplyTo(null);
      setSending(false);
    }
  };

  function oursLocal() {
    return t.local;
  }

  const renderComment = (item: CommentItem, nested = false) => {
    const isConfessor = item.asConfessor === true;
    const isYou = !isConfessor && item.mine === true;
    return (
      <div className={`comment${nested ? ' comment-nested' : ''}`} key={item.id} data-reply={nested || undefined}>
        <span
          className="comment-avatar"
          style={{ '--hue': avatarHue(isConfessor ? `${confession.id}-confessor` : item.id) } as React.CSSProperties}
          aria-hidden="true"
        >
          {isConfessor ? '✍' : isYou ? youName.slice(0, 1).toUpperCase() : String(anonNumber.get(item.id) ?? 'A')}
        </span>
        <div className="comment-main">
          <div className="comment-meta">
            <span className={isConfessor ? 'comment-who comment-who-confessor' : 'comment-who'}>
              {isConfessor ? confessorName : authorOf(item)}
            </span>
            {isConfessor && <span className="comment-badge">{t.author}</span>}
            {isYou && !isConfessor && <span className="comment-badge comment-badge-you">{t.you}</span>}
            <span className="comment-time">{humanTime(item.createdAt, lang === 'am')}</span>
          </div>
          {item.replyTo && !nested && <span className="comment-replying">{t.replying} {item.replyTo}</span>}
          {item.media?.kind === 'photo' && (
            <img className="comment-photo" src={item.media.url} alt={t.photoAlt} loading="lazy" />
          )}
          {item.media?.kind === 'voice' && (
            <div className="comment-voice">
              <audio controls preload="metadata" src={item.media.url} aria-label={t.voiceLabel} />
              <span className="comment-voice-time">{clock(item.media.duration ?? 0)}</span>
            </div>
          )}
          {item.content && <p className="comment-text">{item.content}</p>}
          <button className="comment-reply-btn" onClick={() => startReply(item)}>
            <IconReply width={12} height={12} /> {t.reply}
          </button>
        </div>
      </div>
    );
  };

  return createPortal(
    <div className="sheet-overlay" role="dialog" aria-modal="true" aria-label={t.title}>
      <div className="sheet comment-sheet">
      <header className="comment-head">
        <button className="icon-btn" onClick={onClose} aria-label={t.close}>
          <IconClose width={18} height={18} />
        </button>
        <div className="comment-head-text">
          <h2 className="comment-title">{t.title}</h2>
          <span className="comment-sub">{t.sub(items.length)}</span>
        </div>
        <span className="count-pill">{items.length}</span>
      </header>

      <div className="sheet-body comment-body" ref={listRef}>
        {loading && [0, 1, 2].map((i) => <div className="comment-skel" key={i} />)}

        {!loading && items.length === 0 && (
          <div className="comment-empty">
            <span className="comment-empty-mark">“</span>
            <strong>{t.emptyTitle}</strong>
            <p>{t.empty}</p>
          </div>
        )}

        {!loading && roots.map((root) => {
          const replies = repliesOf(root.id);
          return (
            <div className="comment-thread" key={root.id}>
              {renderComment(root)}
              {replies.length > 0 && (
                <div className="comment-replies">
                  {replies.map((reply) => renderComment(reply, true))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <footer className="comment-foot">
        {note && <span className="comment-note">{note}</span>}
        {replyTo && (
          <div className="comment-context">
            <span className="comment-context-line" />
            <span className="comment-context-text">
              {t.replying} <strong>{authorOf(replyTo)}</strong> · {replyTo.content.slice(0, 40)}{replyTo.content.length > 40 ? '…' : ''}
            </span>
            <button onClick={() => setReplyTo(null)} aria-label={t.cancelReply}>
              <IconClose width={13} height={13} />
            </button>
          </div>
        )}

        <div className="who-switch" role="group" aria-label={t.placeholder}>
          <button
            className="who-option"
            aria-pressed={!asConfessor}
            onClick={() => setAsConfessor(false)}
          >
            <span className="who-dot who-dot-you" aria-hidden="true">{youName.slice(0, 1).toUpperCase()}</span>
            {youName}
          </button>
          <button
            className="who-option"
            aria-pressed={asConfessor}
            onClick={() => setAsConfessor(true)}
          >
            <span className="who-dot who-dot-confessor" aria-hidden="true">✍</span>
            {t.confessor}
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            void pickPhoto(file);
          }}
        />

        {(photo || voice || recording) && (
          <div className="comment-attach-preview">
            {photo && (
              <span className="comment-thumb">
                <img src={photo} alt="" />
                <button onClick={() => setPhoto(null)} aria-label={t.remove}>
                  <IconClose width={11} height={11} />
                </button>
              </span>
            )}
            {voice && (
              <span className="comment-voice-chip">
                <IconPlay width={12} height={12} />
                {clock(voice.seconds)}
                <button onClick={() => setVoice(null)} aria-label={t.remove}>
                  <IconClose width={11} height={11} />
                </button>
              </span>
            )}
            {recording && (
              <span className="comment-recording">
                <span aria-hidden="true" />
                {t.recording}
              </span>
            )}
          </div>
        )}

        <div className="comment-input">
          <button
            className="comment-attach-btn"
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label={t.addPhoto}
          >
            <IconCamera width={17} height={17} />
          </button>
          <button
            className={recording ? 'comment-attach-btn is-recording' : 'comment-attach-btn'}
            type="button"
            onClick={() => void toggleRecording()}
            aria-pressed={recording}
            aria-label={recording ? t.stop : t.record}
          >
            <IconMic width={17} height={17} />
          </button>
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void send();
            }}
            placeholder={replyTo ? `${t.replying} ${authorOf(replyTo)}…` : t.placeholder}
            aria-label={t.placeholder}
          />
          <button
            className="comment-send"
            onClick={() => void send()}
            disabled={(!draft.trim() && !photo && !voice) || sending}
            aria-label={t.send}
          >
            {sending ? <span className="spinner" /> : <IconSend width={16} height={16} />}
          </button>
        </div>
      </footer>
      </div>
    </div>,
    document.body,
  );
}
