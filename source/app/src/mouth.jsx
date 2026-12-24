import { useEffect, useMemo, useRef, useState } from 'react'
import { LuVolume2, LuCamera, LuCameraOff, LuArrowRight } from 'react-icons/lu'
import { Board, Place } from './games.jsx'
import { useSay, SayCard, Ear, Round, Pill, TalkingFriend, useStage, Top, useLater, Dots } from './ui.jsx'
import { Talk, sfx, wake } from './audio.js'
import { useFrames, useMic } from './mic.js'
import { FR, soundItems, tx } from './data.js'
import { l, g, RAMP, Mouth } from './paint.jsx'
/* A side view of the mouth, drawn from numbers so it can move.
   t = tongue (back, middle, front, tip), lip = [gap, push forward, lower lip up to teeth], jaw = how far the lower teeth drop (-17: the teeth meet), nose = air through the nose, voice = throat buzzes, air = where air comes out */
const REST = [[196, 178], [164, 168], [130, 176], [107, 187]]
const TIP = [[196, 180], [160, 171], [124, 141], [106, 139]] /* the tip touches the bumpy ridge behind the top teeth */
export const SHAPE = {
  p: { t: REST, lip: [0, 0, 0], stop: 1 }, b: { t: REST, lip: [0, 0, 0], voice: 1, stop: 1 }, m: { t: REST, lip: [0, 0, 0], voice: 1, nose: 1 },
  t: { t: TIP, lip: [15, 0, 0], jaw: -5, stop: 1 }, d: { t: TIP, lip: [15, 0, 0], jaw: -5, voice: 1, stop: 1 }, n: { t: TIP, lip: [15, 0, 0], jaw: -5, voice: 1, nose: 1 },
  k: { t: [[196, 128], [172, 146], [138, 180], [112, 192]], lip: [19, 0, 0], stop: 1 }, g: { t: [[196, 128], [172, 146], [138, 180], [112, 192]], lip: [19, 0, 0], voice: 1, stop: 1 }, ng: { t: [[198, 134], [172, 148], [138, 180], [112, 192]], lip: [17, 0, 0], voice: 1, nose: 1 },
  f: { t: REST, lip: [7, 0, 1], air: 1 }, v: { t: REST, lip: [7, 0, 1], voice: 1, air: 1 }, th: { t: [[196, 180], [160, 170], [118, 168], [82, 167]], lip: [18, 0, 0], air: 1 },
  /* the teeth meet for these five. s and z: a tiny gap behind the top teeth. sh: the gap is further back, and the lips push out */
  s: { t: [[196, 178], [160, 163], [126, 144], [108, 149]], lip: [16, 0, 0], jaw: -17, air: 1 }, z: { t: [[196, 178], [160, 163], [126, 144], [108, 149]], lip: [16, 0, 0], jaw: -17, voice: 1, air: 1 },
  sh: { t: [[196, 172], [166, 146], [138, 140], [118, 156]], lip: [15, 1, 0], jaw: -17, air: 1 }, ch: { t: [[196, 172], [162, 144], [128, 133], [111, 141]], lip: [15, 1, 0], jaw: -17, stop: 1, to: 'sh' }, j: { t: [[196, 172], [162, 144], [128, 133], [111, 141]], lip: [15, 1, 0], jaw: -17, voice: 1, stop: 1, to: 'sh' },
  l: { t: [[194, 176], [158, 183], [126, 160], [106, 139]], lip: [17, 0, 0], jaw: 2, voice: 1, air: 1 }, r: { t: [[190, 164], [164, 146], [138, 148], [124, 166]], lip: [12, .6, 0], jaw: -4, voice: 1, air: 1 },
  w: { t: [[196, 142], [170, 154], [138, 180], [113, 190]], lip: [6, 1.2, 0], jaw: -3, voice: 1, air: 1 }, y: { t: [[194, 162], [158, 134], [128, 146], [106, 180]], lip: [12, -.3, 0], jaw: -5, voice: 1, air: 1 }, h: { t: [[196, 182], [164, 178], [130, 184], [108, 192]], lip: [22, 0, 0], air: 1 },
}
const SEQ = { sbl: ['s', 't'], lbl: ['b', 'l'], rbl: ['g', 'r'] }
const OPEN = { t: [[196, 182], [164, 178], [130, 184], [108, 192]], lip: [22, 0, 0], air: 1 }
const spline = P => { let d = `M${P[0]}`; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], e = P[i + 2] || c; d += ` C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c[0]} ${c[1]}` } return d }
function useTween(v, ms = 210) { const [x, setX] = useState(v), from = useRef(v); useEffect(() => { let on = true, a = from.current, t0 = performance.now(); const f = () => { if (!on) return; const k = Math.min(1, (performance.now() - t0) / ms), e = k * (2 - k), c = v.map((q, i) => a[i] + (q - a[i]) * e); from.current = c; setX(c); if (k < 1) requestAnimationFrame(f) }; f(); return () => { on = false } }, [v.join()]); return x }
export function MouthSide({ id, play = true }) {
  const [k, setK] = useState(0), seq = SEQ[id], base = SHAPE[seq ? seq[k % 2] : id] || SHAPE.s, moving = !!(seq || base.stop)
  useEffect(() => { if (!moving || !play) return; const t = setInterval(() => setK(x => x + 1), seq ? 900 : 760); return () => clearInterval(t) }, [id, play])
  const rel = !seq && base.stop && k % 2, S = rel ? (base.to ? { ...SHAPE[base.to], voice: base.voice } : { ...OPEN, t: base.lip[0] === 0 ? REST : OPEN.t, voice: base.voice }) : base
  const q = useTween([...S.t.flat(), ...S.lip, S.nose ? 1 : 0, S.jaw ?? Math.max(0, S.lip[0] * .55)]), T = [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]], [gap, push, up, nose, jaw] = q.slice(8)
  const lx = 78 - push * 13, tongue = spline([[214, 236], ...T]) + ` C${T[3][0] - 7} ${T[3][1] + 5} ${T[3][0] - 1} ${T[3][1] + 13} ${T[3][0] + 12} ${Math.max(T[3][1] + 14, 196 + Math.min(0, jaw))} C${T[3][0] + 26} ${212 + jaw} 150 ${222 + jaw} 176 240Z`
  return <svg viewBox="26 34 240 246" className="side" role="img" aria-label="A side view that shows where the tongue and lips go">
    <path d={`M146 40 C208 36 252 78 252 146 C252 196 246 236 250 284 L158 284 C158 270 150 262 134 ${256 + jaw} C112 ${254 + jaw} 92 ${246 + jaw} 88 ${226 + jaw} C86 ${216 + jaw} 90 ${208 + jaw} 88 ${200 + jaw} L88 146 C80 142 62 142 52 134 C46 128 60 112 68 98 C76 66 104 42 146 40Z`} fill="#FFD9B4" />
    <path d="M70 126 C88 112 120 104 160 106 C190 108 212 116 222 132 L222 150 C206 134 186 124 160 122 C126 120 100 126 82 134Z" fill="#F7A7A0" opacity=".75" />
    <path d={`M92 146 C104 132 134 122 166 124 C190 126 206 136 216 152 L228 152 C230 190 230 240 226 284 L190 284 C194 262 190 246 176 240 C140 ${234 + jaw} 108 ${220 + jaw} 96 ${204 + jaw}Z`} fill="#7E2742" />
    <path d={tongue} fill="#FF7F92" stroke="#E45A74" strokeWidth="2.5" strokeLinejoin="round" />
    <path d={`M88 142 C102 130 132 119 164 121 C186 123 200 130 ${206 + nose * 2} ${140 + nose * 8} C${212 - nose * 3} ${148 + nose * 14} ${222 - nose * 14} ${146 + nose * 22} ${226 - nose * 20} ${142 + nose * 30}`} fill="none" stroke="#F0787F" strokeWidth="10" strokeLinecap="round" />
    <path d="M91 142 h11 v17 q-5.500 5 -11 0Z" fill="#fff" stroke="#D9DEEC" strokeWidth="1.5" /><path d={`M92 ${204 + jaw} h11 v-16 q-5.500 -5 -11 0Z`} fill="#fff" stroke="#D9DEEC" strokeWidth="1.5" />
    <path d={`M94 134 L66 138 C${lx - 4} 142 ${lx - 6} ${150 - gap * .25} ${lx + 2} ${156 - gap * .25} L94 ${154 - gap * .2}Z`} fill="#FFD9B4" /><path d={`M94 ${206 + jaw} C84 ${206 + jaw} ${lx + 2} ${200 + jaw} ${lx + 2 + up * 9} ${176 + gap * .72 + jaw * .4 - up * 12} L94 ${184 + gap * .6 + jaw * .5 - up * 8}Z`} fill="#FFD9B4" />
    <ellipse cx={lx + 3} cy={155 - gap * .25 + (gap < 1 ? 7 : 0)} rx={12 + push * 4} ry="9.500" fill="#E9546B" /><ellipse cx={lx + 5 + up * 9} cy={174 + gap * .72 + jaw * .4 - up * 12 - (gap < 1 ? 0 : 0)} rx={12 + push * 4} ry="9.500" fill="#E9546B" />
    <circle cx="112" cy="86" r="6" fill="#5B3A2E" /><path d="M100 72 q11 -8 22 0" stroke="#5B3A2E" strokeWidth="4" strokeLinecap="round" fill="none" />
    {S.air || rel ? <g className="air" stroke="#2A9FE0" strokeWidth="5.500" strokeLinecap="round" fill="none"><path d={`M${lx - 16} 160 h-26`} /><path d={`M${lx - 14} 171 h-32`} /><path d={`M${lx - 16} 182 h-22`} /></g> : null}
    {S.nose ? <g className="air" stroke="#2A9FE0" strokeWidth="5.500" strokeLinecap="round" fill="none"><path d="M52 142 q-10 10 -14 24" /><path d="M64 146 q-6 10 -8 20" /></g> : null}
    {S.voice ? <g className="buzz" stroke="#FFB020" strokeWidth="5" strokeLinecap="round" fill="none"><path d="M158 262 q-8 7 0 14" /><path d="M147 258 q-12 11 0 22" /></g> : null}
  </svg>
}
const FRONT = { p: 1, b: 1, m: 1, t: 4, d: 4, n: 4, k: 7, g: 7, ng: 7, f: 2, v: 2, th: 3, s: 5, z: 5, sh: 6, ch: 6, j: 6, l: 15, r: 8, w: 9, y: 12, h: 10, sbl: 5, lbl: 15, rbl: 8 }
export const MouthFront = ({ id }) => <svg viewBox="-60 -52 120 104" className="front" role="img" aria-label="The mouth from the front"><rect x="-60" y="-52" width="120" height="104" rx="30" fill="#FFD9B4" /><ellipse cx="0" cy="-46" rx="17" ry="13" fill="#F6BE93" /><ellipse cx="-44" cy="6" rx="14" ry="10" fill="url(#blush)" /><ellipse cx="44" cy="6" rx="14" ry="10" fill="url(#blush)" /><Mouth v={FRONT[id]} y={8} s={1.5} lip="#D9455F" /></svg>
/* a mirror, if there is a camera. The picture never leaves the screen. */
export function Mirror({ onFail }) { const v = useRef(null); useEffect(() => { let s, on = true; navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false }).then(x => { s = x; if (!on) { x.getTracks().forEach(t => t.stop()); return } if (v.current) { v.current.srcObject = x; v.current.play().catch(() => { }) } }).catch(() => onFail && onFail()); return () => { on = false; s && s.getTracks().forEach(t => t.stop()) } }, []); return <video ref={v} className="mirror" muted playsInline aria-label="Mirror" /> }
const HOLD = 'f v th s z sh m n ng l r w y h'.split(' ')
/* the ribbon that grows while a long sound lasts */
function Stretch({ say }) { const r = useRef(null), len = useRef(0); const m = useMic(); useFrames(m === 'on', (M, dt) => { len.current = say.listening && M.level > .12 ? Math.min(1, len.current + dt / 2.4) : Math.max(0, len.current - dt * .7); if (r.current) r.current.style.setProperty('--len', len.current.toFixed(3)) }); return <div className="stretch" ref={r} aria-hidden="true"><i /></div> }
export function Meet({ sid, onDone, onHome, n = 7 }) {
  const f = FR[sid], list = useMemo(() => { const s = soundItems(sid), y = s.slice(1); return [s[0], s[0], s[0], ...y].slice(0, n) }, [sid]), [i, setI] = useState(-1), [mir, setMir] = useState(false), wait = useLater()
  const say = useSay({ item: list[i], again: i, on: i >= 0 && i < list.length, onTry: () => { sfx('good'); wait(() => { if (i + 1 >= list.length) { sfx('spark'); wait(onDone, 700); setI(i + 1) } else setI(i + 1) }, 480) } })
  const tip = async () => { await Talk.play([f.ta, f.snd], { gap: .25 }) }
  return <Board bg="hill" onHome={onHome} n={list.length} at={Math.max(0, i)} say={say} cardPic={false} className="meet" small foot={i < 0 ? <Pill c="sun" s={1.35} icon={LuArrowRight} label="My turn" onClick={() => setI(0)}>My turn</Pill> : null}
    right={navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? <Round c="white" s={6} icon={mir ? LuCameraOff : LuCamera} label={mir ? 'Close the mirror' : 'Open the mirror'} onClick={() => setMir(!mir)} /> : null}>
    <div className="coach"><div className="mouths"><div className="frame"><MouthSide id={sid} /></div><div className="frame small">{mir ? <Mirror onFail={() => setMir(false)} /> : <MouthFront id={sid} />}</div></div>
      <div className="tiprow"><div className="tipfriend"><TalkingFriend id={sid} /></div><button type="button" className="speech" onClick={() => { wake(); tip() }}><span>{tx(f.tip)}</span><LuVolume2 className="spk" size="calc(var(--u) * 2.4)" strokeWidth={3} /></button></div>{i >= 0 && HOLD.includes(sid) && list[i] && list[i].kind === 'sound' ? <Stretch say={say} /> : null}</div>
  </Board>
}
