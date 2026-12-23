import { createRoot } from 'react-dom/client'
import { PaintBox, Mouth } from './paint.jsx'
import { Astro } from './astro.jsx'
import { Friend, FRIENDS } from './friends.jsx'
import { Scene, Defs } from './scene.jsx'
import { MouthSide, MouthFront, SHAPE } from './mouth.jsx'
import C from '../../data/content.json'
function G() {
  const q = new URLSearchParams(location.search).get('p') || 'friends'
  return <div style={{ background: '#8fd6ea', minHeight: '100vh', padding: 10, font: '700 16px sans-serif' }}><PaintBox /><Defs />
    {q === 'friends' ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 6 }}>{FRIENDS.map((f, i) => <div key={f}><Friend id={f} stage={1 + i % 4} m={i % 3 === 1 ? 20 : 0} /><center>{f}</center></div>)}</div> : null}
    {q === 'astro' ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 30, padding: 20 }}>{['idle', 'happy', 'listen', 'think', 'cheer', 'sleep', 'point'].map(f => <div key={f}><Astro mood={f} /><center>{f}</center></div>)}</div> : null}
    {q === 'mouth' ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 6 }}>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 20, 21, 22, 23].map(f => <div key={f}><svg viewBox="-40 -40 80 80" width="100%"><rect x="-40" y="-40" width="80" height="80" fill="#FFE3C8" /><Mouth v={f} /></svg><center>{f}</center></div>)}</div> : null}
    {q === 'side' ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8,1fr)', gap: 6 }}>{Object.keys(SHAPE).map(f => <div key={f}><MouthSide id={f} play={false} /><MouthFront id={f} /><center>{f}</center></div>)}</div> : null}
    {q === 'icon' ? <div id="icon" style={{ position: 'fixed', inset: 0, background: 'radial-gradient(circle at 35% 25%,#FFF1A8,#FFC83A 55%,#F2992A)', overflow: 'hidden' }}><div style={{ position: 'absolute', left: '50%', top: new URLSearchParams(location.search).get('m') ? '19%' : '9%', width: new URLSearchParams(location.search).get('m') ? '66%' : '84%', transform: 'translateX(-50%)' }}><Astro mood="happy" /></div></div> : null}
    {q === 'scenes' ? <div style={{ display: 'grid', gridTemplateColumns: `repeat(${new URLSearchParams(location.search).get('c') || 4},1fr)`, gap: 5 }}>{(() => { const P = new URLSearchParams(location.search), st = C.stories.slice(+P.get('a') || 0, +P.get('b') || 2); return st.flatMap(s => s.pg.map((p, i) => <div key={s.id + i}><Scene sc={p.sc} W={+P.get('w') || 310} H={+P.get('h') || 230} /><div style={{ font: '12px sans-serif' }}>{s.t} {i + 1}</div></div>)) })()}</div> : null}
  </div>
}
createRoot(document.getElementById('root')).render(<G />)
