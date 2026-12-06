/* THE REGISTER — the people in your case files, as people. Every citizen you have stopped (s.files) gets
   a name, a job, a block and someone who depends on them, the first time anything asks (G.regEnsure).
   They have fates that move with the story (G.regAdvance at the end of Chapters 8, 10, 11, 13, 15):
     present · cells · relocated · lambda · dead · amputated
   What you did to them shapes the odds: people you let go are the ones who walk out to the Lambda;
   people you detained are in the cells and may be sent north; the siege and the night in the Spire cost lives.
   People who are dead or relocated stop appearing at checkpoints, on patrol and in echoes (f.gone).
   The wall: G.registerHtml(s) — everyone, by fate, with what you did and what became of them. It ends
   Chapter 15 for everybody, and can be opened any time (Roster → Open the Register, or `register` on the
   terminal). The people you let go who joined the Lambda add a little to the resistance (s.res), once. */
(function () {
  const FEM = ['Lida', 'Anya', 'Marta', 'Irena', 'Katja', 'Sela', 'Wren', 'Tove', 'Nadia', 'Elin', 'Rosa', 'Vera'];
  const MAS = ['Tomas', 'Jakub', 'Oren', 'Stefan', 'Piotr', 'Anton', 'Emil', 'Rolf', 'Dmitri', 'Luka', 'Teo', 'Henrik'];
  const SUR = ['Koval', 'Brandt', 'Lenk', 'Vasek', 'Orlov', 'Dahl', 'Mirek', 'Hollis', 'Tarn', 'Sorin', 'Pavel', 'Kessel', 'Marek', 'Volk', 'Ansel', 'Rusk', 'Ivers', 'Noll', 'Petrik', 'Sedlak'];
  const JOBS = ['the ration plant', 'the weaving halls', 'the rail yards', 'the canal gate crew', 'the dye floor', 'a Nexus kitchen', 'a Bazaar stall', 'the pump house', 'the packing plant'];
  const KIN = ['a daughter of nine', 'a son of twelve', 'a sister', 'an old mother', 'a brother', 'a husband', 'a wife', 'two small children'];
  const seed = (cid) => {
    let h = 17;
    for (const c of String(cid)) h = (h * 33 + c.charCodeAt(0)) >>> 0;
    return h;
  };
  const at = (arr, h, n) => arr[(h >>> (n || 0)) % arr.length];
  const FATE = {
    present: { label: 'Still in the city', cls: 'ok' },
    cells: { label: 'In the cells', cls: 'mid' },
    relocated: { label: 'Relocated north', cls: 'mid' },
    lambda: { label: 'Joined the Lambda', cls: 'lam' },
    dead: { label: 'Dead', cls: 'bad' },
    amputated: { label: 'Amputated', cls: 'bad' },
  };
  G.REG_FATE = FATE;

  G.regAlive = (f) => !f.gone && !f.amputated;
  G.regEnsure = (s) => {
    Object.values(s.files || {}).forEach((f) => {
      if (f.life) return;
      const h = seed(f.cid);
      const m = G.DOC_FACES && f.face !== undefined && G.DOC_FACES[f.face] ? G.DOC_FACES[f.face].m !== false : h % 2 === 0;
      f.life = { name: `${at(m ? MAS : FEM, h, 3)} ${at(SUR, h, 7)}`, job: f.type === 'cwu' ? 'the CWU depot' : at(JOBS, h, 5), kin: at(KIN, h, 11), fate: f.amputated ? 'amputated' : 'present', log: [] };
      if (f.amputated) f.life.log.push(`Day ${f.last || '?'}: amputated. They were never seen in the queue again.`);
    });
  };
  const verdictOf = (f) => String(f.lastVerdict || '');
  const lenient = (f) => /WARN|RELEASED|NO FINDINGS|reduced|NO RECORD/.test(verdictOf(f));
  const rough = (f) => /DETAIN|PTS|FLAGGED/.test(verdictOf(f));
  const note = (f, s, text, fate) => {
    f.life.log.push(`Day ${s.day}: ${text}`);
    if (fate) f.life.fate = fate;
    if (fate === 'dead' || fate === 'relocated') f.gone = true;
    if (fate === 'lambda' && !f.life.counted) ((f.life.counted = true), (s.res = (s.res || 0) + 1));
  };
  const STEPS = {
    c8: (f, s, r) => {
      const c8 = s.c8 || {};
      if (c8.consolDone && c8.consolBlock && G.homeBlock(f.cid) === c8.consolBlock) return note(f, s, 'their block was consolidated: sent north with the trains.', 'relocated');
      if (f.life.fate === 'present' && rough(f) && r < 0.35) note(f, s, 'taken in for questioning during the inspection.', 'cells');
    },
    c10: (f, s, r) => {
      if (f.life.fate === 'cells') {
        if (r < 0.55) note(f, s, 'put on a convoy with the others from Level 4.', 'relocated');
        else note(f, s, 'let out of Level 4, thinner and quiet.', 'present');
      } else if (f.life.fate === 'present' && lenient(f) && r < 0.1 + Math.min(0.18, (s.res || 0) / 300)) note(f, s, 'walked out one night, with a bag and a lambda sewn in the collar.', 'lambda');
    },
    c11: (f, s, r) => {
      if (f.life.fate === 'present' && r < 0.07) note(f, s, 'was in the street on the night of the siege.', 'dead');
      else if (f.life.fate === 'present' && lenient(f) && r > 0.86) note(f, s, 'went out to the Lambda when the Nexus was shelled.', 'lambda');
    },
    c13: (f, s, r) => {
      if (f.life.fate === 'cells' && r < 0.4) note(f, s, 'was named in the hearing, and moved to another floor.', 'cells');
      else if (f.life.fate === 'present' && lenient(f) && r > 0.9) note(f, s, 'was seen on the coast road with the Lambda.', 'lambda');
    },
    c15: (f, s, r) => {
      const lost = s.c15 && s.c15.stats && s.c15.stats.order < 35;
      if (f.life.fate === 'present' && r < (lost ? 0.13 : 0.05)) note(f, s, 'was caught in a stairwell the night the city was run from the Spire.', 'dead');
      else if (f.life.fate === 'present' && lenient(f) && r > (lost ? 0.8 : 0.93)) note(f, s, 'used the dark of the night to leave.', 'lambda');
    },
  };
  G.regAdvance = (s, step) => {
    if (!STEPS[step]) return;
    s.flags = s.flags || {};
    if (s.flags['reg_' + step]) return;
    s.flags['reg_' + step] = true;
    G.regEnsure(s);
    Object.values(s.files || {}).forEach((f) => {
      if (!f.life || f.life.fate === 'dead' || f.life.fate === 'relocated' || f.life.fate === 'amputated') return;
      STEPS[step](f, s, Math.random());
    });
  };
  G.regSummary = (s) => {
    G.regEnsure(s);
    const all = Object.values(s.files || {});
    const by = {};
    all.forEach((f) => (by[f.life.fate] = (by[f.life.fate] || 0) + 1));
    return { total: all.length, by };
  };

  /* the wall */
  G.registerHtml = (s) => {
    G.regEnsure(s);
    const all = Object.values(s.files || {}).sort((a, b) => (b.stops || 0) - (a.stops || 0) || (b.last || 0) - (a.last || 0));
    if (!all.length) return '<p class="sub">You have not filed anyone yet. The Register is empty. It will not stay that way.</p>';
    const sum = G.regSummary(s);
    const order = ['present', 'cells', 'relocated', 'lambda', 'dead', 'amputated'];
    const card = (f) => {
      const L = f.life;
      const face = G.DOC_FACES && f.face !== undefined && G.DOC_FACES[f.face] ? `<img src="${G.DOC_FACES[f.face].img}" alt="" loading="lazy">` : '<i></i>';
      const did = f.amputated ? 'you amputated them' : /WARN|RELEASED|NO FINDINGS/.test(verdictOf(f)) ? 'you let them go' : /NO RECORD/.test(verdictOf(f)) ? 'you took their tokens and wrote NO RECORD' : /DETAIN/.test(verdictOf(f)) ? 'you detained them' : /PTS|FLAGGED/.test(verdictOf(f)) ? 'you gave them points' : 'you stopped them';
      return `<figure class="rg-card ${FATE[L.fate].cls}">${face}<figcaption><b>${L.name}</b><small>CID ${f.cid} · ${L.job} · ${(G.BLOCKS && G.BLOCKS[G.homeBlock(f.cid)] ? G.BLOCKS[G.homeBlock(f.cid)].name : 'the Stacks')}</small><span class="rg-fate">${FATE[L.fate].label}</span><em>Day ${f.last || '?'}: ${did}. ${f.stops > 1 ? `Stopped ${f.stops} times. ` : ''}They had ${L.kin}.</em>${L.log.length ? `<u>${L.log[L.log.length - 1]}</u>` : ''}</figcaption></figure>`;
    };
    const parts = order.filter((k) => sum.by[k]).map((k) => `<h4>${FATE[k].label} · ${sum.by[k]}</h4><div class="rg-grid">${all.filter((f) => f.life.fate === k).slice(0, 60).map(card).join('')}</div>`);
    const lam = sum.by.lambda || 0, gone = (sum.by.dead || 0) + (sum.by.amputated || 0);
    const close = lam ? `<p class="rg-close">${lam} of the people you filed are out on the coast road, and some of them have your face on a list.</p>` : gone > sum.total / 3 ? '<p class="rg-close">A third of them are gone. You will not meet them in a queue again.</p>' : '<p class="rg-close">They are still out there, most of them. Standing in queues. Remembering your number.</p>';
    return `<p class="sub">${sum.total} filed by ${G.desig(s)}.</p>${parts.join('')}${close}`;
  };
  G.showRegister = () => G.openModal('The Register', G.registerHtml(G.state()), 'register');
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('[data-register]')) G.showRegister();
  });
  const oldRoster = G.showRoster;
  if (oldRoster)
    G.showRoster = () => {
      oldRoster();
      const b = document.querySelector('#modal-body');
      if (b && G.state() && G.state().phase === 'union') b.insertAdjacentHTML('afterbegin', '<p><button class="choice" data-register="1">Open the Register: the people you filed</button></p>');
    };

  /* chapter ends move the fates; Chapter 15 ends with the wall */
  [['c8_end', 'c8'], ['c10_end', 'c10'], ['c11_end', 'c11'], ['c13_end', 'c13'], ['c15_end', 'c15']].forEach(([id, step]) => G.scenes[id] && G.extend(id, { after: (s) => G.regAdvance(s, step) }));
  if (G.scenes.c15_end)
    G.extend('c15_end', {
      choices: (list) => {
        list.unshift({ t: 'Read the Register.', tag: 'THE PEOPLE', tagCls: 'duty', go: 'reg_wall' });
        return list;
      },
    });
  G.addScenes({
    reg_wall: {
      title: 'The Register',
      enter: (s) => G.unlock(s, 'register'),
      text: (s) => ['@sys Every citizen you filed, and what became of them. It was never meant to be read by the person who wrote it.', '@html <div class="reg-wall">' + G.registerHtml(s) + '</div>'],
      choices: [{ t: 'Close the file.', go: 'u_duty_end' }],
    },
  });
  G.addCodex({
    register: {
      title: 'The Register',
      body: '<p>Every stop, every file, every name in a unit’s book belongs to a person who goes on living, or does not. The Register is the sum of them: who is still in their queue, who is in the cells, who was sent north with their block, who walked out to the Lambda and who is dead. The Authority keeps it for the unit’s file. It is not usually read aloud.</p>',
    },
  });
  G.CODEX_GROUPS.find((g) => g.title === 'Service record').ids.push('register');
})();
