import assert from "node:assert/strict"; import { signe, signeSur, VARIANTES } from "../supabase/functions/_shared/signe.mjs"; import { appliquer, DIRECTIONS } from "../supabase/functions/_shared/direction-artistique.mjs";
assert.deepEqual(Object.keys(VARIANTES).sort(), DIRECTIONS.map((d) => d.id).sort(), "un dessin par univers");
for (const l of Object.values(VARIANTES)) for (const f of l) for (const v of [0, 0.37, 1]) { const x = f(v); assert.equal(signeSur(x), x); assert.ok(!/NaN|undefined/.test(x)); }
assert.equal(signe("salon", "Velunieo"), signe("salon", "Velunieo"), "le même nom garde son signe");
const noms = Array.from({ length: 60 }, (_, i) => "Marque" + i); assert.ok(new Set(noms.map((x) => signe("campus", x))).size >= 6, "les noms d'un même métier se distinguent");
for (const x of ['<script>1</script>', '<path d="M0 0" onload="x"/>', '<path d="url(javascript:1)"/>', '<image href="x"/>', '<path d="M0"/><a>', null, 7, '<path d="' + "M".repeat(7000) + '"/>']) assert.equal(signeSur(x), null, String(x).slice(0, 50));
for (const u of Object.keys(VARIANTES)) for (const x of noms) { const d = signe(u, x); assert.equal(signeSur(d), d); assert.ok(!/<[^>]* opacity=[^>]* opacity=/.test(d), "attribut en double : " + d); }
const s = appliquer({ nom: "Kelvo" }, { direction: DIRECTIONS[0], couleur: "#1D4E89" }); assert.ok(signeSur(s.signe));
console.log("signe : ok");
import { soignerCode } from "../supabase/functions/_shared/direction-artistique.mjs";
assert.equal(soignerCode("label: fmt.date(deb.toISOString()).slice(0, 5), v"), "label: fmt.jour(deb.toISOString()), v");
const phrase = (n) => new Function("n", "return `" + soignerCode("${n} question(s) disponible(s)") + "`")(n); assert.equal(phrase(1), "1 question disponible"); assert.equal(phrase(7), "7 questions disponibles");
for (const x of ["${fmt.num(n)} leçon(s)", "${n} jours", "fmt.date(x)"]) assert.equal(soignerCode(x), x);
console.log("finition du code : ok");
