/* CHAPTER FIFTEEN — "The Board". All divisions. One night.
   The Sector orders every team in City 9 to be run from one chair in the Spire. Tonight it is yours.
   You do not go anywhere. You see the city as dots on a map and you hear it in the voices of the people
   you send. The night is the minigame "dispatch" (js/content/dispatch.js): eight hours, calls on the radio,
   four teams, an approach for each call (force, parley, seal, or lose it on purpose). A team led by
   someone you know is pinned in a stairwell at two in the morning.
   The morning shows what the night did: the order of the city, who came home, who did not, and who
   noticed that some calls went astray. You remain Civil Protection. Freeman is never named. */
(function () {
  G.chapter({ n: 15, stages: [] });
  const C = (s) => s.c15;
  const SEC = '@portrait assets/img/portraits/sec-full.webp|Sectorial Commander — HC-SeC-81185';
  const VIGIL = '@portrait assets/img/portraits/vigil.webp|Field Commander Vigil';
  const names = (s) => {
    const m = s.squad && s.squad.formed && G.squadActive ? G.squadActive(s).map((x) => String(x.name).replace(/"/g, '')) : [];
    return [m[0] || 'Ash', m[1] || 'Pike', m[2] || 'Slate', 'Vigil’s guard'];
  };
  const partner = (s) => (G.partnerOf && G.partnerOf(s).key ? G.partnerOf(s).name.replace(/"/g, '') : 'Nine');

  G.addScenes({
    c15_start: {
      checkpoint: true,
      safe: true,
      title: 'Chapter Fifteen',
      enter: (s) => {
        s.chapter = 15;
        s.c15 = { stage: 0, startDay: s.day, doctrine: null, stats: null, done: false };
        G.unlock(s, 'dispatchhall');
      },
      text: [
        '@big CHAPTER FIFTEEN',
        '@sys ALL DIVISIONS · THE BOARD',
        'At 19:40 a car takes you up, not to the Nexus but to the Spire, and nobody in it will say why. The lift is silent. The corridor beyond it is black graphite with a thin cold line of gold in the floor.',
        '@img assets/img/env/e65-spire-hall.webp|The Sector hall',
      ],
      choices: [{ t: 'Walk into the hall.', go: 'c15_brief' }],
    },
    c15_brief: {
      title: 'The Sector hall — the board',
      text: (s) => [
        SEC,
        '@say Sectorial Commander|Tonight, every team in this city answers to one voice. The cities to the north have stopped answering ours, and a city that is run by a dozen small voices is a city that can be taken apart one voice at a time.',
        '@say Sectorial Commander|You have been out there. Tonight you will not be. You will have a map, four teams, and a radio. You will not see what they find. Neither will I.',
        '@sys THE BOARD: calls arrive on the radio and the map. Tap a call, pick an approach, then tap a team to send. You cannot go anywhere. Eight hours.',
        '@say Sectorial Commander|How do you intend to run it?',
      ],
      choices: [
        { t: 'Strictly. Firm hands. A city that is afraid of the stick keeps the peace.', tag: 'STRICT', tagCls: 'loyal', fx: (st) => ((C(st).doctrine = 'strict'), null), go: 'c15_hall' },
        { t: 'Gently. Talk first. A city that is listened to does not riot.', tag: 'GENTLE', tagCls: 'mercy', fx: (st) => ((C(st).doctrine = 'gentle'), null), go: 'c15_hall' },
        { t: 'As the situation requires. I will decide call by call.', fx: (st) => ((C(st).doctrine = null), null), go: 'c15_hall' },
      ],
    },
    c15_hall: {
      checkpoint: true,
      title: 'The Sector hall — 22:00',
      enter: (s) => {
        G.fx(s, { susp: 0 });
        s.time = 'Night';
      },
      text: [
        '@sys 22:00. The hall is dark but for the map. Somewhere under you the city is a few thousand lit windows, and one of them is about to ask for something.',
        '@say DISPATCH|All teams, this is Dispatch. The board is yours.',
      ],
      mini: { type: 'dispatch', opts: (s) => ({ doctrine: C(s).doctrine, names: names(s), partner: partner(s), title: 'The board — 22:00 to 06:00' }), pass: 'c15_after', fail: 'c15_after', skill: 'comms', diff: 0 },
    },
    c15_after: {
      checkpoint: true,
      title: 'The Sector hall — 06:00',
      enter: (s) => {
        const d = s.lastMini && s.lastMini.order !== undefined ? s.lastMini : { order: 50, handled: 3, forced: 1, parleyed: 1, sealed: 1, misrouted: 0, ignored: 2, lostTeams: 0, partner: 'hurt', cons: 0, susp: 0, res: 0 };
        C(s).stats = d;
        s.time = 'Day';
      },
      text: (s) => {
        const d = C(s).stats;
        const p = partner(s);
        return [
          '@sys 06:00. The map is quiet. The dots have come back to the Nexus, all but ' + (d.lostTeams ? d.lostTeams + ' of them' : 'none') + '.',
          `@doc THE BOARD — NIGHT REPORT\nORDER: ${d.order}%\nCALLS HANDLED: ${d.handled}\nCALLS UNANSWERED: ${d.ignored}\nFORCE: ${d.forced} · PARLEY: ${d.parleyed} · SEAL: ${d.sealed} · LOST IN TRANSIT: ${d.misrouted}\nTEAMS LOST: ${d.lostTeams}`,
          d.partner === 'saved' ? `${p} comes in last, grey-faced, with a bandage on the left hand. They do not say anything. They put the radio down on the desk in front of you, very gently.` : d.partner === 'hurt' ? `${p} comes in on a stretcher, conscious, cursing. They are going to live. They look at you in the lit window of the hall for a long time.` : d.partner === 'lost' ? `${p} does not come in. At 04:10 a unit from the Works found them on the fourth landing. The radio was still on.` : null,
          d.order >= 60 ? 'The city is, by the Union’s arithmetic, quiet.' : d.order >= 35 ? 'The city is, by the Union’s arithmetic, tired.' : 'The city is not quiet. It is only no longer shouting.',
          d.misrouted >= 2 ? '@sys A folded slip of ration paper lies on your console. You did not see it arrive. It says, in pencil: *thank you for the wrong turns*.' : null,
        ];
      },
      choices: (s) => {
        const d = C(s).stats;
        const good = d.order >= 35 && d.lostTeams <= 2;
        return [{ t: 'Stand up. Report to the Commander.', fx: (st) => ({ merit: good ? 8 + Math.round(d.order / 20) : 1, cons: d.cons || 0, susp: d.susp || 0, res: d.res || 0, lp: good ? 3 : -2 }), go: 'c15_dawn' }];
      },
    },
    c15_dawn: {
      title: 'The Sector hall — dawn',
      text: (s) => {
        const d = C(s).stats;
        return [
          SEC,
          d.order >= 60 ? '@say Sectorial Commander|Efficient. I have watched a great many officers run a great many boards and not one of them has done it without asking me a question. You asked me none.' : d.order >= 35 ? '@say Sectorial Commander|You kept it. That is all a board is for. The Sector will remember that someone could be depended upon, and will not remember how.' : '@say Sectorial Commander|The city was not kept. The Sector does not need a reason. It needs a name, and the board will give it one.',
          d.misrouted >= 2 ? '@say Sectorial Commander|A great many of your teams lost their way tonight. A city is a confusing place. I have asked a clerk to look at the street plans, and I have asked him not to be quick.' : null,
          d.forced > d.parleyed + d.sealed ? '@sys The Commander does not comment on the force you used. He has already read the figures. He read them first.' : null,
        ];
      },
      choices: [{ t: 'Leave the hall.', go: 'c15_end' }],
    },
    c15_end: {
      checkpoint: true,
      title: 'End of Chapter Fifteen',
      enter: (s) => {
        const c = C(s);
        c.done = true;
        if (c.endDay === undefined) c.endDay = s.day;
        c.outcome = c.stats && c.stats.order >= 35 && c.stats.lostTeams <= 2 ? 'held' : 'lost';
      },
      text: (s) => [`@doc ${G.desig(s)}\nDIVISION: ${s.div}\nRANK: ${G.RANK_NAMES[s.rank].toUpperCase()}\nTHE BOARD: ${C(s).outcome.toUpperCase()} · ORDER ${C(s).stats.order}%`, '@sys CHAPTER FIFTEEN COMPLETE. The Sector has learned what one voice can do, and so have you.'],
      choices: [{ t: 'Return to duty.', go: 'u_duty_end' }],
    },
  });

  G.addCodex({
    dispatchhall: {
      title: 'The Board (Dispatch)',
      body: '<img src="assets/img/env/e65-spire-hall.webp" alt="The Sector hall" loading="lazy"><p>In an emergency the Sector can order every team in a city to be run from one chair. The chair looks at a map, hears the teams through a radio, and sends them. It cannot see what they find. A call left unanswered becomes a worse call. The only record of the night is the voices on the tape, and the order of the city in the morning.</p>',
    },
  });
  G.CODEX_GROUPS.find((g) => g.title === 'Procedure').ids.push('dispatchhall');
})();
