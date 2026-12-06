const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const PREFIX = 'can';

export function makeRoomId(rnd: () => number = Math.random): string {
  let body = '';
  for (let i = 0; i < 5; i++) body += ALPHABET[Math.floor(rnd() * ALPHABET.length)];
  return PREFIX + body;
}

/** Accepts a share URL, `CANAB-2K`, `ab2k`, or the full id `canab2k`. */
export function normalizeRoom(raw: string): string {
  let text = raw.trim().toLowerCase();
  const query = text.match(/[?&]room=([^&#\s]+)/);
  if (query) text = decodeURIComponent(query[1]!).toLowerCase();
  text = text.replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[^a-z0-9]/g, '');
  if (!text) return '';
  if (text.startsWith(PREFIX) && text.length >= PREFIX.length + 5) {
    return PREFIX + text.slice(PREFIX.length, PREFIX.length + 5);
  }
  return PREFIX + text.slice(0, 5);
}

export function isCompleteRoom(id: string): boolean {
  return /^can[a-z0-9]{5}$/.test(id);
}

export function prettyCode(id: string): string {
  const body = normalizeRoom(id).slice(PREFIX.length).toUpperCase();
  if (body.length <= 3) return body;
  return `${body.slice(0, 3)}-${body.slice(3)}`;
}

export function roomUrl(id: string, href: string, base: string): string {
  const url = new URL(base, href);
  url.searchParams.set('room', normalizeRoom(id));
  return url.toString();
}
