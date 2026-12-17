/* Builder: a student's site in one page. Code on the left, live preview on the right, Publish to /s/<slug>. */
window.Builder = (() => {
  const STARTER = (name) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name}</title>
<style>
  body { margin: 0; font-family: system-ui, sans-serif; background: #f6f7fb; color: #1b1f2a; }
  header { background: #4f46e5; color: #fff; padding: 48px 24px; text-align: center; }
  header img { width: 120px; height: 120px; border-radius: 50%; object-fit: cover; border: 4px solid #fff; }
  main { max-width: 720px; margin: 0 auto; padding: 24px; }
  section { background: #fff; border-radius: 14px; padding: 20px; margin: 16px 0; box-shadow: 0 1px 2px rgba(0,0,0,.06); }
  h1 { margin: 12px 0 4px; } h2 { margin-top: 0; color: #4f46e5; }
  footer { text-align: center; color: #667085; padding: 24px; font-size: 14px; }
</style>
</head>
<body>
<header>
  <img src="{{photo}}" alt="My photo">
  <h1>${name}</h1>
  <p>Class 10, 2027 · Decide &amp; Build</p>
</header>
<main>
  <section><h2>About me</h2><p>Replace this with two or three honest sentences about you.</p></section>
  <section><h2>My stream and why</h2><p>Coming in week 3, card B3.</p></section>
  <section><h2>Things I built</h2><p>Coming in week 5.</p></section>
</main>
<footer>Built by ${name} with an AI as the pair · <a href="mailto:">contact</a></footer>
</body>
</html>`;

  const slugify = s => (s || 'student').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'student';
  let site = null, dirty = false;

  async function load(user) {
    site = await PB.first('sites', { filter: `user = "${user.id}"` });
    if (!site) {
      let slug = slugify(user.name), tries = 0;
      while (true) { try { site = await PB.create('sites', { user: user.id, slug, title: user.name, html: STARTER(user.name), published: false, versions: [], cards: {} }); break; } catch (e) { if (++tries > 5 || !/taken/.test(e.message)) throw e; slug = slugify(user.name) + '-' + Math.floor(Math.random() * 90 + 10); } }
    }
    return site;
  }
  const photoUrl = () => site && site.photo ? `/s/${site.slug}/photo?v=${encodeURIComponent(site.updated)}` : 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" rx="60" fill="#c7d2fe"/><circle cx="60" cy="48" r="20" fill="#4f46e5"/><rect x="24" y="76" width="72" height="40" rx="20" fill="#4f46e5"/></svg>');
  const render = html => html.replace(/\{\{photo\}\}/g, photoUrl());

  async function page(user) {
    await load(user);
    const liveUrl = `${location.origin}/s/${site.slug}`;
    view.classList.add('wide');
    view.innerHTML = `
    <div class="builder">
      <div class="bhead">
        <div><a href="#home" class="small">← Home</a><h1 style="margin:4px 0 0">My site</h1>
          <p class="muted small" style="margin:4px 0 0">${site.published ? `Live at <a href="${liveUrl}" target="_blank" rel="noopener">${liveUrl.replace(/^https?:\/\//, '')}</a>` : `Not published yet. It will live at <b>${liveUrl.replace(/^https?:\/\//, '')}</b>`}</p></div>
        <div class="row">
          <label class="btn secondary" style="margin:0"><input type="file" id="b-photo" accept="image/*" style="display:none">Photo</label>
          <select id="b-versions" style="width:auto"><option value="">Versions…</option>${(site.versions || []).slice().reverse().map((v, i) => `<option value="${(site.versions.length - 1 - i)}">${new Date(v.t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</option>`).join('')}</select>
          <button id="b-starter" class="secondary">Reset to starter</button>
          <button id="b-save" class="secondary">Save draft</button>
          <button id="b-publish" class="primary">Publish</button>
        </div>
      </div>
      <div class="bgrid">
        <div class="bpane"><div class="small muted" style="margin-bottom:6px">Your HTML (paste what the AI gives you, then edit)</div><textarea id="b-code" spellcheck="false">${esc(site.html || '')}</textarea></div>
        <div class="bpane"><div class="small muted" style="margin-bottom:6px">Preview (updates as you type)</div><iframe id="b-preview" sandbox="allow-scripts allow-forms allow-popups allow-modals" title="preview"></iframe></div>
      </div>
      <p class="small muted">Tip: the AI prompt on each build card produces a full page. Paste it all. Keep <code>{{photo}}</code> where your photo should appear.</p>
    </div>`;
    const code = $('#b-code'), pv = $('#b-preview');
    const paint = () => { pv.srcdoc = render(code.value); };
    paint();
    let t; code.addEventListener('input', () => { dirty = true; clearTimeout(t); t = setTimeout(paint, 400); });
    $('#b-starter').onclick = () => { if (confirm('Replace your code with the starter page?')) { code.value = STARTER(user.name); dirty = true; paint(); } };
    $('#b-save').onclick = async () => { site = await PB.update('sites', site.id, { html: code.value }); dirty = false; toast('Draft saved'); };
    $('#b-publish').onclick = async () => {
      const html = code.value; if (!/<html|<body|<h1|<p/i.test(html)) return toast('That does not look like a page yet');
      const versions = (site.versions || []).concat([{ t: Date.now(), html }]).slice(-10);
      site = await PB.update('sites', site.id, { html, published_html: html, published: true, versions });
      dirty = false; toast('Published'); if (window.Stickman) Stickman.react('good'); page(user);
    };
    $('#b-versions').onchange = e => { const i = e.target.value; if (i === '') return; const v = site.versions[Number(i)]; if (v && confirm('Load this older version into the editor? (Nothing is published until you press Publish.)')) { code.value = v.html; dirty = true; paint(); } e.target.value = ''; };
    $('#b-photo').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > 2 * 1024 * 1024) return toast('Photo must be under 2 MB'); const fd = new FormData(); fd.append('photo', f); site = await PB.raw(`/api/collections/sites/records/${site.id}`, { method: 'POST', form: fd }); toast('Photo uploaded'); paint(); };
    window.onbeforeunload = () => dirty ? '' : undefined;
  }

  /* ---- build cards ---- */
  async function card(el, ctx, cardId) {
    const cf = await contentFile(); const c = cf && (cf.cards || []).find(x => x.id === cardId); if (!c) { el.innerHTML = ''; return; }
    await load(ctx.user); const done = site.cards && site.cards[cardId];
    el.innerHTML = `<div class="bcard ${done ? 'done' : ''}">
      <div class="row spread"><span class="pill">${c.id}</span>${done ? `<span class="pill ok">Published ${new Date(done).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>` : '<span class="pill locked">Not yet</span>'}</div>
      <h3 style="margin-top:8px">${esc(c.title)}</h3>
      <div class="bstep"><b>1 · Goal</b><p>${esc(c.goal)}</p></div>
      <div class="bstep"><b>2 · The prompt</b> <button class="ghost copy" style="padding:4px 10px;font-size:.85rem">Copy</button><pre class="prompt">${esc(c.prompt)}</pre><p class="small muted">Fill the [brackets] before you send it. Works in ChatGPT, Gemini or Claude.</p></div>
      <div class="bstep"><b>3 · What it should look like</b><p>${esc(c.looks)}</p></div>
      <div class="bstep"><b>4 · What to check</b><ul>${(c.check || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="bstep"><b>5 · Paste and publish</b><p>Open the Builder, paste the whole page into the left box, look at the preview, press Publish. Then come back and mark this card.</p>
        <div class="row"><a class="btn primary" href="#builder">Open the Builder</a><button class="secondary mark" ${done ? 'disabled' : ''}>${done ? 'Done' : 'I published this'}</button></div></div>
      ${c.diary ? `<div class="bstep"><b>6 · For your diary</b><p>${esc(c.diary)}</p></div>` : ''}
      <div class="bstep ask"><b>Stuck?</b> <input class="askq" placeholder="Tell Abhi what happened (one line)"><button class="secondary asks">Ask</button></div>
    </div>`;
    el.querySelector('.copy').onclick = async () => { try { await navigator.clipboard.writeText(c.prompt); toast('Prompt copied'); } catch { toast('Select and copy the prompt'); } };
    el.querySelector('.mark').onclick = async () => {
      await load(ctx.user); if (!site.published) return toast('Publish in the Builder first');
      const cards = { ...(site.cards || {}), [cardId]: Date.now() }; site = await PB.update('sites', site.id, { cards }); toast(`${cardId} done`); if (window.Stickman) Stickman.react('good'); card(el, ctx, cardId);
    };
    el.querySelector('.asks').onclick = async () => { const q = el.querySelector('.askq').value.trim(); if (!q) return; await PB.create('tutor_questions', { user: ctx.user.id, lesson: ctx.lessonId, question: `[${cardId}] ${q}`, status: 'open' }); el.querySelector('.askq').value = ''; toast('Sent to Abhi'); };
  }
  return { page, card, load };
})();
