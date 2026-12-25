import { picUrl } from './pics.js'
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { LuHouse, LuVolume2, LuMic, LuHand, LuEar, LuCheck, LuRotateCcw, LuArrowRight, LuArrowLeft, LuX, LuStar } from 'react-icons/lu'
import { INK, RAMP } from './paint.jsx'
import { CUSTOM } from './scene.jsx'
import { LiveAstro } from './astro.jsx'
import { LiveFriend } from './friends.jsx'
import { Talk, onVis, sfx, wake, playBack } from './audio.js'
import { useMic, useListen, useFrames, openMic, micState } from './mic.js'
import { get, set, useS, friend, stageOf } from './store.js'
import { ui, FR } from './data.js'

/* one ruler for the whole app: u is a tenth of a phone button, and grows with the screen */
const Stage = createContext(null)
export const useStage = () => useContext(Stage)
function measure() { const W = innerWidth, H = innerHeight, tall = H > W * 1.02; return { W, H, tall, u: tall ? Math.min(W / 39, H / 72) : Math.min(W / 82, H / 41) } }
const shape = m => (m.tall ? 'tall' + (m.W / m.u > 45 ? ' roomy' : '') : 'wide' + (m.H / m.u < 46 ? ' short' : ''))
export function StageBox({ children }) {
  const [m, setM] = useState(measure)
  useLayoutEffect(() => { const f = () => setM(measure()); addEventListener('resize', f); addEventListener('orientationchange', f); return () => { removeEventListener('resize', f); removeEventListener('orientationchange', f) } }, [])
  return <Stage.Provider value={m}><div className={'stage ' + shape(m)} style={{ '--u': m.u + 'px', '--h': m.H + 'px' }}>{children}</div></Stage.Provider>
}
/* the box an element really has, for drawings that fill it */
export function useBox() {
  const [b, setB] = useState(null), R = useRef(null), el = useRef(null)
  const ref = useCallback(e => {
    if (R.current) { R.current.disconnect(); R.current = null } el.current = e; ref.current = e; if (!e) return
    const f = () => { const q = e.getBoundingClientRect(), w = e.offsetWidth || q.width, h = e.offsetHeight || q.height; setB(o => o && Math.abs(o.w - w) < 1 && Math.abs(o.h - h) < 1 ? o : { w, h }) }; f(); R.current = new ResizeObserver(f); R.current.observe(e)
  }, [])
  return [ref, b]
}
/* The size of an icon, in the app's own unit. It must be a style: Chrome before 2026 ignores calc() and var() in the width and height that react-icons writes on the picture itself, and then the icon fills everything. */
export const sz = n => ({ width: `calc(var(--u) * ${n})`, height: `calc(var(--u) * ${n})` })
export const Round = ({ c = 'sun', s = 8, icon: I, label, onClick, children, className = '', dis, k = .5, snd = 'tap', style, ...p }) =>
  <button type="button" className={'round ' + className} aria-label={label} title={label} disabled={dis} style={{ '--a': RAMP[c][0], '--b': RAMP[c][1], '--c': RAMP[c][2], '--s': s, ...style }} onClick={e => { wake(); snd && sfx(snd); onClick && onClick(e) }} {...p}>
    {I ? <I style={sz(s * k)} strokeWidth={2.8} /> : children}</button>
export const Pill = ({ c = 'sun', icon: I, label, onClick, children, className = '', s = 1, dis, snd = 'tap', style, ...p }) =>
  <button type="button" className={'pill ' + className} aria-label={label} disabled={dis} style={{ '--a': RAMP[c][0], '--b': RAMP[c][1], '--c': RAMP[c][2], '--k': s, ...style }} onClick={e => { wake(); snd && sfx(snd); onClick && onClick(e) }} {...p}>
    {I ? <I style={sz(3.2 * s)} strokeWidth={2.8} /> : null}{children}</button>
/* a picture from the library, or one of our own drawings */
export const Pic = ({ p, s = 12, className = '', style, alt = '' }) => CUSTOM[p]
  ? <svg className={'pic ' + className} viewBox="-64 -112 128 128" style={{ width: `calc(var(--u) * ${s})`, height: `calc(var(--u) * ${s})`, ...style }} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>{CUSTOM[p]}</svg>
  : <img className={'pic ' + className} src={picUrl(p)} alt={alt} draggable="false" decoding="async" style={{ width: `calc(var(--u) * ${s})`, height: `calc(var(--u) * ${s})`, ...style }} />
/* ── Astro, tap to hear him ── */
export const talkVis = f => onVis(f)
export function AstroButton({ say, s = 14, mood = 'idle', text, side = 'right', className = '', hush }) {
  const [on, setOn] = useState(false), st = useS()
  const line = typeof say === 'string' ? ui(say) : say
  const go = async () => { if (!line) return; setOn(true); await Talk.play(line.a); setOn(false) }
  useEffect(() => { if (!hush && line && !st.quiet) { const t = setTimeout(go, 450); return () => clearTimeout(t) } }, [line && line.a])
  return <div className={`astrobtn ${side} ${className}`}>
    <button type="button" className="bare" aria-label={'Astro. Tap to hear: ' + (line ? line.t : '')} onClick={() => { wake(); go() }} style={{ width: `calc(var(--u) * ${s})` }}><LiveAstro mood={on ? 'happy' : mood} talk={talkVis} /></button>
    {line && text !== false ? <button type="button" className="speech" onClick={() => { wake(); go() }}><span>{line.t}</span><LuVolume2 className="spk" style={sz(2.4)} strokeWidth={3} /></button> : null}
  </div>
}
/* ── little rewards ── */
export function Burst({ n = 14, go }) {
  const bits = useMemo(() => Array.from({ length: n }, (_, i) => ({ a: i / n * 360 + Math.random() * 20, d: 9 + Math.random() * 9, c: ['coral', 'sun', 'teal', 'violet', 'grass', 'pink'][i % 6], s: .7 + Math.random() * .8, k: i % 3 })), [go])
  return go ? <div className="burst" key={go} aria-hidden="true">{bits.map((b, i) => <i key={i} className={'k' + b.k} style={{ '--ang': b.a + 'deg', '--d': b.d, '--bs': b.s, background: RAMP[b.c][1] }} />)}</div> : null
}
export function Rainfall({ on, n = 60 }) {
  const bits = useMemo(() => Array.from({ length: n }, (_, i) => ({ x: Math.random() * 100, t: 2.4 + Math.random() * 2, w: Math.random() * 1.6, c: ['coral', 'sun', 'teal', 'violet', 'grass', 'pink', 'sky'][i % 7], k: i % 3, r: Math.random() * 360 })), [])
  return on ? <div className="rainfall" aria-hidden="true">{bits.map((b, i) => <i key={i} className={'k' + b.k} style={{ left: b.x + '%', animationDuration: b.t + 's', animationDelay: b.w + 's', background: RAMP[b.c][1], rotate: b.r + 'deg' }} />)}</div> : null
}
export const Dots = ({ n, at }) => <div className="dots" role="img" aria-label={`${Math.min(at, n)} of ${n}`}>{Array.from({ length: n }, (_, i) => <i key={i} className={i < at ? 'on' : i === at ? 'now' : ''} />)}</div>
/* Whatever is inside is always completely visible: if it does not fit the window, it is drawn a little smaller. */
export function Fit({ children, className = '' }) {
  const out = useRef(null), inn = useRef(null)
  useLayoutEffect(() => {
    const a = out.current, b = inn.current, go = () => { const k = Math.min(1, a.clientWidth / (b.offsetWidth || 1), a.clientHeight / (b.offsetHeight || 1)); b.style.transform = k < .995 ? `scale(${k})` : '' }
    go(); const r = new ResizeObserver(go); r.observe(a); r.observe(b); return () => r.disconnect()
  }, [])
  return <div ref={out} className="fit"><div ref={inn} className={'fitin ' + className}>{children}</div></div>
}
export const Top = ({ onHome, n, at, right, icon, label = 'Stop and go back' }) => <header className="top"><Round c="white" s={6} icon={icon || LuX} label={label} onClick={onHome} snd="back" />{n ? <Dots n={n} at={at} /> : <span className="grow" />}{right || <span className="gap6" />}</header>

/* ── one practice session: counts every try, whichever game it came from ── */
const SessX = createContext(null)
export const useSess = () => useContext(SessX)
export function Session({ sid, lv, children, value }) { return <SessX.Provider value={value}>{children}</SessX.Provider> }
export function makeSess(sid, lv) { return { sid, lv, n: 0, got: 0, close: 0, again: 0, t0: Date.now(), seen: {}, tried(item, score) { this.n++; if (score) this[score]++; if (item && item.key) this.seen[item.key] = (this.seen[item.key] || 0) + 1 } } }

/* ── say it ── the heart of every speaking game: waits for the child's voice, or a tap when there is no microphone */
const GAP = { sound: 380, syl: 300, word: 330, phrase: 480, sent: 760, reel: 700 }, MIN = { sound: 120, syl: 110, word: 150 }
/* a line counts once it is long enough to be the whole line: about a tenth of a second for each beat, so short lines are not refused */
const beats = t => (String(t).toLowerCase().match(/[aeiouy]+/g) || [1]).length, least = it => MIN[it.kind] || Math.min(1000, Math.max(220, beats(it.t) * 105))
export function useSay({ item, on = true, reps = 1, onTry, onDone, again = 0 }) {
  const st = useS(), sess = useSess(), m = useMic(), [n, setN] = useState(0), [score, setScore] = useState(false), [miss, setMiss] = useState(0), [mine, setMine] = useState(null), [wd, setWd] = useState(-1), [playing, setPlaying] = useState(false), [live, setLive] = useState(false)
  const nr = useRef(0), lock = useRef(false), cb = useRef({}); cb.current = { onTry, onDone }
  const id = item ? item.key + '|' + again : ''
  useEffect(() => { nr.current = 0; setN(0); setScore(false); setMiss(0); setWd(-1); lock.current = false; return () => { } }, [id])
  const hear = useCallback(async (rate = 1) => { if (!item) return; setPlaying(true); await Talk.play(item.a, { rate, gap: item.kind === 'reel' ? .02 : .05, onWord: (w, k) => setWd(k * 100 + w) }); setPlaying(false); setWd(-1) }, [id])
  useEffect(() => { if (on && item && !st.quiet) { const t = setTimeout(() => hear(), 500); return () => clearTimeout(t) } }, [id, on])
  const count = useCallback(sc => {
    if (!item) return; sess && sess.tried(item, sc)
    if (sc === 'again') { setScore(false); setMiss(0); return }
    nr.current++; setN(nr.current); setScore(false); cb.current.onTry && cb.current.onTry(nr.current)
    if (nr.current >= reps) { lock.current = true; cb.current.onDone && cb.current.onDone(item) }
  }, [id, reps])
  const said = useCallback(info => { if (lock.current || !item) return; setMiss(0); setLive(false); if (info && info.take) setMine(info.take); if (get().score) { setScore(true); sfx('good') } else count() }, [id, count])
  const listening = on && !!item && !score && !lock.current && m === 'on' && !playing
  useListen(listening, { gap: item && reps > 1 ? Math.min(300, GAP[item.kind]) : item && GAP[item.kind], min: item && least(item), breath: item && item.kind === 'sound', onStart: () => setLive(true), onSay: said, onShort: () => { setLive(false); setMiss(x => x + 1) } })
  return { item, n, reps, hear, said, count, score, miss, mine, wd, playing, listening, live, mic: m, on, playMine: () => mine && playBack(mine.pcm, mine.rate) }
}
/* the round ear at the bottom of every speaking game */
export function Ear({ say, s = 11 }) {
  const ring = useRef(null); const m = useMic()
  useFrames(m === 'on', M => { if (ring.current) ring.current.style.setProperty('--lv', say.listening ? M.level.toFixed(2) : 0) })
  if (m !== 'on') return <button type="button" className="round ear hand pulse" style={{ '--a': RAMP.coral[0], '--b': RAMP.coral[1], '--c': RAMP.coral[2], '--s': s }} aria-label="I said it" disabled={!say.on || say.score} onClick={() => { wake(); say.said(null) }}><LuHand style={sz(s * .54)} strokeWidth={2.6} /></button>
  return <div ref={ring} className={'ear mic' + (say.listening ? ' on' : '') + (say.live ? ' live' : '')} style={{ '--s': s }} role="img" aria-label={say.listening ? 'Astro is listening. Your turn!' : 'Wait'}><i /><i /><b><LuMic style={sz(s * .5)} strokeWidth={2.6} /></b></div>
}
const Words = ({ t, on }) => <>{t.split(' ').map((w, i) => <span key={i} className={i === on ? 'w hit' : 'w'}>{w} </span>)}</>
export function SayText({ item, wd }) {
  if (item.kind === 'phrase') { const a = item.t.split(' '), k = Math.floor(wd / 100), last = k >= 1; return <span>{a.map((w, i) => <span key={i} className={'w' + (wd >= 0 && (last ? i === a.length - 1 : i === wd % 100) ? ' hit' : '')}>{w} </span>)}</span> }
  return <Words t={item.t} on={item.kind === 'sent' ? wd : -1} />
}
export function SayCard({ say, small, pic = true, className = '' }) {
  const { item } = say, st = useS(); if (!item) return null
  const long = item.t.length, cls = item.kind === 'sound' || item.kind === 'syl' ? 'isnd' : long > 46 ? 'xl' : long > 26 ? 'l' : long > 11 ? 'm' : long > 8 ? 's sm' : 's', S = small ? .74 : 1
  const np = item.p.length, ps = (np > 2 ? 8.6 : np === 2 ? 10.5 : item.kind === 'sent' ? 12 : 15) * S
  return <section className={`saycard ${cls} ${small ? 'small' : ''} ${(pic && (np || item.friend)) ? '' : 'nopic'} ${className}`} aria-live="polite">
    {pic && item.friend ? <div className="spfriend" style={{ width: `calc(var(--u) * ${13 * S})` }}><TalkingFriend id={item.friend} /></div> : pic && np ? <div className="pics">{item.p.slice(0, 3).map((p, i) => <Pic key={i + p} p={p} s={ps} className="popin" />)}</div> : null}
    <p className="saytext"><SayText item={item} wd={say.wd} /></p>
    <Round c="sun" s={small ? 6.4 : 7.4} icon={LuVolume2} k={.56} label={'Hear it: ' + item.t} className={'hearbtn' + (say.miss > 1 ? ' pulse' : '')} snd={null} onClick={() => say.hear()} />
    {say.mine ? <Round c="sky" s={small ? 5 : 5.6} icon={LuEar} label="Hear yourself" className="minebtn popin" snd={null} onClick={say.playMine} /> : null}
    {say.score ? <div className="score popin" role="group" aria-label="Grown-up: how was that one?"><Round c="grass" s={7} icon={LuCheck} label="Clear" snd={null} onClick={() => say.count('got')} /><Round c="sun" s={7} label="Nearly" snd={null} onClick={() => say.count('close')}><b className="tilde">~</b></Round><Round c="coral" s={7} icon={LuRotateCcw} label="Try again" snd="oops" onClick={() => say.count('again')} /></div> : null}
    {say.reps > 1 && !say.score ? <div className="reps" role="img" aria-label={`${say.n} of ${say.reps}`}>{Array.from({ length: say.reps }, (_, i) => <i key={i} className={i < say.n ? 'on' : ''}><LuStar style={sz(2.6)} strokeWidth={3} fill={i < say.n ? RAMP.sun[1] : 'none'} /></i>)}</div> : null}
  </section>
}
export function TalkingFriend({ id, m = 0, ...p }) { const [v, setV] = useState(null), st = useS(); useEffect(() => onVis(setV), []); return <LiveFriend id={id} m={v != null ? v : m} stage={stageOf(friend(st, id).xp)} title={FR[id].n} {...p} /> }
/* asks for the microphone once, in plain words, with a way round it */
export function MicGate({ children, onBack }) {
  const m = useMic(), st = useS(), [skip, setSkip] = useState(false)
  useEffect(() => { if (st.mic === 'yes' && micState() === 'off') openMic() }, [])
  if (m === 'on' || skip || st.mic === 'no' || m === 'blocked' || m === 'none' || (st.mic === 'yes' && m !== 'asking')) return children
  return <div className="gate"><Top onHome={onBack} />
    <Fit className="pairrow"><AstroButton say="earson" mood="listen" s={17} side="up" hush /><div className="gateside"><Pill c="teal" s={1.25} icon={LuMic} label="Turn on Astro's ears" onClick={() => openMic()}>{m === 'asking' ? 'Tap Allow' : 'Turn on ears'}</Pill>
      <button type="button" className="textlink" onClick={() => { set({ mic: 'no' }); setSkip(true) }}>Play without a microphone</button><p className="fine">Sound stays on this device. It is not saved or sent anywhere.</p></div></Fit></div>
}
export const later = (f, ms) => { const t = setTimeout(f, ms); return () => clearTimeout(t) }
export function useLater() { const T = useRef([]); useEffect(() => () => T.current.forEach(clearTimeout), []); return useCallback((f, ms) => { T.current.push(setTimeout(f, ms)) }, []) }
