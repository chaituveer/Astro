import { get } from './store.js'
import WHERE from './where.json'
/* ── sound out: recorded voice packs and little effects ── */
let A = null, out, sfxOut, an
export const audio = () => A
const PACKOF = {}; WHERE.p.forEach((n, i) => WHERE.ids[i].match(/.{7}/g)?.forEach(id => { PACKOF[id] = n })); for (const k in WHERE.x) PACKOF[k] = WHERE.x[k]
export function wake() {
  if (!A) {
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return null
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) { }
    A = new K({ latencyHint: 'interactive' }); out = A.createGain(); sfxOut = A.createGain(); sfxOut.gain.value = .55
    const c = A.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; out.connect(c); sfxOut.connect(c); c.connect(A.destination)
  }
  if (A.state !== 'running') A.resume().catch(() => { })
  return A
}
export const isAwake = () => !!A && A.state === 'running'
const packs = new Map(), order = []
/* where a sentence starts and stops inside a longer recording, without a piece of the words next to it */
const part = (W, [i, j], all) => { j = Math.min(j, W.length - 1); const a = W[i][0], z = W[j][1], p = i ? W[i - 1][1] : 0, n = W[j + 1] ? W[j + 1][0] - .12 : all; return [Math.max(0, p > a - .05 ? a - .1 : Math.max(a - .13, p)), Math.min(all, z + .14, n)] } /* a word can start up to an eighth of a second before its written time */
const LEAD = .046 /* the silent start that every MP3 clip carries */
export function loadPack(name, acc = get().acc) {
  const key = acc + '/' + name; if (packs.has(key)) return packs.get(key)
  const p = fetch('audio/' + key + '.pack' + (WHERE.v && WHERE.v[key] ? '?v=' + WHERE.v[key] : '')).then(r => { if (!r.ok) throw new Error('pack ' + r.status); return r.arrayBuffer() }).then(b => { const n = new DataView(b).getUint32(0, true); return { h: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), b, o: 4 + n } })
  p.catch(() => packs.delete(key)); packs.set(key, p)
  if (name.startsWith('st-')) { order.push(key); while (order.length > 3) packs.delete(order.shift()) }
  return p
}
const clips = new Map()
async function clip(id) {
  const acc = get().acc, key = acc + id; if (clips.has(key)) return clips.get(key)
  const P = await loadPack(PACKOF[id] || 'core', acc), e = P.h[id]; if (!e) throw new Error('no clip ' + id)
  const buf = await new Promise((ok, no) => { const r = A.decodeAudioData(P.b.slice(P.o + e[0], P.o + e[0] + e[1]), ok, no); if (r && r.then) r.then(ok, no) })
  const c = { buf, w: unpack(e[2]), v: unvis(e[3]) }; clips.set(key, c); if (clips.size > 90) clips.delete(clips.keys().next().value)
  return c
}
/* word times are stored as base-36 pairs of 20 ms steps, mouth shapes as shape + time */
const unpack = s => { if (!s) return null; const o = []; for (let i = 0; i < s.length; i += 6) o.push([parseInt(s.slice(i, i + 3), 36) / 50, parseInt(s.slice(i + 3, i + 6), 36) / 50]); return o }
const unvis = s => { if (!s) return null; const o = []; for (let i = 0; i < s.length; i += 3) o.push([parseInt(s[i], 36), parseInt(s.slice(i + 1, i + 3), 36) / 50]); return o }
export const hasClip = id => id in PACKOF
const visSubs = new Set(); let visNow = null
export const onVis = f => { visSubs.add(f); f(visNow); return () => visSubs.delete(f) }
const emit = v => { if (v !== visNow) { visNow = v; visSubs.forEach(f => f(v)) } }
let job = 0, live = [], quietUntil = 0
export const Talk = {
  busy: false,
  /* anything from the speaker must never count as the child talking */
  deafFor: ms => { quietUntil = Math.max(quietUntil, performance.now() + ms) }, deaf: () => Talk.busy || performance.now() < quietUntil,
  stop() { job++; live.forEach(s => { try { s.onended = null; s.stop() } catch (e) { } }); live = []; Talk.busy = false; emit(null); Talk.deafFor(140) },
  /* play one clip or several in a row; resolves true when it was heard to the end */
  async play(ids, { rate = 1, gap = .04, onWord, onClip, words } = {}) { /* words = [first, last]: only that part of the line */
    Talk.stop(); const me = ++job; if (!wake()) return false
    ids = (Array.isArray(ids) ? ids : [ids]).filter(Boolean); Talk.busy = true
    try {
      const C = await Promise.all(ids.map(clip)); if (me !== job) return false
      if (A.state !== 'running') await A.resume().catch(() => { })
      let t = A.currentTime + .05; const mark = []
      C.forEach((c, i) => { const all = Math.max(.05, c.buf.duration - LEAD), W = words && c.w, [a, b] = W ? part(W, words, all) : [0, all]; const s = A.createBufferSource(); s.buffer = c.buf; s.playbackRate.value = rate; if (W) { const v = A.createGain(), z = t + (b - a) / rate; v.gain.setValueAtTime(1, Math.max(t, z - .05)); v.gain.linearRampToValueAtTime(0, z); s.connect(v); v.connect(out) } else s.connect(out); s.start(t, LEAD + a, b - a); live.push(s); mark.push([t - a / rate, c, i]); t += (b - a) / rate + gap })
      const end = t - gap; let cur = -1, wd = -1
      return await new Promise(ok => {
        const tick = () => {
          if (me !== job) return ok(false)
          const now = A.currentTime; let k = mark.length - 1; while (k > 0 && mark[k][0] > now) k--
          const [t0, c] = mark[k], at = (now - t0) * rate
          if (k !== cur) { cur = k; wd = -1; onClip && onClip(k) }
          if (c.w && onWord) { let w = -1; for (let i = 0; i < c.w.length; i++) if (at >= c.w[i][0] - .03) w = i; if (w !== wd) { wd = w; onWord(words ? w - words[0] : w, k) } }
          if (c.v) { let v = 0; for (const [q, s] of c.v) if (at >= s - .04) v = q; else break; emit(at < 0 || at > c.buf.duration - LEAD ? 0 : v) } else emit(null)
          if (now >= end) { live = []; Talk.busy = false; emit(null); Talk.deafFor(220); return ok(true) }
          setTimeout(tick, 28)
        }; tick()
      })
    } catch (e) { if (me === job) { Talk.busy = false; emit(null) } return false }
  },
}
/* ── effects, all made on the spot ── */
function osc(f, t, d, { type = 'sine', to, v = .3, a = .006 } = {}) { const o = A.createOscillator(), q = A.createGain(), T = A.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, T); if (to) o.frequency.exponentialRampToValueAtTime(to, T + d); q.gain.setValueAtTime(0, T); q.gain.linearRampToValueAtTime(v, T + a); q.gain.exponentialRampToValueAtTime(.0006, T + d); o.connect(q); q.connect(sfxOut); o.start(T); o.stop(T + d + .03) }
let nb; function hiss(t, d, { f = 1200, q = 1, v = .3, to, type = 'bandpass' } = {}) { if (!nb) { nb = A.createBuffer(1, A.sampleRate, A.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1 } const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), T = A.currentTime + t; s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, T); if (to) b.frequency.exponentialRampToValueAtTime(to, T + d); b.Q.value = q; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + .012); g.gain.exponentialRampToValueAtTime(.0006, T + d); s.connect(b); b.connect(g); g.connect(sfxOut); s.start(T, Math.random() * .5); s.stop(T + d + .03) }
const X = {
  tap: [60, () => osc(420, 0, .07, { to: 620, v: .16 })], back: [80, () => osc(520, 0, .08, { to: 330, v: .15 })],
  pop: [160, () => { osc(300, 0, .11, { to: 980, v: .4 }); hiss(0, .05, { f: 3000, v: .22 }) }],
  good: [420, () => { osc(660, 0, .16, { type: 'triangle', v: .26 }); osc(880, .09, .2, { type: 'triangle', v: .26 }); osc(1320, .18, .26, { v: .13 }) }],
  chomp: [420, () => { for (const t of [0, .17, .33]) { hiss(t, .09, { f: 700, q: .8, v: .55, to: 300, type: 'lowpass' }); osc(150, t, .09, { to: 80, v: .4 }) } }],
  gulp: [220, () => { osc(260, 0, .16, { to: 90, v: .45 }); osc(420, .1, .12, { to: 160, v: .22 }) }],
  boing: [340, () => { osc(170, 0, .32, { to: 560, v: .3, type: 'triangle' }); osc(340, .05, .25, { to: 900, v: .1 }) }],
  hop: [220, () => osc(260, 0, .2, { to: 720, v: .32, type: 'triangle' })],
  splash: [420, () => { hiss(0, .4, { f: 2400, to: 500, q: .7, v: .45 }); osc(240, .02, .14, { to: 90, v: .2 }) }],
  whoosh: [480, () => hiss(0, .48, { f: 380, to: 2600, q: 1.1, v: .42 })],
  crack: [150, () => { hiss(0, .04, { f: 2600, q: 2, v: .7 }); hiss(.05, .07, { f: 1500, q: 2, v: .5 }) }],
  flip: [90, () => hiss(0, .08, { f: 1900, q: 1.4, v: .3 })],
  dice: [420, () => { for (let i = 0; i < 6; i++) hiss(i * .06 + Math.random() * .02, .035, { f: 900 + Math.random() * 1300, q: 5, v: .7 }) }],
  chug: [320, () => { for (const t of [0, .14]) hiss(t, .11, { f: 420, q: .9, v: .6 }) }], toot: [520, () => { osc(523, 0, .4, { type: 'triangle', v: .22 }); osc(659, 0, .4, { type: 'triangle', v: .2 }) }],
  twang: [260, () => { osc(740, 0, .24, { type: 'triangle', v: .24 }); osc(1110, 0, .18, { v: .1 }) }],
  spark: [520, () => [1320, 1568, 1976, 2637].forEach((f, i) => osc(f, i * .07, .26, { v: .13 }))],
  oops: [260, () => { osc(330, 0, .14, { type: 'triangle', v: .16 }); osc(262, .11, .18, { type: 'triangle', v: .16 }) }],
  knock: [520, () => { for (const t of [0, .19, .38]) { osc(190, t, .09, { to: 120, v: .6 }); hiss(t, .03, { f: 1100, v: .4 }) } }],
  win: [1250, () => { [523, 659, 784, 1047].forEach((f, i) => osc(f, i * .13, .3, { type: 'triangle', v: .26 })); [784, 1047, 1319].forEach(f => osc(f, .56, .6, { type: 'triangle', v: .15 })); hiss(.56, .5, { f: 6000, q: .6, v: .07 }) }],
  tick: [40, () => hiss(0, .025, { f: 2600, q: 4, v: .35 })], rumble: [700, () => { hiss(0, .7, { f: 130, q: .8, v: .9, type: 'lowpass' }); osc(60, 0, .6, { to: 40, v: .4 }) }],
  hatch: [600, () => { X.crack[1](); setTimeout(X.spark[1], 120) }], door: [300, () => { osc(120, 0, .26, { to: 240, type: 'sawtooth', v: .08 }); hiss(0, .2, { f: 500, v: .16 }) }],
}
export function sfx(n) { const e = X[n]; if (!e) return; Talk.deafFor(e[0] + 90); if (!get().sfx || !wake()) return; try { e[1]() } catch (e) { } }
/* ── play back the child's own voice, straight or in a funny way ── */
export function playBack(pcm, rate, fx = 'me') {
  if (!pcm || !wake()) return Promise.resolve(); Talk.stop()
  const b = A.createBuffer(1, pcm.length, rate); b.getChannelData(0).set(fx === 'back' ? pcm.slice().reverse() : pcm)
  const s = A.createBufferSource(); s.buffer = b; let node = s; const add = n => { node.connect(n); node = n }
  if (fx === 'giant') s.playbackRate.value = .72; if (fx === 'mouse') s.playbackRate.value = 1.5
  const g = A.createGain(); let pk = .01; for (let i = 0; i < pcm.length; i += 7) pk = Math.max(pk, Math.abs(pcm[i])); g.gain.value = Math.min(9, .8 / pk); add(g)
  if (fx === 'robot') { const r = A.createGain(); r.gain.value = 0; const o = A.createOscillator(); o.type = 'square'; o.frequency.value = 55; o.connect(r.gain); o.start(); node.connect(r); node = r; s.addEventListener('ended', () => o.stop()) }
  node.connect(out); let tail = 0
  if (fx === 'cave') { const d = A.createDelay(1), f = A.createGain(), lp = A.createBiquadFilter(); d.delayTime.value = .27; f.gain.value = .5; lp.type = 'lowpass'; lp.frequency.value = 2200; node.connect(d); d.connect(lp); lp.connect(f); f.connect(d); f.connect(out); tail = 1200; setTimeout(() => { try { f.disconnect(); d.disconnect() } catch (e) { } }, b.duration * 1000 + 2600) }
  const ms = b.duration / s.playbackRate.value * 1000 + tail; Talk.busy = true; const me = ++job; live = [s]; s.start()
  return new Promise(ok => setTimeout(() => { if (me === job) { Talk.busy = false; Talk.deafFor(200) } ok() }, ms))
}
