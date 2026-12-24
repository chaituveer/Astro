/* Where pictures come from: one file each on the website, or all in one bundle where that is set (window.ASTRO_BUNDLE). */
let P = null
export const picUrl = n => { if (!P) return 'pics/' + n + '.webp'; const e = P.h[n]; if (!e) return ''; return e.u || (e.u = URL.createObjectURL(new Blob([P.b.slice(P.o + e[0], P.o + e[0] + e[1])], { type: 'image/webp' }))) }
export async function openBundle() {
  const b = await fetch(window.ASTRO_BUNDLE).then(r => { if (!r.ok) throw new Error('pictures ' + r.status); return r.arrayBuffer() }), n = new DataView(b).getUint32(0, true)
  P = { h: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), b, o: 4 + n }
}
