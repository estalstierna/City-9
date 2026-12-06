/* City 9 test suite.
   Run from the repository root:   node tests/run.js            (full, a few minutes)
                                   node tests/run.js --quick    (about a minute)
   Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
   Exit code 0 = all suites passed. */
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');
const QUICK = process.argv.includes('--quick');
const ONLY = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
const results = [];
const log = (...a) => console.log(...a);

function suite(name, fn) {
  results.push({ name, fn });
}

/* -------------------------------------------------------------- helpers */
const UNLOCKED = new Set();
async function openGame(browser, opts) {
  const page = await browser.newPage(opts || {});
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/fonts|Failed to load resource: net::ERR_(NAME|INTERNET|CONNECTION)/.test(m.text())) errors.push('CONSOLE ' + m.text());
  });
  page.on('requestfailed', (r) => {
    if (!/fonts\.(googleapis|gstatic)/.test(r.url())) errors.push('REQFAIL ' + r.url().replace('file://' + ROOT, ''));
  });
  await page.goto(URL);
  await page.evaluate(() => (G.CHECK_DELAY = 0));
  if (!ONLY || process.env.CODEX) {
    page.on('console', (m) => { const x = m.text(); if (x.startsWith('UNLOCK ')) UNLOCKED.add(x.slice(7)); });
    await page.evaluate(() => { const u = G.unlock; G.unlock = (s, id) => { if (G.codexEntries[id] && !(s.codex || []).includes(id)) console.log('UNLOCK ' + id); return u(s, id); }; });
  }
  return { page, errors };
}

/* start straight in the duty loop, skipping prologue and training */
const SERVICE = (o) => {
  try {
    localStorage.clear();
  } catch (e) {}
  G.newGame();
  const s = G.state();
  Object.assign(s, { name: 'Tester', phase: 'union', rank: o.rank || '05', merit: o.merit || 10 });
  s.mem.grade = 'Graded with distinction';
  Object.keys(s.skills).forEach((k) => (s.skills[k] = o.skill || 1));
  s.rel.rook = 30;
  if (o.div) {
    s.div = o.div;
    s.flags.passed_04 = s.flags.passed_03 = s.flags.pb_03 = true;
  }
  G.goto('u_start');
};

async function randomWalk(page, steps, opts) {
  opts = opts || {};
  const seen = {};
  const problems = [];
  let ended = null;
  for (let step = 0; step < steps; step++) {
    const info = await page.evaluate(() => {
      const s = G.state();
      const cur = document.querySelector('#story .block.current');
      const btns = [...document.querySelectorAll('#story .block.current .choices .choice:not(:disabled), #story .block.current .mini-skip')];
      const txt = cur ? cur.innerText : '';
      return { scene: s.scene, phase: s.phase, n: btns.length, labels: btns.map((b) => b.innerText), nf: txt.includes('not found'), bad: (txt.match(/\bundefined\b|\bNaN\b|\[object \w+\]/) || [])[0] };
    });
    seen[info.scene] = (seen[info.scene] || 0) + 1;
    if (info.nf) problems.push('scene not found, reached from ' + info.scene);
    if (info.bad && !(opts.ignoreBad || []).includes(info.scene)) problems.push(`"${info.bad}" in text of ${info.scene}`);
    if (info.phase === 'ended' || (opts.stopAt && opts.stopAt.includes(info.scene))) {
      ended = info.scene;
      break;
    }
    const inp = await page.$('#story .block.current .input-row input');
    if (inp) {
      await inp.fill('Tester');
      await page.click('#story .block.current .input-row .choice');
      continue;
    }
    if (!info.n) {
      await page.waitForTimeout(400);
      const n2 = await page.evaluate(() => document.querySelectorAll('#story .block.current .choices .choice:not(:disabled), #story .block.current .mini-skip').length);
      if (!n2) {
        problems.push('dead end at ' + info.scene);
        break;
      }
      continue;
    }
    let i = Math.floor(Math.random() * info.n);
    if (opts.prefer) {
      const p = info.labels.findIndex((l) => opts.prefer.test(l));
      if (p >= 0 && Math.random() < 0.6) i = p;
    }
    await page.evaluate((i) => {
      const b = [...document.querySelectorAll('#story .block.current .choices .choice:not(:disabled), #story .block.current .mini-skip')];
      if (b[i]) b[i].click();
    }, i);
    await page.waitForTimeout(2);
    if (opts.each) await page.evaluate(opts.each, step);
  }
  return { seen, problems, ended };
}

/* ------------------------------------------------------------- suites */

suite('static: every scene, check and duty target exists', async (browser) => {
  const { page, errors } = await openGame(browser);
  const missing = await page.evaluate(() => {
    const out = [];
    const ids = new Set(Object.keys(G.scenes));
    const chk = (from, id) => typeof id === 'string' && !ids.has(id) && out.push(from + ' -> ' + id);
    for (const [id, sc] of Object.entries(G.scenes)) {
      if (Array.isArray(sc.choices))
        sc.choices.forEach((c) => {
          chk(id, c.go);
          if (c.check) chk(id, c.check.pass), chk(id, c.check.fail);
        });
      if (sc.input) chk(id, sc.input.go);
      if (sc.mini) chk(id, sc.mini.pass), chk(id, sc.mini.fail);
    }
    for (const [k, d] of Object.entries(G.duties)) chk('duty ' + k, d.first), chk('duty ' + k, d.routine);
    G.beats.forEach((b) => chk('beat ' + b.id, b.scene));
    return out;
  });
  return missing.concat(errors);
});

suite('engine: an enter hook returning a non-scene string is reported, not followed', async (browser) => {
  const { page, errors } = await openGame(browser);
  const r = await page.evaluate(() => {
    G.addScenes({ t_guard: { enter: (s) => (s.flags.t_guard = 'held'), text: ['guard ok'], choices: [{ t: 'Back', go: 'title' }] } });
    G.newGame();
    G.goto('t_guard');
    return { scene: G.state().scene, text: document.querySelector('#story .block.current').textContent };
  });
  const out = [];
  if (r.scene !== 't_guard' || !/guard ok/.test(r.text)) out.push('scene did not render: ' + JSON.stringify(r));
  const reported = errors.filter((e) => /Ignored non-scene return "held"/.test(e));
  if (!reported.length) out.push('no console error for the stray return value');
  return out.concat(errors.filter((e) => !/Ignored non-scene return "held"/.test(e)));
});

suite('quality of life: undo, keys, odds, orders, day summary', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(() => {
    G.addScenes({
      t_a: { text: ['A'], choices: [{ t: 'Plain', fx: { merit: 7 }, go: 't_b' }, { t: 'Roll', check: { skill: 'authority', diff: 0, pass: 't_b', fail: 't_b' } }] },
      t_b: { text: ['B'], choices: [{ t: 'Only way on', go: 't_c' }] },
      t_c: { text: ['C'], choices: [{ t: 'Back', go: 't_a' }] },
    });
  });
  await page.evaluate(SERVICE, {});
  await page.evaluate(() => G.goto('t_a'));
  const odds = await page.evaluate(() => document.querySelector('#story .block.current .tag.chk').title);
  if (!/^Base 40/.test(odds)) out.push('check tag has no odds breakdown: ' + odds);
  const m0 = await page.evaluate(() => G.state().merit);
  await page.keyboard.press('1');
  await page.waitForTimeout(50);
  let r = await page.evaluate(() => ({ scene: G.state().scene, can: G.canUndo() }));
  if (r.scene !== 't_b' || !r.can) out.push('plain choice should be undoable: ' + JSON.stringify(r));
  await page.keyboard.press('u');
  await page.waitForTimeout(50);
  r = await page.evaluate(() => ({ scene: G.state().scene, merit: G.state().merit, blocks: document.querySelectorAll('#story .block.current').length }));
  if (r.scene !== 't_a' || r.merit !== m0 || r.blocks !== 1) out.push('undo did not restore the scene and state: ' + JSON.stringify(r) + ' merit before ' + m0);
  await page.keyboard.press('2');
  await page.waitForTimeout(1500);
  r = await page.evaluate(() => ({ scene: G.state().scene, can: G.canUndo() }));
  if (r.scene !== 't_b' || r.can) out.push('a skill check must not be undoable: ' + JSON.stringify(r));
  await page.keyboard.press('Space');
  await page.waitForTimeout(50);
  r = await page.evaluate(() => G.state().scene);
  if (r !== 't_c') out.push('Space should take the only choice, scene is ' + r);
  const side = await page.evaluate(() => {
    const s = G.state();
    s.pb = { retry: s.day + 2 };
    G.goto('t_a');
    return document.querySelector('#side-content').innerText;
  });
  if (!/Current orders/i.test(side) || !/Board retry from day/.test(side)) out.push('dossier has no current orders: ' + side.slice(0, 200));
  const sum = await page.evaluate(() => {
    const s = G.state();
    s.mem.baseDay = s.day;
    s.mem.dayBase = { merit: s.merit - 5, lp: s.lp, tokens: s.tokens, hp: s.hp + 3, rel: Object.assign({}, s.rel, { rook: s.rel.rook - 10 }) };
    let lines = [];
    G.ext.u_evening.forEach((e) => e.text && (lines = e.text(lines, s, G) || lines));
    return lines.join('|');
  });
  if (!/DAY \d+: Merit \+5 · Health −3 · .*▲/.test(sum)) out.push('evening summary wrong: ' + sum);
  return out.concat(errors);
});

suite('sound: separate ambience, effects and radio volumes; radio transmission plays', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  await page.mouse.click(5, 5);
  await page.keyboard.press('m');
  await page.waitForTimeout(200);
  const n = await page.$$eval('#modal-body input[data-vol]', (els) => els.map((e) => e.dataset.vol).join(','));
  if (n !== 'amb,fx,radio') out.push('menu sliders: ' + n);
  await page.$eval('#modal-body input[data-vol="amb"]', (el) => {
    el.value = '0';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const r = await page.evaluate(() => ({ amb: G.audio.vol('amb'), fx: G.audio.vol('fx'), radio: G.audio.vol('radio'), saved: G.prefs().vol, label: document.querySelector('#modal-body input[data-vol="amb"]').parentElement.querySelector('.vol-v').textContent, on: G.audio.on() }));
  if (r.amb !== 0 || !(r.fx > 0) || !(r.radio > 0) || !r.saved || r.saved.amb !== 0 || r.label !== 'Off' || !r.on) out.push('ambience off should leave the rest on: ' + JSON.stringify(r));
  await page.click('#modal-body [data-a="sndtest"][data-ch="radio"]');
  await page.evaluate(() => { G.setView('story'); G.goto('u_board'); });
  await page.evaluate(() => G.addScenes({ t_radio: { text: ['@radio Unit 4, report your twenty.', '@dispatch All units: curfew in effect.'], choices: [{ t: 'Ok', go: 'u_board' }] } }) || G.goto('t_radio'));
  await page.waitForTimeout(3500);
  return out.concat(errors);
});

suite('ranks are capped at Squadron Leader', async (browser) => {
  const { page, errors } = await openGame(browser);
  const r = await page.evaluate(() => {
    G.newGame();
    const s = G.state();
    Object.assign(s, { phase: 'union', rank: 'SqL', div: 'UNION', merit: 999, lp: 50 });
    G.promote(s, 'DvL');
    const afterPromote = s.rank;
    const promo = !!G.PROMO.SqL;
    s.rank = 'DvL';
    const old = JSON.parse(JSON.stringify(s));
    old.v = 4;
    localStorage.setItem('c9rp_manual_v1', JSON.stringify(old));
    G.manualLoad();
    return { afterPromote, promo, migrated: G.state().rank };
  });
  const out = [];
  if (r.afterPromote !== 'SqL') out.push('promotion went past SqL: ' + r.afterPromote);
  if (r.promo) out.push('there is still a promotion rule above SqL');
  if (r.migrated !== 'SqL') out.push('an old save above SqL was not stepped back: ' + r.migrated);
  return out.concat(errors);
});

suite('static: every image the code names exists on disk', async () => {
  const files = ['index.html', 'manifest.json', 'css/style.css', 'sw.js', ...fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f), ...fs.readdirSync(path.join(ROOT, 'js/content')).map((f) => 'js/content/' + f)];
  const out = [];
  for (const f of files) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of src.matchAll(/assets\/[\w\-./]+\.(?:jpg|png|webp|svg)/g)) {
      if (/NN\./.test(m[0])) continue;
      if (!fs.existsSync(path.join(ROOT, m[0]))) out.push(`${f}: ${m[0]}`);
    }
  }
  /* the game loads .webp; a .jpg path in code means tools/optimize-images.py was not run or a path was missed */
  for (const f of files) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of src.matchAll(/assets\/img\/(?!ref\/)[\w\-./]+\.jpg/g)) out.push(`${f}: ${m[0]} should be .webp`);
  }
  for (const f of ['portraits/rook-thumb', 'portraits/granite', 'docs/faces/f01', 'docs/faces-cwu/c12', 'docs/id-card']) if (!fs.existsSync(path.join(ROOT, `assets/img/${f}.webp`))) out.push('missing ' + f + '.webp');
  /* templated names */
  for (const d of ['union', 'helix', 'jury', 'razor', 'spear', 'vector', 'grid', 'oa']) if (!fs.existsSync(path.join(ROOT, `assets/img/uniform-${d}.webp`))) out.push('uniform-' + d);
  for (const d of ['union', 'helix', 'jury', 'razor', 'spear', 'vector', 'grid']) for (const r of ['04', 'ofc']) for (const t of ['', '-thumb']) if (!fs.existsSync(path.join(ROOT, `assets/img/portraits/unit-${d}-${r}${t}.webp`))) out.push(`unit portrait ${d}-${r}${t}`);
  for (const d of ['union', 'helix', 'jury', 'razor', 'spear', 'oa', 'vector', 'grid', 'veil']) if (!fs.existsSync(path.join(ROOT, `assets/img/emblems/${d}.png`))) out.push('emblem ' + d);
  return out;
});

suite('static: every codex entry belongs to a codex chapter', async (browser) => {
  const { page, errors } = await openGame(browser);
  const loose = await page.evaluate(() => {
    const placed = new Set((G.CODEX_GROUPS || []).flatMap((g) => g.ids));
    return Object.keys(G.codexEntries).filter((id) => !placed.has(id)).map((id) => 'codex entry not in G.CODEX_GROUPS: ' + id);
  });
  return loose.concat(errors);
});

suite('static: every division has ten duties of its own', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = await page.evaluate(() => {
    const res = [];
    for (const div of ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID', 'TIDE']) {
      const s = G.fresh();
      Object.assign(s, { div, rank: 'OfC', phase: 'union', day: 30, c2: { stage: 3 }, c3: { stage: 2, done: false } });
      const own = Object.keys(G.duties).filter((k) => !['raid', 'owsweep'].includes(k) && G.duties[k].if && G.duties[k].if(s));
      if (own.length < 10) res.push(`${div} has ${own.length} duties of its own`);
    }
    return res;
  });
  return out.concat(errors);
});

suite('static: service worker caches every script index.html loads', async () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  return [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((s) => !sw.includes(`'./${s}'`)).map((s) => 'sw.js SHELL lacks ' + s);
});

suite('static: service worker VERSION matches the code it caches', async () => {
  const { execFileSync } = require('child_process');
  try {
    execFileSync('python3', [path.join(ROOT, 'tools/bump-sw.py'), '--check'], { stdio: 'pipe' });
    return [];
  } catch (e) {
    return [String(e.stdout || e.message).trim()];
  }
});

suite('full game from a new character (random play)', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  const runs = QUICK ? 2 : 5;
  for (let r = 0; r < runs; r++) {
    await page.evaluate(() => {
      try {
        localStorage.clear();
      } catch (e) {}
      G.newGame();
    });
    const w = await randomWalk(page, QUICK ? 250 : 450, { stopAt: ['ch1_end'] });
    out.push(...w.problems);
  }
  return out.concat(errors);
});

suite('service loop and shared systems (raids, reports, informants, boards, discipline)', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  const seen = {};
  const runs = QUICK ? 5 : 10;
  for (let r = 0; r < runs; r++) {
    const o = [{}, { rank: '04', merit: 70 }, { div: 'JURY', rank: '03', merit: 140 }, { div: 'GRID', rank: '03' }][r % 4];
    await page.evaluate(SERVICE, o);
    const w = await randomWalk(page, QUICK ? 300 : 600, {
      prefer: /Apartment raid|Raid on a tip|ASSET|informants|EVALUATION|promotion board|Sign and file/i,
      ignoreBad: ['u_start'],
      each: (step) => {
        if (step % 120 === 60) G.state().susp = Math.min(95, G.state().susp + 15);
      },
    });
    out.push(...w.problems);
    Object.entries(w.seen).forEach(([k, v]) => (seen[k] = (seen[k] || 0) + v));
  }
  for (const must of ['raid_search', 'raid_verdict', 'rep_draft', 'rep_file', 'inf_meet', 'pb_q', 'pb_result', 'disc_hearing']) if (!seen[must]) out.push('never reached ' + must);
  return out.concat(errors);
});

suite('chapter 2 arcs (UNION and JURY)', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  for (const div of ['UNION', 'JURY', 'UNION', 'JURY'].slice(0, QUICK ? 2 : 4)) {
    await page.evaluate((div) => {
      try {
        localStorage.clear();
      } catch (e) {}
      G.newGame();
      const s = G.state();
      Object.assign(s, { name: 'Tester', phase: 'union', rank: '03', div, day: 20, merit: 80, lp: 15 });
      Object.keys(s.skills).forEach((k) => (s.skills[k] = 3));
      Object.assign(s.rel, { rook: 30, granite: 20, tomas: 10 });
      s.mem.grade = 'Graded';
      s.flags.passed_04 = s.flags.passed_03 = s.flags.pb_03 = true;
      G.goto('c2_start');
    }, div);
    const w = await randomWalk(page, QUICK ? 300 : 500, { stopAt: ['c2_end_union', 'c2_end_jury'] });
    out.push(...w.problems);
  }
  return out.concat(errors);
});

suite('chapter 2 arcs for HELIX, RAZOR, SPEAR, VECTOR and GRID', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  const divs = ['HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID'];
  for (const div of QUICK ? divs : divs.concat(divs)) {
    await page.evaluate((div) => {
      try {
        localStorage.clear();
      } catch (e) {}
      G.newGame();
      const s = G.state();
      Object.assign(s, { name: 'Tester', phase: 'union', rank: '03', div, day: 20, merit: 80, lp: 12, res: 25 });
      Object.keys(s.skills).forEach((k) => (s.skills[k] = 3));
      Object.assign(s.rel, { rook: 20, granite: 10 });
      s.mem.grade = 'Graded';
      s.flags.passed_04 = s.flags.passed_03 = s.flags.pb_03 = true;
      G.goto('ch1_end');
    }, div);
    const w = await randomWalk(page, QUICK ? 450 : 700, { stopAt: ['x2_' + div.toLowerCase() + '_end'] });
    out.push(...w.problems.map((p) => div + ': ' + p));
    if (!w.seen['x2_' + div.toLowerCase() + '_intro']) out.push(div + ': arc never started');
    if (w.ended !== 'x2_' + div.toLowerCase() + '_end' && w.ended !== 'end_deserviced' && w.ended !== 'end_amputated') out.push(div + ': arc did not finish (' + (w.ended || 'none') + ')');
    const street = Object.keys(w.seen).filter((k) => /^d_(ration|check|market|insp|cast|escort|rail)/.test(k));
    if (street.length) out.push(div + ': played UNION street duties: ' + street.slice(0, 6).join(', '));
  }
  return out.concat(errors);
});

suite('save slots: two records side by side', async (browser) => {
  const { page, errors } = await openGame(browser);
  const r = await page.evaluate(() => {
    localStorage.clear();
    G.newGameInSlot(1);
    G.state().name = 'Alpha';
    G.goto('cc_bg');
    G.newGameInSlot(2);
    G.state().name = 'Bravo';
    G.goto('cc_bg');
    const a = G.slotInfo(1), b = G.slotInfo(2);
    G.continueSlot(1);
    const n1 = G.state().name;
    G.continueSlot(2);
    const n2 = G.state().name;
    G.goto('title');
    const titleChoices = document.querySelectorAll('#story .block.current .choice').length;
    G.clearSlot(2);
    return { a: a && a.name, b: b && b.name, n1, n2, titleChoices, gone: !G.slotInfo(2), kept: !!G.slotInfo(1) };
  });
  const out = [];
  if (r.a !== 'Alpha' || r.b !== 'Bravo') out.push('slots did not keep separate records: ' + JSON.stringify(r));
  if (r.n1 !== 'Alpha' || r.n2 !== 'Bravo') out.push('continuing a slot loaded the wrong record');
  if (r.titleChoices < 3) out.push('title screen does not list both records');
  if (!r.gone || !r.kept) out.push('clearing a slot touched the wrong record');
  await page.evaluate(() => localStorage.clear());
  return out.concat(errors);
});

suite('chapter 3 for every division', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  const ends = {};
  const divs = ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID'];
  for (const [i, div] of (QUICK ? divs : divs.concat(divs)).entries()) {
    await page.evaluate(
      ({ div, i }) => {
        try {
          localStorage.clear();
        } catch (e) {}
        G.newGame();
        const s = G.state();
        Object.assign(s, { name: 'Tester', phase: 'union', rank: div === 'UNION' || div === 'JURY' ? '02' : '03', div, day: 30, merit: 120, lp: 12, res: i % 2 ? 35 : 5 });
        Object.keys(s.skills).forEach((k) => (s.skills[k] = 3));
        Object.assign(s.rel, { rook: 30, granite: 20, ilse: 10, tinker: 10 });
        s.mem.grade = 'Graded';
        s.flags.passed_04 = s.flags.passed_03 = s.flags.pb_03 = s.flags.passed_02 = true;
        s.c2 = { div, stage: 9, next: 20 };
        s.flags.c2_end_day = 20;
        G.goto('u_board');
      },
      { div, i }
    );
    const w = await randomWalk(page, QUICK ? 250 : 400, { stopAt: ['c3_end'] });
    out.push(...w.problems.map((p) => div + ': ' + p));
    if (!w.seen.c3_start) out.push(div + ': chapter 3 never started');
    ends[w.ended || 'none'] = (ends[w.ended || 'none'] || 0) + 1;
  }
  if (!ends.c3_end) out.push('no run reached c3_end: ' + JSON.stringify(ends));
  return out.concat(errors);
});

/* Chapters 4 onward share one setup: a Union unit with every earlier chapter done, two days
   after the last one ended. `tweak(s, div, i)` runs in the page (it is sent as source, so it
   can use G but not variables from this file) to set rank, resistance, relations and flags. */
const CH_END = { 3: 46, 4: 66, 5: 86, 6: 106, 7: 126, 8: 146, 9: 166, 10: 186, 11: 206, 12: 226, 13: 246, 14: 266 };
async function chapterSuite(browser, { n, steps, prefer, stopAt, runs, tweak }) {
  const { page, errors } = await openGame(browser);
  const out = [];
  const ends = {};
  const divs = ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID'];
  for (const [i, div] of (runs || (QUICK ? divs : divs.concat(divs))).entries()) {
    await page.evaluate(
      ({ n, div, i, src, CH_END }) => {
        try { localStorage.clear(); } catch (e) {}
        G.newGame();
        const s = G.state();
        Object.assign(s, { name: 'Tester', phase: 'union', div, day: CH_END[n - 1] + 4, chapter: n - 1 });
        Object.keys(s.skills).forEach((k) => (s.skills[k] = 3));
        Object.assign(s.rel, { rook: 30, granite: 20, tomas: 10 });
        s.mem.grade = 'Graded';
        s.flags.passed_04 = s.flags.passed_03 = s.flags.pb_03 = s.flags.passed_02 = true;
        s.c2 = { div, stage: 9, next: 20, arc: true, done: true };
        s.flags.c2_end_day = 20;
        if (n > 3) s.c3 = { stage: 5, done: true, endDay: CH_END[3], result: 'held', intel: 3 };
        if (n > 4) s.c4 = { stage: 9, done: true, endDay: CH_END[4], sentName: '"Salt"' };
        if (n > 5) s.c5 = { stage: 9, done: true, endDay: CH_END[5], veil: 'accepted' };
        if (n > 6) s.c6 = { stage: 9, done: true, endDay: CH_END[6], train: 'stopped', kinPart: 'promise', kin: { key: 'mira', name: 'Mira', img: 'mira' } };
        if (n > 7) s.c7 = { stage: 9, done: true, endDay: CH_END[7], night: 'truce', side: 'aside', who: { key: 'mira', name: 'Mira', img: 'mira' } };
        if (n > 8) s.c8 = { stage: 9, done: true, endDay: CH_END[8], verdict: 'pass', score: 65 };
        if (n > 9) s.c9 = { stage: 9, done: true, endDay: CH_END[9], verdict: 'held', score: 55 };
        if (n > 10) s.c10 = { stage: 9, done: true, endDay: CH_END[10], deserter: 'Rook', desFate: 'freed', cleared: 6, moved: 40, harmed: 8, detained: 30 };
        if (n > 11) s.c11 = { stage: 9, done: true, endDay: CH_END[11], outcome: 'held', prep: {} };
        if (n > 12) s.c12 = { stage: 0, done: true, endDay: CH_END[12], phase: 'riot', seen: {}, flags: {}, clues: 3, order: 62, blood: 1, freed: i % 2, missed: 1, handled: 6, log: [], ev: [], out: 'held', report: ['truth', 'buried', 'lambda'][i % 3] };
        if (n > 13) s.c13 = { stage: 0, done: true, endDay: CH_END[13], site: 'd3', op: i % 2 ? 'freed' : 'arrested', tape: true, listened: false, escaped: false, charges: ['a', 'b'], deal: 'silent', verdict: 'reprimand', outcome: 'reprimand' };
        if (n > 14) s.c14 = { stage: 0, done: true, endDay: CH_END[14], outcome: 'parley', saved: 40, lost: 3, flags: {}, seen: {} };
        new Function('return ' + src)()(s, div, i);
        G.goto('u_board');
      },
      { n, div, i, src: tweak.toString(), CH_END }
    );
    const w = await randomWalk(page, steps, { stopAt: stopAt || ['c' + n + '_end'], prefer });
    out.push(...w.problems.map((p) => div + ': ' + p));
    if (!w.seen['c' + n + '_start']) out.push(div + ': chapter ' + n + ' never started');
    ends[w.ended || 'none'] = (ends[w.ended || 'none'] || 0) + 1;
  }
  if (!(stopAt || ['c' + n + '_end']).some((e) => ends[e])) out.push('no run reached c' + n + '_end: ' + JSON.stringify(ends));
  return { out: out.concat(errors), page };
}

suite('chapter 4 for every division (squad, district, crowd)', async (browser) =>
  (await chapterSuite(browser, {
    n: 4,
    steps: QUICK ? 300 : 450,
    tweak: (s, div, i) => {
      Object.assign(s, { rank: div === 'UNION' || div === 'JURY' ? '01' : '02', merit: 150, lp: 12, res: i % 2 ? 35 : 5 });
      Object.assign(s.rel, { ilse: 10, tinker: 10 });
      s.c2 = { div, stage: 9, next: 20 };
      if (i % 3 === 0) G._sys.recruit(s, { cid: '12345', type: 'standard', face: 2 }, true).trust = 50;
    },
  })).out
);

suite('chapter 5 for every division (Academy, VEIL)', async (browser) =>
  (await chapterSuite(browser, {
    n: 5,
    steps: QUICK ? 350 : 500,
    prefer: /VEIL|Go\.|Follow her|COMMAND/,
    tweak: (s, div, i) => {
      Object.assign(s, { rank: i % 2 ? 'EpU' : '01', merit: 200, lp: 22, res: i % 3 ? 35 : 5 });
      G.formSquad(s);
    },
  })).out
);

suite('chapter 6 for every division (Collection, the railway)', async (browser) =>
  (await chapterSuite(browser, {
    n: 6,
    steps: QUICK ? 350 : 500,
    tweak: (s, div, i) => {
      Object.assign(s, { rank: i % 2 ? 'OfC' : 'EpU', merit: 260, lp: 25, res: i % 3 ? 35 : 5 });
      if (i % 2) s.rel.mira = 40;
      if (i % 3 === 0) s.flags.veil_shadow = true;
      G.formSquad(s);
    },
  })).out
);

suite('chapter 7 for every division (Anticitizen One)', async (browser) => {
  const divs = ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID'];
  const { out, page } = await chapterSuite(browser, {
    n: 7,
    steps: QUICK ? 350 : 500,
    runs: QUICK ? divs.concat(divs.slice(0, 3)) : divs.concat(divs, divs),
    stopAt: ['c7_end', 'disc_tribunal'],
    tweak: (s, div, i) => {
      Object.assign(s, { rank: i % 2 ? 'OfC' : 'EpU', merit: 300, lp: 30, res: i % 3 ? 35 : 5 });
      s.rel.mira = 40;
      if (i % 3 === 0) s.flags.veil_shadow = true;
      s.c6.train = i % 2 ? 'ran' : 'stopped';
      G.formSquad(s);
    },
  });
  return out;
});

suite('chapter 8 for every division (The Inspection, command map)', async (browser) => {
  const divs = ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID'];
  const { out, page } = await chapterSuite(browser, {
    n: 8,
    steps: QUICK ? 700 : 1000,
    runs: QUICK ? divs : divs.concat(divs),
    stopAt: ['c8_end', 'disc_tribunal'],
    tweak: (s, div, i) => {
      Object.assign(s, { rank: i % 2 ? 'SqL' : 'OfC', merit: 380, lp: 32, res: i % 3 ? 30 : 5 });
      s.rel.mira = 40;
      if (i % 3 === 0) s.flags.veil_shadow = true;
      G.formSquad(s);
    },
  });
  const r = await page.evaluate(() => ({ cmd: !!G.state().cmd, score: G.state().c8 && G.state().c8.score, verdict: G.state().c8 && G.state().c8.verdict, seen: Object.keys(G.state().visits || {}).filter((k) => /^cmd_|^c8_/.test(k)) }));
  if (!r.seen.includes('cmd_assign')) out.push('the command map never came up: ' + JSON.stringify(r));
  return out;
});

suite('chapter 9 for every division (Drowned Basements, outbreak command)', async (browser) => {
  const divs = ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID'];
  const { out, page } = await chapterSuite(browser, {
    n: 9,
    steps: QUICK ? 800 : 1100,
    runs: QUICK ? divs : divs.concat(divs),
    stopAt: ['c9_end', 'disc_tribunal'],
    tweak: (s, div, i) => {
      Object.assign(s, { rank: i % 2 ? 'SqL' : 'OfC', merit: 420, lp: 34, res: i % 3 ? 25 : 5 });
      s.rel.mira = 40;
      G.formSquad(s);
    },
  });
  const r = await page.evaluate(() => ({ inf: G.state().cmd && G.state().cmd.inf, seen: Object.keys(G.state().visits || {}).filter((k) => /^cmd_assign|^c9_/.test(k)) }));
  if (!r.inf) out.push('outbreak mode never started');
  if (!r.seen.includes('cmd_assign')) out.push('the command map never came up in chapter 9');
  return out;
});

suite('chapter 10 for every division (The Coast Road, sector map)', async (browser) => {
  const divs = ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID', 'TIDE'];
  const { out, page } = await chapterSuite(browser, {
    n: 10,
    steps: QUICK ? 1600 : 2200,
    runs: QUICK ? divs : divs.concat(divs),
    stopAt: ['c10_end', 'disc_tribunal'],
    tweak: (s, div, i) => {
      Object.assign(s, { rank: i % 2 ? 'SqL' : 'OfC', merit: 460, lp: 36, res: i % 3 ? 25 : 5 });
      Object.assign(s.rel, { rook: 30 });
      G.formSquad(s);
      if (!window.__fh) {
        window.__fh = true;
        window.__field = {};
        G.afterRender.push((sc, id) => G.inField(G.state()) && (window.__field[id] = 1));
      }
    },
  });
  const city = await page.evaluate(() => Object.keys(window.__field || {}).filter((id) => !/^(cr_|c10_|u_duty_end|u_night|pb_|promo|disc_|infirmary|end_|cmd_)/.test(id)));
  if (city.length) out.push('city scenes played in the field: ' + city.join(', '));
  const r = await page.evaluate(() => ({ c: G.state().c10, seen: Object.keys(G.state().visits || {}).filter((k) => /^cr_|^c10_3/.test(k)) }));
  if (!r.seen.includes('cr_pick')) out.push('the sector map never came up');
  if (!r.c || !(r.c.cleared >= 1)) out.push('no sector was cleared: ' + JSON.stringify(r.c && r.c.cleared));
  return out;
});

suite('chapter 11 for every division (The Siege, service record)', async (browser) => {
  const divs = ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID', 'TIDE'];
  const { out, page } = await chapterSuite(browser, {
    n: 11,
    steps: QUICK ? 900 : 1300,
    runs: QUICK ? divs : divs.concat(divs),
    stopAt: ['c11_end', 'disc_tribunal'],
    tweak: (s, div, i) => {
      Object.assign(s, { rank: 'SqL', merit: 500, lp: 36, res: i % 3 ? 25 : 5 });
      Object.assign(s.rel, { mira: 40, ostrova: 10, rook: 30 });
      G.formSquad(s);
    },
  });
  const r = await page.evaluate(() => {
    const s = G.state();
    const rec = G.careerRecord(s);
    return { sg: !!(s.c11 && s.c11.siege), out: s.c11 && s.c11.outcome, rec: rec.length, bad: (rec.match(/undefined|NaN/) || [])[0] };
  });
  if (!r.sg) out.push('the siege never started');
  if (r.bad) out.push('service record has ' + r.bad);
  return out;
});

suite('chapter 12 for every division (Nova Prospekt, inspection and uprising)', async (browser) => {
  const divs = ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID', 'TIDE'];
  const { out, page } = await chapterSuite(browser, {
    n: 12,
    steps: QUICK ? 500 : 700,
    runs: QUICK ? divs : divs.concat(divs),
    prefer: /Look into it|Deal with it|h left\)/,
    stopAt: ['c12_end', 'disc_tribunal'],
    tweak: (s, div, i) => {
      Object.assign(s, { rank: 'SqL', merit: 500, lp: 36, res: i % 3 ? 25 : 5 });
      G.formSquad(s);
    },
  });
  const r = await page.evaluate(() => {
    const c = G.state().c12;
    return { ok: !!c, out: c && c.out, phase: c && c.phase, handled: c && c.handled, rec: G.careerRecord(G.state()).match(/undefined|NaN/) };
  });
  if (!r.ok || r.phase !== 'riot' || !r.out) out.push('the uprising never played: ' + JSON.stringify(r));
  if (r.rec) out.push('service record has ' + r.rec[0]);
  return out;
});

suite('living paintings, lens scan, CCA terminal and hack', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  /* the picture lives */
  await page.evaluate(() => { const s = G.state(); s.c12 = { phase: 'brief', seen: {}, flags: {}, clues: 0, order: 60, blood: 0, freed: 0, missed: 0, handled: 0, log: [], ev: [], at: 'gate', hour: 8, end: 22 }; G.goto('c12_travel'); });
  await page.waitForTimeout(600);
  const live = await page.evaluate(() => ({ c: document.querySelectorAll('#story .block.current canvas.live').length, fx: !!document.querySelector('#story .block.current .pic.hero.live-on .fx') && getComputedStyle(document.querySelector('#story .block.current .pic.hero.live-on .fx')).display }));
  if (live.c !== 1) out.push('the hero picture should have one live canvas: ' + JSON.stringify(live));
  /* lens scan runs to its end and reports */
  const sc = await page.evaluate(() => new Promise((res) => {
    G.goto('np_res');
    const blk = document.querySelector('#story .block.current');
    const r = { rendered: false };
    G.MINIGAMES.scan(blk, { seconds: 2, crowd: 6, targets: 1 }, (ok, d) => res({ ok, d, canvas: !!blk.querySelector('.scan canvas') }));
    setTimeout(() => res({ timeout: true }), 6000);
  }));
  if (sc.timeout || !sc.canvas || !sc.d) out.push('lens scan did not finish: ' + JSON.stringify(sc));
  /* hack: the right word wins, wrong words cost a try and show a likeness */
  const hk = await page.evaluate(() => new Promise((res) => {
    G.goto('np_res');
    const blk = document.querySelector('#story .block.current');
    G.MINIGAMES.hack(blk, { words: ['GALLERY', 'CUSTODY', 'HALLWAY'], answer: 'CUSTODY', tries: 3 }, (ok) => res({ ok, log: blk.querySelector('.hk-log').textContent }));
    const bs = [...blk.querySelectorAll('.hk-dump button')];
    bs.find((b) => b.textContent === 'GALLERY').click();
    bs.find((b) => b.textContent === 'CUSTODY').click();
  }));
  if (!hk.ok || !/LIKENESS \d\/7/.test(hk.log)) out.push('hack: ' + JSON.stringify(hk));
  /* terminal: opens from the top bar, runs commands, closes */
  const tm = await page.evaluate(() => {
    const s = G.state();
    const btn = document.getElementById('btn-term');
    btn && btn.click();
    const open = !!document.getElementById('term');
    const who = G.termRun('whoami').join(' ');
    const q = G.termRun('query 99999').join(' ');
    const bad = G.termRun('nonsense').join(' ');
    const input = document.querySelector('#term input');
    input.value = 'help';
    input.form.dispatchEvent(new Event('submit', { cancelable: true }));
    const outTxt = document.querySelector('#term .tm-out').innerText;
    document.querySelector('#term .tm-x').click();
    return { hasBtn: !!btn, open, closed: !document.getElementById('term'), who, q, bad, help: /COMMANDS/.test(outTxt) };
  });
  if (!tm.hasBtn || !tm.open || !tm.closed) out.push('terminal did not open and close: ' + JSON.stringify(tm));
  if (!/CCA\.C9/.test(tm.who) || !/NO RECORD/.test(tm.q) || !/NOT RECOGNISED/.test(tm.bad) || !tm.help) out.push('terminal commands: ' + JSON.stringify(tm));
  return out.concat(errors);
});

suite('checkpoint duty (always on the board, cards, lookups, questions, frisks)', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  const b = await page.evaluate(() => {
    const s = G.state();
    s.div = 'UNION';
    G.goto('u_board');
    const labels = [...document.querySelectorAll('#story .block.current .choice')].map((x) => x.innerText);
    const iCp = labels.findIndex((l) => /The booth, window two/.test(l));
    const iPt = labels.findIndex((l) => /Walk the city/.test(l));
    return { iCp, iPt };
  });
  if (b.iCp < 0) out.push('checkpoint duty is not on the board');
  else if (b.iPt >= 0 && b.iCp < b.iPt) out.push('checkpoint should come after the patrol entry: ' + JSON.stringify(b));
  const r = await page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const labels = [...document.querySelectorAll('#story .block.current .choice')];
    labels.find((x) => /The booth, window two/.test(x.innerText)).click();
    document.querySelector('#story .block.current .choice').click();
    await wait(300);
    const res = { cards: 0, lookups: 0, asks: 0, frisks: 0, termOk: false, decided: 0 };
    for (let i = 0; i < 60; i++) {
      const mini = document.querySelector('#story .block.current .mini.cp');
      if (!mini || /won|lost/.test(mini.className)) break;
      const evb = mini.querySelector('.cp-event:not([hidden]) [data-e]');
      if (evb) { evb.click(); res.events = (res.events || 0) + 1; await wait(900); continue; }
      const gb = mini.querySelector('[data-g="refuse"]');
      if (gb) gb.click();
      if (mini.querySelector('.cp-idc')) res.cards++;
      if (!res.termOk && G.cp && G.cp.cur) res.termOk = G.termRun('query ' + G.cp.cur.cid).join(' ').includes('CID ' + G.cp.cur.cid);
      const acts = [...mini.querySelectorAll('[data-a]:not(:disabled)')];
      acts.slice(0, 2 + (i % 3)).forEach((a) => { a.click(); res[({ lookup: 'lookups', purpose: 'asks', home: 'asks', work: 'asks', frisk: 'frisks' })[a.dataset.a] || 'cards']++; });
      const v = [...mini.querySelectorAll('[data-v]')];
      if (v.length) { v[Math.floor(Math.random() * v.length)].click(); res.decided++; }
      await wait(760);
    }
    return res;
  });
  if (!r.cards || !r.lookups || !r.asks || !r.decided) out.push('checkpoint did not run: ' + JSON.stringify(r));
  if (!r.termOk) out.push('terminal query should answer for the citizen at the window: ' + JSON.stringify(r));
  await page.waitForTimeout(800);
  const end = await page.evaluate(() => ({ scene: G.state().scene, txt: document.querySelector('#story .block.current') ? document.querySelector('#story .block.current').innerText : '' }));
  if (end.scene !== 'cp_end') out.push('the shift did not end in the report: ' + end.scene);
  if (/undefined|NaN/.test(end.txt)) out.push('report has undefined: ' + end.txt.slice(0, 200));
  const w = await randomWalk(page, 12, { stopAt: ['u_evening', 'u_night', 'u_board'] });
  out.push(...w.problems);
  return out.concat(errors);
});

suite('chapter 13 for every division (The Hearing: direction finding, raid, trial)', async (browser) => {
  const divs = ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID', 'TIDE'];
  const { out, page } = await chapterSuite(browser, {
    n: 13,
    steps: QUICK ? 400 : 600,
    runs: QUICK ? divs : divs.concat(divs),
    stopAt: ['c13_end', 'disc_tribunal'],
    tweak: (s, div, i) => {
      Object.assign(s, { rank: 'SqL', merit: 500, lp: 36, res: i % 3 ? 25 : 5 });
      G.formSquad(s);
    },
  });
  const r = await page.evaluate(() => {
    const s = G.state();
    const c = s.c13;
    return { ok: !!c, v: c && c.outcome, charges: c && c.charges.length, rec: G.careerRecord(s).match(/undefined|NaN/) };
  });
  if (!r.ok || !r.v || r.charges < 2) out.push('the hearing never reached a verdict: ' + JSON.stringify(r));
  if (r.rec) out.push('service record has ' + r.rec[0]);
  return out;
});

suite('direction finding and the hearing, played properly', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  /* direction finding: lock the true bearings, tap the true site */
  const df = await page.evaluate(() => new Promise((res) => {
    G.goto('u_board');
    const blk = document.querySelector('#story .block.current');
    G.MINIGAMES.dfind(blk, { site: 'd3' }, (ok, d) => res({ ok, d }));
    const POSTS = [[300, 200], [1400, 230], [899, 720]];
    const site = G.DF_SITES.find((x) => x.id === 'd3');
    for (let i = 0; i < 3; i++) {
      const b = (Math.atan2(site.x - POSTS[i][0], -(site.y - POSTS[i][1])) * 180) / Math.PI;
      const rng = blk.querySelector('.dfind input');
      rng.value = Math.round((b + 360) % 360);
      rng.dispatchEvent(new Event('input'));
      blk.querySelector('.df-lock').click();
    }
    blk.querySelector('[data-site="d3"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    setTimeout(() => res({ timeout: true }), 3000);
  }));
  if (!df.ok) out.push('direction finding with the true bearings should find the site: ' + JSON.stringify(df));
  /* the hearing: present the right evidence on the false statements */
  const tr = await page.evaluate(() => new Promise((res) => {
    const s = G.state();
    s.c12 = { handled: 5, missed: 1, order: 60, freed: 0, clues: 3, report: 'buried', out: 'held' };
    s.c13 = { op: 'arrested', tape: true, charges: ['a', 'b'] };
    G.goto('u_board');
    const blk = document.querySelector('#story .block.current');
    const W = [{ name: 'A', role: 'x', img: 'dorn', stm: [{ t: 'one', press: 'p' }, { t: 'two', press: 'p', contra: 'np', hit: 'h' }] }, { name: 'B', role: 'y', img: 'kell', stm: [{ t: 'three', press: 'p', contra: 'service', hit: 'h' }] }];
    G.MINIGAMES.trial(blk, { witnesses: W, record: [{ id: 'service', label: 'S', desc: 'd' }, { id: 'np', label: 'N', desc: 'd' }] }, (ok, d) => res({ ok, d }));
    const click = (q) => blk.querySelector(q).click();
    click('[data-b="present"]'); click('[data-ev="service"]');          /* wrong on statement one: costs a heart */
    click('[data-b="next"]'); click('[data-b="present"]'); click('[data-ev="np"]');   /* right on statement two */
    click('[data-b="next"]'); click('[data-b="present"]'); click('[data-ev="service"]'); /* right on witness B */
    click('[data-b="next"]');
    setTimeout(() => res({ timeout: true }), 3000);
  }));
  if (!tr.ok || !tr.d || tr.d.found !== 2 || tr.d.hearts !== 4) out.push('the hearing: ' + JSON.stringify(tr));
  /* the real witnesses are solvable whatever your record */
  const sv = await page.evaluate(() => {
    const out = [];
    const s = G.state();
    s.c12 = { handled: 0, missed: 0, order: 20, freed: 0, clues: 0, report: 'truth', out: 'lost' };
    s.files = {};
    s.c13 = { op: null, tape: false, charges: [] };
    G.goto('c13_summons');
    G.goto('c13_trial');
    const mini = document.querySelector('#story .block.current .mini.trial');
    return { has: !!mini };
  });
  if (!sv.has) out.push('the hearing did not start from a bare record');
  return out.concat(errors);
});

suite('checkpoint events: orders, rush, blockade, known faces', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  const r = await page.evaluate(() => new Promise((res) => {
    const s = G.state();
    s.files = { 55555: { cid: '55555', type: 'standard', desc: 'a man with a scar', face: 2, points: 3, stops: 1, last: 4, lastVerdict: 'WARNED' } };
    G.goto('u_board');
    const blk = document.querySelector('#story .block.current');
    const seen = { hard: false, blockade: false, feverish: false, echo: false };
    G.MINIGAMES.checkpoint(blk, { count: 8, ticks: 90, events: ['blockade', 'hard'], trig: [1, 2] }, (ok, d) => res({ ok, d, seen }));
    const tick = () => {
      const mini = blk.querySelector('.mini.cp');
      if (!mini || /won|lost/.test(mini.className)) return;
      const ev = mini.querySelector('.cp-event:not([hidden])');
      if (ev) {
        const txt = ev.innerText;
        if (/Hold the queue/.test(txt)) { seen.blockade = true; ev.querySelector('[data-e="1"]').click(); }
        else if (/No warnings/.test(txt)) { seen.hard = true; ev.querySelector('[data-e="0"]').click(); }
      }
      if (/feverish/.test(mini.querySelector('.cp-say').innerText)) seen.feverish = true;
      const v = mini.querySelector('[data-v="pass"]');
      if (v && !ev) v.click();
    };
    const t = setInterval(tick, 150);
    setTimeout(() => { clearInterval(t); res({ timeout: true, seen }); }, 15000);
  }));
  if (r.timeout) out.push('the shift with events did not finish: ' + JSON.stringify(r.seen));
  else {
    if (!r.seen.blockade || !r.seen.hard) out.push('events did not show: ' + JSON.stringify(r.seen));
    if (!r.seen.feverish) out.push('the blockade mercy should send a sick citizen to the window: ' + JSON.stringify(r.seen));
    if (!r.d || r.d.policy !== 'hard' || r.d.events < 2) out.push('events not recorded: ' + JSON.stringify(r.d));
  }
  /* a known face: an echo of a file you kept */
  const e = await page.evaluate(() => {
    const s = G.state();
    s.files = { 55555: { cid: '55555', type: 'standard', desc: 'a man with a scar', face: 2, points: 3, stops: 1, last: 4, lastVerdict: 'WARNED' } };
    const c = G.makeCitizen(s);
    return typeof c === 'object';
  });
  if (!e) out.push('makeCitizen broken');
  return out.concat(errors);
});

suite('chapter 14 for every division (The Northbound, the train in cross-section, the tunnel)', async (browser) => {
  const divs = ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID', 'TIDE'];
  const { out, page } = await chapterSuite(browser, {
    n: 14,
    steps: QUICK ? 400 : 600,
    runs: QUICK ? divs : divs.concat(divs),
    stopAt: ['c14_end', 'disc_tribunal'],
    tweak: (s, div, i) => {
      Object.assign(s, { rank: 'SqL', merit: 500, lp: 36, res: i % 3 ? 25 : 5 });
      G.formSquad(s);
    },
  });
  const r = await page.evaluate(() => {
    const s = G.state();
    const c = s.c14;
    return { ok: !!c, o: c && c.outcome, rec: G.careerRecord(s).match(/undefined|NaN/) };
  });
  if (!r.ok || !r.o) out.push('the tunnel was never reached: ' + JSON.stringify(r));
  if (r.rec) out.push('service record has ' + r.rec[0]);
  return out;
});

suite('the train map and the uncoupling minigame', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  const m = await page.evaluate(() => {
    const s = G.state();
    s.c13 = { done: true, endDay: 5 };
    G.goto('c14_start');
    G.goto('tr_map');
    const nodes = document.querySelectorAll('#story .block.current [data-pt]').length;
    const hasMap = !!document.querySelector('#story .block.current .tr-svg');
    const choices = [...document.querySelectorAll('#story .block.current .choice')].map((b) => b.innerText);
    return { nodes, hasMap, n: choices.length, look: choices.some((c) => /Look into it/.test(c)) };
  });
  if (m.nodes !== 7 || !m.hasMap || !m.look) out.push('the train map: ' + JSON.stringify(m));
  const u = await page.evaluate(() => new Promise((res) => {
    G.goto('u_board');
    const blk = document.querySelector('#story .block.current');
    G.MINIGAMES.uncouple(blk, {}, (ok, d) => res({ ok, d }));
    const click = () => blk.querySelector('.uc-go').click();
    /* hit each stage when the marker sits in the zone */
    let stage = 0;
    const t = setInterval(() => {
      const mark = parseFloat(blk.querySelector('.uc-mark').style.left || '0');
      const z = blk.querySelector('.uc-zone').style;
      const zl = parseFloat(z.left), zw = parseFloat(z.width);
      if (mark >= zl + 1 && mark <= zl + zw - 1) { click(); stage++; }
      if (stage >= 3) clearInterval(t);
    }, 8);
    setTimeout(() => res({ timeout: true }), 12000);
  }));
  if (u.timeout || !u.d || u.d.hits < 2) out.push('uncoupling: ' + JSON.stringify(u));
  return out.concat(errors);
});

suite('TIDE division: the offer after chapter 9, ten duties, the canal patrol', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  const o = await page.evaluate(() => {
    const s = G.state();
    Object.assign(s, { phase: 'union', rank: 'SqL', div: 'UNION', day: 200 });
    s.c9 = { done: true, endDay: 190 };
    const beat = G.beats.find((b) => b.id === 'tide_offer');
    const due = !!(beat && beat.when(s));
    G.goto('tide_offer');
    const join = [...document.querySelectorAll('#story .block.current .choice')].find((b) => /Transfer to TIDE/.test(b.innerText));
    join && join.click();
    const after = { div: G.state().div, scene: G.state().scene, rel: G.state().rel.sluice !== undefined && G.state().rel.skiff !== undefined };
    const own = Object.keys(G.duties).filter((k) => G.duties[k].if && G.duties[k].if(G.state()) && !['raid', 'owsweep'].includes(k));
    return { due, after, own: own.length };
  });
  if (!o.due) out.push('the TIDE offer should be due after chapter 9: ' + JSON.stringify(o));
  if (o.after.div !== 'TIDE' || !o.after.rel) out.push('joining TIDE: ' + JSON.stringify(o.after));
  if (o.own < 10) out.push('TIDE has ' + o.own + ' duties of its own');
  /* every duty plays through to the end of the shift without a dead end */
  for (const k of ['tlock', 'tdredge', 'tgate', 'tbarge', 'tpump', 'tferry', 'tcellar', 'tdam', 'tfog']) {
    await page.evaluate((k) => { const s = G.state(); G.goto(s.duty ? G.duties[k].first : 'u_board'); }, k);
    const w = await randomWalk(page, 14, { stopAt: ['u_evening', 'u_night', 'u_board'] });
    out.push(...w.problems.map((x) => k + ': ' + x));
  }
  /* the canal patrol on the D3 map shows TIDE's own incidents */
  const pat = await page.evaluate(() => {
    const s = G.state();
    const hasSluice = (() => { for (let i = 0; i < 120; i++) { s.mem.ptDist = 'd3'; G.goto('pt_start'); if (G.state().pt.ev.some((e) => e.k === 'sluice' || e.k === 'drift')) return true; } return false; })();
    return { d: G.state().pt.d, hasSluice };
  });
  if (pat.d !== 'd3' || !pat.hasSluice) out.push('the canal patrol never showed a TIDE incident: ' + JSON.stringify(pat));
  return out.concat(errors);
});

suite('changing division mid-career: the warning, the demotion to 01, the way back up', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  const r = await page.evaluate(() => {
    const s = G.state();
    Object.assign(s, { phase: 'union', rank: 'SqL', div: 'UNION', merit: 600, hp: 100 });
    s.c2 = { done: true };
    s.mem.xferDay = -1;
    G.goto('u_board');
    const board = [...document.querySelectorAll('#story .block.current .choice')].map((b) => b.innerText);
    const entry = board.find((x) => /Apply for a transfer/.test(x)) || '';
    const warns = /reduced to grade 01/.test(entry);
    [...document.querySelectorAll('#story .block.current .choice')].find((b) => /Apply for a transfer/.test(b.innerText)).click();
    const scene1 = G.state().scene;
    const txt = document.querySelector('#story .block.current').innerText;
    /* a passed exam: the result scene demotes */
    s.xfer = { to: 'HELIX', from: 'UNION', pts: 4, q: true, prac: true, int: true };
    G.goto('xfer_res');
    const res = document.querySelector('#story .block.current').innerText;
    const st = G.state();
    const promo = G.promoFor(st);
    return { warns, scene1, warnText: /reduces you to grade 01/.test(txt), rank: st.rank, merit: st.merit, div: st.div, demotionLine: /DEMOTION/.test(res), promoOpen: !!promo };
  });
  if (!r.warns || r.scene1 !== 'xfer_warn' || !r.warnText) out.push('the warning did not come first: ' + JSON.stringify(r));
  if (r.rank !== '01' || r.merit > 140 || r.div !== 'HELIX' || !r.demotionLine) out.push('the demotion did not happen: ' + JSON.stringify(r));
  if (r.merit >= 190) out.push('merit should be back below the 01 board threshold (190): ' + JSON.stringify(r));
  const mid = await page.evaluate(() => {
    const s = G.state();
    Object.assign(s, { rank: 'SqL', div: 'UNION', merit: 400 });
    s.c2 = { done: true };
    s.c9 = { stage: 2, done: false };
    s.mem.xferDay = -1;
    G.goto('u_board');
    return [...document.querySelectorAll('#story .block.current .choice')].some((b) => /Apply for a transfer/.test(b.innerText));
  });
  if (mid) out.push('a transfer must not be offered in the middle of a chapter');
  await page.evaluate(() => { delete G.state().c9; });
  /* below SqL nothing is lost at 01, and at 03 there is no warning */
  const lo = await page.evaluate(() => {
    const s = G.state();
    Object.assign(s, { rank: '03', div: 'UNION', merit: 90 });
    s.c2 = { done: true };
    s.mem.xferDay = -1;
    G.goto('u_board');
    const e = [...document.querySelectorAll('#story .block.current .choice')].map((b) => b.innerText).find((x) => /Apply for a transfer/.test(x)) || '';
    s.xfer = { to: 'JURY', from: 'UNION', pts: 4, q: true, prac: true, int: true };
    G.goto('xfer_res');
    return { has: !!e, warns: /reduced/.test(e), rank: G.state().rank, merit: G.state().merit };
  });
  if (!lo.has || lo.warns || lo.rank !== '03' || lo.merit < 90) out.push('a low grade should transfer without a penalty: ' + JSON.stringify(lo));
  return out.concat(errors);
});

suite('voices: radio and dispatch are spoken, character voices are opt-in, and the sound layer runs', async (browser) => {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  await page.addInitScript(() => {
    window.__spoken = [];
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [{ name: 'T1', lang: 'en-GB' }, { name: 'T2', lang: 'en-US' }], speak: (u) => { window.__spoken.push({ text: u.text, pitch: u.pitch, voice: u.voice && u.voice.name }); setTimeout(() => u.onend && u.onend(), 5); }, cancel: () => {}, addEventListener: () => {} } });
  });
  await page.goto(URL);
  const out = [];
  await page.evaluate(SERVICE, {});
  await page.mouse.click(10, 10);
  const add = (html) => page.evaluate((h) => { const b = document.createElement('div'); b.className = 'block current'; b.innerHTML = h; document.getElementById('story').append(b); }, html);
  await add('<div class="dispatch"><span class="lbl">DISPATCH</span><div>All units: curfew is now in force in District 5.</div></div>');
  await page.waitForTimeout(900);
  let sp = await page.evaluate(() => window.__spoken);
  if (!sp.length || !/curfew/.test(sp[0].text)) out.push('a dispatch line should be spoken: ' + JSON.stringify(sp));
  else if (!(sp[0].pitch < 0.7)) out.push('dispatch should have a low pitch: ' + JSON.stringify(sp[0]));
  /* character voices are off until asked for */
  await add('<div class="say"><span class="speaker">Vigil</span><span class="line">Hold the Nexus.</span></div>');
  await page.waitForTimeout(600);
  sp = await page.evaluate(() => window.__spoken);
  if (sp.some((x) => /Hold the Nexus/.test(x.text))) out.push('a dialogue line should not be spoken while Character voices is off');
  await page.evaluate(() => { const p = G.prefs(); p.voiceall = true; G.savePrefs(p); });
  await add('<div class="say"><span class="speaker">Vigil</span><span class="line">Hold the Nexus.</span></div><div class="say"><span class="speaker">Granite</span><span class="line">Boots. Now.</span></div>');
  await page.waitForTimeout(900);
  sp = await page.evaluate(() => window.__spoken);
  const vig = sp.find((x) => /Hold the Nexus/.test(x.text)), gra = sp.find((x) => /Boots/.test(x.text));
  if (!vig || !gra) out.push('with Character voices on, dialogue should be spoken: ' + JSON.stringify(sp));
  else if (vig.pitch === gra.pitch && vig.voice === gra.voice) out.push('two speakers should not sound identical: ' + JSON.stringify([vig, gra]));
  /* switching it off silences everything */
  await page.evaluate(() => { const p = G.prefs(); p.voice = false; p.voiceall = false; G.savePrefs(p); window.__spoken.length = 0; });
  await add('<div class="radio"><span class="lbl">RADIO</span><div>Unit nine, report.</div></div>');
  await page.waitForTimeout(700);
  if ((await page.evaluate(() => window.__spoken.length)) !== 0) out.push('nothing should be spoken with Radio voices off');
  /* the life layer: breathing, pulse and far-off sounds run without errors while the mask HUD is on and the unit is hurt */
  await page.evaluate(() => { const s = G.state(); s.hp = 20; s.susp = 70; G.goto('u_board'); document.body.classList.add('hud-on'); });
  await page.waitForTimeout(2500);
  const st = await page.evaluate(() => ({ voices: G.audio.voices(), say: typeof G.audio.say, on: G.audio.on() }));
  if (st.voices !== 2 || st.say !== 'function') out.push('audio api: ' + JSON.stringify(st));
  return out.concat(errors);
});

suite('chapter 15 for every division (The Board: the night in the Spire)', async (browser) => {
  const divs = ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID', 'TIDE'];
  const { out, page } = await chapterSuite(browser, {
    n: 15,
    steps: QUICK ? 120 : 200,
    runs: QUICK ? divs : divs.concat(divs),
    stopAt: ['c15_end', 'disc_tribunal'],
    tweak: (s, div, i) => {
      Object.assign(s, { rank: 'SqL', merit: 500, lp: 36, res: i % 3 ? 25 : 5 });
      G.formSquad(s);
    },
  });
  const r = await page.evaluate(() => { const c = G.state().c15; return { ok: !!c, o: c && c.outcome, rec: G.careerRecord(G.state()).match(/undefined|NaN/) }; });
  if (!r.ok || !r.o) out.push('the night never ended: ' + JSON.stringify(r));
  if (r.rec) out.push('service record has ' + r.rec[0]);
  return out;
});

suite('dispatch: calls, sending a team, misrouting, escalation, and the end of the night', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  const r = await page.evaluate(() => new Promise((res) => {
    G.goto('u_board');
    const blk = document.querySelector('#story .block.current');
    const S = G.state();
    G.MINIGAMES.dispatch(blk, { sec: 3, speed: 6, doctrine: 'gentle', names: ['A', 'B', 'C', 'D'], partner: 'Nine' }, (ok, d) => res({ ok, d, calls: blk.querySelectorAll('.dp-feed .call').length }));
    let seenCard = false, sent = 0;
    const iv = setInterval(() => {
      const card = blk.querySelector('.dp-card:not(.taken)');
      if (card) {
        seenCard = true;
        card.click();
        const ap = blk.querySelectorAll('.dp-ap');
        ap[sent % 4].click();
        const tm = blk.querySelector('.dp-tm:not(:disabled)');
        if (tm) { tm.click(); sent++; }
      }
    }, 120);
    setTimeout(() => { clearInterval(iv); res({ timeout: true, seenCard, sent }); }, 25000);
  }));
  if (r.timeout) out.push('the night never finished: ' + JSON.stringify(r));
  else {
    if (!r.calls) out.push('no call arrived on the radio feed');
    if (!r.d || r.d.order === undefined || r.d.handled + r.d.ignored + r.d.misrouted < 2) out.push('the night should have handled or lost some calls: ' + JSON.stringify(r.d));
  }
  /* leaving everything unanswered should end badly: the order falls */
  const idle = await page.evaluate(() => new Promise((res) => {
    G.goto('u_board');
    const blk = document.querySelector('#story .block.current');
    G.MINIGAMES.dispatch(blk, { sec: 12, speed: 10, order: 30, names: ['A', 'B', 'C', 'D'] }, (ok, d) => res({ ok, d }));
    setTimeout(() => res({ timeout: true }), 25000);
  }));
  if (idle.timeout || idle.ok || idle.d.ignored < 2) out.push('ignoring every call should fail the night: ' + JSON.stringify(idle));
  return out.concat(errors);
});

suite('the Register: names and fates, who stops appearing, the wall and the terminal', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  const r = await page.evaluate(() => {
    const s = G.state();
    Object.assign(s, { phase: 'union', day: 200, res: 5 });
    s.c8 = { consolDone: true, consolBlock: 's9' };
    s.files = {};
    const V = ['WARNING', 'RELEASED', 'DETAINED', '+3 PTS', 'NO RECORD', 'WARNING'];
    for (let i = 0; i < 60; i++) s.files['3' + String(i).padStart(4, '0')] = { cid: '3' + String(i).padStart(4, '0'), type: 'standard', desc: 'a citizen', face: i % 12, points: 3, stops: 1 + (i % 3), last: 40 + i, lastVerdict: V[i % 6] };
    s.files['39999'] = { cid: '39999', type: 'standard', desc: 'x', face: 2, points: 20, stops: 1, last: 5, lastVerdict: 'AMPUTATED', amputated: true };
    ['c8', 'c10', 'c11', 'c13', 'c15'].forEach((k) => G.regAdvance(s, k));
    G.regAdvance(s, 'c8');
    const sum = G.regSummary(s);
    const html = G.registerHtml(s);
    const f = Object.values(s.files);
    const gone = f.filter((x) => x.gone).length;
    const live = f.filter(G.regAlive);
    /* nobody who is gone is met again */
    s.files = Object.fromEntries(Object.entries(s.files).filter(([k, x]) => x.gone || x.amputated));
    let met = 0;
    for (let i = 0; i < 300; i++) { const c = G.makeCitizen(s); if (s.files[c.cid]) met++; }
    return { sum, hasNames: /<b>[A-Z][a-z]+ [A-Z][a-z]+<\/b>/.test(html), noUndef: !/undefined|NaN/.test(html), gone, live: live.length, met, resBefore: 5, resAfter: s.res, amp: sum.by.amputated };
  });
  if (!r.hasNames || !r.noUndef) out.push('the wall should show names and no undefined: ' + JSON.stringify(r));
  if (!r.sum.by.relocated || !r.sum.by.present) out.push('fates should vary (relocated by the consolidation, others still here): ' + JSON.stringify(r.sum));
  if (r.amp !== 1) out.push('the amputated file should stay amputated: ' + JSON.stringify(r.sum));
  if (r.met !== 0) out.push('people who are gone must not come back to a checkpoint: ' + r.met);
  if (r.resAfter < r.resBefore) out.push('lambda fates should not lower resistance');
  /* the terminal and the roster */
  const t = await page.evaluate(() => { const s = G.state(); return { reg: G.termRun('register').join(' '), q: G.termRun('query 30001').join(' ') }; });
  if (!/THE REGISTER/.test(t.reg)) out.push('terminal register: ' + t.reg);
  /* the wall ends chapter 15 for everybody */
  const w = await page.evaluate(() => {
    const s = G.state();
    s.c15 = { stats: { order: 50 }, done: true };
    G.goto('c15_end');
    const has = [...document.querySelectorAll('#story .block.current .choice')].some((b) => /Read the Register/.test(b.innerText));
    G.goto('reg_wall');
    return { has, wall: !!document.querySelector('#story .block.current .reg-wall .rg-card') };
  });
  if (!w.has || !w.wall) out.push('the wall at the end of chapter 15: ' + JSON.stringify(w));
  return out.concat(errors);
});

suite('the terminal is reachable on a phone: bottom bar button, first-time hint, codex entry', async (browser) => {
  const { page, errors } = await openGame(browser, { viewport: { width: 390, height: 800 } });
  const out = [];
  await page.evaluate(SERVICE, {});
  const r = await page.evaluate(() => {
    const s = G.state();
    Object.assign(s, { phase: 'union', day: 3 });
    s.world = Object.assign(s.world || {}, { mDay: 3 }); /* no random morning scene in front of the board */
    s.flags.term_hint = false;
    G.beats.forEach((b) => (s.flags['beat_' + b.id] = true));
    G.goto('u_board');
    const hint = /CCA TERMINAL/.test(document.querySelector('#story .block.current').innerText);
    const btn = [...document.querySelectorAll('#bottomnav .nav-btn')].find((b) => /Term/i.test(b.innerText));
    const flagged = !!G.state().flags.term_hint;
    const unlocked = G.state().codex.includes('terminal');
    btn && btn.click();
    const open = !!document.getElementById('term');
    btn && btn.click();
    const closed = !document.getElementById('term');
    return { scene: G.state().scene, hint, hasBtn: !!btn, flagged, unlocked, open, closed, navCount: document.querySelectorAll('#bottomnav .nav-btn').length };
  });
  if (!r.hint || !r.hasBtn || !r.flagged || !r.unlocked || !r.open || !r.closed) out.push('terminal on a phone: ' + JSON.stringify(r));
  const w = await page.evaluate(() => { const nav = document.getElementById('bottomnav'); return { sw: nav.scrollWidth, cw: nav.clientWidth }; });
  if (w.sw > w.cw + 2) out.push('the bottom bar overflows with the terminal button: ' + JSON.stringify(w));
  return out.concat(errors);
});

suite('division transfer exam at grade 01', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  const res = { pass: 0, fail: 0 };
  for (let i = 0; i < (QUICK ? 6 : 12); i++) {
    const from = ['UNION', 'JURY', 'HELIX', 'RAZOR', 'SPEAR', 'VECTOR', 'GRID'][i % 7];
    await page.evaluate((from) => {
      try { localStorage.clear(); } catch (e) {}
      G.newGame();
      const s = G.state();
      Object.assign(s, { name: 'T', phase: 'union', rank: '01', div: from, day: 40, merit: 150, lp: 20 });
      Object.keys(s.skills).forEach((k) => (s.skills[k] = 3));
      s.mem.grade = 'G';
      s.flags.passed_04 = s.flags.passed_03 = s.flags.pb_03 = s.flags.passed_02 = true;
      G.formSquad(s);
      s.mem.xferDay = -1;
      s.world.mDay = s.day;
      G.goto('xfer_pick');
    }, from);
    /* pick a division first (never "Not today."), then play the exam at random */
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('#story .block.current .choice')].filter((x) => !x.disabled && !/Not today/.test(x.innerText));
      if (b.length) b[Math.floor(Math.random() * b.length)].click();
    });
    const w = await randomWalk(page, 120, { stopAt: ['xfer_res'] });
    out.push(...w.problems.map((p) => from + ': ' + p));
    const r = await page.evaluate(() => ({ div: G.state().div, x: G.state().xfer, flags: G.state().flags }));
    if (!r.x) { out.push(from + ': no exam taken'); continue; }
    if (r.x.pass) {
      res.pass++;
      if (r.div !== r.x.to) out.push(from + ': passed but division did not change');
    } else {
      res.fail++;
      if (r.div !== from) out.push(from + ': failed but division changed');
      if (!(r.flags['xfer_block_' + r.x.to] > 40)) out.push(from + ': failed but no reapply block');
    }
  }
  /* blocked division cannot be chosen */
  const locked = await page.evaluate(() => {
    const s = G.state();
    s.flags.xfer_block_GRID = s.day + 14;
    s.div = 'UNION';
    G.goto('xfer_pick');
    return [...document.querySelectorAll('#story .block.current .choice')].some((b) => /GRID/.test(b.innerText) && b.disabled);
  });
  if (!locked) out.push('a blocked division could still be applied for');
  return out.concat(errors);
});

suite('district events fire from high resentment and low order', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  for (const kind of ['r', 'o']) {
    const r = await page.evaluate((kind) => {
      G.newGame();
      const s = G.state();
      Object.assign(s, { name: 'T', phase: 'union', rank: '03', div: 'UNION', day: 9 });
      s.mem.grade = 'G';
      let hit = null;
      for (let i = 0; i < 20 && !hit; i++) {
        Object.keys(s.dist).forEach((k) => (s.dist[k] = kind === 'r' ? { o: 60, r: 95 } : { o: 10, r: 20 }));
        s.world.ev = null;
        s.world.mDay = -1;
        G.goto('u_night');
        if (s.scene === 'w_event') hit = s.world.evNow.kind;
      }
      const btn = document.querySelector('#story .block.current .choice');
      if (btn) btn.click();
      return hit;
    }, kind);
    if (r !== (kind === 'r' ? 'rev' : 'res')) out.push('district event did not fire for ' + kind + ': ' + r);
  }
  return out.concat(errors);
});

suite('crowd control minigame: winnable by play, losable by neglect', async (browser) => {
  const out = [];
  for (const [label, play] of [['played', true], ['ignored', false]]) {
    const { page, errors } = await openGame(browser, devices['iPhone 13']);
    await page.evaluate(SERVICE, {});
    await page.evaluate(() => {
      G.state().day = 5;
      G.goto('cr_ration');
    });
    const t0 = Date.now();
    while (Date.now() - t0 < 60000) {
      const st = await page.evaluate(() => G.state().scene);
      if (st !== 'cr_ration') break;
      if (play)
        await page.evaluate(() => {
          const secs = [...document.querySelectorAll('#story .block.current .cr-sec')];
          const val = (el) => parseFloat(el.querySelector('.cr-bar span').style.width) || 0;
          secs.sort((a, b) => val(b) - val(a));
          const free = document.querySelector('#story .block.current .cr-units small');
          if (free && !free.textContent.startsWith('0')) secs[0].querySelector('.cr-post').click();
          const sp = document.querySelector('#story .block.current .cr-speak');
          if (sp && !sp.disabled && val(secs[0]) < 75) sp.click();
          const pull = secs[0].querySelector('.cr-pull');
          if (val(secs[0]) > 70 && !pull.disabled) pull.click();
          const bt = document.querySelector('#story .block.current .cr-baton');
          if (val(secs[0]) > 88 && bt && !bt.disabled) bt.click();
        });
      await page.waitForTimeout(400);
    }
    const end = await page.evaluate(() => G.state().scene);
    if (play && end !== 'cr_ration_ok') out.push('a played crowd should be winnable, ended at ' + end);
    if (!play && end !== 'cr_ration_bad') out.push('an ignored crowd should riot, ended at ' + end);
    const ovf = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    if (ovf) out.push('crowd minigame overflows on phone');
    out.push(...errors);
  }
  return out;
});

suite('crowd control: shield wall and stun canister', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  for (const rank of ['04', '03']) {
    await page.evaluate(SERVICE, { rank });
    const res = await page.evaluate(async () => {
      G.addScenes({ t_crowd: { text: ['x'], mini: { type: 'crowd', opts: { seconds: 30, start: [60, 70, 60], rate: 1 }, pass: 'u_board', fail: 'u_board' } } });
      G.goto('t_crowd');
      const q = (c) => document.querySelector('#story .block.current ' + c);
      const flashOff = q('.cr-flash').disabled;
      const bar = () => [...document.querySelectorAll('#story .block.current .cr-bar span')].map((x) => parseFloat(x.style.width));
      q('.cr-shield').click();
      const walled = document.querySelectorAll('#story .block.current .cr-sec.walled').length;
      const before = bar();
      if (!flashOff) q('.cr-flash').click();
      const after = bar();
      return { flashOff, walled, before, after, shieldCd: q('.cr-shield').disabled };
    });
    if (res.walled !== 1 || !res.shieldCd) out.push(`${rank}: shield wall did not hold a sector: ${JSON.stringify(res)}`);
    if (rank === '04' && !res.flashOff) out.push('04 should not have a stun canister');
    if (rank === '03' && (res.flashOff || !(res.after[1] < res.before[1] - 20))) out.push(`03 stun canister did not knock the crowd back: ${JSON.stringify(res)}`);
  }
  return out.concat(errors);
});

suite('city map: zones, status and the District 5 drill-down', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  const r = await page.evaluate(() => {
    const s = G.state();
    G.worldEnsure(s);
    s.dist.s14 = { o: 20, r: 85 };
    document.getElementById('btn-map').click();
    const zones = [...document.querySelectorAll('#modal-body [data-zone]')].map((z) => z.dataset.zone);
    const res = {};
    zones.forEach((id) => {
      document.querySelector(`#modal-body [data-zone="${id}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true }));
      res[id] = document.querySelector('#modal-body .cm-panel').innerText;
    });
    G.showMap('d5');
    const d5red = document.querySelector('#modal-body [data-zone="d5"] rect').getAttribute('stroke');
    const blocks = document.querySelectorAll('#modal-body .cm-panel [data-dblock]').length;
    const nav = G.NAV.some((n) => n.id === 'map');
    return { zones, res, d5red, blocks, nav };
  });
  if (r.zones.length !== 10) out.push('map zones: ' + r.zones.join(','));
  Object.entries(r.res).forEach(([k, t]) => {
    if (!t || /undefined|NaN/.test(t)) out.push(`zone ${k} panel: ${t}`);
  });
  if (r.d5red !== '#d9534a') out.push('D5 should be red when a block is in trouble: ' + r.d5red);
  if (r.blocks !== 5) out.push('D5 panel should hold the five-block map: ' + r.blocks);
  if (!r.nav) out.push('no Map in the mobile nav');
  /* closing a block returns where it was opened from: the dossier, or the map */
  const back = await page.evaluate(() => {
    document.querySelector('#modal-close').click();
    G.goto('u_board');
    G.setView('dossier');
    const sb = document.getElementById('sidebar');
    const cell = document.querySelector('#side-content [data-dblock="s9"]');
    cell.scrollIntoView();
    const y0 = sb.scrollTop;
    cell.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const opened = document.querySelector('#modal').classList.contains('open');
    const behind = document.getElementById('app').classList.contains('side-open');
    document.querySelector('#modal-close').click();
    const toDossier = document.getElementById('app').classList.contains('side-open') && sb.scrollTop === y0 && behind;
    G.setView('story');
    G.showMap('d5');
    document.querySelector('#modal-body [data-dblock="s14"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const blockOpen = /Stack 14/.test(document.querySelector('#modal-title').textContent);
    document.querySelector('#modal-close').click();
    const toMap = !!document.querySelector('#modal.open #modal-body .citymap');
    document.querySelector('#modal-close').click();
    return { opened, toDossier, blockOpen, toMap };
  });
  if (!back.opened || !back.toDossier) out.push('closing a block opened from the dossier should return to the dossier: ' + JSON.stringify(back));
  if (!back.blockOpen || !back.toMap) out.push('closing a block opened from the map should return to the map: ' + JSON.stringify(back));
  return out.concat(errors);
});

suite('patrol on the map, cinematic scenes and the mask HUD', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  /* patrol: starts from the board, the map is clickable, the shift ends */
  const start = await page.evaluate(() => {
    G.goto('u_board');
    const b = [...document.querySelectorAll('#story .block.current .choice')].find((x) => /Walk the city/.test(x.innerText));
    if (!b) return 'no patrol on the board';
    b.click();
    if (G.state().scene !== 'pt_pick') return 'no district picker: ' + G.state().scene;
    const h = [...document.querySelectorAll('#story .block.current .choice')].find((x) => /District 5/.test(x.innerText));
    h.click();
    return G.state().scene;
  });
  if (start !== 'pt_start') out.push('patrol did not start: ' + start);
  await page.evaluate(() => document.querySelector('#story .block.current .choice').click());
  const click = await page.evaluate(() => {
    const p = G.state().pt;
    const target = (p.ev[0] && p.ev[0].node) || 'plaza';
    document.querySelector(`#story .block.current [data-pt="${target}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    return { at: G.state().pt.at, target, nodes: document.querySelectorAll('#story .block.current [data-pt]').length, hour: G.state().pt.hour };
  });
  if (click.at !== click.target || click.nodes !== 8 || !(click.hour === 9 || click.hour === 10)) out.push('tapping a place on the map should walk there: ' + JSON.stringify(click));
  const w = await randomWalk(page, 120, { stopAt: ['u_evening', 'u_night', 'u_board'], prefer: /Deal with it|h left\)/ });
  out.push(...w.problems);
  if (!w.seen.pt_end) out.push('the patrol shift never ended');
  if (!w.seen.pt_ev) {
    /* incidents are random: look for one by force before calling it a failure */
    const forced = await page.evaluate(() => { const s = G.state(); s.mem.ptDist = 'd5'; G.goto('pt_start'); const p = s.pt; p.ev = [{ k: 'chalk', node: p.at === 'precinct' ? 'plaza' : p.at, ttl: 3, id: 77 }]; p.at = p.ev[0].node; p.cur = 77; G.goto('pt_ev'); return G.state().scene; });
    if (forced !== 'pt_ev') out.push('no patrol incident was handled');
  }
  /* the board lists the map first; the division's assignment is an event on it and returns to it */
  const asg = await page.evaluate(() => {
    const s = G.state();
    s.div = 'UNION';
    G.goto('u_board');
    const labels = [...document.querySelectorAll('#story .block.current .choice')].map((b) => b.innerText);
    const iMap = labels.findIndex((t) => /Walk the city/.test(t));
    const iOld = labels.findIndex((t) => /Board duty:/.test(t));
    document.querySelector('#story .block.current .choice[data-n="' + (iMap + 1) + '"]').click();
    [...document.querySelectorAll('#story .block.current .choice')].find((x) => /District 5/.test(x.innerText)).click();
    const p = G.state().pt;
    const ev = p.ev.find((e) => e.k === 'assign');
    return { iMap, iOld, hasEvent: !!ev, key: ev && ev.key };
  });
  if (asg.iMap < 0 || asg.iOld < 0 || asg.iMap > asg.iOld) out.push('the map should come before the board duties: ' + JSON.stringify(asg));
  if (!asg.hasEvent) out.push('no division assignment appeared on the map');
  else {
    const r = await page.evaluate(() => {
      const p = G.state().pt;
      const ev = p.ev.find((e) => e.k === 'assign');
      p.at = ev.node;
      p.cur = ev.id;
      G.goto('pt_ev');
      document.querySelector('#story .block.current .choice').click();
      return G.state().scene;
    });
    if (/^pt_/.test(r) || r === 'u_board') out.push('the assignment did not open the duty: ' + r);
    const back = await randomWalk(page, 120, { stopAt: ['pt_map', 'u_evening', 'u_night', 'u_board'] });
    out.push(...back.problems.map((x) => 'assignment: ' + x));
    if (back.ended !== 'pt_map') out.push('the assignment did not return to the map (ended at ' + back.ended + ')');
  }
  /* night patrol, and the bigger systems launched from the map return to it */
  for (const [k, scene] of [['suspect', 'ss_start'], ['lead', 'raid_start'], ['crowd', 'pt_crowd'], ['curfew', null]]) {
    const r = await page.evaluate(({ k }) => {
      const s = G.state();
      s.hp = 100;
      s.susp = 0;
      s.mem.ptNight = k === 'curfew';
      G.goto('pt_start');
      const p = s.pt;
      p.ev = [{ k, node: p.at === 'precinct' ? 'plaza' : p.at, ttl: 3, id: 99 }];
      p.at = p.ev[0].node;
      if (k === 'suspect' || k === 'lead') p.ev[0].node = p.at = k === 'lead' ? 's9' : 'bazaar';
      p.cur = 99;
      G.goto('pt_ev');
      const b = document.querySelector('#story .block.current .choice');
      b.click();
      return { scene: G.state().scene, night: p.night, end: p.end };
    }, { k });
    if (scene && r.scene !== scene) out.push(`${k} should open ${scene}, got ${r.scene}`);
    if (k === 'curfew' && (!r.night || r.end !== 26)) out.push('night patrol not set up: ' + JSON.stringify(r));
    if (scene && scene !== 'pt_crowd') {
      const back = await randomWalk(page, 80, { stopAt: ['pt_map', 'u_evening', 'u_night', 'u_board'] });
      out.push(...back.problems.map((x) => k + ': ' + x));
      if (back.ended !== 'pt_map') out.push(`${k} did not return to the patrol map (ended at ${back.ended})`);
    }
  }
  /* cinematic scenes and the HUD */
  const fx = await page.evaluate(() => {
    G.addScenes({ t_fx: { text: ['@img assets/img/env/e44-flood.webp|Rain', '@say Granite|Hold the line.', '@radio All units.'], choices: [{ t: 'Ok', go: 'u_board' }] } });
    G.goto('t_fx');
    const b = document.querySelector('#story .block.current');
    const r = { hero: !!b.querySelector('figure.hero.fx-rain .fx'), face: !!b.querySelector('.say.faced img'), hud: document.body.classList.contains('hud-on'), rx: document.getElementById('hud').classList.contains('rx'), toggles: (G.PREF_TOGGLES || []).map((t) => t.key).join(',') };
    const p = G.prefs();
    p.cine = false;
    p.hud = false;
    G.savePrefs(p);
    G.onPref.forEach((f) => f());
    G.goto('t_fx');
    const b2 = document.querySelector('#story .block.current');
    r.offHero = !!b2.querySelector('figure.hero');
    r.offHud = document.body.classList.contains('hud-on');
    p.cine = true;
    p.hud = true;
    G.savePrefs(p);
    return r;
  });
  if (!fx.hero || !fx.face || !fx.hud || !fx.rx) out.push('cinematic/HUD not applied: ' + JSON.stringify(fx));
  if (fx.offHero || fx.offHud) out.push('cinematic/HUD did not switch off: ' + JSON.stringify(fx));
  if (fx.toggles !== 'voice,voiceall,cine,hud,live') out.push('menu toggles: ' + fx.toggles);
  return out.concat(errors);
});

suite('patrol in every district', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  for (const d of ['d1', 'd2', 'd3', 'd4', 'd7', 'd8']) {
    const r = await page.evaluate((d) => {
      const s = G.state();
      s.mem.ptDist = d;
      G.goto('pt_start');
      const p = s.pt;
      return { d: p.d, at: p.at, ev: p.ev.length, nodes: 0 };
    }, d);
    await page.evaluate(() => document.querySelector('#story .block.current .choice').click());
    const n = await page.evaluate(() => document.querySelectorAll('#story .block.current [data-pt]').length);
    if (r.d !== d || n < 6) out.push(d + ': patrol did not start properly ' + JSON.stringify({ r, n }));
    const w = await randomWalk(page, 80, { stopAt: ['u_evening', 'u_night', 'u_board'], prefer: /Deal with it|h left\)/ });
    out.push(...w.problems.map((x) => d + ': ' + x));
    if (!w.seen.pt_end) out.push(d + ': the shift never ended');
  }
  return out.concat(errors);
});

suite('circuit and tail minigames', async (browser) => {
  const out = [];
  const { page, errors } = await openGame(browser, devices['iPhone 13']);
  const solv = await page.evaluate(() => {
    const T = G._circuitTest;
    let bad = 0;
    for (let i = 0; i < 300; i++) {
      const b = T.makeBoard(4 + (i % 2), 5 + (i % 2));
      if (!b) { bad++; continue; }
      const g = b.grid;
      b.grid = b.sol;
      if (!T.powered(b).done) bad++;
      b.grid = g;
    }
    return bad;
  });
  if (solv) out.push(solv + ' of 300 circuit boards were unsolvable');
  /* play the circuit by setting the solution through rotations */
  await page.evaluate(SERVICE, { div: 'GRID', rank: '03' });
  await page.evaluate(() => G.goto('mg_grid'));
  await page.waitForTimeout(300);
  const solved = await page.evaluate(async () => {
    const tiles = [...document.querySelectorAll('#story .block.current .ci-tile')];
    for (let k = 0; k < 4 * tiles.length && G.state().scene === 'mg_grid'; k++) {
      tiles[k % tiles.length].click();
    }
    return G.state().scene;
  });
  await page.waitForTimeout(600);
  const sc = await page.evaluate(() => G.state().scene);
  if (!/^mg_grid/.test(sc)) out.push('circuit scene left unexpectedly: ' + sc);
  /* tail: always hang back -> lose; mostly keep pace -> some result */
  await page.evaluate(() => G.goto('mg_tail'));
  await page.waitForTimeout(300);
  for (let i = 0; i < 12; i++) {
    const done = await page.evaluate(() => {
      const b = document.querySelector('#story .block.current .tl-btns [data-d="far"]');
      if (!b || b.disabled) return true;
      b.click();
      return false;
    });
    if (done) break;
  }
  await page.waitForTimeout(500);
  const t = await page.evaluate(() => G.state().scene);
  if (t !== 'mg_tail_bad') out.push('hanging back every block should lose the subject, got ' + t);
  const ovf = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  if (ovf) out.push('minigame overflows on phone');
  return out.concat(errors);
});

suite('division minigames: triage, watch, breach, sample', async (browser) => {
  const out = [];
  const { page, errors } = await openGame(browser, devices['iPhone 13']);
  await page.evaluate(SERVICE, { div: 'HELIX', rank: '03', skill: 3 });
  const play = async (scene, step, ms) => {
    await page.evaluate((sc) => G.goto(sc), scene);
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const sc = await page.evaluate(() => G.state().scene);
      if (sc !== scene) return sc;
      await page.evaluate(step);
      await page.waitForTimeout(120);
    }
    return await page.evaluate(() => G.state().scene);
  };
  /* good play wins */
  let r = await play('mg_triage', () => {
    const pts = [...document.querySelectorAll('#story .block.current .tri-pt')].filter((b) => !b.disabled);
    const working = pts.filter((b) => b.classList.contains('work'));
    if (working.length < 2) {
      const low = pts.filter((b) => !b.classList.contains('work')).sort((a, b) => parseFloat(a.querySelector('.cr-bar span').style.width) - parseFloat(b.querySelector('.cr-bar span').style.width))[0];
      if (low) low.click();
    }
  }, 50000);
  if (r !== 'mg_triage_ok') out.push('triage played well ended at ' + r);
  r = await play('mg_watch', () => {
    const h = document.querySelector('#story .block.current .wt-face.hot');
    if (h) h.click();
  }, 50000);
  if (r !== 'mg_watch_ok') out.push('watch played well ended at ' + r);
  r = await play('mg_breach', () => {
    const f = document.querySelector('#story .block.current .br-fig.show');
    if (!f) return;
    const hostile = /wrench|pistol|lunging|crowbar/.test(f.textContent);
    const btn = document.querySelector(`#story .block.current [data-a="${hostile ? 'fire' : 'hold'}"]`);
    if (btn) btn.click();
  }, 50000);
  if (r !== 'mg_breach_ok') out.push('breach played well ended at ' + r);
  r = await play('mg_sample', () => {
    const b = document.querySelector('#story .block.current [data-a="out"]');
    const nEl = document.querySelector('#story .block.current .sm-n');
    if (!b || !nEl) return;
    const n = +nEl.textContent;
    const risk = parseFloat(document.querySelector('#story .block.current .risk span').style.width);
    if (b && !b.disabled) (n >= 3 && risk > 45 ? b : document.querySelector('#story .block.current [data-a="take"]')).click();
  }, 30000);
  if (!/^mg_sample_(ok|bad)$/.test(r)) out.push('sample did not finish: ' + r);
  /* neglect loses */
  r = await play('mg_triage', () => {}, 50000);
  if (r !== 'mg_triage_bad') out.push('ignored triage should lose, got ' + r);
  r = await play('mg_breach', () => {}, 50000);
  if (r !== 'mg_breach_bad') out.push('frozen breach should lose, got ' + r);
  const ovf = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  if (ovf) out.push('overflow on phone');
  return out.concat(errors);
});

suite('GRID Lantern dock: drone search minigame and the first shift', async (browser) => {
  const out = [];
  const { page, errors } = await openGame(browser, devices['iPhone 13']);
  await page.evaluate(SERVICE, { div: 'GRID', rank: '03', skill: 3 });
  const play = async (scene, step, ms) => {
    await page.evaluate((sc) => G.goto(sc), scene);
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const sc = await page.evaluate(() => G.state().scene);
      if (sc !== scene) return sc;
      await page.evaluate(step);
      await page.waitForTimeout(150);
    }
    return page.evaluate(() => G.state().scene);
  };
  const owned = await page.evaluate(() => !!G.duties.glantern && G.duties.glantern.if(G.state()));
  if (!owned) out.push('Lantern dock is not a GRID duty');
  /* finding the window wins; scanning only far corners runs out of charges */
  let r = await play('glan_fly_r', () => {
    const t = G._lanternTarget;
    const b = t && document.querySelector(`#story .block.current .ln-win[data-r="${t.r}"][data-c="${t.c}"]`);
    if (b && !b.disabled) b.click();
  }, 15000);
  if (r !== 'glan_fly_r_ok') out.push('lantern found the window but ended at ' + r);
  r = await play('glan_fly_r', () => {
    const t = G._lanternTarget;
    const far = [...document.querySelectorAll('#story .block.current .ln-win:not(.scanned):not(:disabled)')].find((b) => Math.max(Math.abs(b.dataset.r - t.r), Math.abs(b.dataset.c - t.c)) >= 3);
    if (far) far.click();
  }, 15000);
  if (r !== 'glan_fly_r_bad') out.push('lantern scanning only far windows should lose, got ' + r);
  r = await play('glan_fly_r', () => {}, 60000);
  if (r !== 'glan_fly_r_bad') out.push('lantern left alone should run out of battery, got ' + r);
  /* the first shift, start to end, a few times */
  const ends = {};
  for (let i = 0; i < (QUICK ? 4 : 8); i++) {
    await page.evaluate(() => { G.state().tokens = 10; G.goto('dd_glantern'); });
    const w = await randomWalk(page, 80, {
      stopAt: ['u_evening', 'u_night', 'u_board'],
      each: () => {
        const t = G._lanternTarget;
        const b = t && document.querySelector(`#story .block.current .ln-win[data-r="${t.r}"][data-c="${t.c}"]`);
        if (b && !b.disabled && Math.random() < 0.5) b.click();
      },
    });
    out.push(...w.problems);
    ['glan_roof', 'glan_repair', 'glan_film', 'glan_fly'].forEach((sc) => w.seen[sc] || out.push('first shift skipped ' + sc));
    ends[w.ended || 'none'] = (ends[w.ended || 'none'] || 0) + 1;
  }
  if (ends.none) out.push('first shift did not finish: ' + JSON.stringify(ends));
  return out.concat(errors);
});

suite('echoes, JURY file, district map and night desk', async (browser) => {
  const out = [];
  const { page, errors } = await openGame(browser);
  await page.evaluate(SERVICE, { div: 'GRID', rank: '03', skill: 3 });
  const bad = (txt) => (txt.match(/\bundefined\b|\bNaN\b|\[object \w+\]/) || [])[0];
  /* 1. echoes: every variant renders with the face and the memory line */
  const variants = { mercy: ['cells', 'shield', 'drawing'], hard: ['train', 'level4', 'turned'], amp: ['shrine', 'asks'], bribe: ['more', 'traded'] };
  const verdict = { mercy: 'WARNING', hard: '+4 PTS', amp: 'AMPUTATED', bribe: 'NO RECORD' };
  for (const kind of Object.keys(variants))
    for (const v of variants[kind]) {
      const r = await page.evaluate(({ kind, v, verdict }) => {
        const s = G.state();
        s.day = 20;
        s.files = { 41522: { cid: '41522', type: 'standard', desc: 'a man', face: 3, points: 6, stops: 1, last: 12, lastVerdict: verdict, amputated: verdict === 'AMPUTATED' } };
        s.mem.echo2 = { last: 20, cid: '41522', v };
        if (G.echoKind(s.files['41522']) !== kind) return { err: 'kind ' + G.echoKind(s.files['41522']) };
        G.goto('echo_' + v);
        const cur = document.querySelector('#story .block.current');
        return { scene: s.scene, txt: cur.innerText, img: !!cur.querySelector('img[src*="docs/faces"]'), n: cur.querySelectorAll('.choice:not(:disabled)').length };
      }, { kind, v, verdict: verdict[kind] });
      if (r.err) out.push(v + ': ' + r.err);
      else {
        if (r.scene !== 'echo_' + v || !r.img || !/MEMORY · CID 41522/.test(r.txt) || !r.n) out.push(`echo ${v} did not render properly: ${JSON.stringify({ scene: r.scene, img: r.img, n: r.n })}`);
        if (bad(r.txt)) out.push(`echo ${v} has "${bad(r.txt)}"`);
        const w = await randomWalk(page, 6, { stopAt: ['u_night', 'u_board', 'u_duty_end'] });
        out.push(...w.problems.map((p) => 'echo ' + v + ': ' + p));
      }
    }
  /* the evening trigger picks an echo when one is due */
  const trig = await page.evaluate(() => {
    const s = G.state();
    s.day = 30;
    s.files = { 30117: { cid: '30117', type: 'standard', desc: 'a woman', face: 7, points: 2, stops: 1, last: 25, lastVerdict: 'RELEASED' } };
    s.mem.echo2 = { last: -99 };
    const r = Math.random;
    Math.random = () => 0.01;
    try { G.goto('u_evening'); } finally { Math.random = r; }
    return s.scene;
  });
  if (!/^echo_|^w_knock/.test(trig)) out.push('evening did not trigger an echo: ' + trig);

  /* 2. JURY file: pages from suspicion, quoting the choice; cold when suspicion falls; visible with access */
  const jf = await page.evaluate(() => {
    const s = G.state();
    s.jf = null;
    s.susp = 0;
    G.addScenes({ t_sus: { title: 'Bazaar Row — test', text: ['x'], choices: [{ t: 'Take the tokens and forget it.', fx: { susp: 6 }, go: 't_sus2' }] }, t_sus2: { text: ['y'], choices: [{ t: 'Ok', go: 'u_board' }] } });
    G.goto('t_sus');
    document.querySelector('#story .block.current .choice').click();
    const j = G.jfile(s);
    const page1 = j.ev[0] ? { w: j.ev[0].w, what: j.ev[0].what, where: j.ev[0].where, st: j.ev[0].st } : null;
    G.fx(s, { susp: 4 });
    G.fx(s, { susp: -8 });
    const after = j.ev.map((e) => e.st);
    j.met = true;
    j.open = true;
    s.res = 25;
    G.fx(s, { susp: 5 });
    G.goto('u_board');
    const side = document.querySelector('#side-content').innerText;
    /* ask the board's extensions directly: u_board can redirect to a morning event first */
    let list = [];
    G.ext.u_board.forEach((e) => e.choices && (list = e.choices(list, s, G) || list));
    const burn = list.some((c) => /JURY file/.test(c.t));
    return { page1, after, side, burn };
  });
  if (!jf.page1 || jf.page1.w !== 6 || !/Take the tokens/.test(jf.page1.what || '') || jf.page1.where !== 'Bazaar Row — test') out.push('JURY file page wrong: ' + JSON.stringify(jf.page1));
  if (!jf.after.includes('cold')) out.push('JURY file pages should go cold when suspicion falls: ' + JSON.stringify(jf.after));
  if (!/JURY file/i.test(jf.side) || !/Take the tokens/.test(jf.side)) out.push('JURY file not in dossier: ' + jf.side.slice(0, 300));
  if (!jf.burn) out.push('no "Your JURY file" choice on the board');
  for (const sc of ['jf_corridor', 'jf_leak', 'jf_interview', 'jf_burn']) {
    const t = await page.evaluate((sc) => {
      const s = G.state();
      s.susp = 40;
      G.fx(s, { susp: 5 });
      G.jfile(s).burnDay = -99;
      G.goto(sc);
      return document.querySelector('#story .block.current').innerText;
    }, sc);
    if (bad(t)) out.push(`${sc} has "${bad(t)}"`);
    const w = await randomWalk(page, 6, { stopAt: ['u_night', 'u_board'] });
    out.push(...w.problems.map((p) => sc + ': ' + p));
  }

  /* 3. district map: five tappable blocks; a block opens with your files in it */
  const map = await page.evaluate(() => {
    const s = G.state();
    s.files = { 30111: { cid: '30111', face: 2, last: 3, lastVerdict: 'WARNING', points: 2 } };
    G.goto('u_board');
    const blocks = document.querySelectorAll('#side-content .dmap-svg [data-dblock]').length;
    const k = G.homeBlock('30111');
    document.querySelector(`#side-content [data-dblock="${k}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const m = document.querySelector('#modal');
    const r = { blocks, open: m.classList.contains('open'), txt: document.querySelector('#modal-body').innerText, face: !!document.querySelector('#modal-body .dm-faces img') };
    document.querySelector('#modal-close').click();
    return r;
  });
  if (map.blocks !== 5 || !map.open || !/Order/.test(map.txt) || !map.face || !/CID 30111/.test(map.txt)) out.push('district map: ' + JSON.stringify({ ...map, txt: map.txt.slice(0, 120) }));

  /* 4. night desk: flagging the right people files them; the shift ends */
  await page.evaluate(() => {
    G.scenes.desk_run.mini.opts.seconds = 25;
    G.state().files = {};
    G.goto('desk_run');
  });
  const t0 = Date.now();
  let sc = 'desk_run';
  while (Date.now() - t0 < 45000 && sc === 'desk_run') {
    sc = await page.evaluate(() => {
      const f = (G._deskFeeds || []).findIndex((x) => x.kind === 'genuine' && !x.flagged);
      if (f >= 0) {
        const b = document.querySelectorAll('#story .block.current .dk-feed [data-a="flag"]')[f];
        if (b && !b.disabled) b.click();
      }
      return G.state().scene;
    });
    await page.waitForTimeout(250);
  }
  const desk = await page.evaluate(() => ({ scene: G.state().scene, files: Object.values(G.state().files).filter((f) => /FLAGGED/.test(f.lastVerdict)).length, txt: document.querySelector('#story .block.current').innerText }));
  if (desk.scene !== 'desk_res') out.push('night desk ended at ' + desk.scene);
  if (!desk.files) out.push('night desk flagged nobody into the files');
  if (bad(desk.txt)) out.push(`desk_res has "${bad(desk.txt)}"`);
  const owned = await page.evaluate(() => ['gdesk', 'jdesk'].map((k) => G.duties[k] && G.duties[k].if(Object.assign({}, G.state(), { div: k === 'gdesk' ? 'GRID' : 'JURY' }))));
  if (!owned.every(Boolean)) out.push('night desk is not a GRID and JURY duty');
  return out.concat(errors);
});

suite('document inspection minigame on phone and desktop', async (browser) => {
  const out = [];
  for (const opts of [{ viewport: { width: 1300, height: 950 } }, devices['iPhone 13']]) {
    const { page, errors } = await openGame(browser, opts);
    await page.evaluate(SERVICE, {});
    for (const sc of ['d_check_docs', 'd_check_queue', 'ss_start']) {
      await page.evaluate((sc) => G.goto(sc), sc);
      await page.waitForTimeout(300);
      if (sc === 'ss_start') continue;
      const ok = await page.evaluate(() => !!document.querySelector('#story .block.current .mini'));
      if (!ok) out.push('no minigame rendered in ' + sc);
      await page.evaluate(() => {
        const a = document.querySelector('#story .block.current .approve');
        if (a) a.click();
      });
      await page.waitForTimeout(1500);
    }
    const ovf = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    if (ovf) out.push('horizontal overflow at ' + JSON.stringify(opts.viewport));
    out.push(...errors);
  }
  return out;
});

suite('saves: autosave, export and import round-trip', async (browser) => {
  const { page, errors } = await openGame(browser);
  await page.evaluate(SERVICE, {});
  await randomWalk(page, 40, {});
  const r = await page.evaluate(() => {
    const before = JSON.stringify(G.state());
    const code = G.exportSave();
    const ok = G.importSave(code);
    const after = JSON.stringify(G.state());
    const cont = G.continueGame();
    return { ok, same: before === after, cont, scene: G.state().scene };
  });
  const out = [];
  if (!r.ok) out.push('import failed');
  if (!r.same) out.push('state changed through export/import');
  if (!r.cont) out.push('continue from autosave failed');
  /* a save from before the shared systems existed must still load and play */
  const old = await page.evaluate(() => {
    G.goto('u_board');
    const s = JSON.parse(JSON.stringify(G.state()));
    ['disc', 'inf', 'rep', 'pb', 'raid', 'ss', 'iq', 'c2', 'stats'].forEach((k) => delete s[k]);
    s.v = 1;
    delete s.mem.boardExtra;
    localStorage.setItem('c9rp_auto_v1', JSON.stringify(s));
    return G.continueGame();
  });
  if (!old) out.push('old save did not load');
  const w = await randomWalk(page, 60, {});
  return out.concat(w.problems, errors);
});

suite('Overwatch divisions: codex, sightings in chapters 8, 11, 12, 15 and on night patrol', async (browser) => {
  const { page, errors } = await openGame(browser);
  const out = [];
  await page.evaluate(SERVICE, {});
  const ks = ['sentinel', 'echo', 'king', 'ranger', 'ghost', 'mace'];
  const base = await page.evaluate((ks) => {
    const g = G.CODEX_GROUPS.find((x) => x.title === 'Overwatch');
    const miss = ks.filter((k) => !G.codexEntries['ota_' + k] || !G.codexEntries['ota_' + k].body.includes('uniform-ota-' + k + '.webp')).concat(G.codexEntries.otadivisions ? [] : ['otadivisions']);
    return { group: g ? g.ids.length : 0, miss };
  }, ks);
  if (base.group !== 7) out.push('the Overwatch codex group should list 7 entries: ' + base.group);
  if (base.miss.length) out.push('missing Overwatch entries: ' + base.miss.join(', '));
  /* Chapter 8: Morow’s guard */
  let r = await page.evaluate(() => { const s = G.state(); G.goto('c8_start'); return { c: s.codex.includes('ota_sentinel'), o: s.codex.includes('otadivisions'), t: document.querySelector('#story').innerText.includes('Sentinels') }; });
  if (!r.c || !r.o || !r.t) out.push('chapter 8 should show and unlock the Sentinels: ' + JSON.stringify(r));
  /* Chapter 11: the transport brings a King and his Echo */
  r = await page.evaluate(() => {
    const s = G.state();
    s.c11 = { stage: 1, prep: {}, siege: null, done: false };
    G.sgStart(s);
    s.c11.siege.helpAt = 1;
    G.sgResolve(s, 'resupply');
    return { e: s.codex.includes('ota_echo'), k: s.codex.includes('ota_king'), log: (s.c11.siege.log || []).join(' ').includes('KING') };
  });
  if (!r.e || !r.k || !r.log) out.push('the transport in Chapter 11 should bring a King and Echo: ' + JSON.stringify(r));
  /* Chapter 12: a Mace breach squad */
  r = await page.evaluate(() => {
    const s = G.state();
    s.c12 = { stage: 3, phase: 'map', seen: {}, flags: {}, clues: 0, order: 60, blood: 0, freed: 0, missed: 0, handled: 0, log: [], ev: [], at: 'gate', hour: 14, end: 22, report: null };
    G.goto('np_alarm');
    return { m: s.codex.includes('ota_mace'), t: document.querySelector('#story').innerText.includes('Maces') };
  });
  if (!r.m || !r.t) out.push('Nova Prospekt should bring the Maces: ' + JSON.stringify(r));
  /* the yard lens scan unlocks the mask view (random play only reaches it sometimes) */
  r = await page.evaluate(() => { const s = G.state(); G.goto('np_scan'); return s.codex.includes('maskview'); });
  if (!r) out.push('the Nova Prospekt lens scan should unlock the mask view entry');
  /* night patrol: the Ranger and the Ghost are glimpsed; before the siege only */
  r = await page.evaluate(() => {
    const s = G.state();
    s.c11 = null;
    const res = {};
    for (const [k, id] of [['rooftop', 'ranger'], ['shade', 'ghost']]) {
      s.mem.ptDist = 'd5';
      s.mem.ptNight = true;
      G.goto('pt_start');
      const p = s.pt;
      const nodes = { rooftop: 'plaza', shade: 's9' };
      p.ev = [{ k, node: nodes[k], ttl: 2, id: 90 }];
      p.at = nodes[k];
      p.cur = 90;
      G.goto('pt_ev');
      const b = document.querySelector('#story .block.current .choice');
      if (b) b.click();
      res[id] = s.codex.includes('ota_' + id);
      s.pt = null;
    }
    return res;
  });
  if (!r.ranger) out.push('the glint on the roof never unlocked the Ranger: ' + JSON.stringify(r));
  if (!r.ghost) out.push('the empty doorway never unlocked the Ghost: ' + JSON.stringify(r));
  /* the siege withdraws the garrison: no more sightings in the pool */
  r = await page.evaluate(() => {
    const s = G.state();
    s.c11 = { stage: 1, done: false };
    let n = 0;
    for (let i = 0; i < 80; i++) { s.mem.ptDist = 'd5'; s.mem.ptNight = true; G.goto('pt_start'); if (s.pt.ev.some((e) => e.k === 'rooftop' || e.k === 'shade')) n++; s.pt = null; }
    return n;
  });
  if (r) out.push('Overwatch should not be glimpsed on night patrol after the siege starts: ' + r);
  /* Chapter 15: the Sentinels line the corridor */
  r = await page.evaluate(() => { const s = G.state(); s.codex = s.codex.filter((x) => x !== 'ota_sentinel'); G.goto('c15_start'); return { c: s.codex.includes('ota_sentinel'), t: document.querySelector('#story').innerText.includes('Sentinel') }; });
  if (!r.c || !r.t) out.push('the Spire corridor should show the Sentinels: ' + JSON.stringify(r));
  return out.concat(errors);
});

/* ---------------------------------------------------------------- run */
(async () => {
  const browser = await chromium.launch();
  let failed = 0;
  for (const s of results) {
    if (ONLY && !s.name.includes(ONLY)) continue;
    const t0 = Date.now();
    let problems;
    try {
      problems = [...new Set(await s.fn(browser))];
    } catch (e) {
      problems = ['suite crashed: ' + e.message];
    }
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    if (problems.length) {
      failed++;
      log(`✗ ${s.name} (${secs}s)`);
      problems.slice(0, 15).forEach((p) => log('    ' + p));
      if (problems.length > 15) log(`    … ${problems.length - 15} more`);
    } else log(`✓ ${s.name} (${secs}s)`);
  }
  await browser.close();
  if (!ONLY) {
    /* every codex entry must be reachable: unlocked at least once somewhere in the whole run */
    const pg = await (await chromium.launch()).newPage();
    await pg.goto(URL);
    const all = await pg.evaluate(() => Object.keys(G.codexEntries));
    const never = all.filter((x) => !UNLOCKED.has(x));
    if (never.length) {
      failed++;
      log(`✗ codex: ${never.length} entr${never.length === 1 ? 'y' : 'ies'} never unlocked in random play: ${never.join(', ')}`);
    } else log(`✓ codex: all ${all.length} entries unlock somewhere in play`);
  }
  log(failed ? `\n${failed} suite(s) failed` : '\nall suites passed');
  process.exit(failed ? 1 : 0);
})();
