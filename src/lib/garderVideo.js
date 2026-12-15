import { fn, supabase } from "./supabase";

// Une vidéo exportée est aussi gardée dans « Mes projets » (sans bloquer le téléchargement ; un échec n'empêche rien)
export async function garderVideo(ws, blob, titre, format) {
  try {
    if (!ws?.id || !blob) return;
    const ext = /webm/.test(blob.type) ? "webm" : "mp4";
    const { chemin, token } = await fn("r/video-envoi", { workspace_id: ws.id, ext });
    const { error } = await supabase.storage.from("apps").uploadToSignedUrl(chemin, token, blob, { contentType: blob.type || `video/${ext}` });
    if (error) return;
    await fn("r/video-garder", { workspace_id: ws.id, chemin, titre, format });
  } catch { /* la vidéo reste téléchargée sur l'appareil */ }
}
