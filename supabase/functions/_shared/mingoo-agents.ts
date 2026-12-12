import { admin } from "./core.ts";
import { readOpportunities } from "./mingoo-opportunities.ts";

export function agentCommand(text:string) {
  const cmd=text.trim().toLowerCase().replace(/[.!?]$/u,"").trim();
  const confirm=cmd.match(/^confirmer radar ([a-f0-9]{8})$/);
  if(confirm) return {op:"confirm",token:confirm[1]};
  const commands=new Map([
    ["mes agents","show"],["mingoo agents","show"],["rapport radar","show"],
    ["agent radar quotidien","daily"],["agent radar hebdomadaire","weekly"],
    ["chaque matin, prépare mes opportunités","daily"],["chaque lundi, prépare mes opportunités","weekly"],
    ["pause radar","pause"],["arrêter radar","stop"],["arreter radar","stop"]
  ]);
  const op=commands.get(cmd);
  return op?{op,token:""}:null;
}
const help="Écris « Agent Radar quotidien » ou « Agent Radar hebdomadaire » pour programmer, modifier ou reprendre la veille. Commandes disponibles : « Pause Radar », « Arrêter Radar », « Mes agents ».";
const paris=(date:string)=>new Date(date).toLocaleString("fr-FR",{timeZone:"Europe/Paris",dateStyle:"short",timeStyle:"short"});
export async function agentReply(w:string,u:string,text:string,replay=false) {
  const cmd=agentCommand(text);
  if(!cmd) return null;
  if(replay && cmd.op!=="show") return "Commande ignorée lors de la régénération. Écris « Mes agents » pour vérifier ta veille.";
  const {data:a,error}=await admin.rpc("mingoo_agent_v1",{w,u,...cmd});
  if(error || !a) return "Impossible de vérifier la veille. Consulte « Mes agents » avant de réessayer.";
  if(a.state==="absent") return "Aucune veille Radar programmée. "+help;
  if(a.state==="invalid") return "Code invalide, expiré ou déjà utilisé. "+help;
  if(a.state==="offline") return "Planificateur indisponible. Activation refusée.";
  const status=a.state==="active" ? (a.ready?"Veille "+(a.cadence==="daily"?"quotidienne":"hebdomadaire")+" programmée. Échéance prévue le "+paris(a.due)+" (Paris).":"Planificateur indisponible. Exécution non garantie.") : a.state==="paused"?"Veille en pause.":"Veille arrêtée.";
  if(a.code) return status+"\nProposition pour cet espace, "+(cmd.op==="daily"?"chaque jour":"chaque lundi")+" à 8 h (Paris), jusqu’à mise en pause ou arrêt. Lecture seule de 200 signaux Radar maximum par passage, sans achat, IA payante ni envoi. Jusqu’à trois pistes à consulter dans « Mes agents ». Historique des sept derniers passages.\nPour remplacer la programmation éventuelle, écris dans les 15 minutes « Confirmer Radar "+a.code+" ».";
  if(cmd.op!=="show") return status+" "+help;
  const history=a.history.map((h:{at:string;failed:boolean;count:number})=>paris(h.at)+" · "+(h.failed?"échec de lecture":h.count+" signaux retenus")).join("\n");
  const report=a.picks?.length ? "Dernière sélection réussie, actualisée à la lecture\n"+await readOpportunities(w,a.picks) : "";
  return [status,history||"Aucun passage enregistré.",report,help].filter(Boolean).join("\n\n");
}
