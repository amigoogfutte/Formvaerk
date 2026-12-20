# Formværk CAD

Parametrisk 3D-tegneprogram i stil med Fusion 360 – kører i Home Assistant og åbnes i browseren på PC, tablet eller telefon.

Al 3D-beregning sker i browseren på den enhed, du bruger. Home Assistant viser kun appens filer og gemmer projekterne, så serveren ikke belastes.

## Det kan den
- **Skitser med mål** på XY-, XZ- og YZ-planet: linjer, rektangler (med hjørneradius), cirkler, polygoner og langhuller. En form inde i en anden bliver automatisk til et hul.
- **Opret**: ekstrudér, drej, kasse, cylinder/kegle, kugle og hul (med forsænkning og undersænkning).
- **Træk flade** (som Press Pull i Fusion): klik på en plan flade på emnet og forlæng den (eller tryk den ind). Huller i fladen forbliver åbne – klik inde i et hul for at vælge det, så bliver det lukket.
- **Skitse på flade / tangentplan**: klik på en plan eller rund flade og tegn direkte på den – fx en klods på siden af en cylinder (ekstruderingen sænkes automatisk lidt ind i emnet).
- **Trækpile**: klik på en plan flade og træk i pilen for at hæve/sænke den; klik på siden af en cylinder, et hul eller en skitse-cirkel og træk for at gøre den større eller mindre (Shift = fine trin).
- **Forbind (loft)**: glidende overgang mellem to skitser på hver sin flade – fx fra en cirkel på toppen til en firkant på siden. Ret løbet med bue og flyt.
- **Tekst**: på en plan flade eller rundt om en cylinder – indgraveret (fx 0,5 mm) eller ophøjet. Skrift med æ, ø og å (DejaVu Sans).
- **Afrund / Affas** (K): klik på flere kanter og hjørner – eller "Vælg hele emnet" – skriv radius og tryk Anvend. Kanter, der ikke kan få den radius, vises med rødt, og du vælger: største mulige, lad dem være skarpe, eller fortryd. I skitsen kan hjørner også afrundes direkte.
- **Ændre**: rektangulært og cirkulært mønster, spejling, **afrunding** og **affasning** af top-, bund- og lodrette kanter.
- **Tidslinje** som i Fusion: ret et mål, og resten opdaterer sig selv. Rul tilbage, slå trin fra, flyt rækkefølge.
- **Inspicér**: snitvisning, målebånd, størrelse, volumen og vægt (PLA, PETG, aluminium).
- **Projekter** gemmes i Home Assistant og følger dig mellem PC og telefon. Eksport til **STL** til 3D-print og import/eksport af projektfiler (.json).

- **🔗 Del**: link og QR-kode til at åbne appen på telefon, tablet og PC (med vejledning til at lægge den på hjemmeskærmen), link direkte til et projekt, og send STL- eller projektfil.

Projekterne ligger i `/config/formvaerk/projekter/`.

## Installation
1. HACS → ⋮ → **Brugerdefinerede repositories** → tilføj `https://github.com/amigoogfutte/Formvaerk` som type **Integration**.
2. Installer **Formværk CAD** og genstart Home Assistant.
3. Indstillinger → Enheder og tjenester → **Tilføj integration** → *Formværk CAD*.

Appen findes derefter i sidemenuen under **Formværk** og på adressen `https://<din-home-assistant>/formvaerk-app/index.html`
(kort adresse: `/formvaerk-start`).

Bygget med [three.js](https://threejs.org) og [Manifold](https://github.com/elalish/manifold) (begge MIT/Apache-licens, se `www/lib`).
