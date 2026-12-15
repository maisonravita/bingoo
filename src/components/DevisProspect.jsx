import {useState} from "react";
import {totals} from "../lib/parcoursCommercial.js";

const fields=[
  ["ref","Numéro du devis"],["issued","Date du devis","date"],["valid","Valable jusqu’au","date"],
  ["seller","Émetteur · raison sociale, adresse, contact et identifiants"],
  ["buyer","Client · nom et adresse"],["scope","Prestation et livrables"],
  ["amount","Forfait HT (€)","number"],["monthly","Abonnement mensuel HT (€)","number"],
  ["rate","Taux de TVA (%)","number"],["tax","Mentions fiscales applicables"],
  ["terms","Délais, modalités de paiement et durée d’engagement"]
];
const euro=new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"});
const date=s=>s.split("-").reverse().join("/");
export default function DevisProspect({p}){
  const [values,set]=useState({buyer:p.name,scope:p.price.prestation,amount:p.price.prix,monthly:p.price.mensuel,issued:new Date().toLocaleDateString("sv-SE")});
  const [error,warn]=useState("");
  function print(){
    if(fields.some(([key])=>!String(values[key]??"").trim()))return warn("Complète tous les champs avant impression.");
    if(values.valid<values.issued)return warn("La fin de validité précède la date du devis.");
    if(["rate","amount","monthly"].some(k=>!/^\d+(\.\d{1,2})?$/.test(String(values[k]))))return warn("Saisis des valeurs positives ou nulles avec deux décimales maximum.");
    const rate=Number(values.rate);
    let lines;
    try{
      lines=[["Forfait",values.amount],["Par mois",values.monthly]].filter(([,n],i)=>!i||Number(n)!==0)
        .map(([label,n])=>[label,...totals(Number(n),rate).map(x=>euro.format(x))].join("   ·   "));
    }catch(e){return warn(e.message)}
    const win=window.open("","_blank");
    if(!win)return warn("Autorise la fenêtre d’impression pour ce site.");
    win.opener=null;
    const doc=win.document;
    doc.title="Devis "+values.ref;
    doc.documentElement.lang="fr";
    doc.body.style.cssText="font:16px/1.5 system-ui;color:#122541;max-width:760px;margin:5% auto;padding:16px;white-space:pre-wrap;overflow-wrap:anywhere";
    function add(tag,value){
      const el=doc.createElement(tag);
      el.textContent=value;
      doc.body.appendChild(el);
    }
    add("h1",doc.title);
    add("p","Émis le "+date(values.issued)+" · Valable jusqu’au "+date(values.valid));
    add("h3","Émetteur");add("p",values.seller);
    add("h3","Client");add("p",values.buyer);
    add("h3","Prestation");add("p",values.scope);
    add("h3","Période   ·   HT   ·   TVA ("+rate+" %)   ·   TTC");
    lines.forEach(line=>add("p",line));
    add("p",values.tax);
    add("h3","Conditions");add("p",values.terms);
    add("h3","Bon pour accord · date et signature");
    warn("");win.focus();win.print();
  }
  return <details className="mt-3 rounded-xl bg-white p-3">
    <summary className="cursor-pointer font-semibold">Préparer un devis</summary>
    <p className="my-2">Brouillon local à vérifier avant transmission. Les modifications restent dans cet écran et ne changent pas le message.</p>
    {fields.map(([key,label,type])=>{
      const attrs={className:"mt-1 block w-full rounded-lg border p-2 text-base",value:values[key]??"",onChange:e=>set({...values,[key]:e.target.value})};
      return <label key={key} className="mb-2 block">{label}
        {type||key==="ref"?<input {...attrs} type={type||"text"} min={type==="number"?0:undefined} step={type==="number"?"0.01":undefined}/>:<textarea {...attrs} rows={2}/>}
      </label>
    })}
    {error&&<p role="alert">{error}</p>}
    <button type="button" className="min-h-11 rounded-xl bg-blue-700 px-3 text-white" onClick={print}>Imprimer ou enregistrer en PDF</button>
  </details>;
}