import {createServer} from "node:http";
import {promisify} from "node:util";
import {execFile} from "node:child_process";
import assert from "node:assert/strict";
const exec=promisify(execFile);
let writes=0,corrected=false;
const server=createServer((req,res)=>{
  if(req.method!=="GET")writes++;
  res.writeHead(200,{"content-type":"text/html; charset=utf-8"});
  res.end('<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width"><title>Atelier test</title><body><p>Nos prestations et nos horaires sont disponibles dans cet exemple entièrement local.</p>'+
    (corrected?'<section id="offre"><label>Nom<input></label></section>':'<section style="width:700px"><input></section>')+
    '<a href="#offre">Voir notre offre</a><script>fetch("/form",{method:"POST"}).catch(()=>{})</script></body></html>');
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
try{
  for(const fixed of [false,true]){
    corrected=fixed;
    const {stdout}=await exec(process.execPath,["scripts/audit-sites.mjs"],{timeout:60000,env:{...process.env,AUDIT_ESSAI:"http://127.0.0.1:"+server.address().port+"/"}});
    const result=JSON.parse(stdout);
    assert.equal(result.mobile.debordement,!fixed);
    for(const device of [result.ordinateur,result.mobile]){
      assert.equal(device.parcours.sans_nom,fixed?0:1);
      assert.equal(device.parcours.absentes,fixed?0:1);
    }
    assert.equal(writes,0);
    console.log("Contrôle réel",fixed?"après":"avant",result.mobile.parcours,"écritures réseau",writes);
  }
}finally{server.close();}
