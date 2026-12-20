import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { fn, supabase } from "./supabase";

export const WsCtx = createContext(null);
const Ctx = WsCtx;
export const useWs = () => useContext(Ctx);
const KEY = "kairo-ws";
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const write = (v) => { try { localStorage.setItem(KEY, v); } catch { /* stockage indisponible */ } };

export function WsProvider({ children }) {
  const [session, setSession] = useState(undefined);
  const [list, setList] = useState(null);
  const [current, setCurrent] = useState(read());

  useEffect(() => {
    // Tant que la session n'est pas connue, rien ne s'affiche. Si Supabase ne répond pas (réseau lent, verrou bloqué),
    // on n'attend pas plus de 5 s : on affiche la page visiteur ; la vraie session arrive ensuite par onAuthStateChange.
    const filet = setTimeout(() => setSession((s) => (s === undefined ? null : s)), 5000);
    supabase.auth.getSession().then(({ data }) => setSession(data.session), () => setSession((s) => (s === undefined ? null : s))).finally(() => clearTimeout(filet));
    const { data } = supabase.auth.onAuthStateChange((e, s) => {
      // Déconnexion : on oublie le SaaS en cours et le parcours, pour que le compte suivant reparte de zéro sur ce navigateur
      if (e === "SIGNED_OUT") { try { ["bingoo-chantier", "bingoo-choix", "bingoo-mon-saas-modele", "bingoo-parcours2"].forEach((k) => localStorage.removeItem(k)); } catch { /* stockage indisponible */ } }
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const reload = useCallback(async () => {
    if (!session) { setList(null); return; }
    const { data } = await supabase.from("workspaces").select("*").order("created_at");
    setList(data ?? []);
  }, [session]);
  useEffect(() => { reload(); }, [reload]);

  // Sans espace mémorisé (autre navigateur, stockage vidé) : l'espace où le parcours est terminé, le plus récent d'abord,
  // plutôt que le plus ancien (un compte peut avoir des espaces vides créés en double à l'inscription)
  const parDefaut = list ? ([...list].reverse().find((w) => w.onboarded && w.profile?.onboarding_v1) ?? [...list].reverse().find((w) => w.onboarded) ?? list[0] ?? null) : null;
  const memorise = list?.find((w) => w.id === current) ?? null;
  // Un espace mémorisé encore vide ne masque jamais un espace au parcours terminé
  const ws = memorise?.onboarded ? memorise : parDefaut?.onboarded ? parDefaut : memorise ?? parDefaut;
  const select = (id) => { setCurrent(id); write(id); };
  // Plusieurs écrans peuvent demander l'espace en même temps juste après l'inscription : un seul appel part
  // (le serveur rend aussi l'espace créé il y a moins de 2 minutes, au lieu d'en créer un autre)
  const enCours = useRef(null);
  const create = (name, website) => (enCours.current ??= creer(name, website).finally(() => { enCours.current = null; }));
  const creer = async (name, website) => {
    const { data, error } = await supabase.rpc("create_workspace", { p_name: name ?? "", p_website: website ?? "" });
    if (error) throw new Error(error.message);
    // Arrivé par un lien de parrainage : on le rattache au parrain (une seule fois, vérifié côté serveur)
    try { const code = localStorage.getItem("bingoo-parrain"); if (code) { await fn("r/parrain", { workspace_id: data, code }); localStorage.removeItem("bingoo-parrain"); } } catch { /* sans effet sur l'inscription */ }
    select(data);
    await reload();
    return data;
  };
  const patch = async (fields) => {
    if (!Object.keys(fields).length) { await reload(); return; }
    const { error } = await supabase.from("workspaces").update(fields).eq("id", ws.id);
    if (error) throw new Error(error.message);
    await reload();
  };
  return <Ctx.Provider value={{ session, list, ws, select, create, reload, patch }}>{children}</Ctx.Provider>;
}
