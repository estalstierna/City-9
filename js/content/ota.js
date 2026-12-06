/* OVERWATCH DIVISIONS — the Transhuman Arm of City 9's garrison, six branches (Rev 1).
   The player is Civil Protection and never becomes OTA; the divisions are met, read about and avoided.
     SENTINEL  guards the Administrator, the Commander and the edge of the city. Flagged up more than any other.
     ECHO      the standard unit. Kept in stasis until there is a crisis.
     KING      Elite only. Leads squads of Echo.
     RANGER    sniper. Sent against rebel targets. Rarely seen.
     GHOST     stealth. Sniper rifle and silence. Almost never seen.
     MACE      shotgunners. Breachers; lead fireteams in the sewers unless a King is present.
   Art: assets/img/ota-div-sigils.webp, ota-div-markings.webp, uniform-ota-<div>.webp (sheets),
        portraits/ota-<div>.webp (front figure), emblems/ota-<div>.webp (sigil).
   Where they are met (all one-off sightings through G.otaSight):
     Sentinel  Chapter 8 (Morow's train), Chapter 15 (the Spire corridor)
     Echo+King Chapter 11 (the Overwatch transport at the Nexus)
     Mace      Chapter 12 (the uprising at Nova Prospekt)
     Ranger    night patrol ("A glint on the roof")
     Ghost     night patrol ("Nobody in the doorway")
   Sightings only exist before the siege (the garrison is withdrawn in Chapter 11). */
(function () {
  const DIVS = {
    sentinel: { n: 'SENTINEL', code: 'C9-OTA-S', col: 'cyan' },
    echo: { n: 'ECHO', code: 'C9-OTA-E', col: 'cyan' },
    king: { n: 'KING', code: 'C9-OTA-K', col: 'red and white' },
    ranger: { n: 'RANGER', code: 'C9-OTA-R', col: 'cyan' },
    ghost: { n: 'GHOST', code: 'C9-OTA-G', col: 'steel grey' },
    mace: { n: 'MACE', code: 'C9-OTA-M', col: 'hazard orange' },
  };
  G.OTA = DIVS;
  /* seeing a unit: unlocks its entry and the overview */
  G.otaSight = (s, k) => {
    if (!DIVS[k]) return;
    G.unlock(s, 'ota_' + k);
    G.unlock(s, 'otadivisions');
  };
  const fig = (k) => `<img src="assets/img/portraits/ota-${k}.webp" alt="${DIVS[k].n}" loading="lazy" style="max-width:260px">`;
  const sig = (k) => `<img src="assets/img/emblems/ota-${k}.webp" alt="${DIVS[k].n} sigil" loading="lazy" style="max-width:220px">`;
  const sheet = (k) => `<img src="assets/img/uniform-ota-${k}.webp" alt="${DIVS[k].n} uniform" loading="lazy">`;
  const entry = (k, quote, body) => ({ title: `Overwatch — ${DIVS[k].n}`, body: `${sheet(k)}${fig(k)}${sig(k)}<p><i>${quote}</i></p>${body}` });

  G.addCodex({
    otadivisions: {
      title: 'Overwatch divisions',
      body: `<img src="assets/img/ota-div-sigils.webp" alt="Overwatch division sigils" loading="lazy"><img src="assets/img/ota-div-markings.webp" alt="Overwatch division markings" loading="lazy"><p>The Transhuman Arm of the garrison is split into six divisions, and each wears its own sigil: the Overwatch hexagon with a mark inside it. <b>Sentinel</b> guards. <b>Echo</b> is the line. <b>King</b> leads. <b>Ranger</b> and <b>Ghost</b> shoot from where nobody can see them. <b>Mace</b> breaks doors.</p><p>The sigil is painted on the shoulder plate and stencilled on the chest plate with the unit code: <b>C9-OTA</b>, a letter for the division, a number. Overwatch wears no cloth, so there are no armbands to read. Learn the plates. A Civil Protection unit that can tell a Sentinel from an Echo across a street knows how long it has to step aside.</p><table class="codes"><tr><td>S</td><td>Sentinel</td><td>cyan</td></tr><tr><td>E</td><td>Echo</td><td>cyan</td></tr><tr><td>K</td><td>King</td><td>white and red</td></tr><tr><td>R</td><td>Ranger</td><td>cyan, thin rim</td></tr><tr><td>G</td><td>Ghost</td><td>steel grey, no light</td></tr><tr><td>M</td><td>Mace</td><td>hazard orange</td></tr></table>`,
    },
    ota_sentinel: entry('sentinel', '"Nobody has ever seen a Sentinel leave a door."', '<p>The Sentinels guard. They stand at the office of the Administrator, at the door of the Sectorial Commander and at the Commander’s side, and a second kind of Sentinel stands at the outskirts of the city, in watchtowers and on the road, scouting for the resistance. They are the Overwatch units most often seen by citizens, and so the units most often <b>flagged</b> by them. Their armour is the standard graphite with an extra chest plate and a crest ridge along the helmet, and many carry a tall ballistic shield on the back with the sigil on its face: a ring in a ring between two pillars, a gate. Cyan, one chevron on the shoulder plate. Code <b>C9-OTA-S</b>.</p>'),
    ota_echo: entry('echo', '"They are not asleep. They are waiting to be told what the hour is."', '<p>Echo is the standard Overwatch unit, the one a city means when it says <i>soldiers</i>. They are deployed when there is a crisis and stay in stasis for most of the rest. A small chain at the left chest strap carries a <b>stasis tag</b>: a flat graphite tag with a single cyan light that says how long the unit has been awake. Sigil: the chevron three times, shrinking, because a unit is only ever the echo of a larger order. Cyan, one chevron on the shoulder plate. Code <b>C9-OTA-E</b>.</p>'),
    ota_king: entry('king', '"The King does not speak to the squad. The squad is the King."', '<p>King is the Elite branch’s leading division, and the only one on the board in white. A King leads squads of Echo, carries a radio on the shoulder and a flat red tactical display on the forearm, and wears three small crown points on the helmet crest. Two chevrons on the shoulder plate, in red. Where a King is present it commands the squad; a Mace or any other unit leading a fireteam steps back. Sigil: the red chevron with three points above it. Code <b>C9-OTA-K</b>.</p>'),
    ota_ranger: entry('ranger', '"If you can see the Ranger it is because the Ranger wants you to see someone else."', '<p>Rangers are the Overwatch snipers, sent against rebel targets from roofs and tower windows. They almost never come down. A Ranger wears lighter armour, a graphite cloak over the shoulders, and a single extended scope lens in front of the visor, and carries a long rifle with a bipod and a cyan cell. Sigil: a scope reticle, a ring with four ticks and a line through it. Code <b>C9-OTA-R</b>. Civil Protection units who work the night shift will sometimes see a point of cyan on a roof ridge. The regulation is to look the other way.</p>'),
    ota_ghost: entry('ghost', '"A Ghost is the one thing the lenses are not wrong about."', '<p>Ghosts are Overwatch’s stealth operatives, used where a Ranger would be too visible. They share the sniper training and the sniper rifle, and wear matte graphite with no lights at all: a dull visor slit, soft boots, a dark cowl. Even the energy cells are grey. Sigil: the same hexagon and chevron as the others, drawn in outline only, because a Ghost is the unit that is not on the plate. Code <b>C9-OTA-G</b>. There is no regulation for them. There is only the rumour that a Ghost goes through a quiet street and the street stays quiet.</p>'),
    ota_mace: entry('mace', '"Knock once. Then it is a Mace’s door."', '<p>The Maces are Overwatch’s breachers, the shotgunners of the Transhuman Arm. They go through doors and down into the sewers, and lead a fireteam there unless a King is with it. Heavy front plate with a hazard-orange rim, oversized shoulder plates, two flash grenades on the chest strap and a short spiked mace-baton on the hip, and a breach shotgun with a cyan cell. Sigil: a chevron with a spiked circle above it. Code <b>C9-OTA-M</b>.</p>'),
  });
  const grp = { title: 'Overwatch', ids: ['otadivisions', 'ota_sentinel', 'ota_echo', 'ota_king', 'ota_ranger', 'ota_ghost', 'ota_mace'] };
  /* other content files edit CODEX_GROUPS by index while the scripts load, so slot the group in afterwards */
  const place = () => {
    const at = G.CODEX_GROUPS.findIndex((g) => g.title === 'The Universal Union');
    G.CODEX_GROUPS.splice(at < 0 ? G.CODEX_GROUPS.length : at + 1, 0, grp);
  };
  document.readyState === 'complete' ? place() : window.addEventListener('load', place);

  /* Chapter 8: Morow arrives with her guard */
  G.extend('c8_start', {
    text: (lines) => {
      lines.push('@portrait assets/img/portraits/ota-sentinel-bust.webp|SENTINEL — C9-OTA-S 0112, the Administrator’s guard');
      lines.push('The two Overwatch soldiers behind Morow are not the ones you have seen on the road. Heavier plate, a ridge along the helmet, a ring in a ring on the shoulder. Sentinels. They stand either side of the car door, and they do not look at anything that is not her.');
      return lines;
    },
    after: (s) => G.otaSight(s, 'sentinel'),
  });
  /* Chapter 12: the uprising brings a breach squad */
  G.extend('np_alarm', {
    text: (lines) => {
      lines.push('@portrait assets/img/portraits/ota-mace-bust.webp|MACE — C9-OTA-M 0340, breach squad');
      lines.push('At the north gate a transport settles on its springs and six figures come down the ramp in heavy plate with orange on the rims. Maces. One carries a baton with a spiked head. They do not ask the Wardens anything. They go in at a walk.');
      return lines;
    },
    after: (s) => G.otaSight(s, 'mace'),
  });
  /* Chapter 15: the Spire corridor */
  G.extend('c15_start', {
    text: (lines) => {
      lines.push('Along both walls of the corridor, every ten paces, a Sentinel stands with its shield grounded. A cyan eye in the gold line of the floor follows you as you pass. None of them turns its head.');
      return lines;
    },
    after: (s) => G.otaSight(s, 'sentinel'),
  });
})();
