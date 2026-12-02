// 韓国語（2026-12-02）。このゲームは元から日本語だけで、言語の仕組みが無かった。
// 日本語の文字を画面に出す所は全部この辞書を通す: 本文の文字（text node）は MutationObserver で自動で差し替え、
// canvas に描く文字は TO.tr(...) を通す。言語は ja / ko の2つ（英語版は無い）。?lang=ko → 保存値 → 端末の言語（ko のみ ko、他は ja）
;(function () {
  const jp = /[ぁ-んァ-ヶ一-龠（）]/
  const LANGS = ['ja', 'ko']
  let sv = null; try { sv = localStorage.getItem('to_lang') } catch (e) {}
  const q = (new URLSearchParams(location.search).get('lang') || '').slice(0, 2)
  const nl = (navigator.language || 'ja').toLowerCase()
  const TO = window.TO = { lang: LANGS.includes(q) ? q : LANGS.includes(sv) ? sv : nl.startsWith('ko') ? 'ko' : 'ja', miss: [], LANGS }
  document.documentElement.lang = TO.lang

  // 文ぜんぶ（前後の空白を除いた文がキー）
  const D = {
    'あそびかた': '게임 방법', 'こうかおん': '효과음', 'クレジット': '크레디트', 'トラフィックおじさん': '교통정리 아저씨',
    'さいこう': '최고', 'ちょきん': '저금 ¥', '円': '', 'ホーム': '홈', 'おじさん': '아저씨', 'ショップ': '상점',
    'いま の おじさん': '지금의 아저씨', '新人 ぴよきち': '신입 피요키치', 'ベテラン あつし': '베테랑 아쓰시', '名人 ぎんじろう': '달인 긴지로',
    'やる気は いっちょまえ。': '의욕만은 일류.', 'たんたんと さばく。': '담담하게 처리한다.', 'たっかんの きょうち。': '달관의 경지.',
    'もって いく アイテム（1プレイ 1こ）': '가져갈 아이템 (1판에 1개)', 'もたない': '안 가져감',
    'クラクション（×': '경적(×', 'スロウ（×': '슬로(×', '）': ')', 'エアバッグを つかう': '에어백 사용', '（もちもの': '(보유', 'こ）': '개)',
    'スタート': '시작', 'ドラッグで しわけ／まちがえると 追突／パトカーは さわるな！': '드래그로 분류 / 틀리면 추돌 / 순찰차는 만지지 마!',
    'きょうのチャレンジ': '오늘의 도전', 'アイテムを 1かい つかう': '아이템을 1번 사용', 'さいきんのスコア': '최근 점수', 'まだ プレイ なし': '아직 플레이 없음',
    'じゆうに えらべる おじさん。': '마음대로 고를 수 있는 아저씨.', 'それぞれ こせい が ある！': '저마다 개성이 있다!',
    '▶ せんたく中': '▶ 선택 중', 'えらぶ': '고르기', 'クラクション': '경적', '場の車を いっせいに 通過させる': '화면의 차를 한꺼번에 통과시킨다',
    'もちもの:': '보유:', 'こ': '개', 'スロウ': '슬로', '10びょうかん ぜんたいが ゆっくり（0.7ばいそく）になる': '10초 동안 전체가 느려진다(0.7배속)',
    'エアバッグ': '에어백', '1ゲームちゅう さいしょの ついとつを 1かい ふせぐ': '한 판 중 처음 추돌을 1번 막는다',
    '🔒 ベスト 350てん こえると 解禁': '🔒 최고 350점을 넘으면 해금', 'きゅうじん': '구인', 'あたらしい おじさんを やとう（かいきり・1かいだけ）': '새 아저씨를 고용한다 (일회성·1번만)',
    'あたらしい おじさんが ランダムで くる': '새 아저씨가 무작위로 온다', 'やとった！': '고용했다!', 'ぜんいん やとった！おじさんタブで えらべる': '전원 고용했다! 아저씨 탭에서 고를 수 있다',
    'しゅっきんボーナス': '출근 보너스', 'れんぞく': '연속', 'にちめ': '일째', '＋ ぜんめつ ×1': '+ 경적 ×1', 'うけとる': '받기',
    'あなたは ベテラン 交通整備員。上から来る車を 種類にあわせて 「あか」「あお」レーンに ドラッグで 誘導しよう！うまく さばくと 給料が もらえるぞ。': '당신은 베테랑 교통 정리원. 위에서 오는 차를 종류에 맞춰 “빨강” “파랑” 레인으로 드래그해서 유도하자! 잘 처리하면 급료를 받을 수 있다.',
    'くるま の しゅるい': '차의 종류', 'あか車：あかレーンへ ゆうどう': '빨간 차: 빨강 레인으로 유도', 'あお車：あおレーンへ ゆうどう': '파란 차: 파랑 레인으로 유도',
    'パトカー：さわるな！触ったら 逮捕でアウト': '순찰차: 만지지 마! 만지면 체포로 아웃', 'あおり運転：とつぜん 加速する キレ気味の黄色いやつ': '보복 운전: 갑자기 가속하는 성질 급한 노란 녀석',
    '救急車：タップで 道をゆずる（3びょう つよスロー）': '구급차: 탭해서 길을 양보한다(3초 강한 슬로)', '現金輸送車：タップで 給料+30円': '현금 수송차: 탭하면 급료 +¥30',
    'こつ': '요령', '・れんぞくで さばくと コンボ ×2 ×3 ×5...': '・연속으로 처리하면 콤보 ×2 ×3 ×5...', '・しわけ ミスや おっさんの ガマンが きれると 追突 → ゲームオーバー': '・분류를 틀리거나 아저씨의 인내심이 끊기면 추돌 → 게임 오버',
    '・レベルが あがると 投入口が 増えていく（最大 9 こ）': '・레벨이 오르면 투입구가 늘어난다(최대 9개)', 'どうぐ': '도구',
    '・もって いけるのは 1プレイ 1こ だけ。プレイちゅうに 右下を タップで つかえる': '・가져갈 수 있는 건 1판에 1개뿐. 플레이 중에 오른쪽 아래를 탭해서 쓴다',
    '・クラクション：場の車を いっせいに 通過させる': '・경적: 화면의 차를 한꺼번에 통과시킨다', '・スロウ：10びょうかん ぜんたいが 0.7ばいそく になる（タップで発動）': '・슬로: 10초 동안 전체가 0.7배속이 된다(탭해서 발동)',
    '・エアバッグ：1ゲームちゅう さいしょの ついとつを 1かい じどう で ふせぐ（ベスト350こえると 解禁）': '・에어백: 한 판 중 처음 추돌을 1번 자동으로 막는다(최고 350을 넘으면 해금)',
    'とじる': '닫기', '様（GB-General-C02）': '님(GB-General-C02)', 'Web Audio API による合成（オリジナル）': 'Web Audio API로 합성(오리지널)', 'クラクション音：': '경적음: ', '様（Car_Horn-Fake03）': '님(Car_Horn-Fake03)',
    '追突事故！': '추돌 사고!', 'スコア': '점수', 'きゅうりょう +': '급료 + ¥', 'もう一回': '한 번 더', 'ハイスコアこうしん！': '최고 기록 갱신!',
    'よっしゃ！': '좋았어!', 'いけ！': '가라!', 'どんとこい！': '얼마든지 와라!', 'ナイス！': '나이스!', 'ふむ。': '흠.', 'よし。': '좋아.', 'つぎ。': '다음.', 'まだまだ。': '아직 멀었다.',
    'みごと。': '훌륭하다.', 'うむ。': '음.', 'よかろう。': '좋다.', 'ふっ。': '후.', 'スロウ！': '슬로!', 'エアバッグ発動！': '에어백 발동!', 'あか': '빨강', 'あお': '파랑',
    '★ ハイスコアこうしん ★': '★ 최고 기록 갱신 ★', '★ボーナス！ +5コイン／個 ★': '★ 보너스! +5코인/개 ★', 'あおり運転が おきない': '보복 운전이 일어나지 않는다',
    'メニュー': '메뉴', '新': '신', '熟': '숙', '名': '명', 'Xでポスト': 'X에 올리기', 'タイトルへ': '타이틀로',
    'iPhoneアプリ版をダウンロード': 'iPhone 앱 버전 다운로드',
  }
  const nest = s => conv(s, true)
  // 数字の入る文（パターン）
  const P = [
    [/^コインが (\d+) こ たりない$/, n => `코인이 ${n}개 모자라`],
    [/^(\d+)円 で 1こ かう$/, n => `¥${n}에 1개 사기`],
    [/^で 1こ かう$/, () => '에 1개 사기'],
    [/^で やとう（ランダム）$/, () => '에 고용 (무작위)'],
    [/^コンボ (\d+)れんぞく$/, n => `${n}연속 콤보`],
    [/^1ゲームで (\d+)てん$/, n => `한 판에 ${n}점`],
    [/^ちゃいろを (\d+)体 スルー$/, n => `갈색 차 ${n}대 통과`],
    [/^クラクション \+(\d+) で スタート$/, n => `경적 +${n}로 시작`],
    [/^お金の車・きゅうきゅう車が ×(.+)ばい でやすい$/, n => `현금차·구급차가 ×${n}배 잘 나온다`],
    [/^→ ショップの「きゅうじん」で あと (\d+) 人 やとえる$/, n => `→ 상점의 “구인”에서 ${n}명 더 고용할 수 있다`],
    [/^のこり (\d+) 人$/, n => `남은 ${n}명`],
    [/^🔒 ベスト (\d+) こえると 解禁$/, n => `🔒 최고 ${n}을 넘으면 해금`],
    [/^(\d+) てん$/, n => `${n}점`],
    [/^さいこう: (\d+)$/, n => `최고: ${n}`],
    [/^パトカー違反で罰金 -(\d+)円$/, n => `순찰차 위반 벌금 -¥${n}`],
    [/^(.+) クリア！ (.*)$/, (a, r) => `${nest(a)} 클리어! ${nest(r)}`],
    [/^\+(\d+)$/, n => `+${n}`],
    [/^\+ぜんめつ×(\d+)$/, n => `+경적×${n}`],
    [/^\+スロウ×(\d+)$/, n => `+슬로×${n}`],
    [/^(\d+)コイン$/, n => `${n}코인`],
    [/^スロウ ([\d.]+)s$/, n => `슬로 ${n}s`],
    [/^(.*)ぜんめつ×(\d+)(.*)$/, (a, n, b) => `${nest(a)}경적×${n}${nest(b)}`],
    [/^(.*)スロウ×(\d+)(.*)$/, (a, n, b) => `${nest(a)}슬로×${n}${nest(b)}`],
  ]
  function conv(s, inner) {
    if (!jp.test(s)) return s
    const t = s.trim()
    let k = D[t]
    if (k === undefined) for (const [re, f] of P) { const m = t.match(re); if (m) { k = f(...m.slice(1)); break } }
    if (k === undefined) { if (!inner) TO.miss.push(t); return s }
    return inner ? k : s.replace(t, k)
  }
  TO.tr = s => TO.lang === 'ko' ? conv(String(s)) : s

  // DOM の文字: 元の日本語を覚えておいて、言語を切り替えるたびに入れ替える
  const orig = new WeakMap(), skip = n => !n.parentElement || /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentElement.tagName) || n.parentElement.closest('#langMenu')
  function doNode(n) {
    if (skip(n)) return
    const o = orig.get(n)
    if (TO.lang === 'ko') { if (jp.test(n.data)) { const c = conv(n.data); if (c !== n.data) { orig.set(n, n.data); n.data = c } } }
    else if (o !== undefined && !jp.test(n.data)) { n.data = o; orig.delete(n) }
  }
  function doEl(e) {
    for (const a of ['aria-label', 'title', 'alt']) {
      const v = e.getAttribute && e.getAttribute(a); if (!v) continue
      const key = '_to_' + a, o = e.getAttribute(key)
      if (TO.lang === 'ko') { if (jp.test(v)) { const c = conv(v); if (c !== v) { e.setAttribute(key, v); e.setAttribute(a, c) } } }
      else if (o != null) { e.setAttribute(a, o); e.removeAttribute(key) }
    }
  }
  function walk(root) {
    if (root.nodeType === 3) { doNode(root); return }
    if (root.nodeType !== 1) return
    doEl(root)
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT)
    while (w.nextNode()) { const n = w.currentNode; if (n.nodeType === 3) doNode(n); else doEl(n) }
  }
  TO.apply = () => { document.documentElement.lang = TO.lang; walk(document.body) }
  TO.set = l => { TO.lang = l; try { localStorage.setItem('to_lang', l) } catch (e) {} TO.apply(); const b = document.getElementById('bLang'); if (b) TO.label() }
  const mo = new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'characterData') doNode(m.target)
      else if (m.type === 'attributes') { if (m.target.getAttribute && !m.attributeName.startsWith('_to_')) doEl(m.target) }
      else for (const n of m.addedNodes) walk(n)
    }
  })
  const start = () => { TO.apply(); mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'title', 'alt'] }) }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start)

  // 言語ボタン（ホームの左上）と一覧
  TO.label = () => {
    const b = document.getElementById('bLang'); if (!b) return
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16" style="margin-right:4px;vertical-align:-3px;fill:none;stroke:currentColor;stroke-width:2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>' + (TO.lang === 'ko' ? '한국' : 'JA')
    document.querySelectorAll('#langMenu [data-l]').forEach(x => x.setAttribute('aria-checked', String(x.dataset.l === TO.lang)))
  }
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('bLang'), m = document.getElementById('langMenu'); if (!b || !m) return
    const open = o => { m.hidden = !o; b.setAttribute('aria-expanded', String(o)); if (o) { const r = b.getBoundingClientRect(); m.style.top = Math.round(r.bottom + 6) + 'px'; m.style.left = Math.max(8, Math.round(r.left)) + 'px' } }
    b.addEventListener('click', e => { e.stopPropagation(); open(m.hidden) })
    m.querySelectorAll('[data-l]').forEach(x => x.addEventListener('click', e => { e.stopPropagation(); TO.set(x.dataset.l); open(false) }))
    document.addEventListener('click', e => { if (m.hidden || e.target.closest('#langMenu,#bLang')) return; open(false); e.preventDefault(); e.stopPropagation() }, true)
    TO.label()
  })
})()
