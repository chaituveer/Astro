import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LuArrowRight, LuArrowLeft, LuPlay, LuVolume2, LuMic, LuHand, LuDices, LuRotateCcw, LuBookOpen } from 'react-icons/lu'
import { useBox, useStage, Round, Pill, Pic, Top, Ear, useSay, SayCard, Burst, Rainfall, AstroButton, useLater, Dots, TalkingFriend, useSess } from './ui.jsx'
import { Scene } from './scene.jsx'
import { Board, Place, Help } from './games.jsx'
import { LiveAstro } from './astro.jsx'
import { LiveFriend } from './friends.jsx'
import { Talk, sfx, playBack, wake, loadPack } from './audio.js'
import { useFrames, useMic, useListen, mic } from './mic.js'
import { FR, tx, ui, word, wordItem, items, shuffle, pick, REELS, LETTERS, TURTLE, VOLCANO, JOKES, RIDDLES, TALK, STORIES, WORDS } from './data.js'
import { useS, set, friend, stageOf } from './store.js'
import { RAMP, g, l, INK } from './paint.jsx'
import { tagOf, Shelf } from './stories.jsx'

/* ── The silly machine: three reels, one silly sentence, all full of the friend's sound ── */
export function Machine({ sid, onDone, onHome, n = 5 }) {
  const R = REELS[sid] || REELS.s, [at, setAt] = useState(() => [0, 0, 0].map((_, k) => Math.floor(Math.random() * R[k].length))), [spin, setSpin] = useState([0, 0, 0]), [t, setT] = useState(0), [done, setDone] = useState(false), wait = useLater(), busy = spin.some(Boolean)
  const parts = [R[0][at[0]], R[1][at[1]], R[2][at[2]]], item = t ? { kind: 'reel', key: 'q' + sid + at.join(''), t: tx(parts[0][0]) + ' ' + tx(parts[1][0]) + ' ' + tx(parts[2][0]) + '.', p: [parts[0][2], parts[2][2]], a: parts.map(p => p[1]) } : null
  const say = useSay({ item, again: t, on: !busy && !done && t > 0, onTry: () => { setDone(true); sfx('boing'); wait(() => { if (t >= n) { sfx('win'); wait(onDone, 1500) } }, 900) } })
  const pull = () => { if (busy) return; Talk.stop(); sfx('door'); setDone(false); setSpin([1, 1, 1]); const iv = setInterval(() => { sfx('tick'); setAt(a => a.map((x, k) => (x + 1 + Math.floor(Math.random() * 3)) % R[k].length)) }, 90);[620, 1050, 1480].forEach((ms, k) => wait(() => { setSpin(s => s.map((v, q) => q <= k ? 0 : v)); sfx('pop'); if (k === 2) { clearInterval(iv); setT(x => x + 1) } }, ms)); wait(() => clearInterval(iv), 1600) }
  const cs = ['pink', 'sun', 'sky']
  return <Board bg="stage" onHome={onHome} n={n} at={Math.min(n, t - (done ? 0 : 1) < 0 ? 0 : t - (done ? 0 : 1))} help="machine" className="machinegame" foot={!item || busy ? <Round c="coral" s={13} icon={LuDices} k={.56} label="Spin the machine" className="pulse" snd={null} onClick={pull} /> : <>
    <SayCard say={say} pic={false} /><div className="earpair"><Ear say={say} />{done && t < n ? <Round c="coral" s={9} icon={LuDices} k={.56} label="Spin again" className="pulse popin" snd={null} onClick={pull} /> : null}</div></>}>
    <div className={'machine' + (done ? ' party' : '')}><div className="lights">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ background: RAMP[['sun', 'coral', 'teal'][i % 3]][1], animationDelay: i * .13 + 's' }} />)}</div>
      <div className="reels">{[0, 1, 2].map(k => <button type="button" key={k} className={'reel' + (spin[k] ? ' spin' : '')} style={{ '--a': RAMP[cs[k]][0], '--b': RAMP[cs[k]][1] }} aria-label={tx(parts[k][0])} onClick={() => { if (!busy && t) Talk.play(parts[k][1]) }}>{k === 1 ? <span className="verb"><Pic p={['sparkles', 'dashing-away', 'collision'][at[1] % 3]} s={7} /></span> : <Pic p={parts[k][2]} s={11} />}<b>{tx(parts[k][0])}</b></button>)}</div></div>
    <Burst go={done ? t : 0} n={20} />
  </Board>
}

/* ── Echo Cave: say anything and hear it come back ── */
const VOICES = [['me', 'child', 'My voice'], ['cave', 'mountain', 'Echo'], ['giant', 'gorilla', 'Giant'], ['mouse', 'mouse', 'Mouse'], ['robot', 'robot', 'Robot'], ['back', 'crab', 'Backwards']]
export function Echo({ sid, onHome }) {
  const [take, setTake] = useState(null), [fx, setFx] = useState('cave'), [busy, setBusy] = useState(false), [i, setI] = useState(0), L = useMemo(() => shuffle([...items(sid, 4, 9), ...items(sid, 5, 5)]), [sid]), sess = useSess(), m = useMic(), wait = useLater(), it = L[i % L.length]
  const back = async (t, f) => { if (!t) return; setBusy(true); await playBack(t.pcm, t.rate, f); setBusy(false) }
  const say = useSay({ item: it, again: i + (take ? 99 : 0) + (take ? take.id : 0), on: !busy, onTry: () => { } })
  useEffect(() => { if (say.mine && say.mine !== (take && take.src)) { const t = { ...say.mine, src: say.mine, id: (take ? take.id : 0) + 1 }; setTake(t); wait(() => back(t, fx), 260) } }, [say.mine])
  return <Board bg="cave" onHome={onHome} help="echo" className="echogame" say={say} foot={<><SayCard say={say} small /><div className="earpair"><Ear say={say} /><Round c="white" s={6.4} icon={LuArrowRight} label="Something else to say" onClick={() => { setTake(null); setI(i + 1) }} /></div></>}>
    <div className={'cavefriend' + (busy ? ' talk' : '')}><TalkingFriend id={sid} m={busy ? 10 : say.live ? 11 : 0} /></div>
    <div className="voices">{VOICES.map(([f, p, n]) => <button type="button" key={f} className={'voice' + (fx === f ? ' on' : '')} aria-label={n} onClick={() => { setFx(f); sfx('tap'); wait(() => back(take, f), 180) }}><Pic p={p} s={5.2} /><b>{n}</b></button>)}</div>
    {m !== 'on' ? <p className="note">Echo Cave needs the microphone.</p> : null}
  </Board>
}

/* ── Turtle Lagoon: the turtle only walks slowly, and only while you talk ── */
const syl = w => Math.max(1, (w.toLowerCase().replace(/[^a-z]/g, '').replace(/e$/, '').match(/[aeiouy]+/g) || []).length)
/* one short sentence from each page of a story, with the place of its words in the recording of that page */
const cutLines = s => s.pg.map(p => { const W = tx(p.t).split(' '); let a = 0; const L = []; W.forEach((w, i) => { if (/[.!?…][”"’]?$/.test(w)) { const n = i - a + 1; if (n >= 3 && n <= 10) L.push({ t: W.slice(a, i + 1).join(' ').replace(/[“”"]/g, ''), w: [a, i], clip: p.a, sc: p.sc }); a = i + 1 } }); const far = x => Math.abs(6 - (x.w[1] - x.w[0])) + (/^[a-z]/.test(x.t) ? 9 : /^(And|But|Pieces)\b/.test(x.t) ? 2.5 : 0); return L.sort((x, y) => far(x) - far(y))[0] }).filter(Boolean)
export function Turtle({ sid, onHome, onDone }) {
  const [mode, setMode] = useState(null), [book, setBook] = useState(null), { tall } = useStage()
  if (mode === 3 && !book) return <Shelf sid={sid} onHome={() => setMode(null)} onOpen={id => setBook(STORIES.find(x => x.id === id))} />
  if (mode == null) return <div className="screen picker"><Place bg="beach" /><Top onHome={onHome} /><AstroButton say="turtle" s={12} side="right" /><div className="picks">{[['Short', 1], ['Medium', 2], ['Long', 3]].map(([n, k], i) => <button type="button" key={n} className="bigcard" onClick={() => { sfx('tap'); setMode(i) }}><span className="turts">{Array.from({ length: k }, (_, q) => <Pic key={q} p="turtle" s={k === 1 ? 9 : 7 - k * .9} />)}</span><b>{n}</b></button>)}<button type="button" className="bigcard" onClick={() => { sfx('tap'); setMode(3) }}><Pic p="open-book" s={11} /><b>Stories</b></button></div></div>
  const L = mode === 3 ? cutLines(book) : null
  return <TurtleWalk key={mode + (book ? book.id : '')} list={L || shuffle(TURTLE[mode]).slice(0, 6).map(x => ({ t: tx(x.t), a: x.a, p: x.p }))} onHome={() => { if (book) setBook(null); else setMode(null) }} onDone={onDone} />
}
function TurtleWalk({ list, onHome, onDone }) {
  const [i, setI] = useState(0), it = list[i], words = it.t.split(' '), W = useMemo(() => words.map(w => syl(w) + (/[,.!?]$/.test(w) ? .5 : 0) + .35), [it.t]), sum = W.reduce((a, b) => a + b, 0), [pos, setPos] = useState(0), [hold, setHold] = useState(false), [done, setDone] = useState(false), m = useMic(), wait = useLater(), R = useRef({ p: 0, v: 0, sil: 0 }), sess = useSess(), [box, b] = useBox(), dur = sum * .42, H = useRef(false); H.current = hold
  const step = (dt, voiced) => { const r = R.current; if (done) return; r.v = voiced ? Math.min(1, r.v + dt * 6) : Math.max(0, r.v - dt * 3.2); if (r.v > .15) { r.p = Math.min(1, r.p + dt / dur * r.v); setPos(r.p); if (r.p >= 1) { setDone(true); sfx('spark'); sess && sess.tried({ key: 'tu' + i }); wait(() => { if (i + 1 >= list.length) { sfx('win'); wait(onDone || onHome, 1500) } else { R.current = { p: 0, v: 0, sil: 0 }; setPos(0); setDone(false); setI(i + 1) } }, 1500) } } }
  useFrames(m === 'on', (M, dt) => { if (!Talk.busy) step(dt, H.current && M.level > .1) })
  useEffect(() => { if (m === 'on' || !hold) return; let t = performance.now(); const iv = setInterval(() => { const n = performance.now(); step((n - t) / 1000, true); t = n }, 40); return () => clearInterval(iv) }, [hold, m, i, done])
  let acc = 0; const at = words.map((w, k) => { const a = acc / sum; acc += W[k]; return [a, acc / sum] }), cur = at.findIndex(([a, z]) => pos >= a && pos < z)
  const hear = () => it.clip ? Talk.play(it.clip, { words: it.w, rate: .86 }) : it.a ? Talk.play(it.a) : null
  return <div className={'screen turtle' + (hold ? ' holding' : '')}><Place bg="beach" /><Top onHome={onHome} n={list.length} at={i + (done ? 1 : 0)} />
    {it.sc ? <div className="turtleart" ref={box}>{b ? <Scene sc={it.sc} W={b.w} H={b.h} /> : null}</div> : it.p && it.p.length ? <div className="turtlepics">{it.p.map(p => <Pic key={p} p={p} s={13} className="popin" />)}</div> : <span className="grow" />}
    <div className="path"><p className="slowwords">{words.map((w, k) => <span key={k} className={'w' + (k === cur || done ? ' hit' : pos >= at[k][1] ? ' past' : '')} style={{ flexGrow: 0 }}>{w}</span>)}</p>
      <div className="sandtrack"><i style={{ width: pos * 100 + '%' }} /><button type="button" className={'walker' + (hold ? ' on' : ' pulse')} aria-label="Hold the turtle and talk slowly" style={{ left: 14 + pos * 76 + '%' }} onPointerDown={e => { wake(); setHold(true); try { e.currentTarget.setPointerCapture(e.pointerId) } catch (x) { } }} onPointerUp={() => setHold(false)} onPointerCancel={() => setHold(false)} onContextMenu={e => e.preventDefault()}><Pic p="turtle" s={13} style={{ transform: '' }} /></button><Pic p="lotus" s={6} className="finish" /></div></div>
    <footer className="foot center">{it.a || it.clip ? <Round c="sun" s={9} icon={LuVolume2} k={.56} label="Hear it slowly" snd={null} onClick={hear} /> : null}<p className="holdhint">{m === 'on' ? 'Hold the turtle, and talk slowly.' : 'Hold the turtle while you talk slowly.'}</p></footer><Burst go={done ? i + 1 : 0} n={18} /></div>
}

/* ── Volume Volcano: the right size voice for each place ── */
const SIZE = { none: ['zipper-mouth-face', 'No voice'], soft: ['mouse', 'Soft voice'], talk: ['smiling-face-with-smiling-eyes', 'Talking voice'], big: ['lion', 'Big voice'] }
export function Volcano({ onHome, onDone, n = 8 }) {
  const st = useS(), m = useMic(), Q = useMemo(() => { const L = VOLCANO.filter(v => st.big || v.z !== 'big'), by = z => shuffle(L.filter(v => v.z === z)); const a = by('soft'), t = by('talk'), b = by('big'), q = by('none'); return [t[0], a[0], b[0] || t[2], q[0], a[1], t[1], b[1] || a[3], a[2]].filter(Boolean).slice(0, n) }, []), [base, setBase] = useState(null), [i, setI] = useState(0), [fb, setFb] = useState(null), [ok, setOk] = useState(false), wait = useLater(), q = Q[i], [box, b] = useBox(), lava = useRef(null), sess = useSess(), quiet = useRef(0), [ring, setRing] = useState(0)
  const zone = d => d < -7 ? 'soft' : d < 7 ? 'talk' : 'big'
  const next = () => { setOk(true); sfx('spark'); setFb('justright'); wait(() => { setOk(false); setFb(null); quiet.current = 0; setRing(0); if (i + 1 >= Q.length) { sfx('win'); wait(onDone || onHome, 1400) } else setI(i + 1) }, 1700) }
  const judge = info => {
    if (ok) return; if (!info) { sess && sess.tried({ key: 'vol' }); return next() }
    if (base == null) { setBase(info.peak); sfx('rumble'); return }
    sess && sess.tried({ key: 'vol' }); const d = info.peak - base, z = zone(d), whisper = info.voiced < 4 && q.z !== 'none'
    if (z === q.z && !whisper) next(); else { sfx('oops'); setFb(whisper || (q.z === 'big') || (q.z === 'talk' && z === 'soft') ? 'louder' : 'softly') }
  }
  useListen(m === 'on' && !ok && (base == null || q.z !== 'none'), { gap: 620, min: 420, onSay: judge })
  useFrames(m === 'on', (M, dt) => { const d = base == null ? 0 : M.db - base; if (lava.current) lava.current.style.setProperty('--lava', (M.level > .05 ? Math.max(.06, Math.min(1, (d + 22) / 40)) : .04).toFixed(3)); if (base != null && q.z === 'none' && !ok) { if (M.up > 12) quiet.current = 0; else quiet.current += dt; setRing(Math.min(1, quiet.current / 4)); if (quiet.current >= 4) next() } })
  const calib = base == null && m === 'on', Z = SIZE[q.z]
  return <div className="screen volcano">{<div className="volscene" ref={box}>{b ? <Scene sc={calib ? { bg: 'hill', it: [['volcano', 50, 10, 2.4]] } : q.sc} W={b.w} H={b.h} /> : null}</div>}<Top onHome={onHome} n={Q.length} at={i + (ok ? 1 : 0)} />
    <div className="lava" ref={lava} aria-hidden="true"><i /><span className={'zn z-big' + (q.z === 'big' && !calib ? ' want' : '')}><Pic p="lion" s={4.6} /></span><span className={'zn z-talk' + (q.z === 'talk' || calib ? ' want' : '')}><Pic p="smiling-face-with-smiling-eyes" s={4.6} /></span><span className={'zn z-soft' + (q.z === 'soft' && !calib ? ' want' : '')}><Pic p="mouse" s={4.6} /></span></div>
    <section className="saycard volcard"><button type="button" className="sizeface" aria-label={calib ? 'Talking voice' : Z[1]} onClick={() => calib ? Talk.play(ui('volcano').a) : Talk.play(q.pa)}><Pic p={calib ? 'smiling-face-with-smiling-eyes' : Z[0]} s={9} />{q.z === 'none' && !calib ? <svg viewBox="0 0 100 100" className="hush"><circle cx="50" cy="50" r="46" pathLength="1" strokeDasharray={`${ring} 1`} /></svg> : null}</button>
      <div><p className="where">{calib ? 'First, say this in your talking voice:' : 'You are ' + q.pl + '.'}</p><p className="saytext">{calib ? 'Hello, volcano!' : q.t ? tx(q.t) : 'Shh! Not a sound.'}</p></div>
      {q.a && !calib ? <Round c="sun" s={6.4} icon={LuVolume2} k={.56} label="Hear it" className="hearbtn" snd={null} onClick={() => Talk.play(q.a)} /> : null}{fb ? <p className={'fb popin ' + fb}>{ui(fb).t}</p> : null}</section>
    <footer className="foot center">{m === 'on' ? <Ear say={{ listening: !ok, on: true }} s={9.4} /> : <Round c="coral" s={11} icon={LuHand} k={.54} label="I said it" className="pulse" onClick={() => judge(null)} />}</footer><Burst go={ok ? i + 1 : 0} n={20} /></div>
}

/* ── Riddles: listen, work it out, then say it ── */
export function Riddles({ onHome, onDone, n = 5 }) {
  const Q = useMemo(() => shuffle(RIDDLES).slice(0, n).map(r => ({ ...r, w: r.o.map(word), s: shuffle(r.o) })), []), [i, setI] = useState(0), [no, setNo] = useState([]), [ok, setOk] = useState(false), [open, setOpen] = useState(false), wait = useLater(), q = Q[i], hear = () => Talk.play(q.a)
  useEffect(() => { const t = setTimeout(hear, 600); return () => clearTimeout(t) }, [i])
  const say = useSay({ item: ok ? wordItem(q.w[0]) : null, again: i, on: ok && !open, onTry: () => { setOpen(true); sfx('spark'); wait(() => { setOpen(false); setOk(false); setNo([]); if (i + 1 >= Q.length) { sfx('win'); wait(onDone || onHome, 1100) } else setI(i + 1) }, 1700) } })
  return <Board bg="room" fl={['night']} onHome={onHome} n={Q.length} at={i + (open ? 1 : 0)} say={say} className="riddles" foot={ok ? null : <div className="trio">{q.s.map(o => { const w = word(o); return <button type="button" key={o} className={'bigcard popin' + (no.includes(o) ? ' no' : '')} aria-label={w.t} onClick={() => { if (o === q.o[0]) { sfx('good'); setOk(true) } else { sfx('oops'); setNo([...no, o]) } }}><Pic p={w.p} s={8} /></button> })}</div>}>
    <div className="riddlebox"><button type="button" className="ask" onClick={hear}><span className="astro"><LiveAstro mood={ok ? 'happy' : 'think'} talk={undefined} /></span><span className="speech big"><span>{tx(q.t)} What am I?</span><LuVolume2 className="spk" size="calc(var(--u) * 2.6)" strokeWidth={3} /></span></button><div className={'gift' + (open ? ' open' : '')}>{open ? <><Pic p={q.w[0].p} s={16} className="popin big" /><Burst go={i + 1} n={20} /></> : <Pic p="wrapped-gift" s={13} className={ok ? 'shake' : 'bob'} />}</div></div>
  </Board>
}

/* ── Knock, knock! Taking turns, with a laugh at the end ── */
export function Knock({ onHome, onDone, n = 4 }) {
  const Q = useMemo(() => shuffle(JOKES).slice(0, n), []), [i, setI] = useState(0), [s, setS] = useState(0), wait = useLater(), j = Q[i], [ln, setLn] = useState('')
  /* 0 knock, 1 child: who's there, 2 name, 3 child: name who, 4 punch line */
  useEffect(() => { let on = true; const go = async () => { if (s === 0) { sfx('knock'); await new Promise(r => setTimeout(r, 700)); if (!on) return; setLn('Knock, knock!'); await Talk.play(ui('knock').a); on && setS(1) } else if (s === 2) { setLn(j.a[0] + '.'); await Talk.play(j.a[1]); on && setS(3) } else if (s === 4) { sfx('door'); setLn(j.b[0]); await Talk.play(j.b[1]); if (!on) return; sfx('boing'); setS(5) } }; const t = setTimeout(go, s === 0 ? 500 : 250); return () => { on = false; clearTimeout(t) } }, [s, i])
  const line = s === 1 ? "Who's there?" : s === 3 ? j.a[0] + ' who?' : null
  const say = useSay({ item: line ? { kind: 'phrase', key: 'jk' + s, t: line, p: [], a: [] } : null, again: i * 10 + s, on: !!line, onTry: () => { sfx('good'); wait(() => setS(s + 1), 350) } })
  return <Board bg="town" fl={['night']} onHome={onHome} n={Q.length} at={i + (s === 5 ? 1 : 0)} className="knock" foot={line ? <><section className="saycard s"><p className="saytext">{line}</p></section><Ear say={say} /></> : s === 5 ? <Round c="sun" s={11} icon={LuArrowRight} label="Another one" className="pulse" onClick={() => { if (i + 1 >= Q.length) { sfx('win'); (onDone || onHome)() } else { setI(i + 1); setS(0) } }} /> : null}>
    <div className={'doorway' + (s >= 4 ? ' open' : '')}><div className="behind"><Pic p={j.p} s={13} className={s >= 4 ? 'hopy' : ''} /></div><div className="leafdoor"><svg viewBox="0 0 120 190" preserveAspectRatio="none"><rect width="120" height="190" rx="12" fill={l('teal')} /><rect x="16" y="16" width="88" height="66" rx="8" fill={RAMP.teal[2]} opacity=".5" /><rect x="16" y="98" width="88" height="76" rx="8" fill={RAMP.teal[2]} opacity=".5" /><circle cx="100" cy="102" r="7" fill={RAMP.sun[1]} /></svg></div></div>
    <div className="doorastro"><LiveAstro mood={s >= 4 ? 'cheer' : 'point'} /></div>{ln ? <p className="speech joke popin" key={i + '-' + s + ln}>{ln}</p> : null}
  </Board>
}

/* ── Picture talk: find it, then say it in a whole sentence ── */
export function PictureTalk({ onHome, onDone }) {
  const [t, setT] = useState(() => Math.floor(Math.random() * TALK.length)), S = TALK[t], [i, setI] = useState(0), [hot, setHot] = useState(null), [no, setNo] = useState(0), wait = useLater(), q = S.q[i], [box, b] = useBox(), hear = () => Talk.play(q.qa), { tall } = useStage()
  useEffect(() => { const k = setTimeout(hear, 700); return () => clearTimeout(k) }, [i, t])
  const say = useSay({ item: hot ? { kind: 'sent', key: 'pt' + t + i, t: q.t, p: [], a: [q.a] } : null, on: !!hot, onTry: () => { sfx('spark'); wait(() => { setHot(null); setNo(0); if (i + 1 >= S.q.length) { sfx('win'); wait(onDone || onHome, 900) } else setI(i + 1) }, 1100) } })
  return <div className="screen talk"><div className="talkscene" ref={box}>{b ? <Scene sc={S.sc} W={b.w} H={b.h} hot={hot || (no > 1 ? q.p : null)} onTap={a => { if (hot) return; if (a === q.p) { sfx('good'); setHot(a) } else { sfx('oops'); setNo(no + 1) } }} /> : null}</div><Top onHome={onHome} n={S.q.length} at={i} />
    <footer className="foot">{hot ? <><SayCard say={say} small /><Ear say={say} s={9.6} /></> : <button type="button" className="ask" onClick={hear}><span className="astro"><LiveAstro mood="point" /></span><span className="speech big"><span>{q.q}</span><LuVolume2 className="spk" size="calc(var(--u) * 2.6)" strokeWidth={3} /></span></button>}</footer></div>
}

/* ── Letters: hear the sound, say the words, say the sentences ── */
const GROUPS = [['letters', 'a b c'], ['two', 'sh ch th'], ['teams', 'ai ee oo']]
export function Letters({ onHome }) {
  const [gp, setGp] = useState('letters'), [cur, setCur] = useState(null), L = LETTERS.filter(x => x.grp === gp), { tall } = useStage()
  useEffect(() => { loadPack('letters').catch(() => { }) }, [])
  if (cur != null) return <LetterPage key={cur} k={cur} onHome={() => setCur(null)} onNext={() => { const a = LETTERS.findIndex(x => x.id === cur); setCur(LETTERS[(a + 1) % LETTERS.length].id) }} />
  return <div className="screen lettersgrid"><Place bg="school" dim={.25} /><Top onHome={onHome} right={<div className="tabs" role="tablist">{GROUPS.map(([k, n]) => <button type="button" role="tab" aria-selected={gp === k} key={k} className={gp === k ? 'on' : ''} onClick={() => { sfx('tap'); setGp(k) }}>{n}</button>)}</div>} />
    <div className={'lgrid ' + gp} style={{ '--n': L.length }}>{L.map((x, k) => { const c = ['coral', 'sun', 'teal', 'sky', 'violet', 'pink', 'grass', 'orange'][k % 8]; return <button type="button" key={x.id} className="ltile" style={{ '--a': RAMP[c][0], '--b': RAMP[c][1], '--c': RAMP[c][2] }} aria-label={x.g} onClick={() => { wake(); sfx('tap'); setCur(x.id) }}>{x.g}</button> })}</div></div>
}
function LetterPage({ k, onHome, onNext }) {
  const x = LETTERS.find(q => q.id === k), list = useMemo(() => [{ kind: 'sound', key: 'L' + k, t: x.g, p: [], a: [x.snd] }, ...x.w.map(w => Array.isArray(w) ? { kind: 'word', key: 'l' + w[0], t: w[0], p: [w[2]], a: [w[1]] } : wordItem(word(w))), ...x.s.map((s, i) => ({ kind: 'sent', key: 'ls' + k + i, t: tx(s.t), p: s.p, a: [s.a] }))], [k]), [i, setI] = useState(0), wait = useLater(), [got, setGot] = useState(false), it = list[i]
  const say = useSay({ item: it, again: i, on: !got, onTry: () => { sfx('good'); setGot(true) } }), go = d => { Talk.stop(); setGot(false); sfx('flip'); const q = i + d; if (q >= list.length) { sfx('spark'); onNext() } else setI(Math.max(0, q)) }
  return <Board bg="school" onHome={onHome} n={list.length} at={i} say={say} className="letterpage" foot={<><SayCard say={say} /><div className="earpair"><Round c="white" s={6.4} icon={LuArrowLeft} label="Back" dis={!i} snd={null} onClick={() => go(-1)} /><Ear say={say} s={9.6} /><Round c="sun" s={7.6} icon={LuArrowRight} label="Next" className={got ? 'pulse' : ''} snd={null} onClick={() => go(1)} /></div></>}>
    <button type="button" className={'bigletter' + (i ? ' tucked' : '')} aria-label={'Hear the sound of ' + x.g} onClick={() => { wake(); Talk.play(x.snd) }}><b>{x.g}</b><LuVolume2 size="calc(var(--u) * 3)" strokeWidth={3} /></button><Burst go={got ? i + 1 : 0} />
  </Board>
}
