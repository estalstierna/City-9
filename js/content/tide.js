/* TIDE — the river division. Locks, pumps, barges, drowned basements and the dam crest. The only
   division that works on the water: its signature duty is the canal patrol on the D3 map, with
   its own incidents (sluice, drift). Unlocked by the story, not by the exam: after Chapter 9 (the
   drowned basements) Vigil offers a transfer. Ten duties of its own, a codex entry, a cast.
   Emblem: an anchor over three waves, river blue-green #1F4E5F. Unit portraits: unit-tide-04 / -ofc. */
(function () {
  const pick = G.pick;
  const sup = (s) => G.superiorOf(s).name;
  const mate = (s) => G.partnerOf(s).name;
  const P = (key, name, role, im) => (G.PEOPLE[key] = { name, role, img: im });

  /* ================================================================ CAST */
  G.DIV_CAST = G.DIV_CAST || {};
  G.DIV_CAST.TIDE = {
    chief: { key: 'sluice', short: 'Sluice', img: 'unit-tide-ofc', cap: 'CCA.C9.D3-TIDE-OfC-52470 — "Sluice"' },
    partner: { key: 'skiff', short: 'Skiff', squadName: '"Skiff"', rank: '04', trait: 'steady', bio: 'Your TIDE partner. Has never once been seasick and does not understand people who are.' },
  };
  P('sluice', '"Sluice"', 'TIDE OfC · the locks', 'unit-tide-ofc');
  P('skiff', '"Skiff"', 'TIDE 04 · your partner', 'unit-tide-04');

  /* ================================================================ THE OFFER (after Chapter 9) */
  G.beats.push({
    id: 'tide_offer',
    time: 'morning',
    when: (s) => s.phase === 'union' && s.c9 && s.c9.done && s.div !== 'TIDE' && !s.flags.tide_offered && s.day >= (s.c9.endDay !== undefined ? s.c9.endDay : 0) + 3 && G.rankIdx(s.rank) >= G.rankIdx('04'),
    scene: 'tide_offer',
  });
  G.addScenes({
    tide_offer: {
      checkpoint: true,
      title: 'The Nexus — Vigil’s office',
      enter: (s) => {
        s.flags.tide_offered = true;
        G.unlock(s, 'tide');
      },
      text: (s) => [
        '@portrait assets/img/portraits/vigil.webp|Field Commander Vigil',
        '@say Vigil|You were in the basements. You know what a city does to a river when nobody is watching it. The Authority has decided that somebody should be.',
        '@say Vigil|It is a new division. TIDE. Locks, pumps, the canals, the dam crest, everything on the water. I am told it needs people who have already been underneath it. I am telling you that I would like you to be one of them.',
        '@img assets/img/emblems-tide-cipher.webp|TIDE and CIPHER: the two new divisions',
        '@sys TIDE is a division of its own: a new officer, a new partner, a new board of duties and a canal patrol on the D3 map. You keep your grade, your files and your history. You can stay where you are.',
        s.div && s.div !== 'UNION' ? `You would leave ${s.div}. ${sup(s)} would be told by the end of the week.` : null,
        G.transferWarning(s) ? `@sys ${G.transferWarning(s)}` : null,
      ],
      choices: [
        { t: 'Transfer to TIDE.', tag: 'NEW DIVISION', tagCls: 'duty', fx: (st) => ((st.prevDiv = st.div), (st.mem.tideDemoted = G.demoteForTransfer(st)), (st.div = 'TIDE'), G.fx(st, { merit: 3 }), null), go: 'tide_join' },
        { t: 'Stay where you are. Thank Vigil.', fx: { merit: 1 }, go: 'u_board' },
      ],
    },
    tide_join: {
      title: 'The Lock 3 office',
      enter: (s) => {
        const dc = G.DIV_CAST.TIDE;
        if (s.rel[dc.chief.key] === undefined) s.rel[dc.chief.key] = 0;
        if (s.rel[dc.partner.key] === undefined) s.rel[dc.partner.key] = 20;
        G.unlock(s, 'tide');
      },
      text: (s) => [
        '@img assets/img/d3-map.webp|Canal Quarter, D3',
        'The TIDE office is a hut on the lock island at Lock 3 with a stove, a brass depth gauge and a wall chart of the canals marked in three colours of chalk.',
        `@portrait assets/img/portraits/${G.DIV_CAST.TIDE.chief.img}.webp|${G.DIV_CAST.TIDE.chief.cap}`,
        `@say ${sup(s)}|You are the first one who did not have to be told what a basement does when it fills. Skiff will show you the lock. Do not touch the green handle.`,
        `${mate(s)} nods at you, once, and goes back to oiling a chain.`,
        s.mem.tideDemoted ? `@sys DEMOTION: ${G.RANK_NAMES[s.mem.tideDemoted]} → grade 01. The grades are yours to earn again.` : null,
      ],
      choices: [{ t: 'Take the board.', go: 'u_board' }],
    },
  });

  /* ================================================================ DUTIES (ten) */
  /* T(): a compact duty. first = scene with three options; the third option may be a skill check. */
  const T = (key, name, desc, first, routine, extra) =>
    G.divDuty(Object.assign({ key, div: 'TIDE', name, desc, first, routine: [routine] }, extra || {}));
  const o = (t, out, fx, tag, tagCls) => ({ t, out: [].concat(out), fx, tag, tagCls });
  const c = (t, skill, diff, ok, bad, okFx, badFx, tag, tagCls) => ({ t, tag, tagCls, check: { skill, diff, ok: [].concat(ok), bad: [].concat(bad), okFx, badFx } });

  /* 1. the canal patrol (the boat map): the D3 map with TIDE's own incidents */
  T('tpatrol', 'Canal patrol', 'The canals of D3 on the map: locks, bridges, cellars. Your own incidents turn up there.',
    { title: 'Lock 3 — the skiff', img: 'assets/img/d3-map.webp|Canal Quarter, D3', text: (s) => [`${mate(s)} has the skiff against the lock wall with the engine ticking. The canal is brown and slow.`, `@say ${sup(s)}|The whole of D3 is yours until 18:00. Locks, bridges, cellars. If something floats that should not, it is TIDE’s.`], choices: [{ t: 'Cast off. Walk the canals on the map.', tag: 'PATROL', tagCls: 'duty', fx: (st) => ((st.mem.ptDist = 'd3'), (st.duty.current = 'patrol'), (st.time = 'Day'), null), go: 'pt_start' }] },
    { title: 'Lock 3 — again', text: ['The same skiff, the same grey water, and a lock gate that has started to weep at the seams.'], choices: [{ t: 'Cast off. Walk the canals.', tag: 'PATROL', tagCls: 'duty', fx: (st) => ((st.mem.ptDist = 'd3'), (st.duty.current = 'patrol'), (st.time = 'Day'), null), go: 'pt_start' }] });

  /* 2. lock-keeping */
  T('tlock', 'The night lock', 'Lock 3, 20:00 to 06:00. Who goes through and who waits.',
    { title: 'Lock 3 — 21:40', text: (s) => ['Four barges wait below the lock and two above. The lock takes one at a time and the water takes eleven minutes to move.', `@say ${mate(s)}|CWU coal first by the schedule. The grain barge is sinking at the stern and has not said so.`], choices: [
      o('Coal first, as scheduled.', 'The coal goes through on time. The grain barge’s skipper curses you politely in four languages and bails all night.', { merit: 3 }, 'BY THE BOOK', 'loyal'),
      o('The grain barge first. Fix the schedule afterwards.', 'The barge squeaks through with a hand-width of freeboard. By morning the coal is late and the Works are not pleased.', { cons: 3, merit: -1 }, 'MERCY', 'mercy'),
      c('Run two boats at once, one behind the other, tied.', 'fitness', 5, 'You take both through in one fill. It is not in the book. It works.', 'The hawser snaps and the second boat grinds the lock wall. Nobody is hurt. The wall is.', { merit: 5, xp: { fitness: 1 } }, { hp: -3, merit: -2 }, 'RISK', 'risk'),
    ] },
    { title: 'Lock 3 — a quiet night', text: ['Twelve boats, no incident, and the depth gauge never leaves the green. The stove ticks. Somewhere a heron is watching you work.'], choices: [o('Keep the book. Write it up properly.', 'A tidy night. The log says so.', { merit: 2 }), o('Let the skipper’s kid work the handle for a minute.', 'He pulls it with both hands and looks at the water as if it had obeyed him personally.', { cons: 2 }, 'MERCY', 'mercy')] });

  /* 3. dredge */
  T('tdredge', 'Dredge the drift', 'Pull what the canals bring down: wreckage, carts, and sometimes what is in them.',
    { title: 'The drift line', text: ['A net of rope across the canal below the footbridge has gathered what it always gathers: planks, a bicycle, a crate, a coat with someone in it.'], choices: [
      o('Fish it all out and log the coat.', 'A man in his fifties, no card. JURY gets a file with no name in it. You wash your hands twice.', { merit: 2, cons: -1 }, 'BY THE BOOK', 'loyal'),
      c('Go in after the crate first. It is moving.', 'perception', 5, 'Inside the crate: a nest of medicine bottles in straw, wrapped in a CWU coat. Somebody sent it down the canal on purpose, for someone to find. You find it.', 'Plywood and a dead rat. The coat floats away under the bridge.', { merit: 3, cons: 1 }, {}),
      o('Cut the net loose and let it pass.', 'It all goes on towards the Works. You tell yourself it is not your drift.', { cons: -2, merit: -1 }),
    ] },
    { title: 'The drift line — wreckage', text: ['A door, a cradle, a hundred ration tins from a lorry that went off the bridge. Nobody is in any of it, which is the only mercy of the morning.'], choices: [o('Count the tins and write them off as lost.', 'The Works are one lorry short and told so.', { merit: 2 }), o('Count the tins and leave a dozen on the bank where the children play.', 'They are gone by the evening. The log is a dozen short.', { cons: 3, susp: 1 }, 'MERCY', 'mercy')] });

  /* 4. the floodgate */
  T('tgate', 'The floodgate decision', 'High water on the canal. One district must take it. You choose which.',
    { title: 'Lock 3 — high water', text: (s) => [`The depth gauge is in the red and rising. ${sup(s)} puts the floodgate plan on the table: three gates, one of them has to open, and whatever lies behind it takes the water.`, '@sys The Works hold the rations. The Stacks hold the people. The Hydro culverts can take it, but the dam’s power goes down for an hour.'], choices: [
      o('Open the gate to the Works. Rations are replaceable.', 'The Works’ cellars fill. Six weeks of reserve go brown. The Stacks are dry, and nobody there thanks you.', { merit: 3, cons: -1 }, 'BY THE BOOK', 'loyal'),
      o('Open the gate to the Hydro culverts. Take the power loss.', 'The dam’s output drops for an hour. The Upper Town goes dark. The Stacks and the Works stay dry.', { cons: 4, susp: 3, merit: 1 }, 'MERCY', 'mercy'),
      c('Argue for a partial opening of all three, a little water each.', 'authority', 10, 'It takes forty minutes of shouting and two phone calls. When it is done every district is wet, and no district is drowned.', 'You lose the argument. The Works take all of it.', { merit: 5, cons: 3, xp: { authority: 1 } }, { merit: -1, cons: -1 }, 'RISK', 'risk'),
    ] },
    { title: 'Lock 3 — rain on the roof', text: ['It rains for three days and the gauge sits at amber, which is the colour the Authority does not mind.'], choices: [o('Check every gate by hand.', 'Eleven gates, one sticking. You oil it.', { merit: 2, xp: { fitness: 1 } }), o('Trust the gauge.', 'The gauge is right this time.', {})] });

  /* 5. the barge inspection */
  T('tbarge', 'Barge inspection', 'Board a barge at the Canal Gate and read what it carries against what it says.',
    { title: 'Canal Gate 3 — the barge', text: ['A flat grey barge, the *Dorothea*, from the Works, loaded with sacks. The skipper has all his papers, in order, with the stamp in the wrong corner.'], choices: [
      c('Open the sacks. All of them.', 'perception', 5, 'Under the flour in the third sack: seed potatoes, a coil of copper wire and a child’s drawing of a lambda, scribbled and ashamed. The skipper does not look at you.', 'Flour. All of it flour. The skipper offers you a heel of bread.', { merit: 3, lp: 1 }, { merit: -1 }, 'BY THE BOOK', 'loyal'),
      o('Check the stamp and let him go.', 'You look at the stamp for a long time. Then you give the papers back.', { cons: 1 }),
      o('Detain the skipper for the stamp.', 'JURY takes him. The *Dorothea* is tied to the bank for a week with her sacks.', { merit: 3, cons: -4 }, 'BY THE BOOK', 'loyal'),
    ] },
    { title: 'Canal Gate 3 — the evening barge', text: ['An empty barge, a skipper with a bandaged hand, and the smell of something that is not coal.'], choices: [o('Wave it through.', 'It goes on, riding high.', {}), o('Search the hold.', 'Tar, damp straw, and a very frightened rat.', { merit: 1 })] });

  /* 6. the pump house */
  T('tpump', 'Pump House 4', 'The pumps keep the Canal Quarter above water. They have not been serviced since the war.',
    { title: 'Pump House 4 — 04:00', text: (s) => ['Three pumps in a brick shed, two of them silent. The third is coughing like a man with a cold. Water is coming up the gutter outside, an inch a minute.', `@say ${mate(s)}|GRID says six hours for a new bearing. I say we have forty minutes.`], choices: [
      c('Strip the dead pump for its bearing and fit it.', 'fitness', 10, 'Forty minutes, a split thumbnail and a blasphemy. The coughing pump takes the new bearing and settles to a steady hum. The gutter drains.', 'The bearing is the wrong size. The last pump seizes. You carry buckets until dawn.', { merit: 5, xp: { fitness: 1 } }, { hp: -3, merit: -1 }, 'RISK', 'risk'),
      o('Call GRID. Wait.', 'GRID comes in six hours. The water is in the cellars by then.', { merit: 1, cons: -1 }, 'BY THE BOOK', 'loyal'),
      o('Pass the call to the Canal Quarter. Let the residents run the buckets.', 'They run buckets and cheer your name, and curse GRID’s.', { cons: 3, susp: 1 }, 'MERCY', 'mercy'),
    ] },
    { title: 'Pump House 4 — the hum', text: ['The pumps are running. The shed is warm. You listen to them for a while, the way you listen to a heartbeat.'], choices: [o('Grease the bearings. Write the date on the wall.', 'A small ritual. Somebody will read it in ten years.', { merit: 2 }), o('Sleep for an hour.', 'You wake to find Skiff has covered you with a tarpaulin.', { cons: 1 })] });

  /* 7. the ferry */
  T('tferry', 'The river ferry', 'The dam-crest ferry carries workers and permits. TIDE checks both.',
    { title: 'The ferry stage — 07:00', text: ['Forty workers on the pontoon, each with a permit and a flask. The ferry is rated for thirty-two.'], choices: [
      o('Take the first thirty-two. The rest wait.', 'A queue grows on the stage. Several are late for the shift and docked.', { merit: 3, cons: -1 }, 'BY THE BOOK', 'loyal'),
      c('Run two crossings. Cut the permit check short.', 'authority', 5, 'Two crossings, twelve minutes, forty workers on the far bank and a supervisor who says nothing.', 'A supervisor writes up the short check. You take the mark for the shift.', { merit: 4 }, { merit: -2, susp: 2 }),
      o('Take all forty. Hope for the best.', 'The pontoon sits two hands lower than the waterline. Nobody drowns. Everybody remembers.', { cons: 2, susp: 3, merit: -1 }, 'RISK', 'risk'),
    ] },
    { title: 'The ferry stage — the late crossing', text: ['A woman with a child and a permit for yesterday. The ferry is leaving.'], choices: [o('Stamp the permit as valid. Wave her on.', 'The ferry takes her. A supervisor on the far bank will have a question next week.', { cons: 3, susp: 1 }, 'MERCY', 'mercy'), o('Refuse. The date is the date.', 'She stands on the stage, holding the child, and watches the ferry go.', { merit: 2, cons: -3 })] });

  /* 8. the drowned cellar */
  T('tcellar', 'The drowned cellar', 'A cellar in the Canal Quarter fills from below. People are in it.',
    { title: 'Canal Houses — the stairwell', text: ['The cellar stair of Number 7 is under a metre of grey water and the cellar door is shut. From behind it: knocking, regular, a code of some kind.'], choices: [
      c('Dive the stair and force the door.', 'fitness', 10, 'Four breaths and the door gives. Six people in the dark, holding each other up on a shelf. You take them out two at a time.', 'The door will not move. You surface empty-handed, and keep knocking back until the pumps arrive.', { merit: 5, cons: 4, xp: { fitness: 1 } }, { hp: -4, cons: 1 }, 'MERCY', 'mercy'),
      o('Call the pumps and hold the stair.', 'The pumps take forty minutes. All six are alive. Two of them need HELIX.', { merit: 2, cons: 1 }),
      o('Mark the door and log it. The pumps will come.', 'The log is neat. The knocking stops at 04:00.', { cons: -4, merit: 1 }, 'BY THE BOOK', 'loyal'),
    ] },
    { title: 'Canal Houses — a cellar, again', text: ['A basement flat, a child’s cot floating in the dark and a man standing on a chair in a foot of water, perfectly calm.'], choices: [o('Carry him out.', 'He thanks you for the dryness.', { cons: 2 }), o('Make him sign the evacuation form first.', 'He signs it on the chair. You carry him out.', { merit: 2 })] });

  /* 9. the dam crest */
  T('tdam', 'The dam crest', 'The five-arch dam at Hydro. TIDE reads the spill gates; GRID reads the power.',
    { title: 'The dam crest — spill order', text: ['A spill order has come from the Spire: open Gate 3. The reservoir is high. The gate opens onto the Canal Quarter.'], choices: [
      o('Open Gate 3 as ordered.', 'The canal rises in an hour. The Quarter’s pumps do not keep up. A hundred cellars take water.', { merit: 4, cons: -3 }, 'BY THE BOOK', 'loyal'),
      c('Phone Hydro. Ask them to open Gate 1 instead, onto the empty plain.', 'comms', 10, 'GRID picks up. It takes a lie about a sensor fault. Gate 1 opens. The plain floods. Nobody lives there.', 'The line is bad. The order stands. You open Gate 3.', { merit: 3, cons: 4, susp: 3 }, { merit: 2, cons: -3 }, 'RISK', 'risk'),
      o('Open Gate 3 a quarter at a time and warn the Quarter by radio.', 'A slow flood, a long night and no one lost. The Spire notes the delay.', { cons: 3, susp: 2, merit: 1 }, 'MERCY', 'mercy'),
    ] },
    { title: 'The dam crest — the wind', text: ['Wind up the valley, the reservoir flat and black below you, and the five arches humming faintly like a held note.'], choices: [o('Read every gauge.', 'All in order. You write it down.', { merit: 2 }), o('Look at the water for a while.', 'It looks back.', { cons: 1 })] });

  /* 10. night fog on the river */
  T('tfog', 'River patrol in fog', 'The river at night, fog down. Lights on the water that are not yours.',
    { title: 'The river — 02:00, fog', text: (s) => [`The skiff runs on a compass and ${mate(s)}’s ears. Fog sits on the water like wool. Ahead, on the left bank, a lantern is blinking in a pattern that is not any lock signal.`], choices: [
      c('Close it quietly. Cut the engine and drift.', 'perception', 10, 'Three people on a rowing boat with a sack of leaflets, and a Lambda courier with a sailor’s hands who looks at you and says nothing. You watch them reach the far bank.', 'You drift into the reeds. The lantern goes out. You never see who was there.', { cons: 4, res: 3, susp: 3 }, { merit: 1 }, 'MERCY', 'mercy'),
      o('Light them up and call it in.', 'The searchlight finds a rowing boat. JURY has them by 03:00.', { merit: 4, lp: 2, cons: -5 }, 'BY THE BOOK', 'loyal'),
      o('Ignore it. You did not see a light.', 'The fog lifts at dawn on an empty river.', { cons: 1, susp: 1 }),
    ] },
    { title: 'The river — fog and silence', text: ['No lights tonight. The fog presses on the skiff and every sound comes from the wrong direction.'], choices: [o('Keep the engine low and listen.', 'Nothing. A very long nothing.', { merit: 1 }), o('Sing, quietly, to keep Skiff awake.', 'A hymn nobody has sung in this city for years. Skiff mouths the words, and doesn’t know why.', { cons: 2 })] });

  /* ================================================================ CODEX */
  G.addCodex({
    tide: {
      title: 'TIDE Division',
      body: '<img src="assets/img/uniform-tide.webp" alt="TIDE uniform" loading="lazy"><img src="assets/img/vehicle-tide.webp" alt="TS-3 canal skiff" loading="lazy"><img src="assets/img/emblems/tide.png" alt="TIDE emblem" loading="lazy" style="max-width:240px"><p><i>"A river is only a road that has not been told where to go."</i></p><p>TIDE keeps the city\'s water: the locks, the pump houses, the barges and ferries, the drowned basements and the spill gates of the five-arch dam. Its units wear river blue-green armbands, stained with salt, and an anchor over three waves on the sleeve. They run the skiffs on the canals of the Canal Quarter and read the depth gauge the way other units read faces. Its boat is the <b>TS-3 canal skiff</b>: a flat-bottomed steel boat with a hinged bow ramp, an open cockpit, a caged outboard, a swivel searchlight and a gunwale rack for boat hooks and throw-line. TIDE was formed in the weeks after the Canal Quarter basements flooded; most of its first recruits were already standing in the water.</p>',
    },
  });
  const grp = G.CODEX_GROUPS.find((x) => x.title === 'Divisions');
  if (grp) grp.ids.push('tide');
})();
