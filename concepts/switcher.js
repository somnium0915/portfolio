// 시안 전환 막대: 모든 시안 페이지 아래 가운데에 떠서 이전, 다음, 전체 목록으로 오간다
(() => {
  const list = [
    ['a-columns', 'A', '기둥격자'], ['b-section', 'B', '단면선'], ['c-titleblock', 'C', '표제란'], ['d-callouts', 'D', '지시 표시'],
    ['e-decision', 'E', '판단표'], ['f-path', 'F', '동선'], ['g-hud', 'G', 'HUD 문법'],
    ['h-lens', 'H', '기획자의 렌즈'], ['i-map', 'I', '갈래 지도'], ['j-stages', 'J', '가로 스테이지'],
    ['k-mat', 'K', '커팅 매트'], ['m-type', 'M', '활자'], ['n-worlds', 'N', '세계마다 다른 색'], ['o-route', 'O', '동선 따라 걷기'], ['p-loop', 'P', '순환 통로'], ['q-attach', 'Q', '손에 붙은 동선'], ['r-gallery', 'R', '미술관 관람'], ['s-walk', 'S', '길 따라 관람'], ['t-route', 'T', '한 줄 동선'], ['u-terrain', 'U', '안개 낀 지형'], ['v-night', 'V', '밤의 관람'], ['w-gallery', 'W', '낮은 조도의 미술관'], ['w-final', 'W✓', '확정본 (고정)'],
  ];
  const here = location.pathname.split('/').pop().replace('.html', '');
  const i = list.findIndex(x => x[0] === here);
  const url = k => list[(k + list.length) % list.length][0] + '.html';
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483000';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host { all: initial; }
    .bar { display:flex; align-items:center; gap:4px; padding:5px; border-radius:14px; background:rgba(20,20,24,.92); box-shadow:0 8px 24px rgba(0,0,0,.3); font:500 13px/1 Pretendard,'Malgun Gothic',sans-serif; color:#fff; }
    a, button { all:unset; cursor:pointer; padding:9px 12px; border-radius:10px; color:#fff; white-space:nowrap; }
    a:hover, button:hover { background:rgba(255,255,255,.14); }
    a:focus-visible, button:focus-visible { outline:2px solid #fff; }
    .cur { padding:9px 12px; font-weight:700; }
    .menu { position:absolute; bottom:calc(100% + 8px); left:50%; transform:translateX(-50%); display:none; grid-template-columns:repeat(2, minmax(170px, 1fr)); gap:2px; padding:6px; border-radius:14px; background:rgba(20,20,24,.96); box-shadow:0 12px 30px rgba(0,0,0,.35); }
    .menu.on { display:grid; }
    .menu a { display:flex; gap:10px; } .menu a b { width:14px; } .menu a.here { background:rgba(255,255,255,.18); }
    .menu .all { grid-column:1/-1; justify-content:center; color:#bbb; }
  </style>
  <div class="menu" id="m">${list.map((x, k) => `<a href="${x[0]}.html" class="${k === i ? 'here' : ''}"><b>${x[1]}</b>${x[2]}</a>`).join('')}<a class="all" href="index.html">전체 시안 한눈에 보기</a></div>
  <div class="bar">
    <a href="${url(i - 1)}" title="이전 시안">이전</a>
    <button id="t" aria-expanded="false">${i >= 0 ? `<span class="cur">${list[i][1]}. ${list[i][2]}</span>` : '시안 목록'} ▴</button>
    <a href="${url(i + 1)}" title="다음 시안">다음</a>
  </div>`;
  const m = root.getElementById('m'), t = root.getElementById('t');
  t.addEventListener('click', e => { e.stopPropagation(); const on = m.classList.toggle('on'); t.setAttribute('aria-expanded', on); });
  document.addEventListener('click', () => { m.classList.remove('on'); t.setAttribute('aria-expanded', false); });
  // 시안 페이지의 휠, 방향키 처리와 부딪히지 않게 막대 안의 이벤트는 밖으로 보내지 않는다
  ['click', 'keydown', 'wheel', 'pointerdown'].forEach(ev => host.addEventListener(ev, e => e.stopPropagation()));
  document.body.appendChild(host);
})();
