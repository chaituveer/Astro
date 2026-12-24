import { useEffect, useMemo, useRef, useState, useLayoutEffect } from 'react'
import { LuVolume2, LuCheck, LuDices, LuArrowRight } from 'react-icons/lu'
import { useStage, useBox, Top, Round, Pill, Pic, SayCard, Ear, useSay, Burst, TalkingFriend, AstroButton, useLater, useSess, Dots } from './ui.jsx'
import { Back, Front, Figure, CUSTOM } from './scene.jsx'
import { LiveFriend, Friend } from './friends.jsx'
import { LiveAstro } from './astro.jsx'
import { g, l, RAMP, INK, Glint, Shade } from './paint.jsx'
import { Talk, sfx, hasClip } from './audio.js'
import { useS, friend, stageOf } from './store.js'
import { FR, ui, word, pairs, shuffle, pick, WRONG, wordsFor, tx } from './data.js'

/* full-screen place behind a game */
export function Place({ bg, fl, dim }) { const { W, H } = useStage(); return <svg className="place" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><Back bg={bg} W={W} H={H} fl={fl} /><Front bg={bg} W={W} H={H} fl={fl} />{dim ? <rect width={W} height={H} fill="#fff" opacity={dim} /> : null}</svg> }
/* every speaking game sits in the same frame: the play space, then the card to say, then the ear */
/* In a wide window the word card sits beside the game. If the window is low, card and buttons are drawn a little smaller, so none of them is cut off. */
function FootFit({ children }) {
  const { tall } = useStage(), r = useRef(null)
  useLayoutEffect(() => { const b = r.current, a = b.parentElement, go = () => { const k = tall ? 1 : Math.min(1, a.clientHeight / (b.offsetHeight || 1)); b.style.transform = k < .995 ? `scale(${k})` : '' }; go(); const o = new ResizeObserver(go); o.observe(a); o.observe(b); return () => o.disconnect() }, [tall])
  return <div ref={r} className="footin">{children}</div>
}
export function Board({ bg, fl, onHome, n, at, say, help, children, foot, className = '', cardPic = true, small, right }) {
  return <div className={'board ' + className}>{typeof bg === 'string' ? <Place bg={bg} fl={fl} /> : bg}
    <Top onHome={onHome} n={n} at={at} right={right} />
    <main className="arena">{children}</main>
    <footer className="foot"><FootFit>{foot || (say && say.item ? <><SayCard say={say} pic={cardPic} small={small} /><Ear say={say} /></> : null)}</FootFit></footer>
    {help ? <Help k={help} /> : null}
  </div>
}
/* Astro waits in the corner. One tap and he explains the game. */
export function Help({ k }) { const [open, setOpen] = useState(true), { tall } = useStage(); useEffect(() => { const shut = () => setOpen(false), t = setTimeout(shut, 6500), tap = e => { if (!(e.target.closest && e.target.closest('.help'))) shut() }; addEventListener('click', tap, true); return () => { clearTimeout(t); removeEventListener('click', tap, true) } }, []); return <div className={'help' + (open ? ' open' : '')} onClick={() => setOpen(true)}><AstroButton say={k} s={open && !tall ? 7.4 : 5.6} text={open ? undefined : false} hush={false} /></div> }
const stageFor = (s, id) => stageOf(friend(s, id).xp)

/* 1. Feed the friend */
export function Munch({ sid, items, onDone, onHome }) {
  const [i, setI] = useState(0), [m, setM] = useState(0), [fly, setFly] = useState(0), [fed, setFed] = useState([]), wait = useLater(), st = useS()
  const say = useSay({ item: items[i], on: m === 0, onTry: () => {
    setFly(f => f + 1); setM(21); sfx('whoosh'); wait(() => { sfx('chomp'); setM(14); setFed(f => [...f, items[i]]) }, 520); wait(() => setM(1), 700); wait(() => setM(14), 860); wait(() => setM(1), 1010); wait(() => { setM(20); sfx(i + 1 >= items.length ? 'spark' : 'good') }, 1160)
    wait(() => { if (i + 1 >= items.length) onDone(); else { setI(i + 1); setM(0) } }, i + 1 >= items.length ? 2400 : 1900)
  } })
  const it = items[i]
  return <Board bg="garden" onHome={onHome} n={items.length} at={fed.length} say={say} help="munch">
    <div className="fed" aria-hidden="true">{fed.slice(-6).map((f, k) => f.p[0] ? <Pic key={k + f.key} p={f.p[0]} s={4.4} className="popin" /> : <b key={k} className="tag popin">{f.t}</b>)}</div>
    <div className="eater" style={{ '--fat': 1 + fed.length * .022 }}><LiveFriend id={sid} m={m || (say.live ? 11 : 0)} stage={stageFor(st, sid)} look={m ? [0, 0] : [0, .8]} title={FR[sid].n} className={m === 20 ? 'jump' : m === 1 || m === 14 ? 'chew' : ''} />
      {fly && m === 21 ? <div className="food" key={fly}>{it.p[0] ? <Pic p={it.p[0]} s={11} /> : <b className="tag">{it.t}</b>}</div> : null}</div>
  </Board>
}

/* 2. Bubble pop */
const SPOTS = { tall: [[24, 34], [73, 30], [48, 55], [20, 77], [76, 75], [50, 92]], wide: [[14, 26], [42, 18], [74, 24], [26, 68], [56, 62], [86, 66]] }
const Bubble = ({ on }) => <svg viewBox="-60 -60 120 120" className="bub"><circle r="54" fill="#CFF6FF" opacity=".3" /><circle r="53" fill="none" stroke={on ? RAMP.sun[1] : '#fff'} strokeWidth={on ? 6 : 3.4} opacity=".95" /><path d="M-38 -20 Q-28 -40 -8 -44" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" opacity=".95" /><path d="M42 16 Q32 36 12 43" stroke="#FFC2EA" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".85" /></svg>
export function Bubbles({ items, onDone, onHome, reps = 3 }) {
  const { tall } = useStage(), L = items.slice(0, 5), [sel, setSel] = useState(-1), [gone, setGone] = useState([]), [pop, setPop] = useState(null), wait = useLater()
  const say = useSay({ item: L[sel], reps, on: sel >= 0 && !gone.includes(sel), onTry: k => { if (k < reps) sfx('good') }, onDone: () => { sfx('pop'); setPop(sel); setGone(q => [...q, sel]); wait(() => { setPop(null); if (gone.length + 1 >= L.length) { sfx('spark'); wait(onDone, 900) } else setSel(-1) }, 900) } })
  const S = SPOTS[tall ? 'tall' : 'wide']
  return <Board bg="sea" onHome={onHome} n={L.length} at={gone.length} help="bubbles" say={say} foot={sel < 0 || gone.includes(sel) ? <div className="hint"><Pic p="bubbles" s={10} className="bob" /></div> : null}>
    {L.map((it, k) => gone.includes(k) ? (pop === k ? <div key={k} className="spot" style={{ left: S[k][0] + '%', top: S[k][1] + '%' }}><Burst go={1} /><div className="freed">{it.p[0] ? <Pic p={it.p[0]} s={10} /> : <b className="tag">{it.t}</b>}</div></div> : null)
      : <button type="button" key={k} className={'spot bubble' + (sel === k ? ' sel' : '') + (sel >= 0 && sel !== k ? ' dim' : '')} style={{ left: S[k][0] + '%', top: S[k][1] + '%', animationDelay: -k * 1.3 + 's' }} aria-label={'Bubble with ' + it.t} onClick={() => { if (sel >= 0 && say.n > 0) return; sfx('tap'); setSel(k) }}>
        <Bubble on={sel === k} />{it.p[0] ? <Pic p={it.p[0]} s={tall ? 8 : 7.4} /> : <b className="tag">{it.t}</b>}</button>)}
  </Board>
}

/* 3. Rocket climb */
const SKYBITS = [['cloud', 16, 12, 12], ['bird', 70, 20, 7], ['balloon', 30, 28, 8], ['cloud', 78, 33, 14], ['small-airplane', 24, 42, 9], ['kite', 74, 48, 8], ['cloud', 40, 54, 15], ['satellite', 76, 64, 8], ['glowing-star', 22, 68, 6], ['ringed-planet', 78, 78, 10], ['comet', 24, 82, 9], ['glowing-star', 60, 88, 6]]
export function Rocket({ sid, items, onDone, onHome }) {
  const [i, setI] = useState(0), [go, setGo] = useState(0), wait = useLater(), st = useS(), N = items.length, up = Math.min(1, i / N), fin = i >= N
  const say = useSay({ item: items[i], on: !go && !fin, onTry: () => { sfx('whoosh'); setGo(1); wait(() => { setI(i + 1); setGo(0); if (i + 1 >= N) { sfx('win'); wait(onDone, 2300) } }, 760) } })
  return <Board onHome={onHome} n={N} at={i} say={say} help="rocket" className="rocketgame" bg={<div className="sky3" style={{ '--up': up }}><div className="skyin">{SKYBITS.map(([p, x, y, s], k) => <Pic key={k} p={p} s={s} style={{ position: 'absolute', left: x + '%', bottom: y + '%' }} className="bob" />)}<div className="stars3" /><div className="moon3" /></div></div>}>
    <div className={'ship' + (go ? ' go' : '') + (fin ? ' land' : '')}><svg viewBox="-80 -150 160 300">
      <g className="flame"><path d="M-26 84 C-30 128 -8 132 0 160 C8 132 30 128 26 84Z" fill={l('sun')} /><path d="M-14 84 C-16 110 -4 116 0 134 C4 116 16 110 14 84Z" fill={l('coral')} /></g>
      <path d="M-46 40 C-76 58 -76 92 -66 102 L-34 78Z M46 40 C76 58 76 92 66 102 L34 78Z" fill={l('coral')} /><path d="M0 -142 C40 -108 52 -44 46 30 C44 58 36 78 28 88 H-28 C-36 78 -44 58 -46 30 C-52 -44 -40 -108 0 -142Z" fill={g('white')} /><path d="M0 -142 C24 -122 38 -92 44 -56 C18 -66 -18 -66 -44 -56 C-38 -92 -24 -122 0 -142Z" fill={l('coral')} /><circle cy="-6" r="34" fill={RAMP.grey[1]} /><circle cy="-6" r="27" fill={RAMP.sky[0]} /><rect x="-30" y="78" width="60" height="14" rx="6" fill={l('grey')} /><Glint x={-22} y={-50} w={12} h={30} r={14} /></svg>
      <div className="pilot"><LiveFriend id={sid} m={go ? 20 : say.live ? 11 : 0} stage={1} /></div></div>
  </Board>
}

/* 4. River hop */
const PATHS = { tall: [[20, 88], [50, 80], [76, 67], [46, 57], [20, 45], [50, 34], [78, 24], [44, 13]], wide: [[6, 74], [19, 46], [33, 74], [47, 44], [60, 74], [73, 44], [86, 70], [94, 34]] }
export function Hop({ sid, items, onDone, onHome }) {
  const { tall } = useStage(), P = PATHS[tall ? 'tall' : 'wide'], L = items.slice(0, 7), [i, setI] = useState(0), [air, setAir] = useState(false), wait = useLater(), st = useS()
  const say = useSay({ item: L[i], on: !air && i < L.length, onTry: () => { sfx('hop'); setAir(true); wait(() => setI(i + 1), 40); wait(() => { setAir(false); sfx(i + 1 >= L.length ? 'spark' : 'splash'); if (i + 1 >= L.length) wait(onDone, 1500) }, 620) } })
  return <Board bg="river" onHome={onHome} n={L.length} at={i} say={say} help="hop" className="hopgame"><div className="water" />
    {P.map(([x, y], k) => <div key={k} className={'pad' + (k === i ? ' here' : '') + (k === P.length - 1 ? ' bank' : '')} style={{ left: x + '%', top: y + '%' }}><svg viewBox="-60 -26 120 52">{k === P.length - 1 ? <><ellipse rx="58" ry="24" fill={RAMP.sand[2]} /><ellipse cy="-5" rx="56" ry="21" fill={l('sand')} /></> : <><path d="M0 -20 C44 -20 58 -8 56 2 C54 18 26 22 0 22 C-30 22 -56 16 -56 0 C-56 -14 -30 -20 -6 -20 L0 0Z" fill={RAMP.leaf[2]} /><path d="M0 -24 C44 -24 58 -12 56 -2 C54 14 26 18 0 18 C-30 18 -56 12 -56 -4 C-56 -18 -30 -24 -6 -24 L0 -4Z" fill={l('grass')} /></>}</svg>{k > i && k <= L.length && L[k - 1] ? L[k - 1].p[0] ? <Pic p={L[k - 1].p[0]} s={6} /> : <b className="tag">{L[k - 1].t}</b> : null}</div>)}
    <div className={'hopper' + (air ? ' air' : '')} style={{ left: P[Math.min(i, P.length - 1)][0] + '%', top: P[Math.min(i, P.length - 1)][1] + '%' }}><div className="hopin"><LiveFriend id={sid} m={air ? 20 : say.live ? 11 : 0} stage={stageFor(st, sid)} /></div></div>
  </Board>
}

/* 5. Torch hide and seek */
const HIDE = { tall: [[20, 20], [76, 16], [48, 44], [18, 72], [80, 66]], wide: [[12, 30], [38, 64], [58, 24], [80, 62], [92, 22]] }
export function Torch({ sid, items, onDone, onHome, reps = 2 }) {
  const { tall } = useStage(), S = HIDE[tall ? 'tall' : 'wide'], L = items.slice(0, 5), [box, b] = useBox(), [p, setP] = useState([50, 84]), [cur, setCur] = useState(-1), [lit, setLit] = useState([]), wait = useLater(), all = lit.length >= L.length, st = useS()
  const say = useSay({ item: L[cur], reps, on: cur >= 0 && !lit.includes(cur), onTry: k => { if (k < reps) sfx('good') }, onDone: () => { sfx('spark'); const q = [...lit, cur]; setLit(q); wait(() => { if (q.length >= L.length) wait(onDone, 1500); else setCur(-1) }, 700) } })
  const move = e => { if (!b) return; const r = box.current.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100; if (x < 0 || y < 0 || x > 100 || y > 100) return; setP([x, y]); if (cur >= 0 && !lit.includes(cur)) return; const R = Math.min(b.w, b.h) * .17; const f = L.findIndex((_, k) => !lit.includes(k) && Math.hypot((S[k][0] - x) / 100 * b.w, (S[k][1] - y) / 100 * b.h) < R); if (f >= 0) { sfx('pop'); setCur(f); setP(S[f]) } }
  return <Board bg="cave" onHome={onHome} n={L.length} at={lit.length} help="torch" say={say} className="torchgame" foot={cur < 0 || lit.includes(cur) ? <div className="hint"><Pic p="flashlight" s={10} className="bob" /></div> : null}>
    <div className="dark" ref={box} onPointerMove={e => { if (e.pointerType === 'mouse' || e.buttons) move(e) }} onPointerDown={e => { move(e); try { e.currentTarget.setPointerCapture(e.pointerId) } catch (x) { } }}>
      {L.map((it, k) => <div key={k} className={'hid' + (lit.includes(k) ? ' lit' : '') + (cur === k ? ' cur' : '')} style={{ left: S[k][0] + '%', top: S[k][1] + '%' }}>{it.p[0] ? <Pic p={it.p[0]} s={tall ? 9 : 8.4} /> : <b className="tag">{it.t}</b>}</div>)}
      <div className="shade" style={{ opacity: all ? 0 : 1, '--x': p[0] + '%', '--y': p[1] + '%' }}>{lit.map(k => null)}</div>
      {lit.map(k => <div key={k} className="hid lit top" style={{ left: S[k][0] + '%', top: S[k][1] + '%' }}><span className="halo" />{L[k].p[0] ? <Pic p={L[k].p[0]} s={tall ? 9 : 8.4} /> : <b className="tag">{L[k].t}</b>}</div>)}
    </div>
  </Board>
}

/* 6. Egg crack */
const BABY = ['front-facing-baby-chick', 'dragon-face', 'turtle', 'sauropod', 'duck', 'lizard', 'snake', 'penguin', 'crocodile', 'owl', 'flamingo', 'parrot']
const EGGC = ['sky', 'pink', 'grass', 'violet', 'sun', 'orange']
const Egg = ({ c, k }) => <svg viewBox="-80 -120 160 200" className="egg"><Shade x={0} y={66} w={62} h={10} /><path d="M0 -108 C46 -108 68 -36 66 6 C64 44 38 66 0 66 C-38 66 -64 44 -66 6 C-68 -36 -46 -108 0 -108Z" fill={g(c)} />{[[-28, -40, 13], [22, -62, 9], [34, -6, 14], [-36, 14, 10], [2, 26, 12], [-4, -84, 7]].map(([x, y, r]) => <ellipse key={y} cx={x} cy={y} rx={r} ry={r * .9} fill="#fff" opacity=".5" />)}<Glint x={-24} y={-66} w={16} h={26} r={18} />
  <g fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" opacity=".8">{k > 0 ? <path d="M-10 -106 l8 18 l-14 14 l16 16" /> : null}{k > 1 ? <path d="M0 -58 l22 -10 l10 18 l20 -4 M0 -58 l-20 12 l-6 20 l-20 2" /> : null}{k > 2 ? <path d="M-46 -24 l12 16 l-8 16 l18 12 M52 -54 l-8 24 l12 14 l-14 20" /> : null}</g></svg>
export function Eggs({ items, onDone, onHome }) {
  const N = Math.max(2, Math.round(items.length / 3)), [i, setI] = useState(0), [out, setOut] = useState(null), [nest, setNest] = useState([]), wait = useLater(), kids = useMemo(() => shuffle(BABY), []), cs = useMemo(() => shuffle(EGGC), []), k = i % 3, e = Math.floor(i / 3)
  const say = useSay({ item: items[i % items.length], again: i, on: out == null && e < N, onTry: () => { if (k < 2) { sfx('crack'); wait(() => setI(i + 1), 330) } else { sfx('hatch'); setOut(e); wait(() => { setNest(q => [...q, kids[e]]); setOut(null); setI(i + 1); if (e + 1 >= N) wait(onDone, 1300) }, 1900) } } })
  return <Board bg="field" onHome={onHome} n={N * 3} at={i} say={say} help="egg">
    <div className="brood" aria-hidden="true">{nest.map((b, q) => <Pic key={q} p={b} s={8} className="hopy" style={{ animationDelay: q * .2 + 's' }} />)}</div>
    {e < N ? <div className={'eggbox' + (out != null ? ' open' : '')} key={e}>{out != null ? <><Burst go={e + 1} /><Pic p={kids[e]} s={20} className="popin big" /></> : <div className="wob" key={i}><Egg c={cs[e]} k={k} /></div>}</div> : null}
  </Board>
}

/* 7. Find the pairs */
export function Pairs({ items, onDone, onHome }) {
  const base = useMemo(() => [...new Map(items.filter(i => i.p[0]).map(i => [i.key, i])).values()].slice(0, 4), []), deck = useMemo(() => shuffle([...base, ...base]).map((it, id) => ({ it, id })), []), [up, setUp] = useState([]), [won, setWon] = useState([]), [t, setT] = useState(0), wait = useLater(), cur = up[up.length - 1], [said, setSaid] = useState(true)
  const say = useSay({ item: cur != null ? deck[cur].it : null, again: t, on: cur != null && !said, onTry: () => {
    setSaid(true); if (up.length < 2) { sfx('good'); return }
    if (deck[up[0]].it.key === deck[up[1]].it.key) { sfx('spark'); const w = [...won, ...up]; wait(() => { setWon(w); setUp([]); if (w.length >= deck.length) wait(onDone, 1300) }, 650) } else { wait(() => { sfx('flip'); setUp([]) }, 800) }
  } })
  const tap = id => { if (!said || up.length > 1 || up.includes(id) || won.includes(id)) return; sfx('flip'); setUp([...up, id]); setSaid(false); setT(x => x + 1) }
  return <Board bg="room" onHome={onHome} n={base.length} at={won.length / 2} say={say} help="pairs" foot={cur == null || said ? <div className="hint"><Pic p="puzzle-piece" s={10} className="bob" /></div> : null}>
    <div className={'deck n' + deck.length}>{deck.map((c, id) => { const o = up.includes(id) || won.includes(id); return <button type="button" key={id} className={'flip' + (o ? ' up' : '') + (won.includes(id) ? ' won' : '')} aria-label={o ? c.it.t : 'Hidden card ' + (id + 1)} onClick={() => tap(id)}><span className="in"><span className="bk"><LiveStar /></span><span className="fr"><Pic p={c.it.p[0]} s={8.4} /></span></span></button> })}</div>
  </Board>
}
const LiveStar = () => <svg viewBox="-30 -30 60 60" width="58%"><path d="M0 -22 l6.6 14.4 15.8 1.8 -11.7 10.8 3.2 15.6 -13.9 -7.9 -13.9 7.9 3.2 -15.6 -11.7 -10.8 15.8 -1.8z" fill="#fff" opacity=".9" stroke="#fff" strokeWidth="5" strokeLinejoin="round" /></svg>

/* 8. Race to the moon */
export function Race({ sid, items, onDone, onHome, max = 3 }) {
  const N = 9, [me, setMe] = useState(0), [riv, setRiv] = useState(0), [r, setR] = useState(0), [roll, setRoll] = useState(false), [t, setT] = useState(0), wait = useLater(), st = useS(), fin = me >= N
  const item = items[t % items.length]
  const say = useSay({ item: r ? item : null, again: t, reps: r || 1, on: r > 0 && !roll && !fin, onTry: () => { sfx('hop'); setMe(m => Math.min(N, m + 1)) }, onDone: () => { wait(() => { setRiv(v => Math.min(N - 1, v + 1 + Math.floor(Math.random() * 2))); sfx('tick'); setR(0); setT(t + 1); if (me + 1 >= N) { sfx('win'); wait(onDone, 1900) } }, 700) } })
  const go = () => { if (r || roll || fin) return; sfx('dice'); setRoll(true); let k = 0; const iv = setInterval(() => { setR(1 + Math.floor(Math.random() * max)); if (++k > 7) { clearInterval(iv); setR(Math.min(N - me, 1 + Math.floor(Math.random() * max))); setRoll(false) } }, 80) }
  const { tall } = useStage(), at = (k, lane) => tall ? { left: (lane ? 70 : 30) + Math.sin(k * 1.1) * 7 + '%', bottom: 3 + k * 9.2 + '%' } : { left: 4 + k * 9.8 + '%', bottom: (lane ? 56 : 14) + Math.sin(k * 1.1) * 5 + '%' }
  return <Board bg="space" onHome={onHome} n={N} at={me} say={say} help="race" className="racegame" foot={!r || roll ? <button type="button" className={'die' + (roll ? ' rolling' : ' pulse')} onClick={go} aria-label="Roll the dice" disabled={fin}><Die n={r || 1} /></button> : null}>
    {[0, 1].map(L => Array.from({ length: N }, (_, k) => <span key={L + '-' + k} className={'step l' + L + ((L ? riv : me) >= k + 1 ? ' done' : '')} style={at(k + 1, L)} />))}
    <div className="goal" style={tall ? { left: '50%', bottom: '86%' } : { left: '97%', bottom: '34%' }}><Pic p="full-moon" s={tall ? 13 : 12} /></div>
    <div className="runner" style={at(me, 0)}><LiveFriend id={sid} m={say.live ? 11 : fin ? 20 : 0} stage={stageFor(st, sid)} key="f" /></div><div className="runner astro" style={at(riv, 1)}><LiveAstro mood={fin ? 'cheer' : 'idle'} /></div>
  </Board>
}
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] }
const Die = ({ n }) => <svg viewBox="-60 -60 120 120"><rect x="-50" y="-44" width="100" height="100" rx="24" fill={RAMP.coral[2]} /><rect x="-50" y="-52" width="100" height="100" rx="24" fill={g('coral')} />{PIPS[n].map(([x, y], i) => <circle key={i} cx={x * 25} cy={y * 25 - 2} r="10.5" fill="#fff" />)}<Glint x={-24} y={-34} w={16} h={8} r={-20} /></svg>

/* 9. Load the train */
export function Train({ sid, items, onDone, onHome }) {
  const L = items.slice(0, 5), [i, setI] = useState(0), [round, setRound] = useState(0), [mv, setMv] = useState(false), wait = useLater(), st = useS(), fin = round === 1 && i >= L.length
  const say = useSay({ item: L[i], again: round, on: !mv && i < L.length, onTry: () => {
    sfx(round ? 'good' : 'chug'); if (i + 1 < L.length) wait(() => setI(i + 1), 460)
    else if (!round) { setMv(true); wait(() => sfx('toot'), 380); wait(() => { setRound(1); setI(0); setMv(false) }, 1500) } else { wait(() => { setI(i + 1); sfx('toot') }, 300); wait(() => sfx('win'), 900); wait(onDone, 2500) }
  } })
  const { tall } = useStage(), off = round ? i : Math.max(0, i - (tall ? 0 : 1))
  return <Board bg="road" onHome={onHome} n={L.length * 2} at={i + round * L.length} say={say} help={round ? 'memory' : 'train'} className="traingame">
    <div className={'rails' + (fin ? ' leave' : '')}><div className="line" style={{ '--off': off }}>
      <div className="loco"><svg viewBox="0 0 170 130"><rect x="18" y="18" width="26" height="38" rx="6" fill={l('plum')} /><rect x="11" y="10" width="40" height="13" rx="6" fill={l('sun')} /><rect x="8" y="50" width="96" height="50" rx="18" fill={g('coral')} /><rect x="90" y="8" width="72" height="92" rx="12" fill={g('coral')} /><rect x="102" y="20" width="48" height="42" rx="9" fill={RAMP.sky[0]} /><rect x="0" y="92" width="164" height="13" rx="6" fill={l('sun')} />{[30, 74, 130].map((x, k) => <g key={x} className="wh"><circle cx={x} cy="110" r={k === 2 ? 19 : 15} fill={g('plum')} /><circle cx={x} cy="110" r="6" fill={RAMP.sun[1]} /></g>)}</svg><div className="driver"><LiveFriend id={sid} m={say.live ? 11 : mv || fin ? 20 : 0} stage={1} /></div><span className="steam" /></div>
      {L.map((it, k) => <div key={k} className={'car' + (k === i ? ' now' : '')}><svg viewBox="0 0 130 78"><rect x="4" y="4" width="122" height="50" rx="12" fill={g(['teal', 'violet', 'sun', 'pink', 'grass'][k])} /><rect x="-4" y="46" width="138" height="11" rx="5" fill={l('plum')} />{[32, 98].map(x => <g key={x} className="wh"><circle cx={x} cy="62" r="14" fill={g('plum')} /><circle cx={x} cy="62" r="5" fill={RAMP.sun[1]} /></g>)}</svg>{round || k < i || (k === i && say.n > 0) ? <span className="load popin">{it.p[0] ? <Pic p={it.p[0]} s={7.6} /> : <b className="tag">{it.t}</b>}</span> : <span className="load ghost" />}</div>)}
    </div><div className="track" /></div>
  </Board>
}

/* 10. Silky's web */
export function Web({ items, onDone, onHome }) {
  const N = items.length, [i, setI] = useState(0), wait = useLater(), R = 8, seg = Math.max(N, 1)
  const say = useSay({ item: items[i], on: i < N, onTry: () => { sfx('twang'); wait(() => { setI(i + 1); if (i + 1 >= N) { sfx('spark'); wait(onDone, 1900) } }, 420) } })
  const pt = (a, r) => [Math.cos(a / R * Math.PI * 2 - Math.PI / 2) * r, Math.sin(a / R * Math.PI * 2 - Math.PI / 2) * r]
  const rings = [26, 46, 66, 86], strands = [...Array.from({ length: R }, (_, a) => [[0, 0], pt(a, 98)]), ...rings.flatMap(r => Array.from({ length: R }, (_, a) => [pt(a, r), pt(a + 1, r)]))], show = Math.round(strands.length * i / seg), tip = show ? strands[Math.min(show, strands.length) - 1][1] : [0, 0]
  return <Board bg="garden" fl={['night']} onHome={onHome} n={N} at={i} say={say} help="web">
    <svg className="webbox" viewBox="-120 -112 240 226"><circle r="108" fill="#fff" opacity=".07" />{strands.slice(0, show).map(([a, b], k) => <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className="strand" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />)}
      {rings.flatMap((r, q) => [1, 4, 6].map(a => { const k = R + q * R + a; return k < show ? <g key={k} transform={`translate(${pt(a, r).join(' ')})`} className="dew"><circle r="5" fill={RAMP[['sun', 'pink', 'sky'][a % 3]][1]} /><circle cx="-1.4" cy="-1.6" r="1.5" fill="#fff" /></g> : null }))}
      <g className="silky" style={{ transform: `translate(${tip[0]}px, ${tip[1]}px)` }}><g transform={`translate(0 24) scale(${i >= N ? .72 : .56})`}><g className={i >= N ? 'jump' : ''}>{CUSTOM.silky}</g></g></g></svg>
  </Board>
}

/* ── listening games: the ear comes before the mouth ── */
export function Which({ sid, onDone, onHome, n = 5 }) {
  const Q = useMemo(() => pairs(sid, n).map(([a, b]) => ({ o: shuffle([a, b]), a: Math.random() < .5 ? a : b })), []), [i, setI] = useState(0), [no, setNo] = useState([]), [ok, setOk] = useState(false), wait = useLater(), q = Q[Math.min(i, Q.length - 1)]
  const hear = () => Talk.play(q.a.a); useEffect(() => { const t = setTimeout(hear, i ? 420 : 900); return () => clearTimeout(t) }, [i])
  const tap = w => { if (ok || no.includes(w.i)) return; if (w.i === q.a.i) { setOk(true); sfx('good'); wait(() => { setOk(false); setNo([]); if (i + 1 >= Q.length) { sfx('spark'); onDone() } else setI(i + 1) }, 1100) } else { sfx('oops'); setNo([...no, w.i]); wait(hear, 700) } }
  return <Board bg="hill" className="whichgame" onHome={onHome} n={Q.length} at={i + (ok ? 1 : 0)} help="which" foot={<Round c="sun" s={13} icon={LuVolume2} k={.56} label="Listen again" snd={null} className="pulse" onClick={hear} />}>
    <div className="duo" key={i}>{q.o.map(w => <button type="button" key={w.i} className={'bigcard popin' + (no.includes(w.i) ? ' no' : '') + (ok && w.i === q.a.i ? ' yes' : '')} aria-label={w.t} onClick={() => tap(w)}><Pic p={w.p} s={15} />{ok && w.i === q.a.i ? <Burst go={i + 1} /> : null}<b>{ok ? w.t : ' '}</b></button>)}</div>
  </Board>
}
/* Did Astro say it right, or was it silly? */
export function Silly({ sid, onDone, onHome, n = 6 }) {
  const Q = useMemo(() => { const L = shuffle(WRONG[sid] || WRONG.s).slice(0, n); let run = 0; return L.map(([w, a]) => { let s = Math.random() < .5; if (run > 1) s = false; if (run < -1) s = true; run = s ? Math.max(1, run + 1) : Math.min(-1, run - 1); return { w: word(w), bad: a, silly: s } }) }, []), [i, setI] = useState(0), [st, setSt] = useState(0), wait = useLater(), q = Q[Math.min(i, Q.length - 1)]
  const hear = () => Talk.play(q.silly ? q.bad : q.w.a); useEffect(() => { const t = setTimeout(hear, i ? 420 : 900); return () => clearTimeout(t) }, [i])
  const tap = s => { if (st === 1) return; if (s === q.silly) { setSt(1); sfx(q.silly ? 'boing' : 'good'); wait(() => { if (q.silly) Talk.play(q.w.a) }, 620); wait(() => { setSt(0); if (i + 1 >= Q.length) { sfx('spark'); onDone() } else setI(i + 1) }, q.silly ? 2200 : 1200) } else { sfx('oops'); setSt(-1); wait(() => { setSt(0); hear() }, 800) } }
  return <Board bg="stage" onHome={onHome} n={Q.length} at={i + (st === 1 ? 1 : 0)} help="silly" className="sillygame" foot={<><button type="button" className={'face' + (st === 1 && !q.silly ? ' yes' : '')} aria-label="That was right" onClick={() => tap(false)}><Pic p="thumbs-up" s={9.4} /></button><Round c="sun" s={9} icon={LuVolume2} k={.56} label="Listen again" snd={null} onClick={hear} /><button type="button" className={'face silly' + (st === 1 && q.silly ? ' yes' : '')} aria-label="That was silly" onClick={() => tap(true)}><Pic p="zany-face" s={9.4} /></button></>}>
    <div className="onstage"><div className="who"><LiveAstro mood={st === 1 ? 'cheer' : 'idle'} /></div><div className="bigcard popin" key={i}><Pic p={q.w.p} s={14} /><b>{st === 1 ? q.w.t : ' '}</b>{st === 1 ? <Burst go={i + 1} /> : null}</div></div>
  </Board>
}
/* Is the friend's sound in this word? */
export function Sort({ sid, onDone, onHome, n = 6 }) {
  const Q = useMemo(() => { const yes = shuffle(['s', 'e', 'm'].flatMap(p => wordsFor(sid, p))), no = shuffle(Array.from({ length: 560 }, (_, k) => k)).map(word).filter(w => !w.pl[sid] && (sid.length < 3 || !Object.keys(w.pl).some(k => k === sid))); return shuffle(Array.from({ length: n }, (_, k) => k % 2 ? { w: yes[k % yes.length], y: true } : { w: no[k], y: false })) }, []), [i, setI] = useState(0), [st, setSt] = useState(0), wait = useLater(), q = Q[Math.min(i, Q.length - 1)], S = useS()
  const hear = () => Talk.play(q.w.a); useEffect(() => { const t = setTimeout(hear, i ? 420 : 900); return () => clearTimeout(t) }, [i])
  const tap = y => { if (st) return; if (y === q.y) { setSt(y ? 1 : 2); sfx(y ? 'chomp' : 'whoosh'); wait(() => { setSt(0); if (i + 1 >= Q.length) { sfx('spark'); onDone() } else setI(i + 1) }, 1150) } else { sfx('oops'); setSt(-1); wait(() => { setSt(0); hear() }, 750) } }
  return <Board bg="garden" onHome={onHome} n={Q.length} at={i + (st > 0 ? 1 : 0)} help="sort" className="sortgame" foot={<><button type="button" className="face silly" aria-label="No, the sound is not in it" onClick={() => tap(false)}><Pic p="cross-mark" s={9} /></button><Round c="sun" s={9} icon={LuVolume2} k={.56} label="Listen again" snd={null} onClick={hear} /><button type="button" className="face" aria-label="Yes, the sound is in it" onClick={() => tap(true)}><Pic p="check-mark-button" s={9} /></button></>}>
    <div className="onstage"><div className="who"><TalkingFriend id={sid} m={st === 1 ? 21 : st === -1 ? 22 : 0} /></div><div className={'bigcard popin' + (st === 1 ? ' eaten' : st === 2 ? ' away' : '')} key={i}><Pic p={q.w.p} s={14} /><b>{q.w.t}</b></div></div>
  </Board>
}
