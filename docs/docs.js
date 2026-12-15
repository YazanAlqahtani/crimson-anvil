/* The documentation view: reads docs/data/*.json (collected from Rumh's
   output folders) and shows it. Everything from those files is treated as
   text and escaped before it joins the page. */
{
const home = document.getElementById('home'), view = document.getElementById('docs'), body = document.getElementById('docs-body');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const galleries = {};
let loaded = null;

const get = name => fetch(`docs/data/${name}.json`).then(r => r.ok ? r.json() : null).catch(() => null);
const stClass = s => /fail|reject|interrupt|paus|unfinish|partly|abandon|supersed/i.test(s || '') ? 'st-warn' : 'st-ok';

function failItem(f, withArea) {
  return `<li data-text="${esc([f.area, f.what, f.cause, f.fix].join(' ').toLowerCase())}" data-area="${esc(f.area || '')}">
    <b>${withArea && f.area ? `<em>${esc(f.area)}</em>` : ''}${esc(f.what)}</b>
    ${f.cause ? `<p><i>Cause</i>${esc(f.cause)}</p>` : ''}
    ${f.fix ? `<p><i>Fix</i>${esc(f.fix)}</p>` : ''}
    <small>${esc([f.when, f.source].filter(Boolean).join(' • '))}</small></li>`;
}

function entry(e) {
  const imgs = e.images || [], fails = e.failures || [], tl = e.timeline || [], files = e.files || [];
  galleries[e.id] = imgs;
  return `<article class="doc glass" id="docs-${esc(e.id)}">
    <header><h3>${esc(e.title)}</h3>${e.status ? `<span class="st ${stClass(e.status)}">${esc(e.status)}</span>` : ''}${e.dates ? `<span class="dates">${esc(e.dates)}</span>` : ''}</header>
    <p class="sum">${esc(e.summary)}</p>
    ${imgs.length ? `<div class="gal">${imgs.map((m, i) => `<button type="button" class="shot${m.failed ? ' bad' : ''}" data-g="${esc(e.id)}" data-i="${i}"><img loading="lazy" src="${esc(m.src)}" alt="${esc(m.caption)}"><span>${esc(m.caption)}</span></button>`).join('')}</div>` : ''}
    ${(e.facts || []).length ? `<dl class="facts">${e.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${fails.length ? `<details open><summary>What went wrong and how it was fixed <small>${fails.length}</small></summary><ol class="fl">${fails.map(f => failItem(f)).join('')}</ol></details>` : ''}
    ${tl.length ? `<details><summary>How it went, step by step <small>${tl.length}</small></summary><ol class="tl">${tl.map(t => `<li><b>${esc(t.when)}</b><span>${esc(t.what)}</span></li>`).join('')}</ol></details>` : ''}
    ${files.length ? `<details><summary>Where this comes from <small>${files.length} files</small></summary><ul class="srcs">${files.map(f => `<li>${esc(f)}</li>`).join('')}</ul></details>` : ''}
  </article>`;
}

function build([a, b, sims, proj]) {
  const all = [...(a || []), ...(b || []), ...(sims || [])];
  if (!all.length && !proj) { body.innerHTML = '<p class="d-wait">The documentation data could not be loaded.</p>'; return; }
  const of = kinds => all.filter(e => kinds.includes(e.kind)).sort((x, y) => (x.dates || '9').localeCompare(y.dates || '9'));
  const planes = of(['aircraft']), runs = of(['simulation', 'film']), practice = of(['practice']);
  const p = proj || {}, cat = p.failures || [];
  const nFail = all.reduce((n, e) => n + (e.failures || []).length, 0) + cat.length;
  const nImg = all.reduce((n, e) => n + (e.images || []).length, 0);
  const areas = [...new Set(cat.map(f => f.area).filter(Boolean))];
  const stats = [[planes.length, 'aircraft modelled'], [runs.length, 'simulation campaigns'], [nFail, 'problems recorded, with their fixes'], [nImg, 'pictures from the work'],
    ...(p.stats || []).filter(([, v]) => String(v).length <= 9).slice(0, 4).map(([k, v]) => [v, k])];
  const sec = (id, title, lead, inner) => inner ? `<h2 id="docs-s-${id}">${title}</h2><p class="lead">${lead}</p>${inner}` : '';

  body.innerHTML = `
    <div class="d-stats">${stats.map(([v, k]) => `<div class="glass"><b class="grad">${esc(v)}</b><span>${esc(k)}</span></div>`).join('')}</div>
    <nav class="d-nav glass" aria-label="Documentation sections">
      ${planes.length ? '<a href="#docs-s-aircraft">Aircraft</a>' : ''}${runs.length ? '<a href="#docs-s-simulations">Simulations</a>' : ''}${practice.length ? '<a href="#docs-s-practice">Practice</a>' : ''}
      ${cat.length ? '<a href="#docs-s-failures">Failures and fixes</a>' : ''}${(p.timeline || []).length ? '<a href="#docs-s-timeline">Timeline</a>' : ''}${(p.stats || []).length ? '<a href="#docs-s-figures">Figures</a>' : ''}${(p.lessons || []).length ? '<a href="#docs-s-lessons">Lessons</a>' : ''}
    </nav>
    ${sec('aircraft', 'Aircraft models', 'Each aircraft Rumh modelled, how far it got, and what had to be redone.', planes.map(entry).join(''))}
    ${sec('simulations', 'Simulations', 'Flow simulations and the vortex-induced-vibration study, including the runs that failed or had to be restarted.', runs.map(entry).join(''))}
    ${sec('practice', 'Practice and benchmark parts', 'The smaller parts Rumh built to learn a technique or to check his modelling against hand calculations.', practice.map(entry).join(''))}
    ${sec('failures', 'Failures and fixes', 'Problems met while building Rumh himself and during his unattended runs, with what was done about each.',
      cat.length ? `<div class="cat glass"><div class="d-tools"><input id="d-q" type="search" placeholder="Search the failures" aria-label="Search the failures">
        <button class="chip" type="button" data-area="" aria-pressed="true">All ${cat.length}</button>${areas.map(x => `<button class="chip" type="button" data-area="${esc(x)}" aria-pressed="false">${esc(x)} ${cat.filter(f => f.area === x).length}</button>`).join('')}</div>
        <ol class="fl" id="d-cat">${cat.map(f => failItem(f, true)).join('')}</ol><p class="none" id="d-none" hidden>Nothing matches.</p></div>` : '')}
    ${sec('timeline', 'Timeline', 'The project from its first commit to now.',
      (p.timeline || []).length ? `<div class="cat glass"><ol class="tl">${p.timeline.map(t => `<li><b>${esc(t.when)}</b><span>${esc(t.what)}</span></li>`).join('')}</ol></div>` : '')}
    ${sec('figures', 'Measured figures', 'Counts and accuracy figures, each with the file it comes from.',
      (p.stats || []).length ? `<div class="cat glass"><ul class="plain">${p.stats.map(([k, v, src]) => `<li><b>${esc(k)}</b>${esc(v)}<small>${esc(src)}</small></li>`).join('')}</ul></div>` : '')}
    ${sec('lessons', 'What Rumh learned', 'From his own notes, his benchmark, and what is still open.',
      (p.lessons || p.benchmarks || p.open_items) ? `<div class="two-col">
        ${(p.lessons || []).length ? `<div class="cat glass"><h3>Lessons and skills</h3><ul class="plain" style="margin-top:14px">${p.lessons.map(l => `<li><b>${esc(l.title)}</b>${esc(l.text)}<small>${esc(l.source)}</small></li>`).join('')}</ul></div>` : ''}
        <div style="display:grid;gap:20px;align-content:start">
        ${(p.benchmarks || []).length ? `<div class="cat glass"><h3>Benchmark tasks</h3><ul class="plain" style="margin-top:14px">${p.benchmarks.map(l => `<li><b>${esc(l.task)}</b>${esc(l.what)}<small>${esc(l.result)}</small></li>`).join('')}</ul></div>` : ''}
        ${(p.open_items || []).length ? `<div class="cat glass"><h3>Still open</h3><ul class="plain" style="margin-top:14px">${p.open_items.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>` : ''}
        </div></div>` : '')}`;

  const q = document.getElementById('d-q'), list = document.getElementById('d-cat'), none = document.getElementById('d-none');
  if (list) {
    let area = '';
    const apply = () => {
      const words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      let n = 0;
      for (const li of list.children) {
        const ok = (!area || li.dataset.area === area) && words.every(w => li.dataset.text.includes(w));
        li.hidden = !ok; n += ok;
      }
      none.hidden = n > 0;
    };
    q.addEventListener('input', apply);
    body.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => {
      area = c.dataset.area;
      body.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x === c));
      apply();
    }));
  }
}

/* pictures open large, with their caption and previous / next */
const lb = document.getElementById('lb'), lbImg = lb.querySelector('img'), lbCap = lb.querySelector('p');
let cur = {g: '', i: 0};
function show(g, i) {
  const set = galleries[g] || []; if (!set.length) return;
  cur = {g, i: (i + set.length) % set.length};
  const m = set[cur.i];
  lbImg.src = m.src; lbImg.alt = m.caption || '';
  lbCap.textContent = `${m.failed ? 'Rejected or failed. ' : ''}${m.caption || ''} (${cur.i + 1} of ${set.length})`;
  if (!lb.open) lb.showModal();
}
body.addEventListener('click', e => { const s = e.target.closest('.shot'); if (s) show(s.dataset.g, +s.dataset.i); });
lb.addEventListener('click', e => {
  const act = e.target.dataset.act;
  if (act === 'prev') show(cur.g, cur.i - 1); else if (act === 'next') show(cur.g, cur.i + 1);
  else if (act === 'close' || e.target === lb) lb.close();
});
lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur.g, cur.i - 1); if (e.key === 'ArrowRight') show(cur.g, cur.i + 1); });

/* the page has two views, chosen by the address: #docs... or the home page */
function route() {
  const h = decodeURIComponent(location.hash.slice(1)), docs = /^docs(-|$)/.test(h);
  home.hidden = docs; view.hidden = !docs;
  const go = () => { const el = h && document.getElementById(h); if (el) el.scrollIntoView(); else scrollTo(0, 0); };
  if (!docs) { go(); return; }
  loaded = loaded || Promise.all(['aircraft_a', 'aircraft_b', 'simulations', 'project'].map(get)).then(build);
  loaded.then(go);
}
addEventListener('hashchange', route);
route();
}
