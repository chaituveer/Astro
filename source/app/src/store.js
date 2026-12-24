import { useSyncExternalStore } from 'react'
/* Everything the app remembers lives in this browser only. */
const KEY = 'astro-3', OLD = 'astro-speech-adventure-v1'
export const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
const FRESH = { v: 3, acc: 'uk', accSet: false, sid: null, fr: {}, stars: 0, stk: [], log: [], lock: true, quiet: true, sfx: true, score: false, breakMin: 20, last: '', days: 0, games: {}, read: {}, mic: null, size: 'mid', big: true, words: true, fix: 1 }
const LABEL = { s: 's', r: 'r', l: 'l', th: 'th', k: 'k', g: 'g', f: 'f', v: 'v', sh: 'sh', ch: 'ch' }
function fromOld() {
  try {
    const o = JSON.parse(localStorage.getItem(OLD)); if (!o || !o.ver) return null
    const s = { ...FRESH, fr: {}, stk: [], games: {}, read: {} }
    s.acc = o.lang === 'en-US' ? 'us' : 'uk'; s.accSet = !!o.langSet; s.stars = o.stars || 0; s.lock = o.lock !== false; s.quiet = o.quiet !== false; s.sfx = o.sound !== false
    if (typeof o.breakMin === 'number') s.breakMin = o.breakMin
    s.last = o.lastDone || ''; s.log = (o.log || []).map(e => ({ d: e.d, s: String(e.t || ''), n: e.done || 0, got: e.got || 0, close: e.close || 0, again: e.again || 0, sec: e.secs || 0, full: !!e.full, old: 1 }))
    s.stk = Array.from({ length: Math.min(36, Math.floor(s.stars / 10)) }, (_, i) => ({ i })); s.days = new Set(s.log.map(e => e.d)).size
    return s
  } catch (e) { return null }
}
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 3) { const t = { ...FRESH, ...s }
  /* until 25 December every new sound began at level 1, the sound alone, while the grown-ups page said level 2 */
  if (!s.fix) t.fr = Object.fromEntries(Object.entries(s.fr || {}).map(([k, f]) => [k, f.lv === 0 ? { ...f, lv: null } : f])); return t } } catch (e) { } return fromOld() || { ...FRESH } }
let S = load(); const subs = new Set()
export const get = () => S
export function set(p) { S = { ...S, ...(typeof p === 'function' ? p(S) : p) }; try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { } subs.forEach(f => f()) }
export const useS = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => S)
/* lv null = nobody has chosen a level yet, so the sound starts with real words (startLevel in data.js) */
export const friend = (s, id) => s.fr[id] || { xp: 0, lv: null, up: 0, seen: {} }
export const patchFriend = (id, p) => set(s => ({ fr: { ...s.fr, [id]: { ...friend(s, id), ...(typeof p === 'function' ? p(friend(s, id)) : p) } } }))
export const stageOf = xp => xp >= 12 ? 4 : xp >= 6 ? 3 : xp >= 2 ? 2 : 1
export const doneToday = s => s.last === today()
export function wipe() { try { localStorage.removeItem(KEY); localStorage.removeItem(OLD) } catch (e) { } S = { ...FRESH, fr: {}, stk: [], log: [], games: {}, read: {} }; subs.forEach(f => f()) }
