import C from '../../data/content.json'
import { get } from './store.js'
/* Words that differ between UK and US English are stored as [uk, us]. */
const k = () => get().acc === 'us' ? 1 : 0
export const tx = t => Array.isArray(t) ? t[k()] : t
export const WORDS = C.words, FRIENDS = C.friends, STORIES = C.stories, LETTERS = C.letters, UI = C.ui, TURTLE = C.turtle, VOLCANO = C.volcano, JOKES = C.jokes, RIDDLES = C.riddles, TALK = C.talk
export const FR = Object.fromEntries(C.friends.map(f => [f.id, f]))
export const ui = key => ({ t: tx(UI[key][0]), a: UI[key][1] })
export const word = i => { const w = WORDS[i], kd = Array.isArray(w.k) ? w.k[k()] : w.k; return { i, t: tx(w.w), p: w.p, a: w.a, k: kd, v: Array.isArray(w.v) ? w.v[k()] : w.v, pl: (Array.isArray(w.t) ? w.t[k()] : w.t) || {} } }
export const SENT = C.sent, REELS = C.reels, WRONG = C.wrong, CAR = C.car
export const LEVELS = [
  { id: 'snd', n: 'The sound', d: 'The sound by itself, then little syllables' }, { id: 's', n: 'Start of words', d: 'Words that begin with the sound' }, { id: 'e', n: 'End of words', d: 'Words that end with the sound' },
  { id: 'm', n: 'Middle of words', d: 'The sound is inside the word' }, { id: 'phr', n: 'Little phrases', d: 'I see a sock' }, { id: 'sen', n: 'Sentences', d: 'Whole sentences packed with the sound' }, { id: 'hard', n: 'Challenge', d: 'Tongue-twisters and tiny stories' }]
const cache = {}
/* the words that hold a sound, at the start, middle or end */
export function wordsFor(sid, pos) {
  const key = get().acc + sid + pos; if (cache[key]) return cache[key]
  return cache[key] = WORDS.map((_, i) => word(i)).filter(w => (w.pl[sid] || '').includes(pos))
}
export const levelsFor = sid => LEVELS.map((l, i) => i).filter(i => { const l = LEVELS[i].id; return l === 'snd' || l === 'phr' || l === 'sen' || l === 'hard' || wordsFor(sid, l).length >= 4 })
/* a level with only a handful of words is there to choose by hand, but nobody is sent to it: it would be the same few words again and again */
const roomy = (sid, i) => i === 0 || i > 3 || wordsFor(sid, LEVELS[i].id).length >= 8
export const startLevel = sid => levelsFor(sid).find(i => i > 0 && roomy(sid, i))
export const nextLevel = (sid, lv, by) => { const L = levelsFor(sid).filter(i => i === lv || roomy(sid, i)); return L[Math.max(0, Math.min(L.length - 1, L.indexOf(lv) + by))] }
const R = () => Math.random()
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }
export const pick = a => a[Math.floor(R() * a.length)]
/* freshest first: things this child has met least come round first, in a random order */
const fresh = (list, seen, key) => shuffle(list).sort((a, b) => (seen[key(a)] || 0) - (seen[key(b)] || 0))
const PHON = { s: /s/, k: /k|c/, g: /g/, f: /f/, l: /l/, m: /m/, w: /w/, h: /^h|h/, b: /b/, r: /r/, sbl: /s/, n: /n/, t: /t/ }
export function phrase(w, sid) {
  const L = CAR[w.k] || CAR.a, good = L.filter(c => PHON[sid] && PHON[sid].test(c[0].toLowerCase())), c = pick(good.length && R() < .5 ? good : L), v = w.v && c.length > 2
  return { kind: 'phrase', key: 'p' + w.i, t: (v ? c[2] : c[0]) + ' ' + w.t + (/^(Where|Can|Do|Are)/.test(c[0]) ? '?' : '.'), p: [w.p], a: [v ? c[3] : c[1], w.a], wi: w.i }
}
export const wordItem = w => ({ kind: 'word', key: 'w' + w.i, t: w.t, p: [w.p], a: [w.a], wi: w.i })
export const sentItem = (s, sid, i) => ({ kind: 'sent', key: 'z' + sid + i, t: tx(s.t), p: s.p, a: [s.a] })
export function soundItems(sid) { const f = FR[sid]; return [{ kind: 'sound', key: 'snd', t: f.g.split(' ')[0], p: [], a: [f.snd], friend: sid }, ...f.syl.map(([t, a]) => ({ kind: 'syl', key: 'y' + t, t, p: [], a: [a], friend: sid }))] }
/* a set of n things to say for one sound at one level */
export function items(sid, lv, n, seen = {}) {
  const L = LEVELS[lv].id; let out
  if (L === 'snd') { const s = soundItems(sid); out = []; while (out.length < n) out.push(s[0], ...shuffle(s.slice(1)).slice(0, 2)) }
  else if (L === 'phr') { const all = [...new Map(['s', 'e', 'm'].flatMap(p => wordsFor(sid, p)).filter(w => w.k !== 'i').map(w => [w.i, w])).values()]; out = fresh(all, seen, w => 'p' + w.i).slice(0, n).map(w => phrase(w, sid)) }
  else if (L === 'sen' || L === 'hard') { const all = SENT[sid].map((s, i) => [s, i]).filter(([s]) => L === 'hard' ? s.h : !s.h); out = fresh(all, seen, x => 'z' + sid + x[1]).slice(0, n).map(([s, i]) => sentItem(s, sid, i)) }
  else { out = fresh(wordsFor(sid, L), seen, w => 'w' + w.i).slice(0, n).map(wordItem) }
  while (out.length && out.length < n) out = out.concat(shuffle(out)).slice(0, n)
  return out
}
/* pairs of pictures whose names differ by one sound, worked out from the words themselves */
import PAIRS from '../../data/pairs.json'
export function pairs(sid, n) {
  const L = PAIRS[get().acc][sid] || [], out = shuffle(L).slice(0, n).map(([a, b]) => [word(a), word(b)]), pool = ['s', 'e', 'm'].flatMap(p => wordsFor(sid, p))
  while (out.length < n && pool.length > 1) { const a = pick(pool), b = pick(WORDS.map((_, i) => i)); if (a.i !== b && !(word(b).pl[sid])) out.push([a, word(b)]) }
  return out
}
