import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { LuLock, LuPlay, LuVolume2, LuArrowRight, LuArrowLeft, LuCheck, LuHouse, LuX, LuEar, LuSearch } from 'react-icons/lu'
import { PaintBox, RAMP } from './paint.jsx'
import { Defs, Scene } from './scene.jsx'
import { StageBox, useStage, useBox, Round, Pill, Pic, Top, Fit, AstroButton, Dots, Session, makeSess, MicGate, Rainfall, Burst, TalkingFriend, useLater, talkVis, sz } from './ui.jsx'
import { LiveAstro } from './astro.jsx'
import { Friend, LiveFriend, friendColor } from './friends.jsx'
import { Place, Munch, Bubbles, Rocket, Hop, Torch, Eggs, Pairs, Race, Train, Web, Which, Silly, Sort } from './games.jsx'
import { Machine, Echo, Turtle, Volcano, Riddles, Knock, PictureTalk, Letters } from './explore.jsx'
import { Meet } from './mouth.jsx'
import { Shelf, Reader } from './stories.jsx'
import { Album, Present, giveAny, STICK } from './album.jsx'
import { Gate, Grown, SoundCheck, Flag, accName } from './grown.jsx'
import { Talk, sfx, wake, loadPack } from './audio.js'
import { closeMic, micState } from './mic.js'
import { useS, set, get, friend, patchFriend, stageOf, today, doneToday } from './store.js'
import { FRIENDS, FR, LEVELS, levelsFor, startLevel, nextLevel, items, ui, shuffle, tx, REELS } from './data.js'
import { autoSave, stopSaving } from './offline.js'
import { openBundle } from './pics.js'

/* ── what there is to play ── n = how many things to say, w = works for these levels */
const GAMES = {
  munch: { n: 'Feed me', p: 'cherries', c: 'pink', C: Munch, k: 8 }, bubbles: { n: 'Bubbles', p: 'bubbles', c: 'sky', C: Bubbles, k: 5, short: 1 }, rocket: { n: 'Rocket', p: 'rocket', c: 'violet', C: Rocket, k: 9 }, hop: { n: 'River hop', p: 'lotus', c: 'grass', C: Hop, k: 7 },
  torch: { n: 'Hide and seek', p: 'flashlight', c: 'orange', C: Torch, k: 5 }, egg: { n: 'Eggs', p: 'hatching-chick', c: 'sun', C: Eggs, k: 9 }, pairs: { n: 'Pairs', p: 'puzzle-piece', c: 'teal', C: Pairs, k: 4, pic: 1 }, race: { n: 'Moon race', p: 'full-moon', c: 'night', C: Race, k: 6, short: 1 },
  train: { n: 'Train', p: 'locomotive', c: 'coral', C: Train, k: 5 }, web: { n: 'Web', p: 'silky', c: 'lilac', C: Web, k: 9 }, machine: { n: 'Silly machine', p: 'zany-face', c: 'red', C: Machine, k: 5 },
  which: { n: 'Which one?', p: 'ear', c: 'mint', C: Which, ear: 1 }, silly: { n: 'Right or silly?', p: 'thumbs-up', c: 'rose', C: Silly, ear: 1 }, sort: { n: 'Is it in there?', p: 'magnifying-glass-tilted-left', c: 'lime', C: Sort, ear: 1 },
}
const PLACES = {
  letters: { n: 'Letters', p: 'abc', c: 'sun', C: Letters }, riddles: { n: 'Riddles', p: 'wrapped-gift', c: 'violet', C: Riddles }, knock: { n: 'Knock, knock!', p: 'door', c: 'teal', C: Knock },
  talk: { n: 'Picture talk', p: 'framed-picture', c: 'sky', C: PictureTalk }, echo: { n: 'Echo Cave', p: 'mountain', c: 'plum', C: Echo }, volcano: { n: 'Volume Volcano', p: 'volcano', c: 'red', C: Volcano }, turtle: { n: 'Turtle Lagoon', p: 'turtle', c: 'grass', C: Turtle }, mouth: { n: 'Mouth mirror', p: 'mouth', c: 'pink', C: Meet },
}
const lvOf = (s, id) => { const L = levelsFor(id), v = friend(s, id).lv; return L.includes(v) ? v : startLevel(id) }
const gameItems = (key, sid, lv, seen) => { const g = GAMES[key]; let L = lv; if ((g.pic || g.short) && (LEVELS[lv].id === 'sen' || LEVELS[lv].id === 'hard')) L = 4; if (g.pic && L === 0) L = startLevel(sid); return items(sid, L, g.k, seen) }

/* ── today's adventure ── warm up, listen, play, listen, play, stretch */
const TRIES = { munch: 8, bubbles: 15, rocket: 9, hop: 7, torch: 10, egg: 9, pairs: 8, race: 18, train: 10, web: 9, machine: 4 }
function plan(st, sid) {
  const lv = lvOf(st, sid), up = lv ? nextLevel(sid, lv, 1) : startLevel(sid), wd = lv || up /* the sound alone gets dull: half of those games use real words */, fr = friend(st, sid), used = st.games, by = ks => shuffle(ks).sort((a, b) => (used[a] || 0) - (used[b] || 0))
  const voice = by(Object.keys(GAMES).filter(k => !GAMES[k].ear && k !== 'machine')), ears = by(['which', 'silly', 'sort'])
  const S = [{ k: 'meet' }, { k: ears[0] }, { k: voice[0], lv }, { k: voice[1], lv: wd }, { k: ears[1] }, { k: voice[2], lv }]
  if (lv >= 4) S.push({ k: voice[3], lv })
  S.push(lv >= 4 ? { k: 'machine' } : { k: voice[3], lv: up }); if (fr.xp > 1 && lv) S[0] = { k: 'meet', n: 5 }
  /* enough tries to do some good: when the day's games are short ones, one more goes in before the last */
  const tries = S.reduce((n, x) => n + (TRIES[x.k] || 0), S[0].n || 8); if (tries < 48) S.splice(S.length - 1, 0, { k: voice[4], lv: wd })
  return S
}
function Adventure({ sid, onHome, at = '' }) {
  const st = useS(), steps = useMemo(() => plan(get(), sid), []), [i, setI] = useState(0), [mid, setMid] = useState(true), [end, setEnd] = useState(at), sess = useMemo(() => makeSess(sid, lvOf(get(), sid)), []), was = useMemo(() => stageOf(friend(get(), sid).xp), [])
  const log = (full, feel) => {
    const e = { d: today(), s: FR[sid].g, lv: LEVELS[sess.lv].n, n: sess.n, got: sess.got, close: sess.close, again: sess.again, sec: Math.round((Date.now() - sess.t0) / 1000), full, ...(feel ? { feel } : {}) }
    set(s => ({ log: [...s.log, e].slice(-400), days: s.log.some(x => x.d === e.d) ? s.days : s.days + 1 }))
    patchFriend(sid, f => { const seen = { ...f.seen }; for (const k in sess.seen) seen[k] = (seen[k] || 0) + sess.seen[k]; return { seen } })
  }
  const stop = () => { Talk.stop(); if (sess.n > 0) log(false); onHome() }
  const next = () => { const k = steps[i].k; if (k !== 'meet') set(s => ({ games: { ...s.games, [k]: Date.now() } })); if (i + 1 >= steps.length) { log(true); set({ last: today() }); patchFriend(sid, f => ({ xp: f.xp + 1 })); setEnd('grow') } else { setI(i + 1); setMid(true) } }
  const feel = f => {
    set(s => ({ log: s.log.map((e, k) => k === s.log.length - 1 ? { ...e, feel: f } : e) })); patchFriend(sid, q => { const lv = lvOf(get(), sid); let up = q.up || 0; up = f === 'easy' ? Math.max(1, up + 1) : f === 'hard' ? Math.min(-1, up - 1) : 0; const to = up >= 2 ? nextLevel(sid, lv, 1) : up <= -2 ? nextLevel(sid, lv, -1) : lv; return to === lv ? { up } : { lv: to, up: 0 } }); setEnd('bye')
  }
  const its = useMemo(() => { const s = steps[i], g = GAMES[s.k]; return s.lv != null && g ? gameItems(s.k, sid, s.lv, { ...friend(get(), sid).seen, ...sess.seen }) : null }, [i])
  if (end === 'grow') return <Grow sid={sid} from={was} to={stageOf(friend(st, sid).xp)} onDone={() => setEnd('gift')} onHome={() => { giveAny(); onHome() }} />
  if (end === 'gift') return <Present onDone={() => setEnd('album')} onHome={onHome} />
  if (end === 'album') return <Album onDone={() => { const a = sess.got + sess.close + sess.again; if (a >= 10) { const p = sess.got / a; feel(p >= .8 ? 'easy' : p >= .5 ? 'half' : 'hard') } else setEnd('ask') }} />
  if (end === 'ask') return <CheckIn sid={sid} n={sess.n} onPick={feel} onHome={onHome} />
  if (end === 'bye') return <Bye sid={sid} n={sess.n} onHome={onHome} />
  if (mid) return <Path i={i} n={steps.length} sid={sid} onGo={() => setMid(false)} onHome={stop} k={steps[i].k} />
  const s = steps[i], P = { sid, onHome: stop, onDone: next }
  return <Session value={sess}><MicGate onBack={stop}>{s.k === 'meet' ? <Meet key={i} {...P} n={s.n || 8} /> : (() => { const G = GAMES[s.k]; return <G.C key={i} {...P} {...(its ? { items: its } : {})} n={s.k === 'machine' ? 4 : undefined} /> })()}</MicGate></Session>
}
/* the little walk between games */
function Path({ i, n, sid, onGo, onHome, k }) {
  const { tall } = useStage(), G = GAMES[k] || { p: 'mouth', c: 'pink', n: 'Warm up' }, st = useS(), at = q => tall ? [18 + (q % 2 ? 52 : 12) + Math.sin(q) * 4, 86 - q * (66 / Math.max(1, n - 1))] : [8 + q * (82 / Math.max(1, n - 1)), 62 + (q % 2 ? -16 : 6)]
  const [me, setMe] = useState(at(Math.max(0, i - 1))); useEffect(() => { const t = setTimeout(() => { setMe(at(i)); if (i) sfx('hop') }, 260); return () => clearTimeout(t) }, [i])
  return <div className="screen pathway"><Place bg="hill" /><Top onHome={onHome} label="Stop" />
    <svg className="trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={Array.from({ length: n }, (_, q) => at(q)).reduce((d, [x, y], q, A) => q ? d + ` Q${(A[q - 1][0] + x) / 2 + (tall ? 0 : 0)} ${tall ? A[q - 1][1] - 2 : (A[q - 1][1] + y) / 2} ${x} ${y}` : `M${x} ${y}`, '')} fill="none" stroke="#fff" strokeWidth="1" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 'calc(var(--u) * 1.5)' }} strokeDasharray="1 22" strokeLinecap="round" opacity=".95" /></svg>
    {Array.from({ length: n }, (_, q) => { const [x, y] = at(q); return <span key={q} className={'stone' + (q < i ? ' past' : q === i ? ' here' : '') + (q === n - 1 ? ' last' : '')} style={{ left: x + '%', top: y + '%' }}>{q < i ? <LuCheck style={sz(3)} strokeWidth={4} /> : q === n - 1 ? <Pic p="wrapped-gift" s={5.4} /> : null}</span> })}
    <div className="wanderer" style={{ left: me[0] + '%', top: me[1] + '%' }}><LiveAstro /></div>
    <button type="button" className="nextgame popin" onClick={() => { wake(); sfx('tap'); onGo() }} aria-label={'Play ' + G.n} style={{ '--a': RAMP[G.c][0], '--b': RAMP[G.c][1], '--c': RAMP[G.c][2] }}><Pic p={G.p} s={9} /><b>{G.n}</b><span className="go"><LuPlay style={sz(4)} fill="currentColor" /></span></button></div>
}
function Grow({ sid, from, to, onDone, onHome }) {
  const [s, setS] = useState(from), wait = useLater(); useEffect(() => { sfx('win'); wait(() => { if (to !== from) sfx('spark'); setS(to) }, 1300) }, [])
  return <div className="screen grow"><Place bg="garden" /><Rainfall on n={50} /><Top onHome={onHome} label="Go home" icon={LuHouse} /><Fit className="pairrow"><div className={'grewbox' + (s !== from ? ' up' : '')}><LiveFriend id={sid} stage={s} m={20} className="jump" /></div><div className="wonside">{to !== from ? <AstroButton say="grow" mood="cheer" s={11} /> : null}<Pill c="sun" s={1.5} icon={LuArrowRight} label="Go on" className="pulse" onClick={onDone}>Hooray!</Pill></div></Fit></div>
}
function CheckIn({ sid, n, onPick, onHome }) {
  return <div className="screen checkin"><Place bg="sky" /><Top onHome={onHome} label="Go home" icon={LuHouse} /><Fit><section className="askcard popin"><small className="forg">For the grown-up</small><h2>How did the <b>{FR[sid].g.split(' ')[0]}</b> sound today?</h2><p>{n} tries. Well done, both of you!</p><div className="trio">{[['easy', 'grinning-face-with-big-eyes', 'Clear', 'most of the time'], ['half', 'slightly-smiling-face', 'Half', 'clear about half the time'], ['hard', 'thinking-face', 'Not yet', 'hardly ever clear']].map(([k, p, t, d]) => <button type="button" key={k} className="bigcard" onClick={() => { sfx('good'); onPick(k) }}><Pic p={p} s={8} /><b>{t}</b><small>{d}</small></button>)}</div><p className="fine">Astro uses this to pick the right level next time.</p></section></Fit></div>
}
function Bye({ sid, n, onHome }) {
  const st = useS(), [box, b] = useBox(); useEffect(() => { const t = setTimeout(() => Talk.play(ui('homedone').a), 900); if (!get().quiet) return () => clearTimeout(t); clearTimeout(t) }, [])
  return <div className="screen bye"><Place bg="beach" /><Rainfall on n={36} /><Fit className="pairrow"><div className="byerow"><div style={{ width: 'calc(var(--u) * 19)' }}><LiveAstro mood="cheer" talk={talkVis} /></div><div style={{ width: 'calc(var(--u) * 17)' }}><LiveFriend id={sid} stage={stageOf(friend(st, sid).xp)} m={20} className="jump" /></div></div><div className="wonside"><p className="speech big" role="status">All done for today! Now you can play anything.</p><Pill c="sun" s={1.5} icon={LuHouse} label="Go home" className="pulse" onClick={onHome}>Home</Pill></div></Fit></div>
}
/* ── free play ── tries still count, and go in the record as extra */
function Free({ sid, C, items: its, onHome, onDone, props = {} }) {
  const st = get(), sess = useMemo(() => makeSess(sid, lvOf(st, sid)), []), end = useCallback(go => { Talk.stop(); if (sess.n) { set(s => { const d = today(), g = FR[sid].g, k = s.log.map((e, i) => [e, i]).reverse().find(([e]) => e.d === d && e.s === g); if (k) { const L = s.log.slice(); L[k[1]] = { ...k[0], x: (k[0].x || 0) + sess.n }; return { log: L } } return { log: [...s.log, { d, s: g, lv: LEVELS[sess.lv].n, n: 0, x: sess.n, got: sess.got, close: sess.close, again: sess.again, sec: Math.round((Date.now() - sess.t0) / 1000), full: true }].slice(-400), days: s.log.some(e => e.d === d) ? s.days : s.days + 1 } }); patchFriend(sid, f => { const seen = { ...f.seen }; for (const q in sess.seen) seen[q] = (seen[q] || 0) + sess.seen[q]; return { seen } }) } go() }, [])
  return <Session value={sess}><MicGate onBack={onHome}><C sid={sid} items={its} onHome={() => end(onHome)} onDone={() => end(onDone)} {...props} /></MicGate></Session>
}
function Won({ onAgain, onHome, sid }) { useEffect(() => { sfx('win') }, []); return <div className="screen wonit"><Place bg="hill" /><Rainfall on n={40} /><Fit className="pairrow"><div className="grewbox"><LiveFriend id={sid} stage={stageOf(friend(get(), sid).xp)} m={20} className="jump" /></div><div className="row"><Round c="white" s={9} icon={LuHouse} label="Back to the games" onClick={onHome} /><Round c="sun" s={13} icon={LuPlay} label="Play again" className="pulse" onClick={onAgain} /></div></Fit></div> }

/* ── menus ── */
const Tile = ({ g, onClick, ear }) => <button type="button" className={'tile' + (/night|plum/.test(g.c) ? ' inv' : '')} aria-label={g.n} style={{ '--a': RAMP[g.c][0], '--b': RAMP[g.c][1], '--c': RAMP[g.c][2] }} onClick={() => { wake(); sfx('tap'); onClick() }}>{g.p === 'abc' ? <span className="abc" aria-hidden="true"><i>a</i><i>b</i><i>c</i></span> : <Pic p={g.p} s={8} />}<b>{g.n}</b>{ear ? <span className="earmark"><LuEar style={sz(2.2)} strokeWidth={3} /></span> : null}</button>
function Menu({ what, onHome, onPick, sid, onFriend }) {
  const L = what === 'games' ? GAMES : PLACES
  return <div className="screen menu"><Place bg={what === 'games' ? 'garden' : 'beach'} /><Top onHome={onHome} label="Go home" right={<FriendChip sid={sid} onClick={onFriend} />} /><div className={'tiles ' + what}>{Object.entries(L).map(([k, g]) => <Tile key={k} g={g} ear={g.ear} onClick={() => onPick(k)} />)}</div></div>
}
const FriendChip = ({ sid, onClick }) => { const st = useS(); return <button type="button" className="friendchip" onClick={() => { wake(); sfx('tap'); onClick() }} aria-label={`Sound: ${FR[sid].g}, ${FR[sid].n}. Tap to change`}><span style={{ width: 'calc(var(--u) * 5.4)' }}><Friend id={sid} stage={stageOf(friend(st, sid).xp)} /></span><b>{FR[sid].g.split(' ')[0]}</b></button> }
function Friends({ onHome, onPick, first, onCheck }) {
  const st = useS(), [cur, setCur] = useState(null), { tall } = useStage()
  if (cur) { const f = FR[cur], fr = friend(st, cur); return <div className="screen onefriend"><Place bg="garden" /><Top onHome={() => setCur(null)} label="All the friends" icon={LuArrowLeft} /><div className="who"><TalkingFriend id={cur} className="wobble" /></div><section className="friendcard"><h1>{f.n}</h1><div className="row"><Round c="sky" s={7.6} label={'Hear the sound'} snd={null} onClick={() => Talk.play(f.snd)}><b className="big">{f.g.split(' ')[0]}</b></Round><button type="button" className="speech" onClick={() => { wake(); Talk.play([f.hi, f.snd], { gap: .3 }) }}><span>I love the {f.nick}!</span><LuVolume2 className="spk" style={sz(2.4)} strokeWidth={3} /></button></div><Pill c="sun" s={1.12} icon={LuCheck} label={'Play with ' + f.n} className="pulse nowrap" onClick={() => { set({ sid: cur }); loadPack('s-' + cur).catch(() => { }); onPick() }}>Play with me</Pill></section></div> }
  return <div className="screen friends"><Place bg="field" />{first ? <header className="top"><Round c="white" s={6} icon={LuArrowLeft} label="Back" onClick={onHome} snd="back" /><p className="speech lead">Which sound shall we play with?</p>{tall ? null : <span className="gap6" />}</header> : <Top onHome={onHome} label="Go home" icon={LuHouse} />}<div className="crowd">{FRIENDS.map((f, i) => <button type="button" key={f.id} className={'pal' + (st.sid === f.id ? ' on' : '')} aria-label={`${f.g}, ${f.n}`} onClick={() => { wake(); sfx('tap'); setCur(f.id) }}><Friend id={f.id} stage={stageOf(friend(st, f.id).xp)} /><b>{f.g.split(' ').slice(0, 2).join(' ')}</b></button>)}</div>{first ? <button type="button" className="textlink solid" onClick={onCheck}><LuSearch style={sz(2.2)} strokeWidth={3} /> Not sure? Do the quick sound check</button> : null}</div>
}
function PickEnglish({ onDone, onBack }) {
  const st = useS(), [a, setA] = useState(st.accSet ? st.acc : null)
  return <div className="screen english"><Place bg="sky" />{onBack ? <Top onHome={onBack} label="Go home" /> : null}<div className="engin"><div style={{ width: 'calc(var(--u) * 20)' }}><LiveAstro mood="happy" talk={talkVis} /></div><h1>Which English?</h1><div className="duo">{['uk', 'us'].map(x => <button type="button" key={x} aria-pressed={a === x} className={'bigcard' + (a === x ? ' yes' : '')} onClick={() => { wake(); sfx('tap'); setA(x); set({ acc: x, accSet: true }); setTimeout(() => Talk.play(ui('voicetest').a), 120) }}><Flag a={x} s={12} /><b>{accName(x)}</b></button>)}</div><Pill c="sun" s={1.4} icon={LuArrowRight} label="Go on" dis={!a} className={a ? 'pulse' : ''} onClick={() => { Talk.stop(); onDone() }}>Go on</Pill></div></div>
}
/* how many more adventures until the friend grows, as dots a child can count */
const Growing = ({ xp, stage }) => { const lo = [0, 0, 2, 6][stage], hi = [0, 2, 6, 12][stage]; return <span className="growing" role="img" aria-label={`${xp - lo} of ${hi - lo} adventures until your friend grows`}>{Array.from({ length: hi - lo }, (_, k) => <i key={k} className={k < xp - lo ? 'on' : ''} />)}<Pic p="wrapped-gift" s={2.9} /></span> }
function Home({ go }) {
  const st = useS(), { tall: up, W, H, u } = useStage(), tall = up && W / u <= 45 && H / u > 79, done = doneToday(st), locked = st.lock && !done, [no, setNo] = useState(0), sid = st.sid, stage = stageOf(friend(st, sid).xp), hour = new Date().getHours(), night = hour >= 19 || hour < 6
  const door = (k, p, n, c) => <button type="button" key={k} className={'door' + (locked && k !== 'album' ? ' locked' : '')} aria-label={n + (locked && k !== 'album' ? ', locked until today\'s adventure is done' : '')} style={{ '--a': RAMP[c][0], '--b': RAMP[c][1], '--c': RAMP[c][2] }} onClick={() => { wake(); if (locked && k !== 'album') { sfx('oops'); setNo(x => x + 1); Talk.play(ui('locked').a) } else { sfx('tap'); go(k) } }}><Pic p={p} s={8} /><b>{n}</b>{locked && k !== 'album' ? <span className="pad"><LuLock style={sz(2.1)} strokeWidth={3.4} /></span> : null}</button>
  return <div className="screen home"><Place bg="hill" fl={night ? ['night'] : undefined} />
    <header className="top hometop"><FriendChip sid={sid} onClick={() => go('friends')} />{tall ? <span className="grow" /> : <h1 className="mark">Astro</h1>}<div className="corner"><button type="button" className="langchip" aria-label={accName(st.acc) + '. Tap to change'} onClick={() => { sfx('tap'); go('english') }}><Flag a={st.acc} s={4.4} /><b>{st.acc.toUpperCase()}</b></button><Round c="white" s={5.6} icon={LuLock} label="For grown-ups" onClick={() => go('gate')} /></div></header>{tall ? <h1 className="mark large">Astro</h1> : null}
    <div className="cast"><button type="button" className="bare a" aria-label="Astro. Tap to hear him" onClick={() => { wake(); Talk.play(ui(done ? 'homedone' : 'home').a) }}><LiveAstro mood={done ? 'happy' : 'point'} talk={talkVis} /></button><button type="button" className="bare f" aria-label={FR[sid].n + '. Tap to hear'} onClick={() => { wake(); Talk.play([FR[sid].hi, FR[sid].snd], { gap: .3 }) }}><LiveFriend id={sid} stage={stage} />{stage < 4 ? <Growing xp={friend(st, sid).xp} stage={stage} /> : null}</button></div>
    <div className={'playbox' + (no ? ' nudge' : '')} key={'p' + no}><button type="button" className={'play' + (done ? ' again' : ' pulse')} aria-label={done ? "Play another adventure" : "Play today's adventure"} onClick={() => { wake(); sfx('spark'); go('play') }}><LuPlay style={sz(8.4)} fill="currentColor" strokeWidth={2.2} /></button><p className="today">{done ? <><LuCheck style={sz(2.4)} strokeWidth={4} /> Done today</> : "Today's adventure"}</p></div>
    <nav className="doors">{door('stories', 'open-book', 'Stories', 'coral')}{door('games', 'video-game', 'Games', 'sky')}{door('explore', 'world-map', 'Explore', 'grass')}{door('album', 'glowing-star', 'Stickers', 'violet')}</nav></div>
}
function Rest({ onOk }) { useEffect(() => { Talk.stop(); closeMic(); if (!get().quiet) Talk.play(ui('break').a) }, []); return <div className="screen rest"><Place bg="bedroom" fl={['night']} /><Fit className="gap3"><AstroButton say="break" mood="sleep" s={20} side="up" hush /><Pill c="white" s={1.1} icon={LuArrowRight} label="Carry on" onClick={onOk}>Carry on</Pill></Fit></div> }

/* if anything ever breaks, a child sees Astro and a way home, not an empty page; progress is already saved */
class Safe extends Component {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e) { try { Talk.stop() } catch (x) { } console.error(e) }
  render() { return this.state.bad ? <div className="screen rest"><Place bg="hill" /><Fit className="gap3"><div style={{ width: 'calc(var(--u) * 20)' }}><LiveAstro mood="think" /></div><p className="speech lead">Oops! Let us start again.</p><Pill c="sun" s={1.4} icon={LuHouse} label="Go home" onClick={() => location.reload()}>Home</Pill></Fit></div> : this.props.children }
}
const Boom = () => { throw new Error('made on purpose, to see the screen for it') }
/* for testing on my own machine only: #story=id,page opens one page of a story */
const test = location.hostname === '127.0.0.1' && /^#story=([\w-]+),(\d+)/.exec(location.hash), testEnd = location.hostname === '127.0.0.1' && /^#end=(\w+)/.exec(location.hash)
function App() {
  const st = useS(), [r, setR] = useState(() => test ? 'test' : testEnd ? 'testend' : !st.accSet ? 'hello' : !st.sid ? 'first' : 'home'), [arg, setArg] = useState(null), [rest, setRest] = useState(false), t0 = useRef(Date.now()), sid = st.sid || 's'
  const go = (n, a = null) => { Talk.stop(); setArg(a); setR(n) }
  useEffect(() => { const f = () => wake(); addEventListener('pointerdown', f); addEventListener('keydown', f); return () => { removeEventListener('pointerdown', f); removeEventListener('keydown', f) } }, [])
  useEffect(() => { const t = setInterval(() => { if (document.hidden) { t0.current += 15000; return } if (st.breakMin && r === 'home' && Date.now() - t0.current > st.breakMin * 6e4) { setRest(true) } }, 15000); return () => clearInterval(t) }, [st.breakMin, r])
  useEffect(() => { const f = () => { if (document.hidden) { Talk.stop(); closeMic() } }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [])
  useEffect(() => { if (!st.accSet) return; stopSaving(); loadPack('core').catch(() => { }); const a = setTimeout(() => loadPack('words').catch(() => { }), 300), b = setTimeout(() => loadPack('s-' + sid).catch(() => { }), 900); autoSave(); return () => { clearTimeout(a); clearTimeout(b) } }, [st.acc, st.accSet, st.sid])
  useEffect(() => { if (r === 'home' || r === 'grown') closeMic() }, [r])
  const home = () => go('home'), key = r + JSON.stringify(arg)
  if (rest) return <Rest onOk={() => { t0.current = Date.now(); setRest(false) }} />
  switch (r) {
    case 'testend': return testEnd[1] === 'won' ? <Won sid={sid} onAgain={home} onHome={home} /> : testEnd[1] === 'rest' ? <Rest onOk={home} /> : testEnd[1] === 'oops' ? <Boom /> : <Adventure key="t" sid={sid} onHome={home} at={testEnd[1]} />
    case 'test': return <Free sid={sid} C={Reader} props={{ id: test[1], from: +test[2], onClose: home }} onHome={home} onDone={home} />
    case 'hello': return <PickEnglish onDone={() => go(st.sid ? 'home' : 'first')} />
    case 'english': return <PickEnglish onDone={home} onBack={home} />
    case 'first': return <Friends first onHome={() => go('hello')} onPick={home} onCheck={() => go('check')} />
    case 'friends': return <Friends onHome={home} onPick={home} />
    case 'check': return <SoundCheck onHome={() => go(st.sid ? 'grown' : 'first')} onPick={id => { set({ sid: id }); home() }} />
    case 'play': return <Adventure key={key} sid={sid} onHome={home} />
    case 'stories': return arg ? <Free key={key} sid={sid} C={Reader} props={{ id: arg, onClose: () => go('stories') }} onHome={() => go('stories')} onDone={() => go('stories')} /> : <Shelf sid={sid} onHome={home} onOpen={id => go('stories', id)} />
    case 'games': if (!arg) return <Menu what="games" sid={sid} onHome={home} onFriend={() => go('friends')} onPick={k => go('games', { k, t: Date.now() })} />
      return arg.won ? <Won sid={sid} onHome={() => go('games')} onAgain={() => go('games', { k: arg.k, t: Date.now() })} /> : <Free key={key} sid={sid} C={GAMES[arg.k].C} items={GAMES[arg.k].ear || arg.k === 'machine' ? undefined : gameItems(arg.k, sid, lvOf(st, sid), friend(st, sid).seen)} onHome={() => go('games')} onDone={() => { set(s => ({ games: { ...s.games, [arg.k]: Date.now() } })); go('games', { k: arg.k, won: 1 }) }} />
    case 'explore': if (!arg) return <Menu what="explore" sid={sid} onHome={home} onFriend={() => go('friends')} onPick={k => go('explore', { k, t: Date.now() })} />
      return <Free key={key} sid={sid} C={PLACES[arg.k].C} onHome={() => go('explore')} onDone={() => go('explore')} />
    case 'album': return <Album onHome={home} />
    case 'gate': return <><Home go={go} /><Gate onBack={home} onOpen={() => go('grown')} /></>
    case 'grown': return <Grown onHome={home} onCheck={() => go('check')} />
    default: return <Home go={go} />
  }
}
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault(), { passive: false })
const start = () => createRoot(document.getElementById('root')).render(<><PaintBox /><Defs /><StageBox><Safe><App /></Safe></StageBox></>)
if (window.ASTRO_OLD) { /* index.html has already said that this browser is too old */ } else if (window.ASTRO_BUNDLE) openBundle().catch(() => { }).then(start); else start()
if ('serviceWorker' in navigator && !window.ASTRO_BUNDLE && (location.protocol === 'https:' && !/claudeusercontent|claude\.ai/.test(location.hostname) || location.hostname === 'localhost')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }))
