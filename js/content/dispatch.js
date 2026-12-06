/* DISPATCH — the night you only see through screens. A real-time minigame (G.MINIGAMES.dispatch).
   You sit in the Spire hall with the city laid out in front of you. Four teams are dots on the map.
   Calls come in on the radio (spoken, when the device has voices): a crowd turning, a fire, a cart at
   the gate, a team pinned in a stairwell. Tap a call, pick an approach (FORCE, PARLEY, SEAL, or
   MISROUTE: lose the call on purpose), then tap the team to send. You cannot go anywhere and you
   cannot see what they find. You hear it after, in their voices. A call that waits too long gets worse.
   Eight hours, 22:00 to 06:00. Opts: { sec (seconds per game hour, default 20), speed (test multiplier),
   doctrine ('strict' | 'gentle'), partner (name of the unit who gets pinned), names [4 team leads] }.
   Result (lastMini): { order, handled, forced, parleyed, sealed, misrouted, ignored, lostTeams, partner }. */
(function () {
  G.MINIGAMES = G.MINIGAMES || {};
  const pick = G.pick;
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const CITY = G.CITY_MAP_IMG || 'assets/img/city-map.webp';
  const D = {
    d1: { n: 'the Nexus', x: 899, y: 685 },
    d2: { n: 'the Works', x: 641, y: 685 },
    d3: { n: 'the Canal Quarter', x: 383, y: 685 },
    d4: { n: 'the Rail Yards', x: 125, y: 685 },
    d5: { n: 'the Stacks', x: 1191, y: 685 },
    d7: { n: 'Upper Town', x: 1402, y: 160 },
    d8: { n: 'Hydro', x: 150, y: 245 },
    q4: { n: 'Old Town', x: 1492, y: 675 },
  };
  const DK = Object.keys(D);
  /* base chance of success per approach; skills nudge it */
  const T = {
    riot: { name: 'Crowd turning', icon: '‼', ttl: 48, base: { force: 0.78, parley: 0.5, seal: 0.45 }, calls: ['There is a crowd under the broadcast screen at {d} and it has stopped watching it. Somebody has a brick.', 'People are coming out of the stairwells at {d}. Not running. Walking. All the same way.'], win: { force: 'The line holds. A few on the ground, the rest gone home.', parley: 'They listened. Nobody knows why. It is very quiet at {d}.', seal: 'The street is shut at both ends. The crowd sits down on the cobbles and waits.' }, part: 'They are out of the street, but the barrier has taken damage and so has the team.', lose: 'The barrier is over. We are falling back.' },
    fire: { name: 'Fire', icon: '▲', ttl: 42, base: { force: 0.25, parley: 0.3, seal: 0.82 }, calls: ['Smoke over {d}. Hose crews are asking for an escort in.', 'There is a fire at {d}, second floor. People on the stair.'], win: { force: 'It was no use shouting at a fire. It burned out on its own.', parley: 'They cleared the building before it went. Nobody on the stair.', seal: 'Sealed and cut off. It is out. The building will not be used again.' }, part: 'Most of it is out. The team has burns and the floor is gone.', lose: 'We could not get in. It is taking the whole floor.' },
    medic: { name: 'People in need', icon: '+', ttl: 46, base: { force: 0.2, parley: 0.72, seal: 0.6 }, calls: ['A queue at the {d} clinic has not moved in four hours. A child is not breathing right.', 'Fever at {d}. A whole landing. HELIX says they are two hours out.'], win: { force: 'You sent a team to point a rifle at a fever. It left them frightened.', parley: 'They got a medic in. Three of them will live who might not have.', seal: 'The landing is shut off, the fever is contained, and nobody is getting out. Nobody has.' }, part: 'Some of them are in. Some are not.', lose: 'Too late at {d}. We are told to stand down.' },
    sabotage: { name: 'Sabotage', icon: '↯', ttl: 46, base: { force: 0.65, parley: 0.35, seal: 0.6 }, calls: ['The lights are out across {d}. A cable cut, not a fault. Somebody is at the junction.', 'Somebody has got into the pump house at {d} and welded the door.'], win: { force: 'Two of them taken at the junction. The power is back.', parley: 'They talked, and walked away from it. The cable is spliced.', seal: 'The whole block is dark and shut, and the saboteurs are inside it with us.' }, part: 'The power is half back. They got away.', lose: 'The junction is gone. We have nothing at {d}.' },
    smuggle: { name: 'A cart at the gate', icon: '▣', ttl: 44, base: { force: 0.7, parley: 0.55, seal: 0.5 }, calls: ['A handcart at {d}. A woman pushing it will not look at the scanner.', 'Two people loading a boat at {d}, in the dark, with a lamp covered.'], win: { force: 'Cart seized: coagulant, bandages, a child’s shoes. The woman is taken.', parley: 'She showed them. They let the cart through, and nobody writes it down.', seal: 'The gate is shut. The cart is stuck in the lane until morning.' }, part: 'The cart is lost in the dark. Nobody was caught.', lose: 'They are gone through the gate. Whatever it was.' },
    rescue: { name: 'UNIT PINNED', icon: '☎', ttl: 36, base: { force: 0.8, parley: 0.7, seal: 0.75 }, special: true, calls: ['{P}: Nine to Dispatch, I am pinned on the fourth landing of a stack in {d}. I can hear them on the stair. Please.'], win: { force: 'We have them. Four steps from the roof door. They are shaken but alive.', parley: 'We have them. They talked their way past three landings.', seal: 'We have them. Sealed in and out the back.' }, part: 'Got them, wounded. They are being carried.', lose: '{P}: I am not going to… tell Dispatch…' },
  };
  const TK = Object.keys(T).filter((k) => k !== 'rescue');
  const MODS = { strict: { force: 0.08, parley: -0.08, seal: 0 }, gentle: { force: -0.1, parley: 0.1, seal: 0 } };

  G.MINIGAMES.dispatch = (block, opts, done) => {
    const S = G.state();
    const secs = opts.sec || 20;
    const speed = opts.speed || 1;
    const names = opts.names && opts.names.length ? opts.names : ['Ash', 'Pike', 'Slate', 'Vigil’s guard'];
    const partner = opts.partner || 'Nine';
    const mod = MODS[opts.doctrine] || { force: 0, parley: 0, seal: 0 };
    const sk = (k) => ((S.skills || {})[k] || 0) * 0.03;
    const root = document.createElement('div');
    root.className = 'mini dispatch';
    root.innerHTML = `<div class="cr-head"><span class="cr-title">${opts.title || 'Dispatch'}</span><span class="cr-clock"></span></div>
      <div class="dp-top"><div class="dp-map"></div><div class="dp-feed" role="log" aria-live="polite"></div></div>
      <div class="dp-bar"><span class="dp-ord"></span><span class="dp-tally"></span></div>
      <div class="dp-inc"></div><div class="dp-act"></div><div class="m3-log"></div>
      <div class="cr-help">Tap a call, pick an approach, then tap the team to send. FORCE works on crowds and saboteurs, SEAL on fires, PARLEY on people who are afraid. MISROUTE loses the call on purpose: the team “gets lost”, and somebody may ask why. A call left too long gets worse.</div>`;
    block.append(root);
    const $ = (q) => root.querySelector(q);
    let t = 0, over = false, order = opts.order || 60, nid = 0, sel = null, approach = 'parley';
    const st = { handled: 0, forced: 0, parleyed: 0, sealed: 0, misrouted: 0, ignored: 0, lostTeams: 0, partner: null, cons: 0, susp: 0, res: 0 };
    const teams = names.slice(0, 4).map((lead, i) => ({ id: 'BLUE-' + (i + 1), lead, pos: 'd1', from: 'd1', to: null, prog: 0, str: 100, state: 'idle', inc: null, work: 0, how: null }));
    const inc = [];
    const clock = () => {
      const h = Math.min(7, Math.floor(t / secs));
      return `${String((22 + h) % 24).padStart(2, '0')}:${String(Math.floor(((t % secs) / secs) * 60)).padStart(2, '0')}`;
    };
    const say = (who, text, cls) => {
      const d = document.createElement('div');
      d.className = cls || '';
      d.innerHTML = `<small>${clock()}</small> <b>${who}</b> ${text}`;
      $('.dp-feed').append(d);
      $('.dp-feed').scrollTop = 1e6;
      if (G.audio && G.audio.say) G.audio.say(text.replace(/<[^>]+>/g, ''), who, { frame: true, rate: 1.04, pitch: who === 'DISPATCH' ? 0.55 : undefined });
    };
    const dist = (a, b) => Math.hypot(D[a].x - D[b].x, D[a].y - D[b].y);
    const eta = (tm, to) => Math.max(2, Math.round(dist(tm.pos, to) / 150));
    const spawn = (type, dk, extra) => {
      if (inc.length >= 5 && !extra) return;
      const ty = T[type];
      const free = DK.filter((k) => !inc.some((i) => i.dk === k));
      dk = dk && !inc.some((i) => i.dk === dk) ? dk : pick(free.length ? free : DK);
      const i = { id: ++nid, type, dk, ttl: ty.ttl, max: ty.ttl, sev: 1, how: null };
      inc.push(i);
      const line = pick(ty.calls).replace('{d}', D[dk].n).replace('{P}', partner);
      say(type === 'rescue' ? partner.toUpperCase() : 'DISPATCH', type === 'rescue' ? line.replace(partner + ': ', '') : line, 'call');
      draw();
    };
    /* scripted beats (game hour, type, district) and random fillers */
    const script = [[0.2, 'riot', 'd5'], [1.2, 'smuggle', 'd3'], [2.1, 'rescue', 'd5'], [3, 'fire', 'd2'], [4, 'sabotage', 'd8'], [5, 'smuggle', 'd4'], [6.2, 'medic', 'd5']];
    const fired = script.map(() => false);
    let nextFill = secs * 0.7;
    const setOrder = (v) => (order = Math.max(0, Math.min(100, order + v)));

    const resolve = (tm, i) => {
      const how = tm.how;
      const ty = T[i.type];
      const bonus = (how === 'force' ? sk('firearms') : how === 'parley' ? sk('authority') : sk('comms')) + (tm.str - 75) / 250 + (mod[how] || 0) - (i.sev - 1) * 0.07;
      const p = Math.max(0.08, Math.min(0.95, ty.base[how] + bonus));
      const r = Math.random();
      const win = r < p, part = !win && r < p + 0.27;
      const rep = (s) => s.replace('{d}', D[i.dk].n).replace('{P}', partner);
      if (win) {
        say(tm.id, rep(ty.win[how]), 'ok');
        setOrder(how === 'force' ? 9 : how === 'parley' ? 6 : 7);
        st.handled++;
        if (how === 'force') (st.forced++, (st.cons -= 3));
        if (how === 'parley') (st.parleyed++, (st.cons += 2));
        if (how === 'seal') st.sealed++;
        if (i.type === 'rescue') st.partner = 'saved';
        if (i.type === 'smuggle' && how === 'force') st.res -= 1;
        tm.str = Math.max(0, tm.str - rint(2, 8));
      } else if (part) {
        say(tm.id, rep(ty.part), 'mid');
        setOrder(2);
        st.handled++;
        if (i.type === 'rescue') st.partner = 'hurt';
        tm.str -= rint(14, 28);
      } else {
        say(tm.id, rep(ty.lose), 'bad');
        setOrder(-6);
        if (i.type === 'rescue') st.partner = 'lost';
        tm.str -= rint(24, 42);
        if (how === 'force') st.cons -= 2;
      }
      if (tm.str <= 0) {
        tm.state = 'down';
        st.lostTeams++;
        say('DISPATCH', `${tm.id} is not answering. ${tm.lead} is not answering.`, 'bad');
        setOrder(-5);
      } else tm.state = 'returning';
      const k = inc.indexOf(i);
      if (k >= 0) inc.splice(k, 1);
      tm.inc = null;
      tm.to = 'd1';
      tm.from = tm.pos;
      tm.prog = 0;
    };
    const send = (tm) => {
      const i = inc.find((x) => x.id === sel);
      if (!i || tm.state !== 'idle') return;
      tm.how = approach;
      tm.inc = i;
      i.team = tm;
      tm.to = i.dk;
      tm.from = tm.pos;
      tm.prog = 0;
      tm.state = 'moving';
      say(tm.id, `Copy. ${D[i.dk].n[0].toUpperCase()}${D[i.dk].n.slice(1)}, ${approach === 'misroute' ? 'by the long way' : approach}. En route.`);
      sel = null;
      draw();
    };

    const draw = () => {
      let g = `<svg viewBox="0 0 1600 900" class="dp-svg" role="img" aria-label="City map with calls and teams"><image href="${CITY}" x="0" y="0" width="1600" height="900" preserveAspectRatio="xMidYMid slice"/><rect width="1600" height="900" fill="rgba(2,6,10,.55)"/>`;
      DK.forEach((k) => (g += `<g class="dp-d"><circle cx="${D[k].x}" cy="${D[k].y}" r="14"/><text x="${D[k].x}" y="${D[k].y + 38}">${D[k].n.replace('the ', '').toUpperCase()}</text></g>`));
      inc.forEach((i) => (g += `<g class="dp-i${sel === i.id ? ' sel' : ''}${i.sev > 1 ? ' hot' : ''}" data-i="${i.id}"><circle cx="${D[i.dk].x}" cy="${D[i.dk].y}" r="${26 + (1 - i.ttl / i.max) * 10}"/><text x="${D[i.dk].x}" y="${D[i.dk].y + 9}">${T[i.type].icon}</text></g>`));
      teams.forEach((tm, n) => {
        let x = D[tm.pos].x, y = D[tm.pos].y;
        if (tm.to && tm.state !== 'idle') {
          const f = Math.min(1, tm.prog);
          x = D[tm.from].x + (D[tm.to].x - D[tm.from].x) * f;
          y = D[tm.from].y + (D[tm.to].y - D[tm.from].y) * f;
        }
        g += `<g class="dp-t ${tm.state}"><rect x="${x - 12 + n * 4}" y="${y - 12 - n * 4}" width="24" height="24" rx="3"/><text x="${x + n * 4}" y="${y + 5 - n * 4}">${n + 1}</text></g>`;
      });
      $('.dp-map').innerHTML = g + '</svg>';
      $('.dp-inc').innerHTML = inc.length
        ? inc.map((i) => `<button type="button" class="dp-card${sel === i.id ? ' sel' : ''}${i.sev > 1 ? ' hot' : ''}${i.team ? ' taken' : ''}" data-i="${i.id}"><b>${T[i.type].icon} ${T[i.type].name}</b><small>${D[i.dk].n}${i.team ? ' · ' + i.team.id + ' sent' : ''}</small><span class="bar"><i style="width:${Math.max(0, (i.ttl / i.max) * 100)}%"></i></span></button>`).join('')
        : '<div class="dp-quiet">The board is quiet. For now.</div>';
      const chips = ['force', 'parley', 'seal', 'misroute'].map((a) => `<button type="button" class="dp-ap${approach === a ? ' on' : ''}" data-a="${a}">${a.toUpperCase()}</button>`).join('');
      const tms = teams.map((tm) => `<button type="button" class="dp-tm ${tm.state}" data-t="${tm.id}" ${tm.state !== 'idle' || !sel ? 'disabled' : ''}><b>${tm.id}</b><small>${tm.lead} · ${tm.state === 'idle' ? (sel ? 'ETA ' + eta(tm, (inc.find((x) => x.id === sel) || {}).dk || tm.pos) + 's' : 'idle') : tm.state} · ${Math.max(0, Math.round(tm.str))}%</small></button>`).join('');
      $('.dp-act').innerHTML = `<div class="dp-chips">${chips}</div><div class="dp-teams">${tms}</div>`;
      $('.dp-ord').textContent = `ORDER ${Math.round(order)}%`;
      $('.dp-ord').className = 'dp-ord ' + (order < 30 ? 'low' : order < 50 ? 'mid' : '');
      $('.dp-tally').textContent = `handled ${st.handled} · teams lost ${st.lostTeams}`;
      $('.cr-clock').textContent = clock();
    };
    root.addEventListener('click', (e) => {
      if (over || G.state() !== S) return;
      const c = e.target.closest('[data-i]');
      const a = e.target.closest('[data-a]');
      const tt = e.target.closest('[data-t]');
      if (c) {
        const i = inc.find((x) => x.id === +c.dataset.i);
        if (i && !i.team) (sel = sel === i.id ? null : i.id), draw();
      } else if (a) (approach = a.dataset.a), draw();
      else if (tt) send(teams.find((x) => x.id === tt.dataset.t));
    });

    const finish = (early) => {
      if (over) return;
      over = true;
      clearInterval(timer);
      const ok = order >= 35 && st.lostTeams <= 2;
      root.classList.add(ok ? 'won' : 'lost');
      $('.m3-log').textContent = early ? 'The city has gone out of your hands.' : ok ? 'Dawn. The board is clear and the teams are coming home.' : 'Dawn, and the board is not what you wanted it to be.';
      done(ok, Object.assign({ order: Math.round(order) }, st));
    };
    const tick = () => {
      if (!document.body.contains(root) || !root.closest('.block.current') || G.state() !== S) return clearInterval(timer);
      if (over || document.hidden) return;
      const dt = 0.2 * speed;
      t += dt;
      script.forEach((s, k) => {
        if (!fired[k] && t >= s[0] * secs) {
          fired[k] = true;
          spawn(s[1], s[2], true);
        }
      });
      if (t >= nextFill && t < secs * 7) {
        nextFill = t + secs * (0.5 + Math.random() * 0.4);
        if (Math.random() < 0.75) spawn(pick(TK));
      }
      inc.slice().forEach((i) => {
        if (i.team) return;
        i.ttl -= dt;
        if (i.ttl <= 0) {
          st.ignored++;
          setOrder(i.type === 'rescue' ? -4 : -9);
          if (i.type === 'rescue') {
            st.partner = 'lost';
            say(partner.toUpperCase(), 'Nine to Dispatch. Nine to Dispatch. Nobody is coming, are they.', 'bad');
          } else say('DISPATCH', `No team was sent to ${D[i.dk].n}. The ${T[i.type].name.toLowerCase()} has not waited.`, 'bad');
          inc.splice(inc.indexOf(i), 1);
          if (i.type !== 'riot' && i.type !== 'rescue' && Math.random() < 0.5) spawn('riot', i.dk, true);
        }
      });
      teams.forEach((tm) => {
        if (tm.state === 'moving' || tm.state === 'returning') {
          tm.prog += (dt * 150) / Math.max(60, dist(tm.from, tm.to));
          if (tm.prog >= 1) {
            tm.pos = tm.to;
            tm.prog = 0;
            if (tm.state === 'moving') {
              if (tm.how === 'misroute') {
                say(tm.id, `Lost, Dispatch. The street plan is wrong. We are on the wrong side of the canal.`, 'mid');
                setOrder(-3);
                st.misrouted++;
                st.cons += 3;
                st.res += 2;
                if (Math.random() < 0.45) st.susp += 4;
                const k = inc.indexOf(tm.inc);
                if (k >= 0) inc.splice(k, 1);
                tm.inc = null;
                tm.state = 'returning';
                tm.to = 'd1';
                tm.from = tm.pos;
              } else {
                tm.state = 'working';
                tm.work = 3.5;
                say(tm.id, `On scene at ${D[tm.pos].n}.`);
              }
            } else tm.state = 'idle';
          }
        } else if (tm.state === 'working') {
          tm.work -= dt;
          if (tm.work <= 0) resolve(tm, tm.inc);
        } else if (tm.state === 'idle' && tm.str < 100) tm.str = Math.min(100, tm.str + dt * 1.5);
      });
      setOrder(-dt * 0.012);
      if (inc.length >= 4) setOrder(-dt * 0.05);
      draw();
      if (order <= 0) finish(true);
      else if (t >= secs * 8) finish(false);
    };
    const timer = setInterval(tick, 200);
    say('DISPATCH', 'All teams, this is Dispatch. The board is yours. Good night.');
    draw();
  };
})();
