import { useEffect, useMemo, useRef, useState } from 'react'
import { LuArrowLeft, LuArrowRight, LuHouse } from 'react-icons/lu'
import { useBox, useStage, Round, Pic, Top, Dots, AstroButton, Rainfall, Burst, Pill, Fit, useLater } from './ui.jsx'
import { Back, Front } from './scene.jsx'
import { Place } from './games.jsx'
import { sfx, Talk } from './audio.js'
import { useS, set, get } from './store.js'
import { shuffle, ui } from './data.js'
/* 72 stickers, most fun first, no two alike */
export const STICK = 'rocket unicorn dragon astronaut dinosaur=sauropod alien lion crown racing-car butterfly dolphin robot octopus rainbow tiger birthday-cake owl spaceship=flying-saucer panda whale=spouting-whale parrot train=locomotive mermaid=woman-merpeople fox monkey ice-cream=soft-ice-cream helicopter penguin castle elephant pizza kangaroo tractor turtle guitar koala hot-air=balloon peacock fire-engine crab wizard=man-mage giraffe donut=doughnut swan ship=passenger-ship hedgehog ferris-wheel flamingo trophy shark mammoth motorcycle seal cupcake raccoon speedboat frog bee=honeybee police-car sloth teddy-bear llama digger=tram snail camel drum hippo=hippopotamus lobster kite dodo treasure=gem-stone sunflower'.split(' ').map(x => x.split('=').pop())
const PAGES = ['space', 'sea', 'jungle', 'castle', 'beach', 'town']
const spots = i => { const k = i % 12; return [12 + (k % 4) * 25 + (k > 3 && k < 8 ? 6 : 0), 26 + Math.floor(k / 4) * 24] }
export const giveSticker = i => set(s => ({ stk: [...s.stk, { i, pg: null }] }))
export function Album({ onHome, onDone }) {
  const st = useS(), [pg, setPg] = useState(() => { const n = PAGES.map((_, k) => st.stk.filter(s => s.pg === k).length), k = n.findIndex(x => x < 9); return onDone && k > 0 ? k : 0 }), [ref, b] = useBox(), [drag, setDrag] = useState(null), { tall } = useStage()
  const here = st.stk.map((s, k) => ({ ...s, k })).filter(s => s.pg === pg), tray = st.stk.map((s, k) => ({ ...s, k })).filter(s => s.pg == null)
  const down = (e, k) => { e.preventDefault(); sfx('tap'); const x0 = e.clientX, y0 = e.clientY, loose = st.stk[k].pg == null, m = ev => { const r = ref.current.getBoundingClientRect(); setDrag({ k, x: ev.clientX, y: ev.clientY, over: ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom }) }, up = ev => { removeEventListener('pointermove', m); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); const r = ref.current.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 100, y = (ev.clientY - r.top) / r.height * 100; const inside = x > 0 && x < 100 && y > 0 && y < 100; if (ev.type === 'pointerup' && loose && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 14) quick({ k }); else if (ev.type === 'pointerup') { sfx(inside ? 'pop' : 'back'); set(s => ({ stk: s.stk.map((q, j) => j === k ? inside ? { ...q, pg, x: Math.round(x), y: Math.round(y) } : { ...q, pg: null } : q) })) } setDrag(null) }; m(e); addEventListener('pointermove', m); addEventListener('pointerup', up); addEventListener('pointercancel', up) }
  const quick = s => { const n = here.length, [x, y] = spots(n); set(o => ({ stk: o.stk.map((q, j) => j === s.k ? { ...q, pg, x, y } : q) })); sfx('pop') }
  return <div className="screen album"><Top onHome={onDone || onHome} label={onDone ? 'Go on' : 'Go home'} right={onDone ? <Pill c="sun" s={.92} icon={LuArrowRight} label="Go on" className={tray.length ? '' : 'pulse'} onClick={onDone}>Go on</Pill> : <span className="count"><b>{st.stk.length}</b> of {STICK.length}</span>} />
    <div className="albumpage" ref={ref}>{b ? <svg width={b.w} height={b.h} viewBox={`0 0 ${b.w} ${b.h}`} aria-hidden="true"><Back bg={PAGES[pg]} W={b.w} H={b.h} /><Front bg={PAGES[pg]} W={b.w} H={b.h} /></svg> : null}
      {here.map(s => drag && drag.k === s.k ? null : <button type="button" key={s.k} className="stick" style={{ left: s.x + '%', top: s.y + '%' }} aria-label={STICK[s.i % STICK.length].replace(/-/g, ' ') + ' sticker'} onPointerDown={e => down(e, s.k)}><Pic p={STICK[s.i % STICK.length]} s={9} /></button>)}</div>
    <div className="traybar"><Round c="sun" s={6} icon={LuArrowLeft} label="Page back" dis={!pg} snd="flip" onClick={() => setPg(pg - 1)} /><div className="tray">{tray.length ? tray.map(s => drag && drag.k === s.k ? <span key={s.k} className="stick gap" /> : <button type="button" key={s.k} className="stick" aria-label={'Put the ' + STICK[s.i % STICK.length].replace(/-/g, ' ') + ' in the picture'} onPointerDown={e => { if (e.pointerType === 'mouse' || e.isPrimary) down(e, s.k) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') quick(s) }}><Pic p={STICK[s.i % STICK.length]} s={6.6} /></button>) : <p className="fine">{st.stk.length ? 'All of your stickers are in the pictures!' : 'Finish an adventure to win a sticker.'}</p>}</div><Round c="sun" s={6} icon={LuArrowRight} label="Next page" dis={pg >= PAGES.length - 1} snd="flip" onClick={() => setPg(pg + 1)} /></div>
    {drag ? <div className="dragging" style={{ left: drag.x, top: drag.y }}><Pic p={STICK[st.stk[drag.k].i % STICK.length]} s={10} /></div> : null}</div>
}
/* three presents, one choice */
const freeOnes = st => { const have = new Set(st.stk.map(s => s.i % STICK.length)), free = STICK.map((_, i) => i).filter(i => !have.has(i)); return shuffle(free.length >= 3 ? free.slice(0, 14) : STICK.map((_, i) => i)) }
/* a child who leaves before opening a present still gets a sticker */
export const giveAny = () => giveSticker(freeOnes(get())[0])
export function Present({ onDone, onHome }) {
  const [got, setGot] = useState(null), { tall } = useStage(), wait = useLater(), opts = useMemo(() => freeOnes(get()).slice(0, 3), [])
  const take = k => { if (got != null) return; setGot(k); giveSticker(opts[k]); sfx('spark'); wait(() => sfx('win'), 380) }
  return <div className="screen present"><Place bg="hill" /><Rainfall on={got != null} n={50} /><Top onHome={() => { if (got == null) giveAny(); onHome() }} label="Go home" icon={LuHouse} />
    {got == null ? <Fit key="a" className="gap3"><AstroButton say="present" mood="cheer" s={tall ? 15 : 12} side={tall ? 'up' : 'right'} /><div className="trio gifts">{opts.map((o, k) => <button type="button" key={k} className="giftbtn bob" style={{ animationDelay: k * .25 + 's' }} aria-label={'Present ' + (k + 1)} onClick={() => take(k)}><Pic p="wrapped-gift" s={13} style={{ filter: `hue-rotate(${[0, 130, 230][k]}deg)` }} /></button>)}</div></Fit>
      : <Fit key="b" className="pairrow"><div className="won"><Burst go={1} n={24} /><Pic p={STICK[opts[got]]} s={tall ? 26 : 23} className="popin big" /></div><div className="wonside"><AstroButton say="sticker" mood="cheer" s={11} /><Pill c="sun" s={1.5} icon={LuArrowRight} label="Put the sticker in the album" className="pulse" onClick={onDone}>Stick it!</Pill></div></Fit>}</div>
}
