import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { LuArrowRight, LuArrowLeft, LuPlay, LuPause, LuVolume2, LuStar, LuTurtle, LuX, LuCheck } from 'react-icons/lu'
import { useBox, useStage, Round, Pill, Pic, Top, Ear, useSay, Burst, Rainfall, AstroButton, useLater, Dots, TalkingFriend, useSess } from './ui.jsx'
import { Scene, isCast } from './scene.jsx'
import { Place } from './games.jsx'
import { LiveAstro } from './astro.jsx'
import { LiveFriend } from './friends.jsx'
import { Talk, sfx, loadPack, wake } from './audio.js'
import { STORIES, FR, LETTERS, tx, ui, shuffle } from './data.js'
import { useS, set, get, friend, stageOf } from './store.js'
import { RAMP } from './paint.jsx'
/* ── the shelf ── */
const SHOW = k => k.replace('_e', '-e')
export const tagOf = s => s.kind === 'say' ? FR[s.key].g.split(' ')[0] : SHOW(s.key)
export function Shelf({ onHome, onOpen, sid }) {
  const { tall, W, H, u } = useStage(), st = useS(), [tab, setTab] = useState(() => { try { return sessionStorage.getItem('shelf') || 'say' } catch (e) { return 'say' } }), per = tall ? 6 : 6
  const list = useMemo(() => { const L = STORIES.filter(s => s.kind === tab); if (tab === 'say' && sid) L.sort((a, b) => (b.key === sid) - (a.key === sid)); return L }, [tab, sid]), pages = Math.ceil(list.length / per), [pg, setPg] = useState(0), show = list.slice(pg * per, pg * per + per)
  const go = t => { setTab(t); setPg(0); try { sessionStorage.setItem('shelf', t) } catch (e) { } }
  return <div className="screen shelfs"><Place bg="room" />
    <Top onHome={onHome} label="Go home" right={<div className="tabs" role="tablist"><button type="button" role="tab" aria-selected={tab === 'say'} className={tab === 'say' ? 'on' : ''} onClick={() => { sfx('tap'); go('say') }}>Sounds</button><button type="button" role="tab" aria-selected={tab === 'phon'} className={tab === 'phon' ? 'on' : ''} onClick={() => { sfx('tap'); go('phon') }}>Letters</button></div>} />
    <div className="books">{show.map(s => <Cover key={s.id} s={s} read={st.read[s.id]} mine={s.kind === 'say' && s.key === sid} onOpen={() => { wake(); sfx('flip'); onOpen(s.id) }} />)}</div>
    <footer className="pager"><Round c="sun" s={7} icon={LuArrowLeft} label="Back" dis={pg === 0} onClick={() => setPg(pg - 1)} snd="flip" /><Dots n={pages} at={pg} /><Round c="sun" s={7} icon={LuArrowRight} label="More stories" dis={pg >= pages - 1} onClick={() => setPg(pg + 1)} snd="flip" /></footer>
  </div>
}
function Cover({ s, onOpen, read, mine }) {
  const [r, b] = useBox(), c = ['coral', 'teal', 'violet', 'sun', 'sky', 'pink', 'grass', 'orange'][s.id.split('').reduce((a, x) => a + x.charCodeAt(0), 0) % 8]
  return <button type="button" className={'book' + (mine ? ' mine' : '')} onClick={onOpen} aria-label={s.t} style={{ '--a': RAMP[c][0], '--b': RAMP[c][1], '--c': RAMP[c][2] }}><span className="art" ref={r}>{b ? <Scene sc={s.pg[0].sc} W={b.w} H={b.h} /> : null}</span><span className="ttl">{s.t}</span><span className="tagr">{tagOf(s)}</span>{read ? <span className="readmark"><LuStar size="calc(var(--u) * 2.2)" fill={RAMP.sun[1]} /></span> : null}</button>
}
/* ── one story ── picture, words that light up, the child's own line, then three questions */
export function Reader({ id, onClose, onDone, slow: slow0 = false, from = -1 }) {
  const s = STORIES.find(x => x.id === id), N = s.pg.length, st = useS(), { tall, W, H } = useStage(), txt = useRef(null), nav = useRef(null), [i, setI] = useState(from), [wd, setWd] = useState(-1), [play, setPlay] = useState(false), [turn, setTurn] = useState(false), [cheer, setCheer] = useState(0), [slow, setSlow] = useState(slow0), [box, b] = useBox(), wait = useLater(), p = s.pg[Math.min(N - 1, Math.max(0, i))]
  useEffect(() => { loadPack('st-' + s.id).catch(() => { }); return () => Talk.stop() }, [])
  const read = useCallback(async k => { const P = s.pg[k]; setTurn(false); setPlay(true); setWd(-1); const ok = await Talk.play(P.a, { rate: 1, onWord: w => setWd(w) }); setPlay(false); setWd(-1); if (ok && P.r) setTurn(true); return ok }, [s])
  /* a long page on a small screen gets slightly smaller words, so that every line can be seen */
  useLayoutEffect(() => { const e = txt.current; if (!e) return; const full = e.parentElement.clientHeight - nav.current.offsetHeight, room = tall ? full * .68 : full; e.style.fontSize = ''; const f = parseFloat(getComputedStyle(e).fontSize); let z = 1; while (z > .64 && e.offsetHeight > room) { z -= .04; e.style.fontSize = f * z + 'px' } }, [i, W, H])
  const open = k => { Talk.stop(); sfx('flip'); setTurn(false); setI(k); if (k >= 0 && k < N) wait(() => read(k), 350) }
  const line = p.r ? { kind: 'sent', key: 'r' + s.id + i, t: tx(p.r[0]), p: [], a: [p.r[1]] } : null
  const say = useSay({ item: line, on: turn, onTry: () => { sfx('good'); setCheer(c => c + 1); wait(() => setTurn(false), 700) } })
  if (i >= N) return <Quiz s={s} onClose={onClose} onDone={() => { set(x => ({ read: { ...x.read, [s.id]: (x.read[s.id] || 0) + 1 } })); onDone ? onDone() : onClose() }} />
  if (i < 0) return <div className="screen title"><Place bg={s.pg[0].sc.bg} fl={s.pg[0].sc.fl} /><Top onHome={onClose} label="Back to the stories" />
    <div className="titlebox"><div className="titleart" ref={box}>{b ? <Scene sc={s.pg[0].sc} W={b.w} H={b.h} /> : null}</div><h1>{s.t}</h1><div className="row"><Round c="sky" s={8} icon={LuVolume2} label={'Hear the title: ' + s.t} snd={null} onClick={() => Talk.play(s.ta)} /><Round c="sun" s={13} icon={LuPlay} k={.52} label="Read the story" className="pulse" onClick={() => open(0)} /></div></div></div>
  const words = tx(p.t).split(' ')
  return <div className={'screen reader' + (turn ? ' myturn' : '')}>
    <div className="pageart" ref={box} key={'a' + i}>{b ? <Scene sc={p.sc} W={b.w} H={b.h} onTap={() => sfx('boing')} /> : null}<Burst go={cheer} n={18} /></div>
    <div className="pagetop"><Round c="white" s={5.6} icon={LuX} label="Back to the stories" snd="back" onClick={onClose} /><Dots n={N} at={i} /></div>
    <section className="pagetext" ref={txt}><p>{words.map((w, k) => <span key={k} className={'w' + (k === wd ? ' hit' : '')}>{w} </span>)}</p>
      {line ? <div className={'refrain' + (turn ? ' go' : '')}><button type="button" className="bare" onClick={() => say.hear()} aria-label={'Hear your line: ' + line.t}><LuVolume2 size="calc(var(--u) * 2.6)" strokeWidth={3} /></button><b>{line.t}</b></div> : null}</section>
    <nav className="pagenav" ref={nav}><Round c="white" s={6.6} icon={LuArrowLeft} label="Page back" dis={i === 0} snd={null} onClick={() => open(i - 1)} />
      {turn ? <Ear say={say} s={9.6} /> : <Round c="sky" s={8} icon={play ? LuPause : LuVolume2} label={play ? 'Stop' : 'Read this page to me'} snd={null} onClick={() => play ? (Talk.stop(), setPlay(false)) : read(i)} />}
      <Round c="sun" s={8.4} icon={LuArrowRight} label={i + 1 < N ? 'Next page' : 'The end'} className={!play && !turn ? 'pulse' : ''} snd={null} onClick={() => open(i + 1)} /></nav>
  </div>
}
function Quiz({ s, onClose, onDone }) {
  const [i, setI] = useState(0), [no, setNo] = useState([]), [ok, setOk] = useState(null), wait = useLater(), Q = useMemo(() => s.q.map(([q, a, o]) => ({ q, a, r: o[0], o: shuffle(o) })), [s]), q = Q[i], end = i >= Q.length
  useEffect(() => { if (end) { sfx('win'); const t = setTimeout(() => Talk.play(ui('theend').a), 700); return () => clearTimeout(t) } const t = setTimeout(() => Talk.play(q.a), 500); return () => clearTimeout(t) }, [i])
  const tap = o => { if (ok || no.includes(o)) return; if (o === q.r) { setOk(o); sfx('good'); wait(() => { setOk(null); setNo([]); setI(i + 1) }, 1100) } else { sfx('oops'); setNo([...no, o]) } }
  if (end) return <div className="screen theend"><Place bg="stage" /><Rainfall on n={50} /><Top onHome={onClose} /><div className="endbox"><h1>The end!</h1><div className="castrow">{[...new Set(s.pg.flatMap(p => p.sc.it.map(x => x[0]).filter(isCast)))].slice(0, 4).map((a, k) => <Pic key={a} p={a} s={12} className="hopy" style={{ animationDelay: k * .18 + 's' }} />)}</div><Pill c="sun" s={1.4} icon={LuCheck} label="Finish" onClick={onDone}>Done</Pill></div></div>
  return <div className="screen quiz"><Place bg={s.pg[0].sc.bg} fl={(s.pg[0].sc.fl || []).filter(f => f === 'night')} dim={.18} /><Top onHome={onClose} n={Q.length} at={i} />
    <button type="button" className="ask" onClick={() => Talk.play(q.a)}><span className="astro"><LiveAstro mood="think" /></span><span className="speech"><span>{q.q}</span><LuVolume2 className="spk" size="calc(var(--u) * 2.6)" strokeWidth={3} /></span></button>
    <div className="trio" key={i}>{q.o.map(o => <button type="button" key={o} className={'bigcard popin' + (no.includes(o) ? ' no' : '') + (ok === o ? ' yes' : '')} aria-label={o.replace(/-/g, ' ')} onClick={() => tap(o)}><Pic p={o} s={12} />{ok === o ? <Burst go={i + 1} /> : null}</button>)}</div></div>
}
