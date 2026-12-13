import {matchingOffer,offer,withOffer} from "../src/lib/offreMission.js";
import {demoContent,demoReady} from "../supabase/functions/_shared/mingoo-demo.ts";
import assert from "node:assert/strict";
const p={name:"Exemple",activity:"restaurant",city:"Lyon",price:{prestation:"Site <script> & $&",prix:900,mensuel:50,couts:312,marge:588}};
const d={fournisseur:p.name,pied:"opposition"},m={prospects:[p],messages:[d]};
assert.equal(matchingOffer(m,d),offer(p));
assert.equal(matchingOffer({...m,messages:[d,d]},d),"");
assert.equal(matchingOffer(m,{...d,fournisseur:"Autre"}),"");
assert.equal(matchingOffer(m,{...d,pied:""}),"");
const doc=withOffer(demoContent(p).html,p);
assert(demoReady(doc));
assert(doc.includes("&lt;script&gt;"));
assert(!/312|588/.test(offer(p)));
assert(doc.includes("900")&&doc.includes("par mois"));
console.log("8 OK")