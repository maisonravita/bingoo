// Le montage d'une vidéo UGC, image par image, dans une page : présentateur plein cadre, vrai logiciel touché au doigt, sous-titres mot à mot, carte de fin.
// Tout vient du SaaS (couleurs, police, logo, écrans, prix). Partagé par scripts/ugc-montage.mjs ; les calculs purs sont testés dans tests/ugc-film.mjs.
import { signeSur } from "../supabase/functions/_shared/signe.mjs";
import { accord, plat, racines } from "../supabase/functions/_shared/script-ugc.mjs";

// ---- La voix : quand chaque mot est dit
const decouper = (t) => String(t ?? "").trim().replace(/\s+([!?;:»])/g, "\u00a0$1").replace(/«\s+/g, "«\u00a0").split(/[ \t\r\n]+/).filter(Boolean); // « Suie ! » reste d'un bloc
const net = (m) => plat(m).replace(/ /g, "");
/** Mots du script avec l'heure où ils sont dits, d'après une transcription horodatée [{ mot, debut, fin }]. fidelite : part des mots du script vraiment entendus. */
export function alignerMots(texte, dits) {
  const M = decouper(texte).map((mot) => ({ mot, k: net(mot) })), D = dits.map((d) => ({ ...d, k: net(d.mot) })).filter((d) => d.k), n = M.length, m = D.length;
  const pareil = (a, b) => a === b || (a.length > 3 && b.length > 3 && (a.startsWith(b.slice(0, 4)) || a.includes(b) || b.includes(a))), T = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = pareil(M[i].k, D[j].k) ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
  let i = 0, j = 0, vus = 0; while (i < n && j < m) { if (pareil(M[i].k, D[j].k) && T[i][j] === T[i + 1][j + 1] + 1) { M[i].debut = D[j].debut; M[i].fin = D[j].fin; vus++; i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
  // Un mot écrit autrement (« 12 » dit « douze ») se place entre ses voisins, au prorata
  for (let a = 0; a < n; a++) if (M[a].debut == null) { let b = a; while (b < n && M[b].debut == null) b++; const d = a ? M[a - 1].fin : D[0]?.debut ?? 0, f = Math.max(d + 0.12 * (b - a), b < n ? M[b].debut : D.at(-1)?.fin ?? d + 1), pas = (f - d) / (b - a); for (let c = a; c < b; c++) { M[c].debut = d + (c - a) * pas; M[c].fin = d + (c - a + 1) * pas; } a = b; }
  return { mots: M.map(({ mot, debut, fin }) => ({ mot, debut, fin: Math.max(fin, debut + 0.08) })), fidelite: n ? vus / n : 0 };
}
/** Silences raccourcis (coupes franches, comme une vidéo filmée au téléphone) : intervalles gardés, et l'heure d'origine → l'heure montée. */
export function rythme(mots, duree, { blanc = 0.32, reste = 0.16, queue = 1.1 } = {}) {
  const garder = []; let a = Math.max(0, (mots[0]?.debut ?? 0) - 0.06);
  mots.forEach((x, i) => { const s = mots[i + 1]; if (s && s.debut - x.fin > blanc) { garder.push([a, x.fin + reste / 2]); a = s.debut - reste / 2; } });
  garder.push([a, Math.min(duree, (mots.at(-1)?.fin ?? duree) + queue)]);
  const vers = (t) => { let n = 0; for (const [d, f] of garder) { if (t <= f) return n + Math.max(0, t - d); n += f - d; } return n; };
  const depuis = (t) => { for (const [d, f] of garder) { if (t < f - d) return d + t; t -= f - d; } return garder.at(-1)[1]; };
  return { garder, vers, depuis, total: garder.reduce((n, [d, f]) => n + f - d, 0) };
}
/** Sous-titres de deux à quatre mots, coupés à la ponctuation, chaque mot avec son heure. */
export function lignes(mots) {
  const out = []; let l = [];
  const poser = () => { if (l.length) out.push({ mots: l, debut: l[0].debut, fin: l.at(-1).fin }); l = []; };
  mots.forEach((m, i) => { if (l.length && [...l, m].map((x) => x.mot).join(" ").length > 20) poser(); l.push(m); if (/[.!?…;:]$/.test(m.mot) || (/,$/.test(m.mot) && l.length > 1) || (l.length >= 4 && i < mots.length - 2)) poser(); }); poser();
  return out.map((x, i) => ({ ...x, fin: out[i + 1] ? Math.min(out[i + 1].debut, x.fin + 0.35) : x.fin + 0.5 }));
}
/** Heure de début et de fin de chaque plan, d'après les mots qu'il fait dire. */
export function tempsPlans(plans, mots) {
  const n = plans.map((p) => decouper(p?.a_dire).length), total = n.reduce((a, b) => a + b, 0) || 1; let i = 0;
  return plans.map((p, k) => { const a = Math.round(i / total * mots.length), b = Math.max(a + 1, Math.round((i += n[k]) / total * mots.length)); return { debut: mots[Math.min(a, mots.length - 1)].debut, fin: mots[Math.min(b, mots.length) - 1].fin, mots: mots.slice(a, b) }; });
}

// ---- Quelle démonstration va avec quelle phrase
const VERBES = /appui|cliqu|touch|envoi|relanc|accept|ouvr|valid|confirm|regard|choisi|enregistr|pass/;
/** Les démonstrations de la vidéo, une par plan au plus, jamais deux fois la même. Un script récent les nomme (p.demo) ; un ancien est rapproché par ses mots. */
export function choisirDemos(plans, demos, spec) {
  const titres = (spec?.ecrans ?? []).map((e) => plat(e.titre)).filter((t) => t.length > 3), pris = new Set();
  return plans.map((p, i) => {
    const d = p?.demo && typeof p.demo === "object" ? demos.find((x) => x.ecran === p.demo.ecran && x.geste === p.demo.geste) : null, montre = String(p?.a_montrer ?? "").replace(/texte (à|a) l['’]écran\s*:?\s*«[^»]*»/gi, "");
    if (!d && (!i || (plans.some((x) => x?.demo) || !titres.some((t) => plat(montre).includes(t))))) return null; // l'accroche reste au présentateur ; un vieux plan sans écran nommé aussi
    const libres = demos.filter((x) => !pris.has(x.n)), c = d && !pris.has(d.n) ? d : libres.map((x) => [x, accord(x, p?.a_dire, montre)]).filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    if (c) pris.add(c.n); return c;
  });
}
/** Le moment où le doigt touche : quand la voix nomme le geste, sinon un peu avant le milieu. */
export function momentGeste(demo, plan) {
  const g = racines(`${demo.geste} ${demo.confirme ?? ""}`), m = plan.mots.find((x) => [...racines(x.mot)].some((r) => g.has(r))) ?? plan.mots.find((x) => VERBES.test(plat(x.mot))), t = m ? m.debut + 0.1 : plan.debut + (plan.fin - plan.debut) * 0.42;
  return Math.min(Math.max(t, plan.debut + 0.9), Math.max(plan.debut + 0.9, plan.fin - 1.1));
}

// ---- La page
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), hex = (...c) => c.find((x) => /^#[0-9a-f]{6}$/i.test(x ?? "")) ?? "#1765E8", police = (s) => String(s?.design?.polices?.titres ?? "Inter").replace(/[^\w ]/g, "");
export const FACE = { cx: 0.5, cy: 0.3, h: 0.18 };
/** film = { spec, total, lignes, plans: [{debut, fin, shot}], shots: [{ avant, apres, milieu?, cible, cible2?, change, geste }], coupes: [heures], face, cta }. La page expose rendre(t, urlImagePresentateur) et mesures(). */
export function pageFilm(film) {
  const s = film.spec, c = hex(s?.design?.couleurs?.primary, s?.couleur), prix = Math.min(...(s?.formules ?? []).map((f) => Number(f.prix)).filter((n) => n > 0)), logo = signeSur(s?.signe) ? `<svg viewBox="0 0 48 48" fill="currentColor">${s.signe}</svg>` : `<b>${esc(String(s?.nom ?? "").slice(0, 1))}</b>`;
  const { spec, ...donnees } = film;
  return `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${police(s).replace(/ /g, "+")}:wght@600;700;800&display=swap"><style>
*{margin:0;box-sizing:border-box}html,body{width:1080px;height:1920px;overflow:hidden;background:#000;font-family:"${police(s)}",Inter,"Liberation Sans",sans-serif;--c:${c}}
#fond,#tel,#pres,#fin,#st,#ia,#sig,#doigt{position:absolute;will-change:transform}
#fond{inset:0;background:radial-gradient(120% 70% at 50% 18%,color-mix(in srgb,var(--c) 92%,#fff),color-mix(in srgb,var(--c) 78%,#000) 70%);opacity:0}
#tel{left:104px;top:132px;width:872px;height:1126px;border-radius:66px;background:#0d1017;padding:14px;box-shadow:0 50px 110px rgba(0,0,0,.42)}#vit{position:relative;width:844px;height:1098px;border-radius:53px;overflow:hidden;background:#fff}#cam{position:absolute;inset:0;transform-origin:0 0}#cam img{position:absolute;left:0;top:0;width:844px;display:block}
#doigt{width:92px;height:92px;margin:-46px 0 0 -46px;border-radius:50%;background:rgba(16,24,40,.34);border:6px solid rgba(255,255,255,.95);box-shadow:0 8px 26px rgba(0,0,0,.35);opacity:0}#onde{position:absolute;width:92px;height:92px;margin:-46px 0 0 -46px;border-radius:50%;border:8px solid var(--c);opacity:0}
#pres{overflow:hidden;left:0;top:0}#pres img{position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0}
#sig{left:430px;top:1500px;color:#fff;display:flex;align-items:center;gap:22px;font-weight:800;font-size:58px;opacity:0}#sig svg,#sig b{width:76px;height:76px}
#st{left:60px;right:60px;top:0;text-align:center;font-weight:800;line-height:1.14;color:#fff}#st p{display:inline-block;background:rgba(10,14,24,.9);border-radius:26px;padding:16px 32px 20px;letter-spacing:-.01em}#st span{display:inline-block;margin:0 .13em}#st .dit{color:color-mix(in srgb,var(--c) 42%,#fff)}
#ia{left:44px;top:52px;color:#fff;font-size:27px;font-weight:600;background:rgba(10,14,24,.5);padding:8px 18px;border-radius:99px}
#fin{left:52px;right:52px;top:1270px;background:#fff;border-radius:46px;padding:40px 44px;box-shadow:0 30px 90px rgba(0,0,0,.4);color:#101828;opacity:0}#fin .h{display:flex;align-items:center;gap:28px;color:var(--c)}#fin .h svg{width:112px;height:112px;flex:none}#fin .h b{font-size:104px}#fin h2{font-size:70px;line-height:1.02;font-weight:800;color:#101828}#fin h3{font-size:33px;line-height:1.25;font-weight:600;color:#475467;margin-top:8px}#cta{margin-top:30px;display:flex;justify-content:space-between;align-items:center;gap:20px}#cta u{text-decoration:none;background:var(--c);color:#fff;font-size:46px;font-weight:800;border-radius:24px;padding:20px 40px}#cta i{font-style:normal;font-size:42px;font-weight:800;color:#101828}
</style><div id="fond"></div><div id="tel"><div id="vit"><div id="cam"></div><div id="onde"></div><div id="doigt"></div></div></div><div id="sig">${logo}<span>${esc(s?.nom)}</span></div><div id="pres"><img id="p"></div><div id="ia">Présentateur généré par IA</div>
<div id="fin"><div class="h">${logo}<div><h2>${esc(s?.nom)}</h2><h3>${esc(String(s?.slogan ?? "").slice(0, 80))}</h3></div></div><div id="cta"><u>Lien en bio</u>${Number.isFinite(prix) ? `<i>Dès ${String(prix).replace(".", ",")} €/mois</i>` : ""}</div></div><div id="st"></div>
<script>const F=${JSON.stringify(donnees).replace(/</g, "\\u003c")};
const $=(i)=>document.getElementById(i),born=(x)=>Math.min(1,Math.max(0,x)),doux=(x)=>{x=born(x);return x*x*(3-2*x)},vif=(x)=>1-Math.pow(1-born(x),3),mix=(a,b,k)=>a+(b-a)*k,E=844/390;
const imgs=F.shots.map((s)=>["haut","avant","milieu","apres"].map((k)=>{if(!s[k])return null;const i=new Image();i.src=s[k];i.style.opacity=0;$("cam").append(i);return i;}));
window.pret=Promise.all([document.fonts?.ready,...imgs.flat().filter(Boolean).map((i)=>i.decode())]);
// Le téléphone reste à l'écran entre deux démonstrations qui se suivent
const blocs=[];F.plans.forEach((p)=>{if(p.shot==null)return;const b=blocs.at(-1);if(b&&p.debut-b.fin<.5)b.fin=p.fin;else blocs.push({debut:p.debut,fin:p.fin});});
const dedans=(t)=>{let k=0;for(const b of blocs)k=Math.max(k,Math.min(doux((t-b.debut+.12)/.42),1-doux((t-b.fin)/.36)));return k;};
function cadre(k,t){ // présentateur : plein cadre (0) → bulle (1), visage toujours centré
  const f=F.face,nc=F.coupes.filter((c)=>c<=t).length,dep=F.coupes[nc-1]??0,punch=(nc%2?1.13:1)+Math.min(.05,(t-dep)*.018),fh=f.h*1920;
  const e0=Math.min(1.75,Math.max(1,430/fh))*punch,e1=190/fh,e=mix(e0,e1,k),R={x:mix(0,96,k),y:mix(0,1424,k),l:mix(1080,300,k),h:mix(1920,300,k),r:mix(0,150,k)};
  let cx=mix(540,150,k),cy=mix(F.cta&&t>F.cta?600:700,158,k);let x=cx-f.cx*1080*e,y=cy-f.cy*1920*e;x=Math.min(0,Math.max(R.l-1080*e,x));y=Math.min(0,Math.max(R.h-1920*e,y));
  const p=$("pres");p.style.transform="translate("+R.x+"px,"+R.y+"px)";p.style.width=R.l+"px";p.style.height=R.h+"px";p.style.borderRadius=R.r+"px";p.style.boxShadow=k>.02?"0 0 0 "+10*k+"px #fff,0 20px 50px rgba(0,0,0,.35)":"none";$("p").style.transform="translate("+x+"px,"+y+"px) scale("+e+")";}
function camera(s,t){ // zoom sur le bouton avant le geste, puis sur ce qui a changé
  const zc=(r)=>r?Math.min(1.32,Math.max(1,300/Math.max(150,r.w))):1,vers=(r,z)=>{const cx=(r.x+r.w/2)*E,cy=(r.y+r.h/2)*E;return{z,x:Math.min(0,Math.max(844-844*z,422-cx*z)),y:Math.min(0,Math.max(1098-1098*z,(549-cy*z)))}},P={z:1,x:0,y:0},A=s.cible?vers(s.cible,zc(s.cible)):P,C=s.change?vers(s.change,Math.min(1.12,zc(s.change))):P;
  const a=doux((t-s.geste+.75)/.6),b=doux((t-(s.geste2??s.geste)-.3)/.6);return{z:mix(mix(P.z,A.z,a),C.z,b),x:mix(mix(P.x,A.x,a),C.x,b),y:mix(mix(P.y,A.y,a),C.y,b)};}
window.rendre=async(t,url)=>{ if(url){const i=$("p");if(i.dataset.u!==url){i.dataset.u=url;i.src=url;await i.decode().catch(()=>0);}}
  const k=dedans(t);cadre(k,t);$("fond").style.opacity=born(k*2.4);$("tel").style.transform="translateY("+(1-vif(k))*1500+"px)";$("sig").style.opacity=born((k-.6)*2.5);$("ia").style.opacity=1-born(k*3);
  const pi=F.plans.reduce((r,p,i)=>p.shot!=null&&t>=p.debut-.15?i:r,-1),sh=pi<0?null:F.shots[F.plans[pi].shot];imgs.forEach((L)=>L.forEach((i)=>i&&(i.style.opacity=0)));let d=$("doigt"),o=$("onde");d.style.opacity=o.style.opacity=0;
  if(sh){const L=imgs[F.plans[pi].shot],[ha,av,mi,ap]=L,g2=sh.geste2,m=(g)=>born((t-g-.14)/.18);av.style.opacity=1;const df=doux((t-Math.max(F.plans[pi].debut+.5,sh.geste-1.7))/.7);av.style.transform=ha?'translateY('+(1-df)*1098+'px)':'';if(ha){ha.style.opacity=df<1?1:0;ha.style.transform='translateY('+-df*1098+'px)';}if(mi)mi.style.opacity=m(sh.geste);if(ap)ap.style.opacity=m(g2??sh.geste);
    const cam=camera(sh,t);$("cam").style.transform="translate("+cam.x+"px,"+cam.y+"px) scale("+cam.z+")";
    const poser=(r,g)=>{if(!r)return;const px=(r.x+r.w/2)*E*cam.z+cam.x,py=(r.y+r.h/2)*E*cam.z+cam.y,a=vif((t-g+.62)/.5),x=mix(760,px,a),y=mix(1240,py,a),ap=Math.abs(t-g)<.13?.8:1;d.style.opacity=t<g+.32?born((t-g+.66)/.18):born(1-(t-g-.32)/.22);d.style.transform="translate("+x+"px,"+y+"px) scale("+ap+")";const w=(t-g)/.5;if(w>=0&&w<=1){o.style.opacity=1-w;o.style.transform="translate("+px+"px,"+py+"px) scale("+(1+w*1.9)+")";}};
    if(g2&&t>sh.geste+.5)poser(sh.cible2,g2);else poser(sh.cible,sh.geste);}
  const f=F.cta?vif((t-F.cta+.05)/.5):0;$("fin").style.opacity=born(f*2);$("fin").style.transform="translateY("+(1-f)*760+"px)";$("cta").firstElementChild.style.transform="scale("+(1+.035*Math.max(0,Math.sin((t-F.cta)*6)))+")";
  // Sous-titres : l'accroche en très grand, le mot dit en couleur
  const l=F.lignes.find((x)=>t>=x.debut&&t<x.fin),st=$("st");if(!l){st.innerHTML="";st.dataset.l="";return;}const i=F.lignes.indexOf(l),gros=l.debut<F.plans[0].fin-.05;
  if(st.dataset.l!==String(i)){st.dataset.l=i;st.innerHTML="<p></p>";const p=st.firstChild;l.mots.forEach((m)=>{const e=document.createElement("span");e.textContent=m.mot;p.append(e);});let tl=gros?104:80;p.style.fontSize=tl+"px";while(p.scrollWidth>950&&tl>52||p.offsetHeight>tl*2.9&&tl>52){tl-=4;p.style.fontSize=tl+"px";}}
  const p=st.firstChild;[...p.children].forEach((e,j)=>{e.className=t>=l.mots[j].debut&&(j===l.mots.length-1||t<l.mots[j+1].debut)?"dit":"";});const pop=vif((t-l.debut)/.14);const y=mix(F.cta&&t>=F.cta?1110:1180,1292,k);st.style.transform="translateY("+y+"px) scale("+mix(.9,1,pop)+")";};
window.mesures=()=>{const p=$("st").firstChild;if(!p)return null;const r=p.getBoundingClientRect();return{texte:p.innerText,g:r.left,d:r.right,h:r.height};};
</script>`;
}
