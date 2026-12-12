import {createRoot} from "react-dom/client";
import {HashRouter,Routes,Route} from "react-router-dom";
import Mingoo from "../src/pages/Mingoo";
import Idee from "../src/pages/Idee";
import Revelation from "../src/pages/Revelation";
const creation={type:"site",auditId:"00000000-0000-4000-a000-000000000001",nom:"Refonte · exemple.fr",idee:"Créer un site vitrine à Lyon avec un libellé et une ancre."};
window.testWs={ws:{id:"espace",plan:"fondateur",plan_status:"active"},session:{user:{id:"membre"}}};
window.queryFixture=(table,where)=>{
 if(table==="mingoo_messages_v1")return {data:[{id:"réponse",role:"assistant",content:"Rapport prêt",status:"done",meta:{creations:[creation]}}]};
 if(table==="saas_projets"){
   if(where.id!=="projet-test"||where.workspace_id!=="espace")throw Error("Mauvais projet");
   return {data:{statut:"pret",data:{nom:creation.nom,pitch:"Site",cible:"Clients"}}};
 }
 if(table==="saas_apps"&&sessionStorage.fail==="1")return {error:{message:"indisponible"}};
 return {data:null};
};
window.fixtureCall=async(name,args)=>{
 if(!["r/saas-idee-apercu","r/saas-lancer-idee","r/saas-construire"].includes(name))return {};
 if(args.workspace_id!=="espace")throw Error("Mauvais espace");
 if(name!=="r/saas-construire"&&args.texte!==creation.idee)throw Error("Brief perdu");
 if(name==="r/saas-construire"&&args.projet_id!=="projet-test")throw Error("Projet perdu");
 localStorage[name]=String(Number(localStorage[name]||0)+1);
 if(name==="r/saas-idee-apercu")return {apercu:{nom:creation.nom,metier:"Site",type:"site",cible:"Clients",ecrans:[],services:[],design:{}}};
 if(name==="r/saas-lancer-idee")return {id:"projet-test"};
 return {};
};
createRoot(document.getElementById("root")).render(<HashRouter><Routes>
<Route path="/chat" element={<Mingoo/>}/><Route path="/explorer/idee" element={<Idee/>}/>
<Route path="/explorer/revelation" element={<Revelation/>}/>
</Routes></HashRouter>);
