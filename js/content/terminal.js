/* CCA TERMINAL — the Union's own console. A real command line: type, or tap a command. A wall of
   screens round it shows your unit, the signal, your files and the log, and the main screen answers.
   Open it from the top bar once you wear the mask. Commands (help lists them):
     whoami, units, files, query <cid>, roster, orders, city, jury, np, log, clear, exit
   and a few the Union would rather you did not try. G.TERMINAL_IMG, when an image of a blank console
   exists (assets/img/terminal.webp), is laid behind the screens.
   HACK (minigame, G.MINIGAMES.hack): a memory dump of candidate words; pick the password, and each wrong
   try tells you how many letters it shares, in place. Scene usage: mini: { type: 'hack', opts: { title,
   words, answer, tries, hint }, pass, fail }. */
(function () {
  G.TERMINAL_IMG = G.TERMINAL_IMG || 'assets/img/terminal.webp';
  G.TERMINAL_CLOSE = G.TERMINAL_CLOSE || 'assets/img/terminal-close.webp';
  const esc = (x) => String(x).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const word = (v) => (v >= 45 ? 'TRUSTS' : v >= 15 ? 'FRIENDLY' : v > -15 ? 'NEUTRAL' : v > -45 ? 'WARY' : 'HOSTILE');
  const files = (s) => Object.values(s.files || {});
  const bar = (v, n = 20) => '█'.repeat(Math.round((Math.max(0, Math.min(100, v)) / 100) * n)).padEnd(n, '░');

  const CMD = {
    help: () => ['COMMANDS', '  whoami   designation', '  units    your squad', '  files    case files', '  query N  look up a CID', '  roster   people on record', '  orders   board offers', '  city     city status', '  jury     JURY file', '  np       Nova Prospekt', '  log      session log', '  clear · exit'],
    whoami: (s) => [`${G.desig(s)}`, `GRADE   ${G.RANK_NAMES[s.rank]}`, `DIV     ${s.div || 'UNION'}`, `DAY     ${s.day}`, `HEALTH  ${bar(s.hp)} ${s.hp}`, `MERIT   ${s.merit}`, `LOYALTY ${s.lp > 0 ? '+' : ''}${s.lp}`],
    units: (s) => {
      const m = s.squad && s.squad.formed && G.squadActive ? G.squadActive(s) : [];
      return m.length ? ['SQUAD', ...m.map((u) => `  ${u.name}${u.hurt ? ' (wounded)' : ''}`)] : ['NO SQUAD FORMED.'];
    },
    files: (s) => {
      const f = files(s).slice(-8).reverse();
      return f.length ? ['CASE FILES (newest first)', ...f.map((x) => `  CID ${x.cid}  ${x.amputated ? 'AMPUTATED' : x.lastVerdict || 'stopped'}`)] : ['NO CASE FILES.'];
    },
    query: (s, a) => {
      const cid = (a[0] || '').replace(/\D/g, '');
      if (!cid) return ['USAGE: query <cid>'];
      if (cid === '81185') return ['CID 81185 (HC-SeC-81185)', 'STATUS   HIGH COMMAND', 'HOME     the Sector', 'ACCESS   DENIED — THIS QUERY IS LOGGED.'];
      if (G.cp && G.cp.cur && String(G.cp.cur.cid) === cid) return G.cp.lookup();
      const f = files(s).find((x) => String(x.cid) === cid);
      if (f && G.regEnsure) G.regEnsure(s);
      if (f && f.life) return [`CID ${f.cid} · ${f.life.name}`, `WORK   ${f.life.job}`, `STATUS ${(G.REG_FATE[f.life.fate] || { label: f.life.fate }).label.toUpperCase()}`, `LAST   day ${f.last} — ${f.lastVerdict || 'stopped'}`];
      return f ? [`CID ${f.cid}`, `DESC   ${f.desc || '—'}`, `LAST   day ${f.last} — ${f.lastVerdict || 'stopped'}`, f.amputated ? 'STATUS AMPUTATED' : 'STATUS ACTIVE'] : [`CID ${cid}: NO RECORD HELD BY THIS UNIT.`];
    },
    roster: (s) => {
      const l = Object.keys(s.rel || {}).filter((k) => G.PEOPLE && G.PEOPLE[k]).sort((a, b) => Math.abs(s.rel[b]) - Math.abs(s.rel[a])).slice(0, 8);
      return l.length ? ['ON RECORD', ...l.map((k) => `  ${G.PEOPLE[k].name.padEnd(22)} ${word(s.rel[k])}`)] : ['NOBODY ON RECORD.'];
    },
    orders: (s) => ((s.duty && s.duty.offers) || []).filter((k) => G.duties && G.duties[k]).map((k) => `  ${G.duties[k].name}`).concat(['', 'Open the duty board for details.']),
    city: (s) => [`DAY ${s.day} · ${s.time || ''}`, `WATCH LEVEL  ${bar(s.susp || 0)} ${s.susp || 0}`, s.c11 && s.c11.done ? 'NEXUS: ' + (s.c11.outcome || '—').toUpperCase() : 'NEXUS: HELD', s.c12 && s.c12.done ? 'NOVA PROSPEKT: ' + (s.c12.out || '—').toUpperCase() : null].filter(Boolean),
    jury: (s) => (s.jf && s.jf.ev ? [`JURY FILE: ${s.jf.ev.length} page${s.jf.ev.length === 1 ? '' : 's'}.`, 'Contents are not displayed on this terminal.'] : ['JURY FILE: THIN.']),
    np: (s) => (s.c12 && s.c12.out ? ['NOVA PROSPEKT — INCIDENT REPORT', `  HANDLED   ${s.c12.handled}`, `  MISSED    ${s.c12.missed}`, `  ORDER     ${s.c12.order}%`, `  RELEASED  ${s.c12.freed}`, `  OUTCOME   ${s.c12.out.toUpperCase()}`] : ['NO INCIDENT REPORT HELD.']),
    register: (s) => { if (!G.regSummary) return ['NO REGISTER ON THIS TERMINAL.']; const r = G.regSummary(s); const l = ['THE REGISTER · ' + r.total + ' FILED']; Object.keys(r.by).forEach((k) => l.push(`  ${(G.REG_FATE[k] || { label: k }).label.toUpperCase().padEnd(22)} ${r.by[k]}`)); l.push('', 'Roster → Open the Register shows the faces.'); return l; },
    lambda: (s) => (G.fx(s, { susp: 1 }), ['COMMAND NOT RECOGNISED.', 'THIS TERMINAL IS LOGGED.']),
    freeman: () => ['DESIGNATION: ANTICITIZEN ONE.', 'NO OTHER NAME IS ON FILE.'],
  };
  const hist = [];
  let el = null;
  const run = (s, line) => {
    const [c, ...a] = line.trim().split(/\s+/);
    const k = (c || '').toLowerCase();
    if (!k) return [];
    hist.push(k);
    if (k === 'clear') return null;
    if (k === 'exit' || k === 'quit') return 'exit';
    return CMD[k] ? CMD[k](s, a) : [`${esc(c)}: COMMAND NOT RECOGNISED.`];
  };
  G.termRun = (line) => run(G.state(), line);

  const panels = (s) => {
    const m = s.squad && s.squad.formed && G.squadActive ? G.squadActive(s).length : 0;
    return {
      unit: `<b>UNIT</b>${esc(G.desig(s))}<br>${esc(G.RANK_NAMES[s.rank])}<br>HP ${bar(s.hp, 12)}`,
      city: `<b>CITY</b>DAY ${s.day}<br>WATCH ${bar(s.susp || 0, 12)}<br>SQUAD ${m}`,
      files: `<b>FILES</b>${files(s).length} held<br>${files(s).filter((f) => f.amputated).length} amputated`,
      sig: `<b>SIGNAL</b><span class="tm-wave">${'<i></i>'.repeat(14)}</span>`,
      time: `<b>CLOCK</b>${esc(s.time || '')}<br>${s.chapter ? 'CH ' + s.chapter : ''}`,
      log: `<b>LOG</b>${hist.slice(-3).map(esc).join('<br>') || '—'}`,
    };
  };
  const open = () => {
    if (el) return;
    const S = G.state();
    el = document.createElement('div');
    el.id = 'term';
    const keys = `<div class="tm-keys">${['help', 'whoami', 'files', 'roster', 'city', 'exit'].map((c) => `<button type="button" data-c="${c}">${c}</button>`).join('')}</div>`;
    const wide = window.innerWidth >= 1300 && G.TERMINAL_IMG;
    const closeUp = !wide && G.TERMINAL_CLOSE;
    const form = '<form class="tm-in"><span>CCA&gt;</span><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Terminal command"></form>';
    const out = '<div class="tm-out" role="log" aria-live="polite"></div>';
    const pn = (k) => `<div class="tm-p" data-p="${k}"></div>`;
    if (wide) {
      el.classList.add('pic');
      el.innerHTML = `<div class="tm-fig"><div class="tm-stage" style="background-image:url('${G.TERMINAL_IMG}')">
        <div class="tm-sc tm-main">${out}</div>
        <div class="tm-sc tm-ul">${pn('unit')}</div><div class="tm-sc tm-ur">${pn('city')}</div>
        <div class="tm-sc tm-l1">${pn('files')}</div><div class="tm-sc tm-l2">${pn('time')}</div>
        <div class="tm-sc tm-r1">${pn('sig')}</div><div class="tm-sc tm-r2">${pn('log')}</div>
        <div class="tm-sc tm-strip">${form}</div></div>${keys}<div class="tm-desk"><span>CCA · CITY 09 · OPERATOR CONSOLE</span><button type="button" class="tm-x">Close</button></div></div>`;
    } else if (closeUp) {
      el.classList.add('pic');
      el.innerHTML = `<div class="tm-fig close"><div class="tm-crop"><div class="tm-stage" style="background-image:url('${G.TERMINAL_CLOSE}')">
        <div class="tm-sc tm-cmain">${out}</div><div class="tm-sc tm-cstrip">${form}</div></div></div>${keys}<div class="tm-desk"><span>CCA · OPERATOR CONSOLE</span><button type="button" class="tm-x">Close</button></div></div>`;
    } else {
      el.innerHTML = `<div class="tm-frame">
      <div class="tm-wall">
        <div class="tm-side l">${pn('unit')}${pn('files')}${pn('time')}</div>
        <div class="tm-main">${out}${form}${keys}</div>
        <div class="tm-side r">${pn('city')}${pn('sig')}${pn('log')}</div>
      </div>
      <div class="tm-desk"><span>CCA · CITY 09 · OPERATOR CONSOLE</span><button type="button" class="tm-x">Close</button></div></div>`;
    }
    document.body.append(el);
    const outEl = el.querySelector('.tm-out');
    const inp = el.querySelector('input');
    const refresh = () => {
      const p = panels(G.state());
      el.querySelectorAll('[data-p]').forEach((n) => (n.innerHTML = p[n.dataset.p]));
    };
    const print = (lines) => {
      lines.forEach((l) => outEl.insertAdjacentHTML('beforeend', `<div>${esc(l) || '&nbsp;'}</div>`));
      outEl.scrollTop = outEl.scrollHeight;
    };
    const exec = (line) => {
      print([`CCA> ${line}`]);
      const r = run(G.state(), line);
      if (r === 'exit') return close();
      if (r === null) outEl.innerHTML = '';
      else print(r);
      refresh();
    };
    el.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const v = inp.value;
      inp.value = '';
      exec(v);
    };
    el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => exec(b.dataset.c)));
    el.querySelector('.tm-x').onclick = close;
    el.addEventListener('keydown', (e) => e.key === 'Escape' && close());
    print(['CITY 09 — CIVIL PROTECTION — OPERATOR CONSOLE', `LOGGED IN: ${G.desig(S)}`, 'TYPE help FOR COMMANDS.', '']);
    refresh();
    el._t = setInterval(() => (document.body.contains(el) ? refresh() : clearInterval(el._t)), 2000);
    setTimeout(() => inp.focus(), 50);
  };
  function close() {
    if (!el) return;
    clearInterval(el._t);
    el.remove();
    el = null;
  }
  G.openTerminal = open;
  /* phones have no top-bar buttons: the bottom bar gets the terminal too */
  G.ICONS.term = '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 10l3 2-3 2M12 15h5"/></svg>';
  G.NAV.splice(3, 0, { id: 'term', label: 'Term', icon: G.ICONS.term, act: () => (el ? close() : open()), if: (s) => s.phase === 'union' });
  /* the first time the board is shown, say that it exists */
  G.extend('u_board', {
    text: (lines, s) => {
      if (!s.flags.term_hint && s.day >= 1) lines.push('@sys CCA TERMINAL: your console is always open. On a phone, tap TERM in the bottom bar; on a computer, Terminal in the top bar. Type help for commands. query <cid> looks a citizen up.');
      return lines;
    },
  });
  G.afterRender.push((sc, id, block) => {
    const s = G.state();
    if (id === 'u_board' && s && s.phase === 'union' && !s.flags.term_hint && /CCA TERMINAL/.test(block.textContent)) {
      s.flags.term_hint = true;
      G.unlock(s, 'terminal');
    }
  });
  G.addCodex({
    terminal: {
      title: 'The CCA terminal',
      body: '<img src="assets/img/terminal.webp" alt="The CCA operator console" loading="lazy"><p>Every unit has a console. It is always open: <b>Term</b> in the bottom bar on a phone, <b>Terminal</b> in the top bar on a computer. Type commands or tap the buttons under the screen.</p><p><b>help</b> lists them. <b>whoami</b> shows your designation. <b>files</b> lists the citizens you have filed. <b>query &lt;cid&gt;</b> looks a citizen up (at a checkpoint it answers for the person at your window). <b>roster</b>, <b>orders</b>, <b>city</b>, <b>jury</b> and <b>register</b> show the rest. Everything typed here is logged.</p>',
    },
  });
  G.CODEX_GROUPS.find((g) => g.title === 'Procedure').ids.push('terminal');
  G.closeTerminal = close;

  const addButton = () => {
    const bar = document.querySelector('.tb-right');
    if (!bar || document.getElementById('btn-term')) return;
    const b = document.createElement('button');
    b.id = 'btn-term';
    b.title = 'CCA terminal';
    b.textContent = 'Terminal';
    b.onclick = () => (el ? close() : open());
    bar.insertBefore(b, document.getElementById('btn-roster'));
  };
  (G.afterRender = G.afterRender || []).push(() => {
    addButton();
    const s = G.state && G.state();
    const b = document.getElementById('btn-term');
    if (b) b.style.display = s && s.phase === 'union' ? '' : 'none';
  });

  /* ================================================================ HACK */
  G.MINIGAMES = G.MINIGAMES || {};
  const JUNK = '!@#$%^&*()-_=+[]{};:<>?/\\|~'.split('');
  const like = (a, b) => a.split('').filter((ch, i) => b[i] === ch).length;
  G.MINIGAMES.hack = (block, opts, done) => {
    const S = G.state();
    const words = opts.words.slice();
    const answer = opts.answer;
    let tries = opts.tries || 4;
    let over = false;
    const root = document.createElement('div');
    root.className = 'mini hack';
    root.innerHTML = `<div class="cr-head"><span class="cr-title">${opts.title || 'Archive terminal'}</span><span class="cr-clock"></span></div>
      <div class="hk-body"><div class="hk-dump"></div><div class="hk-log"></div></div>
      <div class="cr-help">${opts.hint ? esc(opts.hint) + ' ' : ''}Pick the password from the dump. A wrong word shows how many letters are in the right place. The terminal locks after ${tries} tries.</div>`;
    block.append(root);
    const dump = root.querySelector('.hk-dump');
    const lg = root.querySelector('.hk-log');
    const clock = root.querySelector('.cr-clock');
    const rj = () => Array.from({ length: 6 + Math.floor(Math.random() * 6) }, () => JUNK[Math.floor(Math.random() * JUNK.length)]).join('');
    const hex = () => '0x' + Math.floor(Math.random() * 65535).toString(16).toUpperCase().padStart(4, '0');
    words.sort(() => Math.random() - 0.5);
    dump.innerHTML = words.map((w, i) => `<div><span class="hx">${hex()}</span> ${esc(rj())}<button type="button" data-i="${i}">${w}</button>${esc(rj())}</div>`).join('');
    const upd = () => (clock.textContent = '▮'.repeat(tries) + '▯'.repeat(Math.max(0, (opts.tries || 4) - tries)));
    upd();
    const end = (ok) => {
      over = true;
      dump.querySelectorAll('button').forEach((b) => (b.disabled = true));
      root.classList.add(ok ? 'won' : 'lost');
      lg.insertAdjacentHTML('beforeend', `<div class="${ok ? 'ok' : 'bad'}">${ok ? 'ACCESS GRANTED.' : 'TERMINAL LOCKED. THE ATTEMPT IS LOGGED.'}</div>`);
      done(ok, { tries });
    };
    dump.onclick = (e) => {
      const b = e.target.closest('button[data-i]');
      if (!b || over || G.state() !== S) return;
      const w = words[+b.dataset.i];
      b.disabled = true;
      if (w === answer) {
        lg.insertAdjacentHTML('beforeend', `<div>&gt; ${w}</div>`);
        return end(true);
      }
      tries--;
      lg.insertAdjacentHTML('beforeend', `<div>&gt; ${w}<br>ENTRY DENIED. LIKENESS ${like(w, answer)}/${answer.length}.</div>`);
      upd();
      if (tries <= 0) end(false);
    };
  };
})();
