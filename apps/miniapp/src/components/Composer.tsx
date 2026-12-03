import { useCallback, useEffect, useRef, useState } from 'react';
import { categories } from '../data';
import { addOwnConfession, readAdultOk, writeAdultOk } from '../storage';
import { submitConfession } from '../api';
import { haptic, webApp } from '../telegram';
import { IconCheck, IconClose, IconLock, IconSend } from './Icons';
import { readAttachment, validateAttachment } from '../media';
import { ConfessionMedia } from './ConfessionMedia';

const MIN = 10;

interface Props {
  lang: 'en' | 'am';
  onClose: () => void;
  onSent?: () => void;
}

export function Composer({ lang, onClose, onSent }: Props) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [adultOk, setAdultOk] = useState(() => readAdultOk());
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [areaHeight, setAreaHeight] = useState(168);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  useEffect(() => {
    if (!attachment) { setPreview(null); return; }
    const url = URL.createObjectURL(attachment);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [attachment]);

  function selectAttachment(file?: File) {
    if (!file || sending) return;
    const problem = validateAttachment(file);
    setAttachmentError(problem);
    if (problem) return;
    setAttachment(file);
    setError(null);
  }

  const trimmed = text.trim();
  const selectedMature = categories.some((c) => c.slug === category && c.mature === true);
  const valid = trimmed.length >= MIN && !sending && !done && (!selectedMature || adultOk);

  const submit = useCallback(async () => {
    if (!valid || busyRef.current) return;
    busyRef.current = true;
    setSending(true);
    setError(null);
    haptic('tap');
    try {
      const media = attachment ? await readAttachment(attachment) : undefined;
      const created = await submitConfession({ content: trimmed, categorySlug: category, language: lang, media });
      const chosen = categories.find((c) => c.slug === category);
      addOwnConfession({
        id: created.id,
        number: 0,
        content: trimmed,
        category: chosen?.en ?? (lang === 'am' ? 'ያልተመደበ' : 'Uncategorised'),
        categoryAm: chosen?.am ?? 'ያልተመደበ',
        categorySlug: category,
        createdAt: created.createdAt,
        status: created.status,
      });
      haptic('success');
      setDone(true);
      onSent?.();
    } catch (cause) {
      setError(lang === 'am' ? 'መላክ አልተቻለም። ከቴሌግራም ይክፈቱና እንደገና ይሞክሩ።' : cause instanceof Error ? cause.message : "Couldn't send that. Your draft is still here. Try again.");
      haptic('error');
    } finally {
      busyRef.current = false;
      setSending(false);
    }
  }, [valid, trimmed, category, lang, onSent, attachment]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    areaRef.current?.focus();
    return () => previous?.focus();
  }, []);

  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    setAreaHeight(Math.min(Math.max(el.scrollHeight, 140), Math.round(window.innerHeight * 0.42)));
  }, [text]);

  useEffect(() => {
    const mb = webApp?.MainButton;
    if (!mb) return;
    if (done) { mb.hide(); return; }
    mb.setText(sending ? (lang === 'am' ? 'በመላክ ላይ…' : 'Sending…') : lang === 'am' ? 'ላክ' : 'Send for review');
    mb.show();
    if (valid) mb.enable(); else mb.disable();
    const handler = () => void submit();
    mb.onClick(handler);
    return () => { mb.offClick(handler); mb.hide(); };
  }, [lang, valid, submit, sending, done]);

  useEffect(() => {
    const bb = webApp?.BackButton;
    if (!bb) return;
    bb.show();
    const handler = () => { if (!busyRef.current) onClose(); };
    bb.onClick(handler);
    return () => { bb.offClick(handler); bb.hide(); };
  }, [onClose]);

  return (
    <div className="sheet" ref={sheetRef} role="dialog" aria-modal="true" aria-label="Write a confession" aria-busy={sending}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !busyRef.current) onClose();
        if (event.key !== 'Tab') return;
        const controls = sheetRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), textarea:not(:disabled), input:not([hidden]):not(:disabled)');
        if (!controls?.length) return;
        const first = controls[0] as HTMLElement | undefined;
        const last = controls[controls.length - 1] as HTMLElement | undefined;
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }}>
      {done ? (
        <div className="success" role="status">
          <div className="success-ring"><IconCheck width={38} height={38} /></div>
          <h2>{lang === 'am' ? 'ደርሷል' : 'Sent for review'}</h2>
          <p>{lang === 'am' ? 'ማሳወቂያህ ከመታተሙ በፊት ይገመገማል።' : 'Your confession and any attachment are in the review queue. They are not public yet.'}</p>
          <button className="primary" autoFocus onClick={onClose}>{lang === 'am' ? 'ወደ ግጥሞች' : 'Back to feed'}</button>
        </div>
      ) : (<>
        <div className="sheet-head">
          <button className="icon-btn" disabled={sending} onClick={onClose} aria-label="Close"><IconClose width={19} height={19} /></button>
          <span className="sheet-title">{lang === 'am' ? 'አዲስ ማሳወቂያ' : 'New confession'}</span>
          <span className="anon-pill"><IconLock width={13} height={13} />{lang === 'am' ? 'ስም-አልባ' : 'Anonymous'}</span>
        </div>
        <div className="sheet-body">
          <div className="field">
            <textarea ref={areaRef} value={text} disabled={sending} onChange={(e) => setText(e.target.value)}
              placeholder={lang === 'am' ? 'ዛሬ ልብህ ላይ ያለውን ጻፍ…' : 'What’s on your mind today? No names, no details that could identify anyone.'}
              aria-label="Confession text" aria-describedby="caption-help" style={{ height: areaHeight }} />
            <div className="field-foot"><span id="caption-help">{lang === 'am' ? 'ቢያንስ 10 ፊደላት' : 'At least 10 characters, even with media'}</span></div>
          </div>
          <section className="attachment-panel" aria-labelledby="attachment-title">
            <div className="attachment-heading"><h2 id="attachment-title">{lang === 'am' ? 'ፎቶ ወይም ቪዲዮ' : 'A little more to your story'}</h2><span>{lang === 'am' ? 'አማራጭ' : 'Optional'}</span></div>
            <p className="attachment-help">{lang === 'am' ? 'አንድ ፎቶ ወይም ቪዲዮ ያክሉ።' : 'Add one image or video. Words alone are welcome, too.'}</p>
            <input ref={imageRef} hidden type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose image" onChange={(e) => { selectAttachment(e.target.files?.[0]); e.target.value = ''; }} />
            <input ref={videoRef} hidden type="file" accept="video/mp4,video/webm" aria-label="Choose video" onChange={(e) => { selectAttachment(e.target.files?.[0]); e.target.value = ''; }} />
            <div className="attachment-actions">
              <button className="attachment-button" disabled={sending} onClick={() => imageRef.current?.click()}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/></svg><span>{lang === 'am' ? 'ፎቶ ያክሉ' : 'Add image'}<small>JPG, PNG, WebP · 10 MB</small></span></button>
              <button className="attachment-button" disabled={sending} onClick={() => videoRef.current?.click()}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m10 8 6 4-6 4z"/></svg><span>{lang === 'am' ? 'ቪዲዮ ያክሉ' : 'Add video'}<small>MP4, WebM · 20 MB</small></span></button>
            </div>
            {attachment && preview && <div className="attachment-preview">
              <ConfessionMedia key={preview} media={{ type: attachment.type.startsWith('image/') ? 'image' : 'video', url: preview }} description="Your attachment preview" />
              <div className="attachment-details"><span><strong>{attachment.name}</strong><small>{(attachment.size / 1024 / 1024).toFixed(1)} MB · {lang === 'am' ? 'ተያይዟል' : 'Ready to send'}</small></span><button className="ghost" disabled={sending} onClick={() => { setAttachment(null); setAttachmentError(null); }}>{lang === 'am' ? 'አስወግድ' : 'Remove attachment'}</button></div>
            </div>}
            {attachmentError && <p className="attachment-error" role="alert">{attachmentError}</p>}
            <p className="attachment-privacy">{lang === 'am' ? 'ፊቶችን፣ ስሞችን፣ ድምፆችን እና የአካባቢ መረጃን ያስወግዱ። ፋይሉ ማንነትዎን ሊያሳውቅ ይችላል።' : 'Keep it anonymous: remove faces, names, voices and location metadata. Your file may reveal who you are.'}</p>
          </section>
          <div className="label">{lang === 'am' ? 'ምድብ' : 'Category'}</div>
          <div className="cat-grid">{categories.map((c) => <button key={c.slug} className="cat-btn" disabled={sending} data-active={category === c.slug} data-cat={c.slug} data-mature={c.mature || undefined} aria-pressed={category === c.slug} onClick={() => { haptic('tap'); setCategory(category === c.slug ? null : c.slug); }}><i className="cat-dot" aria-hidden="true" /><span>{lang === 'am' ? c.am : c.en}</span>{c.mature && <b className="cat-18">18+</b>}</button>)}</div>
          {selectedMature && !adultOk && (
            <div className="mature-confirm" role="alert">
              <strong>{lang === 'am' ? 'የ18+ ምድብ' : '18+ board'}</strong>
              <p>{lang === 'am' ? 'ይህ ምድብ የጾታ ይዘት ሊኖረው ይችላል። 18 ዓመት መሙላትዎን ያረጋግጡ።' : 'This board can contain mature content. Please confirm you are 18 or older.'}</p>
              <div className="mature-confirm-actions">
                <button type="button" className="ghost" onClick={() => setCategory(null)}>{lang === 'am' ? 'ሰርዝ' : 'Cancel'}</button>
                <button type="button" className="primary" onClick={() => { writeAdultOk(); setAdultOk(true); haptic('success'); }}>{lang === 'am' ? '18 ዓመት ሞልቻለሁ' : 'I am 18 or older'}</button>
              </div>
            </div>
          )}
          <div className="hint-box"><IconLock width={18} height={18} /><span>{lang === 'am' ? 'የቴሌግራም ስምህ፣ የመገለጫ ፎቶህ እና መታወቂያህ ከጽሑፉ ጋር አይታተሙም።' : 'Your Telegram name, profile picture and ID are not displayed with your post.'}</span></div>
          <div className="tips" aria-label="Posting rules">{(lang === 'am' ? ['ስም አይጥቀስ', 'ማስፈራሪያ አይፈቀድም', 'ከመታተሙ በፊት ይታያል'] : ['No names', 'No threats', 'Reviewed first']).map((tip) => <span className="tip" key={tip}>{tip}</span>)}</div>
        </div>
        {error && <div className="sheet-alert"><div className="hint-box" role="alert"><IconClose width={16} height={16} /><span>{error}</span></div></div>}
        <div className="sheet-foot">
          <button className="ghost" disabled={sending} onClick={onClose}>{lang === 'am' ? 'ሰርዝ' : 'Cancel'}</button>
          <button className="primary" disabled={!valid} onClick={() => void submit()} data-busy={sending}>{sending ? <span className="spinner" aria-hidden="true" /> : <IconSend width={17} height={17} />}<span role="status">{sending ? (lang === 'am' ? 'በመላክ ላይ…' : 'Sending…') : lang === 'am' ? 'ላክ' : 'Send for review'}</span></button>
        </div>
      </>)}
    </div>
  );
}
