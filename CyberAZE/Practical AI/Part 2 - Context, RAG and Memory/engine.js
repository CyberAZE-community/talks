// Minimal slide engine: 1920x1080 stage, step-by-step builds, presenter view.
// Keys: → / Space / PageDown = next step, ← / PageUp = previous step,
// Home / End, F = fullscreen, P = presenter window, G = go to slide number, O = overview.
(() => {
  const slides = [...document.querySelectorAll('.deck > section')];
  const stage = document.querySelector('.deck');
  const bar = document.querySelector('.progress > i');
  const counter = document.querySelector('.counter');
  let cur = 0, step = 0, presenter = null;
  const chan = 'BroadcastChannel' in window ? new BroadcastChannel('deck') : null;

  const maxStep = s => Math.max(0, ...[...s.querySelectorAll('[data-s]')].map(e => +e.dataset.s));

  function fit() {
    const k = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `translate(-50%, -50%) scale(${k})`;
  }

  function render(fromNav) {
    slides.forEach((s, i) => s.classList.toggle('on', i === cur));
    const s = slides[cur];
    s.querySelectorAll('[data-s]').forEach(e => {
      const n = +e.dataset.s;
      e.classList.toggle('shown', n <= step);
      e.classList.toggle('now', n === step);
    });
    s.dataset.step = step;
    s.dispatchEvent(new CustomEvent('step', { detail: { step } }));
    bar.style.width = ((cur + 1) / slides.length * 100) + '%';
    counter.textContent = `${cur + 1} / ${slides.length}`;
    if (!fromNav) history.replaceState(null, '', '#' + (cur + 1) + (step ? '.' + step : ''));
    const msg = { cur, step, total: slides.length };
    if (chan) chan.postMessage(msg);
  }

  function go(i, st = 0) {
    cur = Math.max(0, Math.min(slides.length - 1, i));
    step = st === 'end' ? maxStep(slides[cur]) : st;
    render();
  }
  function next() { step < maxStep(slides[cur]) ? (step++, render()) : cur < slides.length - 1 && go(cur + 1); }
  function prev() { step > 0 ? (step--, render()) : cur > 0 && go(cur - 1, 'end'); }

  addEventListener('keydown', e => {
    if (e.target.closest('input')) return;
    const k = e.key;
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(slides.length - 1);
    else if (k === 'f' || k === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    else if (k === 'o' || k === 'O') document.body.classList.toggle('overview');
    else if (k === 'g' || k === 'G') { const n = prompt('Slayd nömrəsi?'); if (n) go(+n - 1); }
    else if (k === 'p' || k === 'P') openPresenter();
  });
  stage.addEventListener('click', e => {
    if (document.body.classList.contains('overview')) {
      const s = e.target.closest('section'); if (s) { document.body.classList.remove('overview'); go(slides.indexOf(s)); }
      return;
    }
    if (e.target.closest('[data-interactive]')) return;
    e.clientX > innerWidth * 0.33 ? next() : prev();
  });

  function openPresenter() {
    presenter = window.open('', 'presenter', 'width=1100,height=760');
    if (!presenter) return;
    const notes = slides.map(s => ({ t: (s.querySelector('h1,h2')?.textContent || '').trim(), n: (s.querySelector('aside.notes')?.innerHTML || '') }));
    presenter.document.write(`<!doctype html><meta charset="utf-8"><title>Presenter</title>
<style>body{font:20px/1.5 Inter,system-ui,sans-serif;background:#0b0d11;color:#e8e6e1;margin:0;padding:28px 36px}
#top{display:flex;justify-content:space-between;color:#8b93a1;font:16px ui-monospace,monospace}#t{font-size:28px;color:#f5a524}
h1{font-size:30px;margin:14px 0 6px}#n{font-size:22px;max-width:980px}#n p{margin:0 0 12px}#nx{margin-top:24px;color:#8b93a1;font-size:17px}</style>
<div id="top"><span id="c"></span><span id="t">00:00</span></div><h1 id="h"></h1><div id="n"></div><div id="nx"></div>
<script>const N=${JSON.stringify(notes)};const t0=Date.now();
setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);document.getElementById('t').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')},1000);
function show(m){document.getElementById('c').textContent=(m.cur+1)+' / '+m.total+'  ·  addım '+m.step;document.getElementById('h').textContent=N[m.cur].t;document.getElementById('n').innerHTML=N[m.cur].n||'<i>qeyd yoxdur</i>';document.getElementById('nx').textContent=N[m.cur+1]?'Növbəti: '+N[m.cur+1].t:'Son slayd';}
const ch=new BroadcastChannel('deck');ch.onmessage=e=>show(e.data);show(${JSON.stringify({ cur: 0, step: 0, total: slides.length })});
addEventListener('keydown',e=>opener&&opener.dispatchEvent(new KeyboardEvent('keydown',{key:e.key})));<\/script>`);
    presenter.document.close();
    render();
  }

  addEventListener('resize', fit);
  fit();
  const h = location.hash.slice(1).split('.');
  go((+h[0] || 1) - 1, +h[1] || 0);
  window.deck = { go, next, prev, slides };
})();
