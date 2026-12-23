import { useEffect, useRef, useState } from 'react'
import { audio, wake, Talk } from './audio.js'
import { set } from './store.js'
/* ── sound in ── All of this happens on the device. Nothing is recorded to a file and nothing is sent anywhere. */
const M = { on: false, state: 'off', why: '', level: 0, stream: null, node: null, an: null, pcm: null, w: 0, rate: 48000, subs: new Set(), floor: -62 }
const tell = () => M.subs.forEach(f => f())
export const micState = () => M.state
export const canMic = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext))
const RING = 8
const WORK = 'class T extends AudioWorkletProcessor{process(i){const x=i[0][0];if(x)this.port.postMessage(x.slice(0));return true}}registerProcessor("tap",T)'
export async function openMic() {
  if (M.state === 'on') return true; if (!canMic()) { M.state = 'none'; M.why = 'none'; tell(); return false }
  M.state = 'asking'; tell()
  try {
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record' } catch (e) { }
    const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
    const A = wake(); if (A.state !== 'running') await A.resume().catch(() => { })
    const src = A.createMediaStreamSource(st), an = A.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0; src.connect(an)
    M.stream = st; M.src = src; M.an = an; M.rate = A.sampleRate; M.pcm = new Float32Array(Math.round(A.sampleRate * RING)); M.w = 0; M.floor = -62; M.state = 'on'; M.why = ''
    const push = x => { const p = M.pcm, n = p.length; for (let i = 0; i < x.length; i++) p[(M.w + i) % n] = x[i]; M.w += x.length }
    try { const u = URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })); await A.audioWorklet.addModule(u); const n = new AudioWorkletNode(A, 'tap', { numberOfOutputs: 1 }); n.port.onmessage = e => push(e.data); src.connect(n); const z = A.createGain(); z.gain.value = 0; n.connect(z); z.connect(A.destination); M.node = n }
    catch (e) { const n = A.createScriptProcessor(2048, 1, 1); n.onaudioprocess = e => push(e.inputBuffer.getChannelData(0)); src.connect(n); n.connect(A.destination); M.node = n }
    st.getAudioTracks()[0].onended = () => closeMic('gone'); set({ mic: 'yes' }); run(); tell(); return true
  } catch (e) { M.state = 'blocked'; M.why = e && e.name || ''; set({ mic: 'no' }); try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (x) { } tell(); return false }
}
export function closeMic(why = '') { if (M.stream) M.stream.getTracks().forEach(t => t.stop()); try { M.src.disconnect(); M.node.disconnect() } catch (e) { } M.stream = null; M.level = 0; if (M.state === 'on') M.state = 'off'; M.why = why; clearInterval(M.t); try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) { } tell() }
/* the last stretch of sound, for "hear yourself" */
export function lastSound(sec, endAgo = 0) { if (!M.pcm) return null; const n = M.pcm.length, e = Math.max(0, M.w - Math.round(endAgo * M.rate)), len = Math.min(Math.round(sec * M.rate), n - 4096, e), o = new Float32Array(len); for (let i = 0; i < len; i++) o[i] = M.pcm[(e - len + i) % n]; return { pcm: o, rate: M.rate } }
/* ── listening for a turn ──
   A turn starts when the sound rises clearly above the room, holds long enough to be speech, and ends in a short silence.
   A clap or a bang is too short and has no voice in it, so it does not count. */
let buf, L = null
function pitch(x, sr) { /* voice check: how strongly does the wave repeat between 80 and 500 Hz */
  let best = 0, lag = 0, e0 = 0; const n = 1024; for (let i = 0; i < n; i++) e0 += x[i] * x[i]; if (e0 < 1e-7) return [0, 0]
  for (let l = Math.floor(sr / 500); l < Math.min(n, sr / 80); l += 2) { let s = 0, e = 0; for (let i = 0; i < n; i += 2) { s += x[i] * x[i + l]; e += x[i + l] * x[i + l] } const r = s / Math.sqrt(e0 * .5 * e + 1e-12); if (r > best) { best = r; lag = l } }
  return [best, lag ? sr / lag : 0]
}
function run() {
  buf = new Float32Array(M.an.fftSize); let on = false, t0 = 0, last = 0, voiced = 0, peak = -99, hist = [], warm = performance.now() + 250, sum = 0, cnt = 0
  clearInterval(M.t); let prev = performance.now()
  M.t = setInterval(() => {
    const now = performance.now(), dt = Math.min(.1, (now - prev) / 1000); prev = now
    M.an.getFloatTimeDomainData(buf); let s = 0; const n = 1024, o = buf.length - n; for (let i = o; i < buf.length; i++) s += buf[i] * buf[i]
    const db = 10 * Math.log10(s / n + 1e-10); const deaf = Talk.deaf()
    if (now < warm) { M.floor = Math.max(-75, Math.min(-34, db)); return }
    if (!deaf && !on) M.floor = db < M.floor ? M.floor + (db - M.floor) * .25 : M.floor + Math.min(db - M.floor, 5 * dt)
    M.floor = Math.max(-78, Math.min(-30, M.floor)); const up = db - M.floor
    M.db = db; M.up = up; M.level = deaf ? 0 : Math.max(0, Math.min(1, (up - 4) / 34))
    const [rep, hz] = up > 7 ? pitch(buf, M.rate) : [0, 0]; M.rep = rep; M.hz = rep > .55 ? hz : 0
    M.subs.forEach(f => f.frame && f.frame(M, dt))
    const C = L; if (!C || deaf) { on = false; hist = []; return }
    const gate = Math.max(9, C.gate || 0), hot = up > gate && db > -58
    if (!on) { hist.push(hot ? 1 : 0); if (hist.length > 5) hist.shift(); if (hist.reduce((a, b) => a + b, 0) >= 3) { on = true; t0 = now - 90; last = now; voiced = rep > .5 ? 2 : 0; peak = db; sum = 0; cnt = 0; C.onStart && C.onStart() } return }
    if (up > gate - 3.5) last = now; if (rep > .5) voiced++; peak = Math.max(peak, db); sum += up; cnt++
    const len = last - t0, gap = now - last
    if (gap > (C.gap || 340) || len > 9000) {
      on = false; hist = []; const min = C.min || 170, ok = len >= min && (C.breath || voiced >= Math.min(5, 2 + min / 200))
      const take = lastSound((len + 260 + gap) / 1000, Math.max(0, (gap - 140) / 1000)); const info = { ms: len, voiced, peak, loud: sum / Math.max(1, cnt), take }
      if (ok) C.onSay && C.onSay(info); else C.onShort && C.onShort(info)
    }
  }, 22)
}
/* the current screen asks for turns through this hook */
export function useMic() { const [, r] = useState(0); useEffect(() => { const f = () => r(n => n + 1); M.subs.add(f); return () => M.subs.delete(f) }, []); return M.state }
export function useListen(active, opts) {
  const o = useRef(opts); o.current = opts
  useEffect(() => { if (!active) return; const me = { get gate() { return o.current.gate }, get gap() { return o.current.gap }, get min() { return o.current.min }, get breath() { return o.current.breath }, onStart: () => o.current.onStart && o.current.onStart(), onSay: i => o.current.onSay && o.current.onSay(i), onShort: i => o.current.onShort && o.current.onShort(i) }; L = me; return () => { if (L === me) L = null } }, [active])
}
/* every frame of sound, for meters and games that follow the voice */
export function useFrames(active, fn) { const r = useRef(fn); r.current = fn; useEffect(() => { if (!active) return; const f = () => { }; f.frame = (m, dt) => r.current(m, dt); M.subs.add(f); return () => M.subs.delete(f) }, [active]) }
export const mic = M
