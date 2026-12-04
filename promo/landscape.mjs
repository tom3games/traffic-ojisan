import '../mute-auto.mjs'
// X 用の横長（1920x1080）。縦を字幕なしで撮ってから、左に題名・右に場面の字幕。node promo/landscape.mjs
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { landscape } from '../../_shared/promo-landscape.mjs'
const ROOT = new URL('..', import.meta.url).pathname
const TMP = process.env.FRAMES || join(tmpdir(), 'traffic-land-' + Date.now())
execFileSync(process.execPath, ['promo/film.mjs'], { cwd: ROOT, env: { ...process.env, CLEAN: '1', FRAMES: TMP }, stdio: 'inherit' })
const segs = JSON.parse(readFileSync(join(TMP, 'segs.json'), 'utf8')), at = n => segs.find(s => s[0] === n)
const caps = [
  [0, at('序盤')[2], '指一本で', 'ブチギレ渋滞をさばけ'],
  [at('序盤')[2], at('車だらけ')[2], '赤は赤へ・青は青へ', 'ドラッグで仕分け'],
  [at('車だらけ')[2], at('パトカー')[2], 'レベルが上がると車だらけ', 'まださばける？'],
  [at('パトカー')[2], at('逮捕〜結果')[2] + 0.8, 'ただし', 'パトカーにさわるな'],
  [at('逮捕〜結果')[2] + 0.8, at('逮捕〜結果')[3], 'パトカーに触って', '罰金100円'],
]
const theme = { font: "'DotGothic16'", fontUrl: 'https://fonts.googleapis.com/css2?family=DotGothic16&display=swap', accent: '#f6c445', ink: '#1a1a24', paper: '#fff8e6' }
const r = await landscape({ chromium, src: join(TMP, 'portrait.mp4'), out: join(homedir(), 'Desktop/バカゲー動画/traffic-ojisan-x-1920x1080.mp4'), series: 'ブラウザでも iPhone アプリでも', title: ['トラフィック', 'おじさん'], caps, url: 'tom3games.com/play/traffic-ojisan/', endSub: 'iPhone アプリ版もあります', theme })
console.log(JSON.stringify(r))
