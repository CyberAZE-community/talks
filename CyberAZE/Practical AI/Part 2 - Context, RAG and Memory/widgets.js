// Interactive and step-driven visuals. Each widget binds to a slide by id.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  const fmt = n => n >= 1e12 ? (n / 1e12).toFixed(1).replace('.0', '') + ' trilyon' : n >= 1e9 ? (n / 1e9).toFixed(1).replace('.0', '') + ' milyard' : n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + ' milyon' : n.toLocaleString('az');
  const onStep = (id, fn) => { const s = document.getElementById(id); if (s) s.addEventListener('step', e => fn(e.detail.step, s)); };

  /* 1. Quadratic grid: slider N → N×N cells */
  (() => {
    const cv = $('#quad-canvas'); if (!cv) return;
    const ctx = cv.getContext('2d'), range = $('#quad-range'), out = $('#quad-n'), pairs = $('#quad-pairs');
    function draw() {
      const n = +range.value, W = cv.width, c = W / n;
      ctx.clearRect(0, 0, W, W);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        ctx.fillStyle = j <= i ? '#f5a524' : '#2a3240';
        const g = Math.max(0.6, c * 0.12);
        ctx.fillRect(j * c + g / 2, i * c + g / 2, c - g, c - g);
      }
      out.textContent = n; pairs.textContent = (n * n).toLocaleString('az');
    }
    range.addEventListener('input', draw); draw();
  })();

  /* 2. KV cache stepping */
  (() => {
    const box = $('#kv-anim'); if (!box) return;
    const toks = ['Pişik', 'masanın', 'üstünə', 'çıxdı', ',', 'çünki', 'o', 'ac', 'idi'];
    const rows = [$('#kv-row1'), $('#kv-row2')];
    const counters = [$('#kv-c1'), $('#kv-c2')];
    function render(t) {
      rows.forEach((row, r) => {
        row.innerHTML = '';
        let work = 0;
        for (let k = 0; k <= t; k++) work += r === 0 ? (k + 1) : 1;
        counters[r].textContent = work;
        toks.forEach((tk, i) => {
          const d = document.createElement('div');
          d.className = 'kvt' + (i > t ? ' future' : i === t ? ' new' : (r === 0 ? ' recompute' : ' cached'));
          d.textContent = tk; row.appendChild(d);
        });
      });
    }
    onStep('kv-cache', st => render(Math.min(toks.length - 1, 2 + st)));
    render(2);
  })();

  /* 3. Cosine interactive */
  (() => {
    const svg = $('#cos-svg'); if (!svg) return;
    const O = { x: 120, y: 520 }, R = 420, A = 20; // vector A fixed at 20°
    const vb = $('#cos-vb'), hb = $('#cos-hb'), arc = $('#cos-arc'), val = $('#cos-val'), ang = $('#cos-ang'), lab = $('#cos-lab');
    let b = 35;
    const pt = deg => ({ x: O.x + R * Math.cos(deg * Math.PI / 180), y: O.y - R * Math.sin(deg * Math.PI / 180) });
    function draw() {
      const p = pt(b);
      vb.setAttribute('x2', p.x); vb.setAttribute('y2', p.y);
      hb.setAttribute('cx', p.x); hb.setAttribute('cy', p.y);
      const a1 = pt(A), r = 140, s = { x: O.x + r * Math.cos(A * Math.PI / 180), y: O.y - r * Math.sin(A * Math.PI / 180) }, e = { x: O.x + r * Math.cos(b * Math.PI / 180), y: O.y - r * Math.sin(b * Math.PI / 180) };
      const large = Math.abs(b - A) > 180 ? 1 : 0, sweep = b > A ? 0 : 1;
      arc.setAttribute('d', `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} ${sweep} ${e.x} ${e.y}`);
      const c = Math.cos((b - A) * Math.PI / 180);
      val.textContent = c.toFixed(2); ang.textContent = Math.round(Math.abs(b - A)) + '°';
      lab.textContent = c > 0.85 ? 'çox oxşar' : c > 0.4 ? 'qismən oxşar' : c > -0.2 ? 'əlaqəsiz' : 'əks istiqamət';
      val.style.color = c > 0.85 ? 'var(--blue)' : c > 0.4 ? 'var(--text)' : 'var(--amber)';
    }
    let drag = false;
    const move = ev => {
      if (!drag) return;
      const r = svg.getBoundingClientRect(), k = r.width / 900;
      const x = (ev.clientX - r.left) / k - O.x, y = O.y - (ev.clientY - r.top) / k;
      b = Math.max(-60, Math.min(200, Math.atan2(y, x) * 180 / Math.PI)); draw();
    };
    hb.addEventListener('pointerdown', e => { drag = true; e.stopPropagation(); });
    addEventListener('pointermove', move); addEventListener('pointerup', () => drag = false);
    onStep('cosine', st => { b = [35, 30, 110, 200, 35][Math.min(st, 4)]; draw(); });
    draw();
  })();

  /* 4. Vector space: click to set query, highlight top-k */
  (() => {
    const svg = $('#vs-svg'); if (!svg) return;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pts = [];
    while (pts.length < 90) { const p = { x: 40 + rnd() * 820, y: 40 + rnd() * 560 }; if (pts.every(q => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 > 700)) pts.push(p); }
    const gl = el('g', {}, svg), gp = el('g', {}, svg);
    const dots = pts.map(p => el('circle', { cx: p.x, cy: p.y, r: 9, fill: '#3a4352' }, gp));
    const ring = el('circle', { fill: 'none', stroke: '#6cb6ff', 'stroke-width': 3, 'stroke-dasharray': '10 8' }, svg);
    const star = el('path', { d: 'M0 -22 L6 -7 L22 -7 L9 3 L14 20 L0 10 L-14 20 L-9 3 L-22 -7 L-6 -7 Z', fill: '#f5a524', stroke: '#0e1116', 'stroke-width': 3 }, svg);
    function query(x, y) {
      const k = 5, order = pts.map((p, i) => [i, (p.x - x) ** 2 + (p.y - y) ** 2]).sort((a, b) => a[1] - b[1]);
      const near = new Set(order.slice(0, k).map(o => o[0]));
      dots.forEach((d, i) => { d.setAttribute('fill', near.has(i) ? '#6cb6ff' : '#3a4352'); d.setAttribute('r', near.has(i) ? 12 : 9); });
      gl.innerHTML = '';
      order.slice(0, k).forEach(([i]) => el('line', { x1: x, y1: y, x2: pts[i].x, y2: pts[i].y, stroke: '#6cb6ff', 'stroke-width': 2.5, opacity: .7 }, gl));
      ring.setAttribute('cx', x); ring.setAttribute('cy', y); ring.setAttribute('r', Math.sqrt(order[k - 1][1]) + 20);
      star.setAttribute('transform', `translate(${x} ${y})`);
    }
    svg.addEventListener('click', ev => { ev.stopPropagation(); const r = svg.getBoundingClientRect(), k = r.width / 900; query((ev.clientX - r.left) / k, (ev.clientY - r.top) / k); });
    query(470, 320);
  })();

  /* 5. Subagent fan-out: context bars fill by step */
  onStep('subagent-idea', st => {
    const s = document.getElementById('subagent-idea');
    s.querySelectorAll('.cbar').forEach(b => {
      const fillAt = (b.dataset.fill || '').split(',').map(Number); // [step0, step1, ...]
      const v = fillAt[Math.min(st, fillAt.length - 1)] || 0;
      b.querySelector('i').style.width = v + '%';
    });
  });

  /* 6. One-agent context growth by step */
  onStep('one-agent', st => {
    document.querySelectorAll('#one-agent .grow-bar').forEach((b, i) => b.classList.toggle('shown', i <= st));
  });
})();
