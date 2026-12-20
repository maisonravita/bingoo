import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// Site importé en ZIP (Bingoo Build, « en ligne tel quel ») : sa page index.html est affichée en plein écran, ses fichiers
// (scripts, styles, images) étant lus depuis leur dossier grâce à <base>. Cadre isolé : le site ne touche pas à bingoo.fr.
export default function SiteImporte({ slug }) {
  const [doc, setDoc] = useState(null), [erreur, setErreur] = useState(false);
  useEffect(() => {
    let vivant = true;
    (async () => {
      const { data } = await supabase.rpc("site_importe_public", { p_slug: slug });
      if (!data?.id) { if (vivant) setErreur(true); return; }
      const base = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/apps/import/${data.workspace_id}/${data.id}/`;
      const r = await fetch(base + "index.html", { cache: "no-cache" }).catch(() => null);
      if (!r?.ok) { if (vivant) setErreur(true); return; }
      const html = await r.text();
      const balise = `<base href="${base}">`;
      const avecBase = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + balise) : balise + html;
      if (vivant) { setDoc(avecBase); document.title = data.nom; }
    })();
    return () => { vivant = false; };
  }, [slug]);
  if (erreur) return <div className="grid min-h-screen place-items-center bg-[#F4F7FC] p-6 text-center text-[#26476F]"><p>Ce site n'est pas en ligne.</p></div>;
  if (!doc) return <div className="min-h-screen bg-white"/>;
  return <iframe title="Site" srcDoc={doc} sandbox="allow-scripts allow-forms allow-popups allow-modals allow-downloads" className="fixed inset-0 h-full w-full border-0"/>;
}
