import { useEffect, useState } from 'react'
import { get } from './store.js'
/* Saves the voice packs and pictures on the device, a few at a time, so Astro works with no internet. */
const NAME = 'astro-media-1', S = { state: 'none', pct: 0, mb: 0, on: false }, subs = new Set(); let list = null, run = 0
const tell = p => { Object.assign(S, p); subs.forEach(f => f()) }
export const mediaUrl = (path, v) => path + (v ? '?v=' + v : '')
const can = () => !window.ASTRO_BUNDLE && 'caches' in window && 'serviceWorker' in navigator && (location.protocol === 'https:' && !/claudeusercontent|claude\.ai/.test(location.hostname) || location.hostname === 'localhost')
async function files() {
  if (!list) list = await fetch('files.json', { cache: 'no-cache' }).then(r => r.json())
  const a = get().acc, sid = get().sid, rank = f => /\/core/.test(f) ? 0 : /\/words/.test(f) ? 1 : f.startsWith('pics') ? 2 : f.includes('/s-' + sid + '.') ? 3 : /letters|talk/.test(f) ? 4 : /\/s-/.test(f) ? 5 : 6
  return list.filter(([f]) => !f.startsWith('audio/') || f.startsWith('audio/' + a + '/')).sort((x, y) => rank(x[0]) - rank(y[0]))
}
export async function checkOffline() {
  if (!can()) return tell({ state: 'none' })
  try {
    const L = await files(), c = await caches.open(NAME), have = new Set((await c.keys()).map(r => { const u = new URL(r.url); return u.pathname.split('/').slice(-3).join('/').replace(/^.*?(audio|pics)\//, '$1/') + u.search }))
    const miss = L.filter(([f, n, v]) => !have.has(mediaUrl(f, v))), all = L.reduce((a, x) => a + x[1], 0), left = miss.reduce((a, x) => a + x[1], 0)
    if (!S.on) tell({ state: miss.length ? 'part' : 'ready', mb: Math.max(1, Math.round(left / 1e6)), pct: Math.round((1 - left / all) * 100) })
    return { c, miss, all, left }
  } catch (e) { tell({ state: 'none' }) }
}
export async function saveAll() {
  if (S.on) return; const q = await checkOffline(); if (!q || !q.miss.length) return
  const me = ++run; let left = q.left, bad = 0; tell({ on: true, state: 'busy' }); const todo = q.miss.slice()
  const work = async () => { while (todo.length && me === run && bad < 6) { const [f, n, v] = todo.shift(), u = mediaUrl(f, v); try { const r = await fetch(u); if (!r.ok) throw 0; if (navigator.serviceWorker.controller) await r.arrayBuffer(); else await q.c.put(u, r); left -= n; tell({ pct: Math.min(99, Math.round((1 - left / q.all) * 100)) }) } catch (e) { bad++; await new Promise(r => setTimeout(r, 1500)) } } }
  await Promise.all([work(), work(), work()]); if (me !== run) return
  S.on = false; try { navigator.storage && navigator.storage.persist && navigator.storage.persist() } catch (e) { } await checkOffline()
}
export const stopSaving = () => { run++; S.on = false }
/* starts by itself on a normal connection; never on one marked "save data" */
export function autoSave() { if (!can()) return; const k = navigator.connection; if (k && (k.saveData || /2g|3g/.test(k.effectiveType || ''))) return checkOffline(); setTimeout(() => navigator.onLine && saveAll(), 9000) }
export function useOffline() { const [, r] = useState(0); useEffect(() => { const f = () => r(n => n + 1); subs.add(f); checkOffline(); return () => subs.delete(f) }, []); return { ...S, start: saveAll } }
/* install button, where the browser offers one */
let evt = null, done = false; const isubs = new Set()
if (typeof window !== 'undefined') { addEventListener('beforeinstallprompt', e => { e.preventDefault(); evt = e; isubs.forEach(f => f()) }); addEventListener('appinstalled', () => { evt = null; done = true; isubs.forEach(f => f()) }) }
export function useInstall() { const [, r] = useState(0); useEffect(() => { const f = () => r(n => n + 1); isubs.add(f); return () => isubs.delete(f) }, []); const solo = matchMedia('(display-mode: standalone)').matches || navigator.standalone; return { can: !!evt, done: done || solo, go: () => { evt && evt.prompt(); evt = null; r(n => n + 1) } } }
