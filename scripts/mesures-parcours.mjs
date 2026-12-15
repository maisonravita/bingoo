// Fonction autonome, évaluée dans Chrome et dans la page témoin de la CI.
export function mesuresParcours(){
  const visible=e=>{
    const rect=e.getBoundingClientRect(),s=getComputedStyle(e);
    return rect.width>0&&rect.height>0&&s.visibility==="visible"&&Number(s.opacity)>0;
  };
  const champs=[...document.querySelectorAll("textarea,select,input:not([type=hidden],[type=submit],[type=button],[type=image],[type=reset])")].filter(visible);
  const sansNom=champs.filter(e=>![...(e.labels||[])].some(label=>label.textContent.trim())&&!e.getAttribute("aria-label")?.trim()&&!e.getAttribute("aria-labelledby")?.split(/\s+/).some(id=>document.getElementById(id)?.textContent?.trim())&&!e.title.trim());
  const ancres=[...document.querySelectorAll('a[href^="#"]')].filter(a=>visible(a)&&/^#[\w.-]+$/.test(a.getAttribute("href")));
  const absentes=ancres.filter(a=>!document.getElementById(a.hash.slice(1))&&!document.getElementsByName(a.hash.slice(1)).length);
  return {champs:champs.length,sans_nom:sansNom.length,ancres:ancres.length,absentes:absentes.length,
    debordement_px:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth)};
}
