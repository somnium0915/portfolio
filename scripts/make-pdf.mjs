// 포트폴리오 사이트를 "보이는 화면 그대로" 16:9 PDF로 만들기
// 실행: npm run pdf  (또는 node scripts/make-pdf.mjs [사이트 주소], 로컬은 http://localhost:4321/portfolio/)
// 결과: pdf/원성민_포트폴리오.pdf (git에 올리지 않음). 규칙은 HANDOFF.md 8절.
// 설치된 Edge를 헤드리스로 띄워 1600x900 화면을 한 장씩 찍고, 한 장 = PDF 한 쪽으로 묶음.
// 긴 상세 페이지는 문단·그림 경계에서만 넘기고, 다음 덩어리가 걸치는 아랫부분은 배경색으로 가림.
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
// Edge가 없으면 Chrome을 쓴다. 다른 경로면 BROWSER 환경 변수로 지정.
const EDGE = [process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && existsSync(p));
if (!EDGE) { console.error('Edge나 Chrome을 찾지 못했다. BROWSER 환경 변수로 경로를 지정한다.'); process.exit(1); }
const BASE = process.argv[2] || 'https://somnium0915.github.io/portfolio/';
mkdirSync(join(HERE, '..', 'pdf'), { recursive: true });
const OUT = join(HERE, '..', 'pdf', '원성민_포트폴리오.pdf');
const DETAILS = ['projects/trillion-ramp', 'projects/axis7'];
const W = 1600, H = 900, SCALE = 1.5, PORT = 9334;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'pf-shot-'))}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page'); } catch {} }
if (!target) throw new Error('Edge에 연결하지 못했습니다');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0; const waiting = new Map(); let loaded = false;
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data);
  if (m.id && waiting.has(m.id)) { const { res, rej } = waiting.get(m.id); waiting.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
  else if (m.method === 'Page.loadEventFired') loaded = true; });
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; waiting.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || expr); return r.result.value; };
const go = async (url) => { loaded = false; await send('Page.navigate', { url }); for (let i = 0; i < 150 && !loaded; i++) await sleep(100); await js('document.fonts.ready.then(() => 1)'); await sleep(1200); };
const shot = async () => (await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 })).data;

// 화면 y 위치로 이동하고, coverFrom(화면 안 y)부터 아래를 배경색으로 가린 뒤 찍기
const capture = async (y, coverFrom = null, coverTop = null) => {
  // reveal-ready를 떼면 홈 04, 05 등장 연출이 끝난 모습으로 찍힌다
  await js(`(async () => { document.documentElement.style.scrollBehavior = 'auto'; document.documentElement.classList.remove('reveal-ready'); scrollTo(0, ${y}); await new Promise(r => setTimeout(r, 900));
    document.querySelectorAll('img').forEach(i => i.loading = 'eager');
    await Promise.all([...document.images].filter(i => { const r = i.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    document.querySelectorAll('.__cover').forEach(e => e.remove());
    const sh = document.querySelector('.site-header'); if (sh) { sh.style.background = getComputedStyle(document.documentElement).getPropertyValue('--bg'); sh.style.backdropFilter = 'none'; }
    const cover = (css) => { const c = document.createElement('div'); c.className = '__cover'; c.style.cssText = 'position:fixed;left:0;right:0;background:var(--bg);z-index:2147483646;' + css; document.body.append(c); };
    ${coverFrom != null ? `cover('bottom:0;top:${coverFrom}px');` : ''}
    ${coverTop != null ? `cover('top:${coverTop[0]}px;height:${coverTop[1]}px');` : ''}
    return 1; })()`);
  const data = await shot();
  await js(`document.querySelectorAll('.__cover').forEach(e => e.remove()), 1`);
  return data;
};

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: SCALE, mobile: false });
const shots = [];

// 1) 홈: 장(section) 하나가 화면 하나
await go(BASE);
const chapters = await js(`[...document.querySelectorAll('main section.chapter')].map(s => Math.round(s.getBoundingClientRect().top + scrollY))`);
const headerH = await js(`document.querySelector('.site-header')?.offsetHeight || 0`);
for (const top of chapters) shots.push(await capture(Math.max(0, top - headerH)));
console.log('홈', chapters.length, '장');

// 2) 상세 페이지: 덩어리 경계에서 끊어 여러 화면으로
for (const path of DETAILS) {
  await go(new URL(path, BASE).href);
  // 위치를 재기 전에 그림을 모두 불러와 높이를 확정
  await js(`(async () => { document.documentElement.style.scrollBehavior = 'auto';
    document.querySelectorAll('img').forEach(i => i.loading = 'eager');
    await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
    for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
    scrollTo(0, 0); await new Promise(r => setTimeout(r, 800)); return 1; })()`);
  const blocks = await js(`(() => {
    // 등장 연출(transform)에 흔들리지 않게 offsetTop으로 실제 자리 계산
    const t = (e) => { let y = 0; for (let n = e; n; n = n.offsetParent) y += n.offsetTop; return y; };
    const head = document.querySelector('main .crumbs') || document.querySelector('main .doc-head');
    const list = [{ top: t(head), bottom: t(document.querySelector('main .doc-head')) + document.querySelector('main .doc-head').offsetHeight, keep: false }];
    // 한 화면보다 큰 덩어리는 안쪽 자식 단위로 쪼갬
    const baseFont = parseFloat(getComputedStyle(document.querySelector('#doc-body')).fontSize);
    // 그림 설명(작은 글씨)은 바로 위 덩어리와 붙여 둠
    const isCaption = (e) => e.tagName === 'FIGCAPTION' || (e.tagName === 'P' && parseFloat(getComputedStyle(e).fontSize) < baseFont - 0.5 && e.previousElementSibling && e.previousElementSibling.querySelector?.('img, svg, canvas, table, [class*=bar], [class*=stat]'));
    const add = (e, depth) => { if (!e.offsetHeight) return;
      if (e.tagName !== 'FIGURE' && e.offsetHeight > ${H} - 160 && depth < 3 && e.children.length > 1) { [...e.children].forEach(c => add(c, depth + 1)); return; }
      list.push({ top: t(e), bottom: t(e) + e.offsetHeight, keep: /^H[2-4]$/.test(e.tagName) || e.classList.contains('intent-tag') || e.classList.contains('why'), stick: !!isCaption(e) }); };
    document.querySelectorAll('#doc-body > *').forEach(e => add(e, 0));
    // 절(제목부터 다음 제목 전까지)의 끝. 한 쪽에 들어가는 절은 쪽 중간에서 시작하지 않게 쓴다
    const heads = [...document.querySelectorAll('#doc-body > h2, #doc-body > h3')];
    const body = document.querySelector('#doc-body');
    list.sort((a, b) => a.top - b.top);
    const ends = heads.map((h, k) => { const from = t(h), to = k + 1 < heads.length ? t(heads[k + 1]) : Infinity;
      return Math.max(...list.filter(x => x.top >= from && x.top < to).map(x => x.bottom)); });
    // 제목만 있는 절(바로 아래 소제목이 오는 경우)은 다음 절과 한 덩어리로 본다
    for (let k = heads.length - 2; k >= 0; k--) if (ends[k] - t(heads[k]) <= heads[k].offsetHeight + 1) ends[k] = ends[k + 1];
    heads.forEach((h, k) => { const b = list.find(x => x.top === t(h)); if (b) b.secEnd = ends[k]; });
    return list.map(b => ({ ...b, top: Math.round(b.top), bottom: Math.round(b.bottom) }));
  })()`);
  const PADT = 28, PADB = 20, usable = H - headerH - PADT - PADB;
  let i = 0, pages = 0;
  while (i < blocks.length) {
    const y = Math.max(0, blocks[i].top - headerH - PADT);
    const limit = y + H - PADB;
    let j = i;
    while (j < blocks.length && blocks[j].bottom <= limit) j++;
    // 한 쪽에 다 들어가는 절이 이 쪽에서 잘리면 그 절은 다음 쪽에서 시작
    // (그 앞에 제목만 남는 경우는 빼고)
    for (let k = i + 1; k < j; k++) { const b = blocks[k]; if (b.secEnd && b.secEnd - b.top <= usable && b.secEnd > limit && blocks.slice(i, k).some(x => !x.keep)) { j = k; break; } }
    // 제목이 쪽 맨 아래에 홀로 남지 않게
    while (j > i + 1 && blocks[j - 1].keep) j--;
    // 다음 쪽이 그림 설명으로 시작하지 않게 그림까지 같이 넘김
    while (j > i + 1 && j < blocks.length && blocks[j].stick) j--;
    if (j === i) { // 한 화면보다 큰 덩어리: 화면 높이만큼씩 내려가며 찍기
      let yy = y;
      while (yy + H - PADB < blocks[i].bottom) { shots.push(await capture(yy)); pages++; yy += usable; }
      blocks[i] = { ...blocks[i], top: yy + headerH + PADT };
      continue;
    }
    const coverFrom = j < blocks.length ? blocks[j].top - y : null;
    // 위쪽 여백에 앞 덩어리 꼬리가 비치지 않게 머리글 아래부터 시작 덩어리 위까지 가림
    const startIn = blocks[i].top - y;
    const coverTop = startIn > headerH ? [headerH, startIn - headerH] : null;
    shots.push(await capture(y, coverFrom != null && coverFrom < H ? coverFrom : null, i > 0 ? coverTop : null)); pages++;
    i = j;
  }
  console.log(path, pages, '장');
}

if (process.env.SHOTS) shots.forEach((s, k) => writeFileSync(join(process.env.SHOTS, `p${String(k + 1).padStart(2, '0')}.jpg`), Buffer.from(s, 'base64')));

// 3) 찍은 화면을 한 장 = 한 쪽으로 묶어 PDF
const html = `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:${W}px ${H}px;margin:0}html,body{margin:0;background:#14171d}img{display:block;width:${W}px;height:${H}px;break-after:page}img:last-child{break-after:auto}</style></head><body>${shots.map((s) => `<img src="data:image/jpeg;base64,${s}">`).join('')}</body></html>`;
const tmp = join(mkdtempSync(join(tmpdir(), 'pf-pdf-')), 'book.html');
writeFileSync(tmp, html);
await send('Emulation.clearDeviceMetricsOverride');
await go('file:///' + tmp.replace(/\\/g, '/'));
await js(`Promise.all([...document.images].map(i => i.decode())).then(() => 1)`);
const { data } = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 });
writeFileSync(OUT, Buffer.from(data, 'base64'));
console.log('저장:', OUT, '(' + shots.length + '쪽)');
ws.close(); edge.kill();
