# Formværk CAD

Parametrisk 3D-tegneprogram til Home Assistant – kører i Home Assistant og åbnes i browseren på PC, tablet eller telefon.

Al 3D-beregning sker i browseren på den enhed, du bruger. Home Assistant viser kun appens filer og gemmer projekterne, så serveren ikke belastes.

## Sådan arbejder man
1. **Tegn** en flad form med mål – på et plan eller direkte på en flade på emnet.
2. **Giv den form**: træk i pilen for at give højde, drej den rundt om en akse, eller forbind to tegninger.
3. **Bearbejd**: bor huller, rund kanter, skriv tekst, og gentag i rækker eller i ring.
4. **Gem** som CAD-fil (STEP), eller **gem til 3D-print** som 3MF eller STL.

Klik på en flade, en kant eller en skitse, så viser Formværk, hvad man kan gøre med netop den. Alle værktøjer virker ens: panel til højre, direkte visning på emnet, og **Færdig** eller **Annuller**.

## Det kan den
- **Startside** med otte skabeloner, der kan rettes til egne mål.
- **Skitser**: linjer, rektangler, cirkler, mangekanter, langhuller og runde hjørner. Fanger selv hjørner, midter og kanter. Klik på et mål, og skriv det rigtige tal. En form inde i en anden bliver til et hul.
- **Giv form**: ekstrudér, drej, forbind (fra rund til firkantet med justerbart løb), kasse, cylinder, kegle og kugle.
- **Huller** til M-skruer og træskruer – lige, undersænket eller forsænket – med afstand til kanterne.
- **Træk flade** ud eller ind med pilen. Huller i fladen følger med åbne, eller lukkes ved at klikke i dem.
- **Afrund og affas** én kant, flere eller hele emnet. Kanter, der ikke kan få målet, vises, og man vælger, om de skal være skarpe eller størst mulige. Er der trukket i en flade, følger rundingen med kanten.
- **Tekst** på en flade eller rundt om en cylinder, indgraveret eller ophøjet.
- **Rækker, ring og spejling.** **Mål** og **snit** til at kontrollere emnet.
- **Tidslinje og byggetrin**: ret et mål i et tidligere trin, og resten følger med. Spol tilbage, flyt, slå fra eller omdøb.
- **Projekter** gemmes i Home Assistant og følger med mellem PC, tablet og telefon. **Del** med link og QR-kode.
- Lyst og mørkt udseende, egen telefonudgave, søgning efter værktøj med Ctrl+K, og regnestykker i alle talfelter.

Projekterne ligger i `/config/formvaerk/projekter/`.

## Gem, Gem som og Åbn
Projektet gemmes hele tiden af sig selv i Home Assistant. **Gem** (Ctrl+S) og **Gem som** (Ctrl+Skift+S) laver en fil ved siden af, som andre programmer kan tegne videre på. I Chrome og Edge på computer skriver Gem i den samme fil hver gang; i andre browsere hentes eller deles filen.

| Filtype | Til |
|---|---|
| **STEP** (standard) | Fusion, SolidWorks, Inventor, FreeCAD, Onshape, AutoCAD. Rigtige flader, huller og rundinger |
| STEP, ældre udgave (AP203) | Ældre CAD-programmer |
| BREP | FreeCAD, CadQuery, Gmsh |
| DXF- og SVG-tegning (2D) | AutoCAD, LibreCAD, Inkscape, Illustrator, laserskærere. Vælg visninger eller en skitse |
| 3MF, STL | 3D-print |
| OBJ, Collada, DXF i 3D, GLB | Blender, Rhino, SketchUp, AutoCAD, visning på nettet |
| Formværk-projekt (JSON) | Sikkerhedskopi |

En STEP-fil fra Formværk har også projektet med, så den kan **åbnes igen** i Formværk med alle byggetrin. STEP-filer fra andre programmer kan ikke åbnes endnu.

CAD-delen (cirka 7 MB) hentes først, når der gemmes som STEP, BREP eller tegning. Det kræver Chrome/Edge 114, Safari 17.2 eller Firefox 121 eller nyere.

## Installation
1. HACS → ⋮ → **Brugerdefinerede repositories** → tilføj `https://github.com/amigoogfutte/Formvaerk` som type **Integration**.
2. Installer **Formværk CAD** og genstart Home Assistant.
3. Indstillinger → Enheder og tjenester → **Tilføj integration** → *Formværk CAD*.

Appen findes derefter i sidemenuen under **Formværk** og på adressen `https://<din-home-assistant>/formvaerk-app/index.html`
(kort adresse: `/formvaerk-start`).

## Kildekode
Appen samles af filerne i `src/` med `python3 src/build.py`. Ret i `src/`, ikke i `www/index.html` og `www/cad.js`.

Bygget med [three.js](https://threejs.org) og [Manifold](https://github.com/elalish/manifold) (MIT og Apache-licens, se `www/lib`). CAD-filerne laves med [Open CASCADE Technology](https://dev.opencascade.org) gennem [occt-wasm](https://www.npmjs.com/package/occt-wasm) 5.28.0 (LGPL-2.1 med OCCT-undtagelse, uændret, se `www/lib/occt`). Skrifttypen er [Geist](https://github.com/vercel/geist-font) (OFL).
