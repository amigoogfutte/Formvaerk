#!/usr/bin/env python3
"""Samler src/ til én side: custom_components/formvaerk/www/index.html.

Appen udgives som én fil, så service workeren aldrig kan blande gamle og nye dele.
Kør: python3 src/build.py
"""
import re, subprocess, sys, tempfile, pathlib
S = pathlib.Path(__file__).parent
UD = S.parent / "custom_components/formvaerk/www/index.html"
js = "\n".join(p.read_text("utf-8") for p in sorted(S.glob("[0-9]*.js")))
body = (S / "body.html").read_text("utf-8")
ver = re.search(r'"version": "([^"]+)"', (S.parent / "custom_components/formvaerk/manifest.json").read_text())[1]
head = (S / "head.html").read_text("utf-8").replace("{{VERSION}}", ver)
side = f"""{head}<style>
{(S / 'stil.css').read_text('utf-8')}</style>
</head>
<body>
{body}<script src="lib/qrcode.js"></script>
<script type="module">
import * as THREE from 'three';
import {{OrbitControls}} from 'three/addons/controls/OrbitControls.js';
import {{toCreasedNormals}} from 'three/addons/utils/BufferGeometryUtils.js';
import {{Font}} from 'three/addons/loaders/FontLoader.js';
import {{RoomEnvironment}} from 'three/addons/environments/RoomEnvironment.js';
import {{Line2}} from 'three/addons/lines/Line2.js';
import {{LineGeometry}} from 'three/addons/lines/LineGeometry.js';
import {{LineMaterial}} from 'three/addons/lines/LineMaterial.js';
import Module from 'manifold';
const VERSION='{ver}';
{{
{js}
}}
</script>
</body>
</html>
"""
with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False) as f:
    f.write("{\n" + js + "\n}")
r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True)
if r.returncode:
    sys.exit(r.stderr[:1500])
# CAD-delen kører i sin egen tråd og ligger derfor i en fil for sig.
cad = "\n".join((S / "cad" / n).read_text("utf-8") for n in ("byg.js", "filer.js", "arbejder.js"))
cad = "// Samlet af src/build.py – ret i src/cad/, ikke her.\nimport {OcctKernel} from './lib/occt/index.js';\n" + re.sub(r"^export (function|const)", r"\1", cad, flags=re.M)
with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False) as f:
    f.write(cad)
r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True)
if r.returncode:
    sys.exit(r.stderr[:1500])
(UD.parent / "cad.js").write_text(cad, "utf-8")
UD.write_text(side, "utf-8")
print("skrevet", UD.name, round(len(side) / 1024), "kB, version", ver)
