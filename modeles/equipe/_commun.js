// --- Planning d'équipe : semaine, heures, absences ---
const aujISO = () => new Date().toISOString().slice(0, 10);
const isoDe = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const lundiDe = (d) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const joursSemaine = (decal) => { const l = lundiDe(new Date()); l.setDate(l.getDate() + 7 * decal); return Array.from({ length: 7 }, (_, i) => { const d = new Date(l); d.setDate(d.getDate() + i); return isoDe(d); }); };
const heures = (c) => { const [a, b] = [c.debut, c.fin].map((h) => { const [x, y] = String(h || "0:0").split(":").map(Number); return x * 60 + (y || 0); }); return Math.max(0, (b - a - (Number(c.pause) || 0)) / 60); };
const COUL = ["#4338CA", "#BE185D", "#047857", "#B45309", "#0369A1", "#7E22CE", "#B91C1C", "#0F766E"];
const couleurDe = (E, nom) => { const i = E.findIndex((e) => e.nom === nom); return E[i]?.couleur || COUL[Math.max(0, i) % COUL.length]; };
const absentLe = (A, nom, j) => A.find((a) => a.employe_nom === nom && a.statut === "validee" && a.debut <= j && a.fin >= j);
const fmtH = (h) => (Math.round(h * 10) / 10).toString().replace(".", ",") + " h";
