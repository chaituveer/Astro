import { useEffect, useRef, useState } from 'react'
import { g, l, INK, Glint, Shade, Mouth, Eye } from './paint.jsx'
/* Astro the fox. mood: idle, happy, listen, think, cheer, sleep, point */
export function Astro({ mood = 'idle', v = null, blink = false, look = [0, 0], w = '100%', style, title = 'Astro the fox' }) {
  const arm = { idle: [12, -12], happy: [42, -42], listen: [128, -10], think: [16, -118], cheer: [148, -148], sleep: [6, -6], point: [14, -92] }[mood] || [12, -12]
  const mv = v != null ? v : mood === 'cheer' || mood === 'happy' ? 20 : mood === 'sleep' ? 23 : mood === 'think' ? 9 : 0
  const Arm = ({ s, a }) => <g transform={`translate(${150 + s * 52} 252) rotate(${a})`}>
    <rect x="-17" y="-8" width="34" height="68" rx="17" fill={l('white')} /><rect x="-18" y="40" width="36" height="12" rx="6" fill={l('teal')} /><circle cx="0" cy="66" r="19" fill={g('orange')} /><Glint x={-5} y={59} w={9} o={.6} /></g>
  return <svg viewBox="0 0 300 400" style={{ width: w, height: 'auto', overflow: 'visible', display: 'block', ...style }} role="img" aria-label={title}>
    <Shade x={150} y={386} w={96} h={13} />
    <g className="tail"><path d="M196 330 C262 348 300 300 284 248 C278 226 258 226 254 244 C250 276 232 292 196 290Z" fill={l('orange')} /><path d="M284 248 C278 226 258 226 254 244 C252 254 250 262 246 268 C262 274 276 270 287 262 C286 257 285 252 284 248Z" fill={l('cream')} /></g>
    <rect x="92" y="222" width="116" height="96" rx="30" fill={l('grey')} />
    {/* legs and boots */}
    <rect x="104" y="308" width="42" height="58" rx="18" fill={l('white')} /><rect x="154" y="308" width="42" height="58" rx="18" fill={l('white')} />
    <path d="M98 372 q0 -26 26 -26 q24 0 24 24 q0 14 -14 14 h-22 q-14 0 -14 -12Z" fill={l('teal')} /><path d="M202 372 q0 -26 -26 -26 q-24 0 -24 24 q0 14 14 14 h22 q14 0 14 -12Z" fill={l('teal')} />
    {/* body */}
    <path d="M150 214 C196 214 212 250 210 286 C209 326 186 342 150 342 C114 342 91 326 90 286 C88 250 104 214 150 214Z" fill={g('white')} />
    <rect x="94" y="302" width="112" height="14" rx="7" fill={l('coral')} /><rect x="138" y="298" width="24" height="22" rx="7" fill={l('sun')} />
    <rect x="118" y="252" width="64" height="38" rx="12" fill={l('sky')} /><circle cx="134" cy="271" r="8" fill={g('coral')} /><circle cx="154" cy="271" r="5.5" fill={g('sun')} /><circle cx="169" cy="271" r="5.5" fill={g('grass')} />
    <Arm s={-1} a={arm[0]} /><Arm s={1} a={arm[1]} />
    <ellipse cx="150" cy="222" rx="62" ry="17" fill={l('teal')} /><ellipse cx="150" cy="217" rx="52" ry="11" fill="#0F6F72" opacity=".55" />
    {/* head */}
    <g className="head">
      <path d="M78 92 C62 50 64 22 74 14 C88 10 116 34 128 62Z" fill={l('orange')} /><path d="M222 92 C238 50 236 22 226 14 C212 10 184 34 172 62Z" fill={l('orange')} />
      <path d="M84 74 C76 48 76 34 80 28 C90 30 106 46 114 62Z" fill={l('choc')} /><path d="M216 74 C224 48 224 34 220 28 C210 30 194 46 186 62Z" fill={l('choc')} />
      <path d="M150 48 C206 48 236 86 234 130 C233 150 246 156 240 166 C228 196 192 212 150 212 C108 212 72 196 60 166 C54 156 67 150 66 130 C64 86 94 48 150 48Z" fill={g('orange')} />
      <path d="M150 128 C166 108 196 116 214 134 C226 146 244 150 240 166 C228 196 192 212 150 212 C108 212 72 196 60 166 C56 150 74 146 86 134 C104 116 134 108 150 128Z" fill={g('cream')} />
      <ellipse cx="88" cy="158" rx="19" ry="13" fill="url(#blush)" /><ellipse cx="212" cy="158" rx="19" ry="13" fill="url(#blush)" />
      <Eye x={112} y={118} r={17} look={look} shut={blink || mood === 'sleep'} mood={mood === 'cheer' ? 'happy' : ''} /><Eye x={188} y={118} r={17} look={look} shut={blink || mood === 'sleep'} mood={mood === 'cheer' ? 'happy' : ''} />
      <path d={mood === 'think' ? 'M94 92 q16 -10 32 -2 M174 84 q16 -6 32 6' : 'M95 93 q16 -11 31 -4 M174 89 q15 -7 31 4'} stroke="#B5511A" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M134 142 Q150 134 166 142 Q168 152 150 160 Q132 152 134 142Z" fill={l('choc')} /><Glint x={144} y={144} w={6} h={3} o={.9} />
      <Mouth v={mv} x={150} y={180} s={1.06} />
      <Glint x={112} y={76} w={34} h={18} r={-28} o={.5} />
    </g>
    {/* helmet */}
    <circle cx="150" cy="122" r="118" fill="url(#glass)" stroke="#fff" strokeOpacity=".9" strokeWidth="5" />
    <path d="M66 74 Q88 34 128 22" stroke="#fff" strokeWidth="11" strokeLinecap="round" fill="none" opacity=".85" /><circle cx="56" cy="98" r="6" fill="#fff" opacity=".85" /><path d="M240 176 Q222 204 196 218" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".5" />
    {mood === 'listen' ? <g stroke={INK} strokeWidth="7" fill="none" strokeLinecap="round" opacity=".55" className="ears"><path d="M18 96 q-14 26 0 52" /><path d="M0 82 q-22 40 0 80" /></g> : null}
  </svg>
}
/* Blinks, looks about, and moves its mouth in time with the sound that is playing. */
export function LiveAstro({ mood = 'idle', talk = null, ...p }) {
  const [b, setB] = useState(false), [v, setV] = useState(null), [look, setLook] = useState([0, 0])
  useEffect(() => { let t, q; const go = () => { t = setTimeout(() => { setB(true); q = setTimeout(() => { setB(false); go() }, 130) }, 2200 + Math.random() * 2600) }; go(); return () => { clearTimeout(t); clearTimeout(q) } }, [])
  useEffect(() => { const t = setInterval(() => setLook([Math.random() * 2 - 1, Math.random() * 1.2 - .6]), 2300); return () => clearInterval(t) }, [])
  useEffect(() => { if (!talk) return; return talk(setV) }, [talk])
  return <Astro mood={v != null && mood === 'sleep' ? 'idle' : mood} v={v} blink={b} look={mood === 'listen' ? [0, .1] : look} {...p} />
}
