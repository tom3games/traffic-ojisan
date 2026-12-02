import './mute-auto.mjs'
// 韓国語の検査（2026-12-02）。node verify-ko.mjs（VPORT=番号で別ポート）。既存の verify.mjs は全ゲーム共通の通し（日本語）なので、韓国語はここ
import { chromium, webkit } from 'playwright'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
const ROOT = import.meta.dirname, PORT = Number(process.env.VPORT || 6761)
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ttf': 'font/ttf', '.ico': 'image/x-icon' }
const srv = createServer(async (q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const d = await readFile(join(ROOT, p)); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(d) } catch (e) { r.writeHead(404); r.end() } }).listen(PORT)
const URL0 = `http://localhost:${PORT}/`
let pass = 0, fail = 0; const results = []
async function t(name, fn) { try { const r = await fn(); if (r === false) throw new Error('false'); pass++; results.push(`ok   ${name}${r && r !== true ? '  ' + JSON.stringify(r) : ''}`) } catch (e) { fail++; results.push(`FAIL ${name}  ${e.message.split('\n')[0]}`) } }
const expect = (c, m) => { if (!c) throw new Error(typeof m === 'string' ? m : JSON.stringify(m)) }
const KANA = /.{0,8}[ぁ-んァ-ヶ一-龠「」（）].{0,8}/g
const NOLM = s => s
async function open(bt, opts = {}, q = '') {
  const ctx = await bt.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'ja-JP', ...opts })
  await ctx.route('https://apps.apple.com/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>store</title>' }))
  await ctx.addInitScript(() => { try { localStorage.clear(); const d = new Date(); localStorage.setItem('x', '1') } catch (e) {} })
  const p = await ctx.newPage(); p.errs = []
  p.on('pageerror', e => p.errs.push('pageerror ' + e.message))
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errs.push('console ' + m.text()) })
  await p.goto(URL0 + q); await p.waitForFunction(() => window.__toReady, null, { timeout: 15000 }); await p.waitForTimeout(600)
  const ok = await p.locator('#dailyOk').isVisible().catch(() => false); if (ok) await p.click('#dailyOk')
  return p
}
const jtext = async p => ((await p.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('#langMenu').forEach(e => e.remove()); document.body.appendChild(c); c.style.cssText = 'position:fixed;left:-9999px;top:0'; const t = c.innerText; c.remove(); return t })).match(KANA) || [])
const browser = await chromium.launch()
await t('韓国語: ?lang=ko で日本語が残らない（ホーム・おじさん・ショップ・遊び方・クレジット）・エラーなし', async () => {
  const p = await open(browser, { viewport: { width: 360, height: 640 } }, '?lang=ko')
  const bad = []
  for (const tab of ['main', 'uncle', 'shop']) { await p.click(`.tab[data-tab="${tab}"]`); await p.waitForTimeout(150); const k = await jtext(p); if (k.length) bad.push(tab + ':' + k.slice(0, 3).join('/')); await p.screenshot({ path: `${ROOT}/shots/ko-${tab}.png` }) }
  await p.click('.tab[data-tab="main"]')
  await p.click('#menuBtn'); await p.click('.mItem[data-action="howto"]'); await p.waitForTimeout(150); { const k = await jtext(p); if (k.length) bad.push('howto:' + k.slice(0, 3).join('/')); await p.screenshot({ path: `${ROOT}/shots/ko-howto.png` }); await p.click('#howtoClose') }
  await p.click('#menuBtn'); await p.click('.mItem[data-action="credit"]'); await p.waitForTimeout(150); { const k = await jtext(p); if (k.length) bad.push('credit:' + k.slice(0, 3).join('/')); await p.click('#creditClose') }
  const miss = await p.evaluate(() => TO.miss.slice(0, 6))
  expect(!bad.length && !miss.length && !p.errs.length, JSON.stringify([bad, miss, p.errs.slice(0, 2)])); await p.context().close()
})
await t('韓国語: 言語ボタンで日本語/한국어 を選べる・外を押すと閉じて下に通さない・ko-KR は韓国語・en は日本語のまま', async () => {
  const p = await open(browser, { locale: 'ja-JP' }, '?lang=ko')
  const l0 = await p.evaluate(() => [document.documentElement.lang, document.querySelector('#bLang').textContent, document.querySelector('#startBtn').textContent])
  const seq = []
  for (const l of ['ja', 'ko']) { await p.click('#bLang'); const o = await p.evaluate(() => !document.querySelector('#langMenu').hidden); await p.click(`#langMenu [data-l="${l}"]`); seq.push(await p.evaluate(() => document.documentElement.lang + ':' + document.querySelector('#startBtn').textContent) + (o ? '' : '-menu-not-open')) }
  await p.click('#bLang'); await p.click('#startBtn'); const c = await p.evaluate(() => [document.querySelector('#langMenu').hidden, !document.querySelector('#home').classList.contains('hidden')])
  await p.context().close()
  const a = await open(browser, { locale: 'ko-KR' }), b = await open(browser, { locale: 'en-US' })
  const r = [await a.evaluate(() => document.documentElement.lang), await b.evaluate(() => document.documentElement.lang)]; await a.context().close(); await b.context().close()
  expect(l0[0] === 'ko' && l0[1] === '한국' && l0[2] === '시작' && seq.join() === 'ja:スタート,ko:시작' && c[0] && c[1] && r.join() === 'ko,ja', JSON.stringify([l0, seq, c, r]))
})
await t('韓国語: 遊んで追突→結果・シェア文・支援リンクにかな漢字が残らない', async () => {
  const p = await open(browser, { viewport: { width: 360, height: 640 } }, '?lang=ko')
  await p.click('#startBtn'); await p.waitForTimeout(1500)
  await p.evaluate(() => { __toDbg.state.score = 123; __toDbg.endGame() }); await p.waitForTimeout(1200)
  const k = await jtext(p)
  const share = await p.evaluate(() => decodeURIComponent(document.getElementById('goShare').href))
  const sup = await p.evaluate(() => (document.getElementById('tmSupport') || {}).textContent + ' / ' + (document.getElementById('tmHome') || {}).textContent)
  await p.screenshot({ path: `${ROOT}/shots/ko-over.png` })
  const miss = await p.evaluate(() => TO.miss.slice(0, 6))
  expect(!k.length && !miss.length && /교통정리/.test(share) && !/[ぁ-んァ-ヶ]/.test(share) && /개발자/.test(sup) && !p.errs.length, JSON.stringify([k.slice(0, 3), miss, share.slice(0, 80), sup, p.errs.slice(0, 2)])); await p.context().close()
})
await t('韓国語: 遊び中の画面（canvas）を撮って確認用に保存・エラーなし', async () => {
  const p = await open(browser, { viewport: { width: 360, height: 640 } }, '?lang=ko')
  await p.click('#startBtn'); await p.waitForTimeout(4000); await p.screenshot({ path: `${ROOT}/shots/ko-play.png` })
  expect(!p.errs.length, p.errs.join('|')); await p.context().close()
})
await browser.close()
const wb = await webkit.launch()
await t('WebKit 韓国語: ホーム→遊ぶ→追突→結果・かな漢字が残らない・エラーなし', async () => {
  const p = await open(wb, { viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 2, locale: 'ko-KR' })
  const k0 = await jtext(p); await p.click('#startBtn'); await p.waitForTimeout(1500)
  await p.evaluate(() => { __toDbg.state.score = 80; __toDbg.endGame() }); await p.waitForTimeout(1200)
  const k1 = await jtext(p); await p.screenshot({ path: `${ROOT}/shots/ko-webkit-over.png` })
  expect(!k0.length && !k1.length && !p.errs.length, JSON.stringify([k0.slice(0, 2), k1.slice(0, 2), p.errs.slice(0, 2)])); await p.context().close()
})
await wb.close(); srv.close()
console.log(results.join('\n')); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0)
