/* Paint box: every colour in the app is a little clay ramp (light, middle, shade) shared by all drawings. */
export const RAMP = {
  coral: ['#FFC0AE', '#FF7262', '#D64550'], pink: ['#FFCFE4', '#FF82B8', '#D84E90'], sun: ['#FFF4B5', '#FFD044', '#EE9F1B'],
  orange: ['#FFD6A6', '#FF9A3D', '#DE6B1C'], grass: ['#DCF7A6', '#93D552', '#56A43A'], teal: ['#B4F5EE', '#31C6B8', '#138B8A'],
  sky: ['#CDF1FF', '#5EC6F4', '#2A8CCD'], blue: ['#C5DAFF', '#5F91F2', '#335CC4'], violet: ['#E2D3FF', '#A07EEE', '#6A47C2'],
  plum: ['#A98BD0', '#5E3F8E', '#3B2352'], cream: ['#FFFFFF', '#FFF4E0', '#EED9B8'], white: ['#FFFFFF', '#F3F5FC', '#C6CFE6'],
  grey: ['#EDF0F8', '#B9C2D8', '#7F8BAA'], brown: ['#DDAE84', '#A86C44', '#744328'], mint: ['#E3FCEF', '#93E5C2', '#4DB68D'],
  lime: ['#F3FFBC', '#C9EA50', '#8CB521'], red: ['#FFB5AD', '#F2544F', '#B52E3B'], rose: ['#FFDDE2', '#FFA3B5', '#E26A86'],
  sand: ['#FFF0CC', '#F9D793', '#DDAE62'], night: ['#6E6BC9', '#3C3A8F', '#1F1D56'], ice: ['#FFFFFF', '#DDF2FF', '#9CC9EC'],
  choc: ['#A8765A', '#6B4433', '#45291E'], lilac: ['#F3E9FF', '#CDB4F4', '#9A7AD6'], leaf: ['#A5E58A', '#4FB553', '#2B7F43'],
}
export const INK = '#3B2352'
export const g = n => `url(#g-${n})`
export const l = n => `url(#l-${n})`
export function PaintBox() {
  return <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><defs>
    {Object.entries(RAMP).map(([n, [a, b, c]]) => <radialGradient key={n} id={'g-' + n} cx=".34" cy=".26" r=".86">
      <stop offset="0" stopColor={a} /><stop offset=".5" stopColor={b} /><stop offset="1" stopColor={c} /></radialGradient>)}
    {Object.entries(RAMP).map(([n, [a, b, c]]) => <linearGradient key={n} id={'l-' + n} x1=".2" y1="0" x2=".6" y2="1">
      <stop offset="0" stopColor={a} /><stop offset=".45" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient>)}
    <radialGradient id="shade" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor={INK} stopOpacity=".34" /><stop offset=".6" stopColor={INK} stopOpacity=".16" /><stop offset="1" stopColor={INK} stopOpacity="0" /></radialGradient>
    <radialGradient id="glint" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".45" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#FFF6C9" stopOpacity=".95" /><stop offset=".35" stopColor="#FFE58A" stopOpacity=".55" /><stop offset="1" stopColor="#FFE58A" stopOpacity="0" /></radialGradient>
    <radialGradient id="blush" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#FF5C8A" stopOpacity=".55" /><stop offset="1" stopColor="#FF5C8A" stopOpacity="0" /></radialGradient>
    <radialGradient id="glass" cx=".36" cy=".3" r=".78"><stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset=".5" stopColor="#CFF3FF" stopOpacity=".03" /><stop offset=".84" stopColor="#A9E4FF" stopOpacity=".16" /><stop offset="1" stopColor="#6FC3F0" stopOpacity=".6" /></radialGradient>
  </defs></svg>
}
/* a soft blob of light, used on top of clay shapes */
export const Glint = ({ x, y, w, h = w, r = 0, o = .8 }) => <ellipse cx={x} cy={y} rx={w} ry={h} transform={`rotate(${r} ${x} ${y})`} fill="url(#glint)" opacity={o} />
export const Shade = ({ x, y, w, h = 12, o = 1 }) => <ellipse cx={x} cy={y} rx={w} ry={h} fill="url(#shade)" opacity={o} />

/* ── mouths ── one drawing per mouth shape, so a face can really show how a sound is made.
   0 smile, 1 lips shut (p b m), 2 teeth on lip (f v), 3 tongue peeking (th), 4 tongue up (t d n), 5 teeth together (s z), 6 round with teeth (sh ch j),
   7 tongue back (k g ng h), 8 r, 9 oo/w, 10 ah, 11 eh, 12 ee, 13 oh, 14 uh, 15 l, 20 big happy, 21 wide open, 22 sad, 23 sleepy o */
export function Mouth({ v = 0, x = 0, y = 0, s = 1, lip = null }) {
  const D = '#5B1430', T = '#FF7A93', W = '#fff', L = lip || INK
  const st = { stroke: L, strokeWidth: 4.2, strokeLinecap: 'round', strokeLinejoin: 'round' }
  const hole = (w, h, r = h) => <rect x={-w} y={-h} width={2 * w} height={2 * h} rx={Math.min(w, r)} ry={Math.min(h, r)} fill={D} {...st} />
  let m
  switch (v) {
    case 1: m = <path d="M-19 1 Q-10 -3 0 1 Q10 -3 19 1" fill="none" {...st} strokeWidth="5.6" />; break
    case 2: m = <g>{hole(18, 8)}<rect x="-13" y="-8" width="26" height="9" rx="3" fill={W} /><path d="M-15 3 Q0 -2 15 3 Q12 13 0 13 Q-12 13 -15 3Z" fill={T} {...st} strokeWidth="3" /></g>; break
    case 3: m = <g>{hole(19, 9)}<rect x="-14" y="-9" width="28" height="7" rx="3" fill={W} /><path d="M-11 0 Q0 -4 11 0 L10 12 Q0 19 -10 12Z" fill={T} stroke="#D94C6E" strokeWidth="2" /></g>; break
    case 4: m = <g>{hole(18, 11)}<rect x="-13" y="-11" width="26" height="7" rx="3" fill={W} /><path d="M-9 11 Q-10 -4 0 -5 Q10 -4 9 11Z" fill={T} /></g>; break
    case 5: m = <g><rect x="-21" y="-9" width="42" height="18" rx="8" fill={W} {...st} /><path d="M-19 0 H19" stroke="#B9C2D8" strokeWidth="2.4" /><path d="M-10 -7V7M0 -7V7M10 -7V7" stroke="#DCE1EE" strokeWidth="1.6" /></g>; break
    case 6: m = <g><rect x="-14" y="-12" width="28" height="24" rx="12" fill={D} {...st} strokeWidth="6" /><rect x="-9.5" y="-8.5" width="19" height="8" rx="2.5" fill={W} /><rect x="-9" y="1" width="18" height="7" rx="2.5" fill={W} /></g>; break
    case 7: m = <g>{hole(17, 13, 13)}<path d="M-13 9 Q0 -5 13 9 Q8 13 0 13 Q-8 13 -13 9Z" fill={T} /></g>; break
    case 8: m = <g><rect x="-15" y="-11" width="30" height="22" rx="11" fill={D} {...st} strokeWidth="5" /><rect x="-9" y="-10" width="18" height="5" rx="2.5" fill={W} /><path d="M-9 8 Q0 -2 9 8 Q0 12 -9 8Z" fill={T} /></g>; break
    case 9: m = <ellipse rx="9" ry="9.5" fill={D} {...st} strokeWidth="6.4" />; break
    case 10: m = <g>{hole(20, 20, 18)}<rect x="-14" y="-20" width="28" height="7" rx="3" fill={W} /><ellipse cy="13" rx="13" ry="7" fill={T} /></g>; break
    case 11: m = <g>{hole(21, 12, 12)}<rect x="-15" y="-12" width="30" height="7" rx="3" fill={W} /><ellipse cy="8" rx="13" ry="4.5" fill={T} /></g>; break
    case 12: m = <g><path d="M-24 -6 Q0 -10 24 -6 Q20 11 0 11 Q-20 11 -24 -6Z" fill={D} {...st} /><path d="M-20 -5 Q0 -8.5 20 -5 L18 0 Q0 -2 -18 0Z" fill={W} /><path d="M-13 6 Q0 1 13 6 Q8 9.5 0 9.5 Q-8 9.5 -13 6Z" fill={T} /></g>; break
    case 13: m = <g><ellipse rx="13" ry="16" fill={D} {...st} strokeWidth="5" /><ellipse cy="10" rx="8" ry="4.5" fill={T} /></g>; break
    case 14: m = <g>{hole(15, 9, 9)}<ellipse cy="5" rx="9" ry="3.6" fill={T} /></g>; break
    case 15: m = <g>{hole(18, 14, 13)}<rect x="-13" y="-14" width="26" height="7" rx="3" fill={W} /><path d="M-10 14 Q-8 2 -4 -7 Q0 -11 4 -7 Q8 2 10 14Z" fill={T} /></g>; break
    case 20: m = <g><path d="M-25 -9 Q0 -5 25 -9 Q22 19 0 19 Q-22 19 -25 -9Z" fill={D} {...st} /><path d="M-20 -7 Q0 -4 20 -7 L18 -1 Q0 2 -18 -1Z" fill={W} /><path d="M-14 11 Q0 3 14 11 Q8 17 0 17 Q-8 17 -14 11Z" fill={T} /></g>; break
    case 21: m = <g><ellipse rx="27" ry="27" fill={D} {...st} /><path d="M-17 -19 Q0 -27 17 -19 L14 -13 Q0 -18 -14 -13Z" fill={W} /><ellipse cy="15" rx="17" ry="9" fill={T} /></g>; break
    case 22: m = <path d="M-14 6 Q0 -7 14 6" fill="none" {...st} />; break
    case 23: m = <ellipse rx="6" ry="7" fill={D} {...st} strokeWidth="3" />; break
    default: m = <path d="M-19 -4 Q-10 9 0 1 Q10 9 19 -4" fill="none" {...st} />
  }
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{m}</g>
}
/* ── eyes ── */
export function Eye({ x, y, r = 14, look = [0, 0], shut = false, mood, lash, white = '#fff', iris = INK }) {
  if (shut || mood === 'happy') return <path d={mood === 'happy' && !shut ? `M${x - r * .8} ${y + r * .3} Q${x} ${y - r * .9} ${x + r * .8} ${y + r * .3}` : `M${x - r * .8} ${y} Q${x} ${y + r * .7} ${x + r * .8} ${y}`} fill="none" stroke={INK} strokeWidth={r * .3} strokeLinecap="round" />
  return <g><ellipse cx={x} cy={y} rx={r} ry={r * 1.08} fill={white} /><ellipse cx={x + look[0] * r * .32} cy={y + look[1] * r * .32} rx={r * .66} ry={r * .74} fill={iris} />
    <circle cx={x + look[0] * r * .32 - r * .2} cy={y + look[1] * r * .32 - r * .3} r={r * .25} fill="#fff" /><circle cx={x + look[0] * r * .32 + r * .22} cy={y + look[1] * r * .32 + r * .26} r={r * .12} fill="#fff" opacity=".8" />
    {lash ? <path d={x < 0 ? `M${x - r * .95} ${y - r * .5} l${-r * .4} ${-r * .3} M${x - r * .6} ${y - r * .95} l${-r * .25} ${-r * .4}` : `M${x + r * .95} ${y - r * .5} l${r * .4} ${-r * .3} M${x + r * .6} ${y - r * .95} l${r * .25} ${-r * .4}`} stroke={INK} strokeWidth={r * .2} strokeLinecap="round" /> : null}</g>
}
