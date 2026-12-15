// --- Click & collect : étapes d'une commande à emporter ---
const ETAPES = [["recue", "Reçues", "bg-slate-100/80", "bg-slate-400"], ["preparation", "En préparation", "bg-amber-50", "bg-amber-400"], ["prete", "Prêtes", "bg-emerald-50", "bg-emerald-500"], ["retiree", "Retirées", "bg-violet-50", "bg-violet-400"]];
const aujISO = () => new Date().toISOString().slice(0, 10);
const totalDe = (lignes) => (lignes ?? []).reduce((s, l) => s + (Number(l.prix) || 0) * (Number(l.qte) || 0), 0);
const resume = (lignes) => (lignes ?? []).map((l) => (l.qte > 1 ? l.qte + " × " : "") + l.nom).join(", ");
const creneaux = () => { const out = [], d = new Date(); const [o, f] = [V.ouverture || "11:30", V.fermeture || "21:30"].map((h) => h.split(":").map(Number)); for (let m = o[0] * 60 + o[1]; m <= f[0] * 60 + f[1]; m += 15) { const hh = String(Math.floor(m / 60)).padStart(2, "0"), mm = String(m % 60).padStart(2, "0"); if (m > d.getHours() * 60 + d.getMinutes() + 15) out.push(hh + ":" + mm); } return out; };
