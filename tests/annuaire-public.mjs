import assert from "node:assert/strict";
import handler from "../api/saas.js";
const original = global.fetch;
try {
  for (const status of [401,403,500]) {
    global.fetch = async url => url.endsWith("/rpc/saas_decouvrir")
      ? Response.json({clairs:[{nom:"Public",domaine:"public.test",categorie:"Test"}],floutes:[{nom:"Masqué",domaine:"prive.test"}]})
      : new Response("",{status});
    for (const [url,code] of [["/saas",200],["/?sitemap=1",200],["/?d=public.test",200],["/?d=prive.test",404]]) {
      const res = {statusCode:200,setHeader(){},end(s){this.body=s}};
      await handler({url},res);
      assert.equal(res.statusCode,status===500?500:code,url);
      assert.doesNotMatch(res.body,/Masqué/);
      if(res.statusCode===200)assert.match(res.body,/public.test/);
    }
  }
} finally { global.fetch = original; }
console.log("Annuaire public · 12 cas OK");
