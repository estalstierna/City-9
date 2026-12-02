# City 09 // Design Bible

Alla designregler på ett ställe. Del A är **kanon**: en text på engelska att klistra in före en bildprompt, eller att ge en bild-AI som bakgrund. Del B är **mallar** per bildtyp, där bara [hakparenteserna] ska fyllas i. Del C är **kontrollistan** att gå igenom innan en bild godkänns.

Detaljerade prompter för enskilda bilder finns kvar i `docs/style-sheet.md`, och dess avsnitt 5o (promptmallen) pekar hit. Om något skiljer sig gäller den här filen, eftersom den samlar de senaste besluten.

---

## Masterarken: bifoga först

Fyra referensark sammanfattar allt i bild, med reglerna skrivna direkt på arket. Bifoga det ark som hör till bilden du gör, före de andra referenserna:

| Ark | Fil | Använd när bilden visar |
|---|---|---|
| A: The Unit | `assets/img/master-a.jpg` | en vanlig CP-enhet, hjälmen, armbandet, beteckningslappen, emblem, flaggor |
| B: Ranks & Divisions | `assets/img/master-b.jpg` | rang, divisioner, EpU, High Command, VEIL |
| C: People & Machines | `assets/img/master-c.jpg` | medborgare, CWU, kanalceller, Overwatch, Airwatch, Lantern, PT-V |
| D: The City | `assets/img/master-d.jpg` | platser, Spire, dammen, Stacks, Nexus, infrastruktur, 404 |

## Del A: Kanon (klistra in)

```
CITY 09 — DESIGN CANON. Follow every rule below exactly.

WORLD
- City 09: an occupied Eastern-European river city under the Universal Union. A five-arch hydroelectric dam, a dark river, grey Soviet-era apartment blocks ("the Stacks"), and on the far bank a colossal, sheer, blade-like dark metallic SPIRE ribbed with faint cold-blue lines, piercing low cloud.
- Mood: cold, overcast, worn, quiet fear. Brutalist concrete, plastic-taped windows, laundry lines, rooftop antennas, chalk on walls. Never neon cyberpunk, never modern cars, never clean or glossy.
- The resistance mark is a hand-chalked lambda (λ). Civil police NEVER wear a lambda.

GLOBAL STYLE
- Gritty semi-realistic dystopian concept art, painterly realism with crisp linework, subtle film grain.
- Desaturated steel-grey and slate-blue palette, sharp cyan accent #5FC8DD (lenses, status lights, screens).
- Cold overcast light from upper left. No lens flare, no motion blur.
- Worn materials: scuffed ceramic, padded ballistic nylon, oiled leather, chipped enamel, faded canvas.
- Text in images: condensed military stencil capitals, off-white #E8E6DF, spelled exactly as written in quotes. Only the text that is asked for.

CIVIL PROTECTION (CCA) — THE UNIT
- HELMET: off-white to pale bone-grey ceramic full-head gas-mask helmet, a smooth featureless skull dome with a subtle raised seam brow to crown; two large perfectly round eye openings rimmed in thick black rubber with dark smoked lenses that have a faint cyan sheen; a TWO-PART respirator: a round bolted gunmetal respirator plate on the mask at the mouth, and directly beneath it a short round filter canister hanging towards the throat — two stacked discs, as on the approved helmet sheet; ONE rounded earmuff headset cup over the LEFT ear with ONE short stub antenna; dark knit balaclava at the neck seal. Nobody ever sees a unit's face unless the mask is off.
- BODY: dark charcoal-navy padded tactical jacket with a tall zipped stand-up collar; a fitted quilted ballistic vest with three thick horizontal padded ribs and a centre zip; a white vertical rectangular double-bar patch on the left chest; light grey shoulder panels with a thin division-colour edge stripe; two stacked black duty belts with flat brushed-silver buckles, a radio and a pouch with tiny cyan status lights; black gloves with pale grey wrist straps; dark grey-green trousers with a thin side stripe bloused into tall black side-zip boots.
- ARMBAND (left upper arm): a WRAPAROUND cloth band, never a square patch; heavy woven fabric about 10 cm tall, double-stitched edges, black velcro tabs. Layout: small circular embroidered division glyph on the LEFT, "C9:D<district>" in bold stencil in the CENTRE, rank insignia on the RIGHT. Rank bars are always VERTICAL, never horizontal.
- DESIGNATION PATCH: on the left upper arm, directly ABOVE the armband, a small sewn rectangular cloth patch in dark charcoal with a thin overlocked edge, slightly rounded corners, about twice as wide as the armband is tall. Exactly two left-aligned lines of condensed off-white stencil capitals, both the same height, each about half the height of the armband's "C9:D5": line one "CCA.C<city>.D<district>", line two "<DIVISION>-<RANK>-<5 digits>". Nothing else on the patch. Never on the chest, never on the back, never printed on the jacket, never on one line. The district on the armband matches the patch ("C9:D5" with "CCA.C9.D5").
- EMBLEM (every division, same frame): a brushed-steel ring with bevelled edges; the UPPER third of the ring is a separate arc in the division colour; a sharp steel V-chevron points DOWNWARD and breaks through the top of the ring; behind it a faint wireframe globe in dark steel; in the centre a round medallion with the division glyph in bone-white relief; narrow riveted vertical struts either side of the chevron. CCA emblems are ROUND. (Overwatch is hexagonal.)

DIVISIONS — colour (armband, emblem arc, shoulder stripe, officer crest stripe) · glyph · character
- UNION — civil protection blue #2F6FB5 · upright stun baton with two arcs · street patrol, order; rain-darkened, scuffed, upright and watchful.
- HELIX — clinical white #E9EEF0 with teal #3FB8A8 trim (emblem arc teal) · double helix strand · medics; white band on the left forearm, white hard-shell satchel, biogel canisters; clean but with scrubbed-pale old blood.
- JURY — judgement crimson #A3262A · cracked human skull · military police and interrogation; near-black uniform, near-black lenses with a red glint, black leather gauntlets to the elbow, data slate; immaculate, still, severe.
- RAZOR — hardpoint gold #C9A13B · kite shield split by a vertical blade · VIP and hardpoint protection; rigid chest and thigh plates, heavier pauldrons, compact SMG, riot shield; polished, wide-stanced, immovable.
- SPEAR — hazard orange #D9641E · spearhead piercing a broken hazard triangle · assault, 404 quarantine zones; twin side filters instead of one canister, flip-down visor bar, chest rig, shotgun, taped boots; ash, soot, scorch marks, mud to the knees.
- VECTOR — chemical yellow-green #9DB23A · cracked hexagonal cell held shut by a bolted clamp · necrotic containment and research; sealed rubberised suit over the uniform, twin filters, decon lance, specimen case; bleach splashes, chemical stains.
- GRID — burnished copper #B5652E · lightning bolt through a hexagonal nut · infrastructure: forcefields, scanners, conduits, locks; welding visor, copper bands, power cell on the back, multi-driver and diagnostic slate; scorch marks, grease.
- OA (Officer Academy) — command violet #6B4FA0 · three ascending chevrons under a five-point star · officer training; long dark double-breasted greatcoat over the vest, peaked collar with silver pins, single officer belt with cross strap; crisp and tailored.
- VEIL — no colour at all, black on black · an EMPTY medallion (a ring with nothing inside) · officially does not exist; OFFICERS ONLY. Its own helmet, "THE BLANK": a close-fitting matte black shell with NO visible eyes — a flush band of densely perforated black mesh across the eye line that never glows or reflects; no mouth canister, two flat filter cartridges along the jaw; a flush ear disc with a short stub antenna on the left; a gloss-black crest stripe; a faint embossed empty circle on the forehead; a soft black hood. A fitted matte black tactical uniform (softshell jacket, low-profile plate carrier, cargo trousers, knee pads, soft-soled boots) — never a coat. Armband matte charcoal with an empty grey circle, a BLANK centre (no city, no district) and officer rank in dull grey thread; the designation patch is covered by a strip of black tape; the emblem only inside the collar.

RANKS (armband right side; helmet)
- RcT recruit: grey armband, "C9:D5" and "RcT", no bars; no mask — grey training uniform, shaved head.
- Enlisted 05 / 04 / 03 / 02 / 01: division-colour armband with 1 / 2 / 3 / 4 / 5 thin VERTICAL silver bars. Standard helmet, NO crest stripe.
- EpU (Elite Protection Unit, the field elite between the grades and the officers): 1 wide vertical silver bar. Its OWN ARMOURED HELMET: a gunmetal plasteel shell clamped over the ceramic mask — armoured brow ridge, cheek guards, a riveted plasteel collar around the two-part respirator, polished dark steel rings round the lenses, a thin silver line over the crown. A plate carrier with plasteel plates and articulated shoulder guards (division-colour edge); a personal suppressed CP-7 with a holographic sight. Officers give the armoured helmet back for the crest stripe.
- OfC / SqL / DvL (officers): 1 wide vertical silver bar + 1 / 2 / 3 silver five-point stars. Helmet: a crest stripe brow to crown in the division colour, edged both sides with a fine silver line.
- AdC Adjutant Commander / CmD Field Commander / SeC Sectorial Commander (High Command, above divisions): BLACK armband with a gold edge, a gold V-chevron glyph, "C9:D1" in gold, 1 wide gold bar + 1 / 2 / 3 gold stars. Their OWN HELMET (not the bone-white one): a smooth, elongated full-head shell of polished dark graphite with a faceted brow ridge; deep-set round lenses glowing soft warm gold inside thin gold bezels; a narrow VERTICAL mouth grille with five gold slats instead of a canister; a flat round filter disc flush in each cheek; one earmuff cup with a stub antenna on the left; a high rolled black cowl collar. Rank also on the helmet: 1 / 2 / 3 thin gold lines brow to crown. Long black greatcoat with gold piping. Designation patch black with gold text and edge, division field "HC": "CCA.C9.D1" / "HC-CmD-00417". Never a division colour.
- EA (Earth Administrator): no armband, no helmet; shown only as a seal — a gold laurel wreath round the CCA chevron.
- Count bars and stars exactly.

CITIZENS
- BASE: hip-length faded blue-teal denim-like canvas work jacket #3E5F6E, boxy, short mandarin stand collar, a row of seven small dark grey buttons, no breast pockets; dirty off-white crew-neck undershirt; faded dark indigo work trousers; scuffed brown work shoes. Faces undernourished, unsmiling, no makeup, no jewellery.
- CID LABEL: on the wearer's RIGHT chest (left side of the image), a small off-white cloth tape label, "CID" + five digits in black stencil, a tiny barcode beneath. Every citizen has a different number.
- COMMENDED (loyalist): same uniform, newer, fitted, buttoned to the top, pressed; bright white label with a thin gold line; a round enamel commendation pin above the label (gold rim, slate-blue centre, tiny V-chevron); a gold-striped priority ration card.
- UNDER WATCH: older, torn, darned; the CID label overprinted with a red #A3262A diagonal stripe and a small red "OBS"; a large faded red stencilled circle with a slash and "D5" on the back; a grey monitoring band on the left wrist with a blinking cyan light.
- CWU (Civil Workers' Union): an ochre-yellow work jacket #B8902F over the citizen jacket, a grey reflective band, a CWU badge on the chest, and a CID label with a yellow stripe and "CWU". Supervisor: add a small gold chevron on the badge and a peaked cap.
- CANAL CELLS (resistance): citizen clothes worn inside out or patched, scarves and work gloves, mismatched scavenged gear; the lambda is sewn INSIDE the collar, never on an armband.

OVERWATCH (OTA) — military, transhuman, never civil police
- Never the ceramic gas-mask helmet, never cloth armbands. All markings are PAINTED on armour and HEXAGONAL.
- Emblem: a flat-topped graphite hexagon, the Union V-chevron with a circle in its notch, and a narrow horizontal visor slit across it — cyan (infantry), red (elite), gold (command).
- SOLDIER: dark graphite closed helmet with two angular cyan lenses; padded slate-blue and grey armour; one cyan chevron on the shoulder plate; chest stencil "C9-OTA 4471"; pulse rifle with a cyan cell.
- ELITE: white sculpted helmet with one narrow horizontal RED sensor band; white segmented armour, black joints; red chevron and red edge on the shoulder plate; "C9-OTA-E 0019"; red energy cell.
- AIRWATCH: Overwatch's air branch; the hexagon flanked by two swept rotor blades. The SHRIKE gunship: tandem pilot/gunner, coaxial rotors, chin turret, rocket pods, a troop bay amidships with sliding doors on both sides, "AW-S 09-2". Citizens call its rotor sound "the knock".

MACHINES
- PT-V (CCA patrol vehicle): 6x6, wedge nose with a crowd plough, vision slits, roof cupola with scanner mast, blue band, CCA emblem on the doors, "PT-V D5-07".
- OTA transport: same hull, composite armour, one cyan visor slit, remote turret, hexagon emblem, "OTA-T 09-3", no blue.
- SC-9 "LANTERN" scanner drone (GRID): a slim vertical HEXAGONAL body about 60 cm tall in gunmetal ceramic; two ducted fans on short arms with copper cowlings; a rotating collar of SIX slit lenses (cyan patrol / red alert); a camera turret with an iris underneath; a flash bar of FOUR xenon cells; a whip antenna and speaker grille on top. Never a sphere with one big lens.

THE NECROTIC (404 zones)
- An original infection, not crabs or head-parasites. It enters through a bite and grows along the spine: grey, fibrous, like wet ash and lichen. It NEVER glows.
- EARLY: grey threads spreading from a bite; the host still looks like a person. MIMIC: the growth has split the back; the host repeats the last voice it heard. BLOOM: head and shoulders fused into a hood of grey plates; it stands still, listening. No gore close-ups.

THE MAN FROM CITY 17
- Never named, never shown with a face. On broadcast screens only as a heavily blurred figure in a dark doorway with the caption "ANTICITIZEN ONE".

NEVER
- The words "Half-Life", "Combine", "Metrocop" or any existing game's names, logos, characters, exact designs or insignia.
- Logos of real brands. Neon cyberpunk. Cartoon or anime style. Gore.
- A single respirator canister on a civil police helmet: it is always two stacked discs (plate + filter beneath). Exceptions: SPEAR and VECTOR wear twin filters at the sides of the jaw; High Command has the gold grille; VEIL has jaw cartridges. CIPHER wears a headset cup on BOTH ears (one on each side), a whip antenna from the back of the dome and a tiny red record lamp on the right temple; TIDE has the standard helmet with salt crust.
- A lambda on anything a unit wears. A face on a masked unit. A designation on the chest, the back or on one line. Horizontal rank bars.
```

---

## Del B: Mallar per bildtyp

Alla mallar slutar med en STYLE-rad och en DO NOT-rad. Bilagorna listas numrerade, och prompten hänvisar till dem som FIRST, SECOND, THIRD … attached image.

### B1. Enhetsporträtt (maskerad, 4:5)

**Bifoga:**
1. `portraits/mira.jpg` (bara ljus, utsnitt och bakgrund)
2. `ranks-enlisted.jpg` eller `ranks-command.jpg`
3. `uniform-<division>.jpg`

```
Head-and-shoulders personnel file portrait of a masked civil police unit of the [DIVISION] division, grade [RANK], in the exact framing, lighting and background of the FIRST attached portrait: plain near-black background, flat cold light, a faint [division colour] rim light. Use the FIRST image ONLY for lighting, framing, background and rendering style.

POSE: body turned about 25 degrees so the LEFT shoulder and upper arm face the camera, head [straight / slightly tilted], helmet centred in the frame with a little space above it. [One gesture or held object.]

HELMET — from the [RANK] column of the SECOND attached image: [standard, no stripe | EpU: polished dark steel lens rings and a thin silver line over the crown | officer: a [colour] crest stripe brow to crown edged with fine silver lines | command: NOT this helmet — use the High Command helmet from command-sheet.jpg, see canon]. Round black-rimmed lenses with a faint cyan sheen; the TWO-PART respirator (a round bolted plate on the mask and a short filter canister hanging directly beneath it — two stacked discs); ONE earmuff headset cup over the LEFT ear with ONE short stub antenna. [Division helmet detail.] [One wear mark that makes this unit unique.]

UNIFORM — from the THIRD attached image: [division uniform in one sentence].

ARMBAND — a cloth band around the left upper arm (NOT a square patch): [colour + hex], the [glyph] glyph on the left, "C9:D[district]" in [off-white / charcoal] stencil in the centre, and on the right EXACTLY [rank insignia, e.g. "TWO thin VERTICAL silver bars" / "ONE wide vertical silver bar followed by EXACTLY ONE silver five-point star"].

DESIGNATION PATCH: on the left upper arm, directly above the armband, a small sewn rectangular cloth patch in dark charcoal with a thin overlocked edge, slightly rounded corners, about twice as wide as the armband is tall. Exactly two lines of condensed off-white stencil capitals, left-aligned, both the same letter height, each about half the height of the "C9:D[district]" lettering: line one "CCA.C9.D[district]", line two "[DIV]-[RANK]-[5 digits]". Nothing else on the patch. Check every digit: [the code again].

DO NOT include: the designation printed directly on the jacket, on the chest or on one line; [wrong number of bars/stars]; horizontal bars; a walkie-talkie or tall antenna; any visible face; a lambda; logos of real brands; characters from existing games.

STYLE: gritty semi-realistic dystopian portrait, painterly realism, desaturated charcoal palette with [division colour] accents, subtle film grain, all text sharp and correctly spelled.
```

### B2. Medborgarporträtt (oförklädd, 4:5)

**Bifoga:**
1. ett maskerat porträtt, t.ex. `portraits/granite.jpg` (bara stil)
2. `citizen-base.jpg`, `citizen-commended.jpg`, `citizen-watch.jpg` eller `citizen-cwu.jpg` (bara kläder)

```
Head-and-shoulders portrait of [name], [age, gender], a citizen of an occupied dystopian Eastern-European city, facing the camera straight on, centred against a plain near-black background, lit like a registration photograph. Use the FIRST attached portrait ONLY for lighting, framing, background and rendering style. Do NOT copy any face, hair, age, gender, expression or clothing from it. This is a completely different person.

FINGERPRINT: [face shape]; [nose]; [eyes: colour, shape, spacing]; [skin and origin]; [one distinguishing mark: scar, birthmark, gap tooth, prominent ears]; [hair and beard]. Expression: [one line].

CLOTHING — from the SECOND attached image, clothing and markings only, not the face: [base / commended / under watch / CWU, one sentence]. On the wearer's RIGHT chest (left side of the image), the off-white cloth label "CID [five digits]" with a tiny barcode [+ variant marking]. Check every digit: [CID].

DETAILS: [one hand or object that tells their story].

LIGHTING: flat, cold, slightly overhead registration-booth light, soft shadows under the eyes, a faint cyan rim light at the edges.

DO NOT include: the face of any person in the attached images; makeup; jewellery; a smile; logos of real brands; characters from existing games.

STYLE: gritty semi-realistic dystopian portrait, painterly realism with crisp detail, desaturated steel-grey and faded blue-teal palette, subtle film grain, believable unglamorous skin, all text sharp and correctly spelled.
```

### B3. Konceptark: föremål, fordon, drönare, grupp (16:9)

**Bifoga:**
1. `master-a.jpg` (layout, typsnitt, papper)
2. emblem- eller insigniereferensen
3. en uniform eller ett föremål för skala

```
A single wide concept design sheet for "[NAME]", [one line: what it is and who uses it] in City 09. Presented like a production art-bible page: clean modular grid, thin ruled borders, weathered warm-grey paper, numbered panel headers and short callouts in condensed off-white stencil type — match the layout, typography and rendering of the FIRST attached image.

DESIGN: an original design, NOT [the obvious existing design to avoid]. [Shape, materials, colours with hex, the 3–5 features that define it, with exact counts.]

01 "[VIEW]" — [...]
02 "[VIEW]" — [...]
03 "[DETAIL]" — [...]
04 "[VARIANTS / MODES]" — identical design, only [what changes], each labelled.
05 "SCALE" — beside a civil police unit and a citizen.
06 "MARKINGS" — [emblem from the SECOND image, stencil names and codes].

TITLE BANNER on a charcoal strip: "[TITLE]", thin [colour] rule beneath.
FOOTER: palette swatches labelled — [hex NAME, …] — and the note "[CODE] — REV 1".

ACCURACY: the design must be identical in every panel. [Exact counts.] Keep every label and code exactly as written.

STYLE: gritty semi-realistic dystopian concept art, production design sheet quality, Eastern-European brutalist occupation aesthetic, cold overcast lighting from upper left, desaturated steel-grey palette with [accents], worn textures, crisp linework under painted rendering, subtle film grain, all text sharp and correctly spelled.

DO NOT include: [what it must not look like]; the words "Combine" or "Half-Life"; logos of real brands; designs or characters from existing games.
```

### B4. Uniformsark (16:9)

**Bifoga:**
1. `uniform-union.jpg` (grundsnittet)
2. emblemet för divisionen som en egen bild
3. armbandsarket

```
Costume design turnaround sheet of a dystopian civil police [role] of the "[DIVISION]" division, full body, front, side and back views in a neutral A-pose, plus detail insets and an equipment row, on a neutral warm-grey background. Title on a charcoal strip: "CIVIL PROTECTION — [DIVISION] DIVISION — [ROLE] UNIFORM". Match the base cut of the FIRST attached image.

HEAD: [helmet per rank, see canon] [division helmet details].
UPPER BODY: [base jacket and vest] + [division changes]. Shoulder panels with a thin [colour + hex] edge stripe. Right sleeve: the emblem from the SECOND attached image copied EXACTLY as a flat embroidered patch — never redrawn.
ARMBAND: [as B1]. DESIGNATION PATCH: [as B1].
WAIST, HANDS, LEGS: [...].

EQUIPMENT ROW: the items stand in one straight row, evenly spaced, at the same scale, each with clear space around it. Directly beneath EACH item, on the same baseline, a short label in small condensed off-white stencil capitals, spelled exactly as listed: [ITEM — "LABEL", …]. Every item has exactly one label.

DETAIL INSETS: armband, sleeve patch, [two division details].
CHARACTER AND WEAR: [how this division wears its uniform; posture].

DO NOT include: unlabelled equipment; the designation printed on the jacket; horizontal rank bars; [division-specific mistakes]; logos of real brands; characters from existing games.

STYLE: gritty semi-realistic dystopian concept art, production design sheet quality, Eastern-European brutalist occupation aesthetic, cold overcast lighting from upper left, desaturated steel-grey palette with [colour] accents, crisp linework under painted rendering, subtle film grain, clean orthographic presentation, all text sharp and correctly spelled.
```

### Regler för uniformsark (lärdom från JURY Rev 2, 2026-12-02)

Bildverktyget börjar hitta på när ett ark innehåller för mycket. Följ detta för **alla** uniform- och divisionsark:
1. **En grad, en figur** per ark. Andra grader (EpU, officer, DvL) får egna ark. EpU har sitt eget ark (`uniform-epu.jpg`) och tas inte med i divisionsarken.
2. **Ett armband och ett beteckningsmärke** per ark, aldrig tre i rad. Rangstrecken står i texten, exakt antal.
3. **Ingen jämförelsepanel** ("CONTRAST" mot en annan division). Den ger påhitt i båda figurerna.
4. **Emblemet kopieras exakt** från den bifogade bilden. Skriv alltid en uttalad EMBLEM-regel: *copy it exactly, never invent, redraw, simplify, mirror or recolour; if unclear, copy the attached image as closely as possible*. Den gäller både ärmmärket och emblempanelen.
5. **Max fyra bilagor**: grundsnitt (`uniform-union.jpg`), emblem, armbandsreferens (`ref/armband-<division>.jpg`) och `master-a.jpg` sist. Beskriv vapen i text i stället för att bifoga arket.
6. **Högst sex paneler**: turnaround, hjälm, armband och märke, emblem, utrustning (en rad, en etikett per föremål), detaljer.
7. **Hjälmpanelen:** skriv uttryckligen att hörselskyddet med antennen (VÄNSTER öra) och den tvådelade andningsdelen syns i *varje* vy, även profilen. Bildverktyget tappar annars hörselskyddet i sidovyn (hände på JURY Rev 3, rättades i omgenerering).
8. Lägg alltid in en **DO NOT include**-rad som förbjuder det som just gått fel i förra versionen.

### B5. Miljöscen (16:9)

**Bifoga:**
1. huvudpersonen eller -föremålet
2. uniform eller medborgarark (bara kläder)
3. `env/e01-city.jpg` (alltid sist: palett och atmosfär)

```
Cinematic concept art of [place] at [time and weather], in the palette and atmosphere of the [LAST] attached image. [Setting in two sentences: architecture, light, one detail that makes it City 09.]
[Figures, each tied to an attached image: "the girl from the FIRST attached image — same face, …", "civil police units in the uniform of the SECOND attached image".]

ARMBAND and DESIGNATION PATCH (only if units are close enough to read): [as B1, short].

Mood: [one line].
STYLE: gritty semi-realistic dystopian concept art, cinematic matte painting, Eastern-European brutalist occupation aesthetic, desaturated steel-grey and slate-blue palette with sharp cyan accents, atmospheric haze, subtle film grain, high detail.
DO NOT include: neon cyberpunk signs, modern cars, readable text other than [the intended text], a lambda on police uniforms, logos of real brands, characters from existing games.
```

### B6. Emblem (1:1, gör alltid först)

```
A single circular military emblem for the "[DIVISION]" division of a dystopian civil police force, centred on a plain neutral background, flat front view, high detail. A brushed-steel ring with bevelled edges; the UPPER third of the ring is a separate arc in [colour + hex]; a sharp steel V-chevron points DOWNWARD and breaks through the top of the ring; behind it a faint wireframe globe of latitude and longitude lines in dark steel; in the centre a round inset medallion with [glyph] in bone-white relief; narrow riveted vertical struts either side of the chevron.
DO NOT include: text, a hexagon, a skull unless the glyph is JURY's, the real biohazard symbol, logos.
STYLE: gritty semi-realistic, machined metal and enamel, cold light from upper left, subtle film grain.
```

### B7. Armband (3:2)

**Bifoga:**
1. `armbands.jpg`
2. `ref/02-armband.jpg` (rangexemplet)

```
Product-style flat lay reference image of ONE military cloth armband on a neutral warm-grey background: shown large and flat from directly above, and beneath it a smaller view of the same band wrapped around an upper arm in a dark padded sleeve. MATCH THE FIRST ATTACHED IMAGE EXACTLY in band width, heavy woven fabric, double-stitched edges, black velcro tabs and layout: glyph on the LEFT, "C9:D[district]" in the CENTRE, rank on the RIGHT.
[Colour + hex, fabric finish.] Glyph: [glyph]. Centre text "C9:D[district]" in [off-white / charcoal] stencil. Rank: EXACTLY [insignia], VERTICAL.
LABEL beneath, in bold condensed off-white stencil: "[DIVISION]".
DO NOT include: horizontal bars; extra or misspelled text; logos.
STYLE: realistic fabric texture and stitching, clean product lighting from upper left, desaturated palette, all text sharp and correctly spelled.
```

### B8. Ansiktsark för minispel (12 ID-foton)

```
A 4x3 grid of twelve identity registration photographs of different [citizens / CWU workers / commended citizens / canal-cell anticitizens], each head and shoulders, facing straight on, plain near-black background, flat cold registration light, identical framing and scale in every cell. Use the FIRST attached image ONLY for layout, lighting and rendering; do not copy any face from it.
Each person is clearly different: [list 12 one-line fingerprints: gender, age, face, hair, one mark]. All wear [the clothing variant from the SECOND attached image, clothing and markings only]. No text, no labels, no numbers in the image.
DO NOT include: the same face twice; smiles; makeup; the face of any person in the attached images.
STYLE: gritty semi-realistic dystopian portrait, painterly realism, desaturated palette, subtle film grain.
```

---

## Del C: Kontrollista innan en bild godkänns

1. **Patch:** sitter den ovanför armbandet, i två rader, med rätt stad, distrikt, division, rang och fem siffror?
2. **Armband:** är det ett band runt armen? Stämmer glyfen till vänster, "C9:D_" i mitten och rätt antal stående streck och stjärnor till höger? Stämmer distriktet med patchen?
3. **Hjälm:** har manskap ingen rand? Har officerare en rand i divisionsfärg med silverkant? Har ledningen grafit och guld? Finns exakt en hörlurskåpa med kort antenn, på vänster öra?
4. **Division:** stämmer färgen med hexkoden? Finns divisionens kännetecken med (HELIX underarmsband, JURY handskar, RAZOR plåtar, SPEAR dubbla filter, VECTOR dräkt, GRID koppar och kraftcell, OA kappa)?
5. **Ingen lambda** på något en enhet bär, och **inget ansikte** under en mask.
6. **Medborgare:** sitter CID-etiketten på bärarens högra bröst (vänster i bild), och är numret unikt?
7. **Overwatch:** är formerna sexkantiga och målade, utan tygarmband och utan CCA-hjälm?
8. **Text:** finns bara den text som efterfrågades, och är den rätt stavad?
9. **Ingen kopia** av befintliga spel, och inga varumärken.
10. **Porträtt:** sitter hjälmen eller ansiktet centrerat med luft ovanför, som Vigil och Censor?
