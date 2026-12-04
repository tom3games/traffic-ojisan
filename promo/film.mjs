import '../mute-auto.mjs'   // ブラウザでは音を出さない。音は記録して ffmpeg で後から重ねる
// X 用のプレイ動画。縦 1080x1920 を撮る（CLEAN=1 で字幕と締めを焼かない・横長に組む用）。node promo/film.mjs
// 筋: 指一本で赤と青に仕分け → コンボが伸びる → 早送りでレベルが上がって車だらけ → 最後にパトカーの上を指が通って「逮捕」→ 結果
// 遊びは bot（導火線の短い車から順に、指で運ぶ）。ゲームのファイルは変えない
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { serve, open, Recorder, mix, encode, inspect, stills } from '../../_shared/promo-film.mjs'

const ROOT = new URL('..', import.meta.url).pathname
const SLUG = 'traffic-ojisan', CLEAN = !!process.env.CLEAN, LV = +(process.env.LV || 7)
const TMP = process.env.FRAMES || join(tmpdir(), `${SLUG}-frames-${Date.now()}`)
const OUT_DIR = join(homedir(), 'Desktop/バカゲー動画'); mkdirSync(OUT_DIR, { recursive: true })

const srv = await serve(ROOT, { 'index.html': [['window.__toDbg = { get state(){ return state }, endGame, startGame };', 'window.__toDbg = { get state(){ return state }, endGame, startGame, RED, BLK, FLOOR, W, explode, zoneAt, placeBomb, cv, Bomb };']] })
const { b, p, errs } = await open({ chromium, port: srv.port, path: '/', ready: '__toReady', gpu: false })
await p.evaluate(() => {
  const F = window.__film
  F.hookSnd && F.hookSnd(); F.on()
  const st = document.createElement('style')
  st.textContent = '.__tap{position:fixed;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid rgba(20,20,20,.55);pointer-events:none;z-index:99999;animation:__tp .38s ease-out forwards}@keyframes __tp{from{transform:scale(.5);opacity:1}to{transform:scale(1.25);opacity:0}}#__fg{position:fixed;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:rgba(255,255,255,.45);border:3px solid rgba(20,20,20,.5);pointer-events:none;z-index:99999;display:none}#tmSupport,#affBox{display:none!important}'
  document.head.appendChild(st)
  const fg = document.createElement('div'); fg.id = '__fg'; document.body.appendChild(fg)
  const $ = s => document.querySelector(s)
  const toScr = (x, y) => { const cv = __toDbg.cv, r = cv.getBoundingClientRect(); return [r.left + x * r.width / cv.width, r.top + y * r.height / cv.height] }
  const ripEl = el => { const r = el.getBoundingClientRect(); rip(r.left + r.width / 2, r.top + r.height / 2) }
  const rip = (x, y) => { const d = document.createElement('div'); d.className = '__tap'; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d); window.setTimeout(() => d.remove(), 420) }
  F.ripEl = ripEl
  // 指: { b, sx, sy, tx, ty, t, dur } を1コマずつ進める
  F.bot = { cur: null, wait: 0, speed: 1, fail: false, failed: false }
  F.botTick = () => {
    const D = __toDbg, { RED, BLK, FLOOR, W, explode, zoneAt, placeBomb } = D
    const B = F.bot, s = __toDbg.state
    if (!s.running) { fg.style.display = 'none'; return }
    if (B.cur) {
      const c = B.cur; c.t++
      const k = Math.min(1, c.t / c.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
      const x = c.sx + (c.tx - c.sx) * e, y = c.sy + (c.ty - c.sy) * e
      if (c.b._dead) { s.dragging = null; B.cur = null; fg.style.display = 'none'; return }
      c.b.x = x; c.b.y = y
      const [X, Y] = toScr(x, y); fg.style.display = 'block'; fg.style.left = X + 'px'; fg.style.top = Y + 'px'
      if (c.cop && !c.cop._dead) { const dx = x - c.cop.x, dy = y - c.cop.y; if (dx * dx + dy * dy < (c.cop.r + 6) ** 2) { s.dragging = null; B.cur = null; fg.style.display = 'none'; explode(c.cop); B.failed = true; window.__film.rec.push({ k: 'p', t: window.__film.t(), url: 'horn-2.mp3', vol: 0.9, rate: 1, off: 0 }); return } }
      if (k >= 1) { s.dragging = null; B.cur = null; fg.style.display = 'none'; const z = zoneAt(c.b.x, c.b.y); if (z) placeBomb(c.b, z); else { c.b.state = 'wander'; c.b.pickTarget(FLOOR) } }
      return
    }
    if (B.wait-- > 0) return
    const live = s.bombs.filter(o => !o._dead && o.state !== 'placed' && o.x > 10 && o.x < W - 10 && o.y > FLOOR.y)
    // 金と紫はタップ
    const tapOne = live.find(o => o.type === 'gold' || o.type === 'purple')
    if (tapOne) { const [X, Y] = toScr(tapOne.x, tapOne.y); rip(X, Y); const sx = tapOne.x, sy = tapOne.y; window.__film.tapAt = [sx, sy]; __toDbg.cv.dispatchEvent(new MouseEvent('mousedown', { clientX: X, clientY: Y, bubbles: true })); window.dispatchEvent(new MouseEvent('mouseup', { clientX: X, clientY: Y, bubbles: true })); B.wait = 6; return }
    const cars = live.filter(o => o.type === 'red' || o.type === 'black').sort((a, b) => a.fuseLeft - b.fuseLeft)
    const o = cars[0]; if (!o) return
    const Z = o.type === 'red' ? RED : BLK
    let tx = Z.x + Z.w * (0.3 + Math.random() * 0.4), ty = Z.y + Z.h * (0.35 + Math.random() * 0.3), cop = null
    if (B.fail) {   // わざとパトカーの上を通す
      cop = s.bombs.find(q => !q._dead && q.type === 'brown' && q.x > 30 && q.x < W - 30)
      if (cop) { tx = cop.x + (cop.x - o.x) * 0.6; ty = cop.y + (cop.y - o.y) * 0.6 }
    }
    o.state = 'drag'; s.dragging = o; s.bombs.splice(s.bombs.indexOf(o), 1); s.bombs.push(o)
    const [X, Y] = toScr(o.x, o.y); rip(X, Y)
    const dist = Math.hypot(tx - o.x, ty - o.y)
    B.cur = { b: o, sx: o.x, sy: o.y, tx, ty, t: 0, dur: Math.max(6, Math.round(dist / (cop ? 14 : 22 * B.speed))), cop }
    B.wait = cop ? 0 : Math.max(1, Math.round(5 / B.speed))
  }
  F.cap = (txt, top) => { let c = $('#__cap'); if (!txt) { c && c.remove(); return } if (!c) { c = document.createElement('div'); c.id = '__cap'; document.body.appendChild(c) } c.innerHTML = txt; c.style.cssText = `position:fixed;left:16px;right:16px;top:${top};z-index:99998;text-align:center;font:400 26px 'DotGothic16',sans-serif;color:#fff;background:rgba(20,20,30,.84);padding:10px 12px;border-radius:12px;pointer-events:none;line-height:1.35` }
})
const tick = (F, a) => {
  const vis = s => { const e = document.querySelector(s); return !!e && !e.classList.contains('hidden') && !e.hidden && e.getClientRects().length > 0 }
  for (const id of ['#dailyOk', '#howtoClose']) if (vis(id)) document.querySelector(id).click()
  { const m = document.querySelector('#langMenu'); if (m) m.style.display = 'none' }
  if (vis('#gameover') && !F.bgmOff) { F.bgmOff = 1; F.rec.push({ k: 'l', t: F.t(), slot: 'bgm', url: null, vol: 0, fade: 0.4 }) }
  F.botTick()
  const s = __toDbg.state
  if (F.cid !== a.id) { F.cid = a.id; F.cn = 0 } F.cn++
  return !!(0, eval)('(function(s,F,vis){const N=n=>F.cn>=n;return ' + a.cond + '})')(s, F, vis)
}
const rec = new Recorder(p, TMP)
const segs = []; let sid = 0
const seg = async (name, cond, o = {}) => { const id = ++sid; const t0 = rec.sec; await rec.run(tick, { max: 30 * (o.max || 60), ff: !!o.ff, arg: { cond, id } }); segs.push([name, o.ff ? 'ff' : 'rec', +t0.toFixed(2), +rec.sec.toFixed(2)]); console.log(name, rec.sec.toFixed(2), await p.evaluate(() => { const s = __toDbg.state; return `lv${s.level} score${s.score} combo${s.combo} run${s.running}` })) }

if (!CLEAN) await p.evaluate(() => window.__film.cap('ブチギレ渋滞を<br>指一本で何台さばける？', '40%'))
await seg('ホーム', 'N(40)', { max: 3 })
await p.evaluate(() => { const b = document.querySelector('#startBtn'); window.__film.ripEl(b); b.click(); const F = window.__film; F.rec.push({ k: 'l', t: F.t(), slot: 'bgm', url: 'bgm-stage.mp3', vol: 0.45, fade: 0.3 }) })
if (!CLEAN) await p.evaluate(() => window.__film.cap('ブチギレ渋滞を<br>指一本で何台さばける？', '2%'))
await seg('序盤', 'N(140)', { max: 12 })
await p.evaluate(() => window.__film.cap(''))
await p.evaluate(() => { window.__film.bot.speed = 1.6 })
await seg('ff 車が増えるまで', `s.level>=${LV}`, { ff: true, max: 240 })
await seg('車だらけ', 'N(270)', { max: 12 })
await p.evaluate(() => { window.__film.bot.fail = true; const s = __toDbg.state; if (!s.bombs.some(q => !q._dead && q.type === 'brown')) { const b = new __toDbg.Bomb('brown', 'left', 0.35); s.bombs.push(b) } })
await seg('パトカー', 'F.bot.failed && N(10)', { max: 15 })
await seg('逮捕〜結果', 'vis("#gameover") && N(120)', { max: 10 })
if (!CLEAN) {
  await p.evaluate(() => { const c = document.createElement('div'); c.textContent = 'トラフィックおじさん'; c.style.cssText = "position:fixed;left:0;right:0;top:40%;z-index:99998;text-align:center;font:400 34px 'DotGothic16',sans-serif;color:#fff;-webkit-text-stroke:3px #1a1a24;paint-order:stroke;pointer-events:none"; document.body.appendChild(c); const d = document.createElement('div'); d.textContent = 'ブラウザでも iPhone アプリでも'; d.style.cssText = "position:fixed;left:0;right:0;top:48%;z-index:99998;text-align:center;font:400 24px 'DotGothic16',sans-serif;color:#fff;pointer-events:none"; document.body.appendChild(d); const v = document.createElement('div'); v.style.cssText = 'position:fixed;inset:0;z-index:99997;background:rgba(14,14,20,.86)'; document.body.appendChild(v) })
  await seg('題名の一枚', 'N(48)', { max: 3 })
}
console.log(JSON.stringify(segs)); writeFileSync(join(TMP, 'segs.json'), JSON.stringify(segs))
const log = await p.evaluate(() => ({ rec: window.__film.rec, gains: window.__film.gains, st: (({ level, score }) => ({ level, score }))(__toDbg.state) }))
console.log(JSON.stringify(log.st), errs)
await b.close(); srv.close()
const dur = rec.sec
const wav = join(TMP, 'mix.wav'), out = CLEAN ? join(TMP, 'portrait.mp4') : join(OUT_DIR, `${SLUG}-x-1080x1920.mp4`)
mix({ rec: log.rec, gains: log.gains, dur, root: ROOT, out: wav })
encode({ frames: TMP, wav, out })
console.log(JSON.stringify({ out, info: inspect(out), stills: stills(out, [1, 5, 10, dur / 2, dur - 6, dur - 3, dur - 0.8], join(TMP, 'still')) }, null, 1))
