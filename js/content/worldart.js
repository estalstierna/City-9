/* WORLD ART — codex entries for the city's own paper and screens: propaganda, citizen documents,
   the mask's view, the broadcast screen and the Sector hall. (The pictures are also used in scenes.) */
(function () {
  G.addCodex({
    propaganda: {
      title: 'Propaganda',
      body: '<img src="assets/img/propaganda.webp" alt="Civil Protection posters" loading="lazy"><p>The Union speaks to the city in four voices, and puts all four on the same wall. <b>ORDER IS COMFORT</b> shows the mask as a calm hand held open. <b>YOUR NUMBER KEEPS YOU SAFE</b> is a grid of identical cards with one picked out in cyan. <b>THE MASK IS A SHELTER</b> is for recruits: a shaved head, a hand on a shoulder. <b>A QUIET STREET IS A KIND STREET</b> is an eye behind a dark lens, and it is the one the Stacks remember. Posters are pasted over each other and over chalk; a poster that is torn down is replaced by morning.</p>',
    },
    citizendocs: {
      title: 'Citizen documents',
      body: '<img src="assets/img/citizen-docs.webp" alt="Citizen documents of City 09" loading="lazy"><p>A citizen is the sum of their paper. The <b>ration card</b> is a punched grid: a tier, a barcode, and a square gone for every day. The <b>curfew notice</b> says 20:00 to 06:00 and means it. A <b>relocation notice</b> has a red band and a sector, and no appeal line. The <b>bulletin</b> prints what the Union would like known. A <b>penalty slip</b> has ten boxes; three are inked. A <b>travel permit</b> is a card with a photograph and a stamp that says approved, or does not.</p>',
    },
    maskview: {
      title: 'The mask’s view',
      body: '<img src="assets/img/env/e66-mask-hud.webp" alt="The view through the mask" loading="lazy"><p>Through a Civil Protection helmet the street is two round lenses in black rubber, a faint smoked tint, and a thin cyan overlay: corner brackets, a ring of tick marks, a heartbeat trace and a radio waveform. Stopping a citizen puts a frame round their face and a CID beside it. The lenses mist at the edge when the wearer breathes. The overlay is not a courtesy: it is how the city sees the unit while the unit sees the city.</p>',
    },
    broadcast: {
      title: 'The broadcast screens',
      body: '<img src="assets/img/env/e64-broadcast-plaza5.webp" alt="The broadcast screen on Plaza 5" loading="lazy"><p>Every plaza has one: a screen three storeys high on a concrete gantry with speaker horns and a standing crowd under it. The Administrator addresses the district from them at fixed hours, calm, composed, looking straight out. Attendance is not compulsory. It is noticed.</p>',
    },
    sectorhall: {
      title: 'The Sector hall',
      body: '<img src="assets/img/env/e65-spire-hall.webp" alt="High Command operations hall in the Spire" loading="lazy"><p>In the Spire, above the Nexus and the dam, there is a hall of black graphite and gold where the High Command meets round a table with the city laid out on it in cyan lines. Three red markers, always. Few units have seen it. Fewer have been asked to sit down.</p>',
    },
    ccaflag: {
      title: 'The Civil Authority: flag and mark',
      body: '<img src="assets/img/cca-identity.webp" alt="The Civil Authority: flag, banner, mark and slogans" loading="lazy"><p>The flag of the Civil Authority is a black field with a thin gold border, rays of gold and off-white radiating from a point near the foot, the gold <b>Union mark</b> in the middle (a downward chevron with an open ring above its centre) and the stencilled letters <b>C.C.A.</b> beneath. It hangs from street poles, over government doors and on the walls of every precinct. The mark appears alone on stamps, plaques, pins and notice boards. It is never shown with a lambda, and nothing else is ever shown with it.</p>',
    },
    cityflag: {
      title: 'The city flag of City 09',
      body: '<img src="assets/img/city-identity.webp" alt="City 09: flag, banner, mark and slogans" loading="lazy"><p>The city has a flag of its own, and it is not the Authority’s. A deep-blue field with a large stencilled <b>09</b>, the black needle of the Spire, the five arches of the dam in silhouette, a white wavy line for the river and a cyan stripe at the foot. It hangs from the old government buildings, on bridge plaques, street signs and manhole covers. Its slogans are the city’s own: <i>One city. One river. The dam holds. Work keeps the lights on. The Spire watches.</i> The last one is not on any sign the citizens made.</p>',
    },
    labour: {
      title: 'Labour Units (ULU)',
      body: '<img src="assets/img/ulu-sheet.webp" alt="Union Labour Unit, ULU" loading="lazy"><p>Not every citizen who disappears goes to a cell. Some go to the Union’s converted-labour wards and come out as <b>ULUs</b>: thin, grey, stooped, sexless, with the face shut down, the forearms replaced by pneumatic clamps and a cargo frame bolted to the spine. A steel collar carries the number. They carry, haul and fasten, slowly, until they stop. They do not speak, resist or look at anything. They are still, unmistakably, people. Units are told not to touch them.</p>',
    },
    walker: {
      title: 'The Walker (UW-4)',
      body: '<img src="assets/img/walker-sheet.webp" alt="The Union UW-4 Walker" loading="lazy"><p>Nine metres at the shoulder, four long jointed legs wrapped in tendon-cable, a pale riveted carapace and a ribbed neck ending in a single cyan lens: the <b>UW-4 Walker</b> is built as much as bred. A pulse cannon hangs under the belly. It walks slowly and never runs, and it is only ever sent where the Union has decided that a city does not need an argument. Citizens say it does not make a sound until it is already above you.</p>',
    },
  });
  const g = (t) => G.CODEX_GROUPS.find((x) => x.title === t);
  g('City 9').ids.push('propaganda', 'citizendocs', 'broadcast', 'cityflag');
  g('The Universal Union').ids.push('maskview', 'labour', 'walker');
  g('Civil Protection').ids.push('sectorhall', 'ccaflag');
})();
