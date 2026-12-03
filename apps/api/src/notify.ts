import { env } from './env.js';

type Lang = 'en' | 'am';

const BOT_API = 'https://api.telegram.org';

function lang(value: string | null | undefined): Lang {
  return value === 'am' ? 'am' : 'en';
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function preview(text: string, max = 160): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

function tag(number: number | null | undefined): string {
  return number ? `#${String(number).padStart(4, '0')}` : 'your confession';
}

function channelUrl(): string {
  return process.env.TELEGRAM_CHANNEL_URL ?? 'https://t.me/dbuconfessions';
}

/**
 * Delivers one bot DM. Notifications are best effort: a blocked bot, a deleted
 * account or a Telegram outage must never break the request that triggered it.
 */
async function deliver(
  telegramId: bigint | string | null | undefined,
  html: string,
  button?: { label: string; url: string },
): Promise<boolean> {
  if (!env.TELEGRAM_BOT_TOKEN || telegramId === null || telegramId === undefined) return false;
  const payload: Record<string, unknown> = {
    chat_id: String(telegramId),
    text: html,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };
  if (button) payload.reply_markup = { inline_keyboard: [[{ text: button.label, url: button.url }]] };

  try {
    const response = await fetch(`${BOT_API}/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.warn(`[notify] Telegram refused a DM to ${String(telegramId)} (${response.status}): ${detail.slice(0, 200)}`);
      return false;
    }
    return true;
  } catch (error) {
    console.warn(`[notify] Could not deliver a DM to ${String(telegramId)}: ${(error as Error).message}`);
    return false;
  }
}

export async function notifyReceived(input: {
  telegramId: bigint;
  language: string | null;
}): Promise<boolean> {
  const text =
    lang(input.language) === 'am'
      ? '✅ <b>ተቀብለናል</b>\n\nማሳወቂያህ በግምገማ ሰልፍ ላይ ነው። ግምገማው አብዛኛውን ጊዜ በአንድ ሰዓት ውስጥ ያልቃል፣ ሲታተምም እዚህ እነግርሃለሁ።\n\nማንነትህ ሁልጊዜ የተጠበቀ ነው።'
      : '✅ <b>Received</b>\n\nYour confession is in the review queue. Reviews usually finish within an hour, and I will message you here the moment it is published.\n\nYou stay anonymous the whole time.';
  return deliver(input.telegramId, text);
}

export async function notifyComment(input: {
  telegramId: bigint;
  language: string | null;
  number: number | null;
  body: string;
}): Promise<boolean> {
  const isAm = lang(input.language) === 'am';
  const quote = `<i>“${escapeHtml(preview(input.body))}”</i>`;
  const text = isAm
    ? `💬 <b>አዲስ መልስ</b>\n\nአንድ ሰው ለማሳወቂያህ ${tag(input.number)} መልስ ሰጥቷል፦\n\n${quote}\n\nሙሉ ውይይቱን ለማንበብ ሚኒ አፕን ክፈት። ስምህ በጭራሽ አይታይም።`
    : `💬 <b>New reply</b>\n\nSomeone replied to your confession ${tag(input.number)}:\n\n${quote}\n\nOpen the Mini App to read the whole thread. Your name is never shown.`;
  return deliver(input.telegramId, text);
}

export async function notifyPublished(input: {
  telegramId: bigint;
  language: string | null;
  number: number | null;
}): Promise<boolean> {
  const isAm = lang(input.language) === 'am';
  const text = isAm
    ? `✅ <b>ማሳወቂያህ ታትሟል</b>\n\n${tag(input.number)} ተፈቅዶ አሁን በፊደሉ ላይ ይገኛል።\n\nበእምነትህ እናመሰግናለን። አሁንም ማንነትህ የተጠበቀ ነው።`
    : `✅ <b>Your confession is live</b>\n\n${tag(input.number)} was approved and is now in the feed.\n\nThank you for trusting us with it. You are still anonymous.`;
  return deliver(input.telegramId, text, { label: isAm ? 'ፊደሉን ክፈት' : 'Open the feed', url: channelUrl() });
}

export async function notifyRejected(input: {
  telegramId: bigint;
  language: string | null;
  number: number | null;
  reason: string | null;
}): Promise<boolean> {
  const isAm = lang(input.language) === 'am';
  const reason = input.reason ? `: ${escapeHtml(preview(input.reason, 220))}` : '.';
  const text = isAm
    ? `📝 <b>ማሳወቂያህ አልታተመም</b>\n\n${tag(input.number)} ተገምግሟል ነገር ግን የማህበረሰብ ደንቡን አላሟላም${reason}\n\nስለአንተ ምንም አልተጋራም። በፈለግህ ጊዜ አዲስ ማሳወቂያ መላክ ትችላለህ።`
    : `📝 <b>Your confession was not published</b>\n\n${tag(input.number)} was reviewed but does not meet the community rules${reason}\n\nNothing about you was shared. You can send a new one whenever you like.`;
  return deliver(input.telegramId, text);
}

export async function notifyRevision(input: {
  telegramId: bigint;
  language: string | null;
  number: number | null;
  note: string | null;
}): Promise<boolean> {
  const isAm = lang(input.language) === 'am';
  const note = input.note ? `: ${escapeHtml(preview(input.note, 220))}` : '.';
  const text = isAm
    ? `✏️ <b>አንድ ትንሽ ማስተካከያ ያስፈልጋል</b>\n\nገምጋሚው ${tag(input.number)} ላይ ማስተካከያ ጠይቋል${note}\n\nእንደገና ልክ እና ደግመን እንገምግመዋለን።`
    : `✏️ <b>A small change is needed</b>\n\nA reviewer asked for an edit to ${tag(input.number)}${note}\n\nSend it again and we will take another look.`;
  return deliver(input.telegramId, text);
}
