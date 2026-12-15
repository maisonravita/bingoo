// Ne faire circuler dans la navigation que l’identifiant du transfert.
export function transfer(nav, toast, scope, target, payload, replace = false) {
  try {
    if (!scope) throw new Error();
    const id = crypto.randomUUID();
    sessionStorage.setItem(scope + target + ":" + id, JSON.stringify({ ...payload, at: Date.now() }));
    nav(target === "chat" ? "/explorer/mingoo" : "/explorer/bureau", { replace, state: { transferId: id } });
    return true;
  } catch {
    toast("Transfert impossible. Vérifie ta session et le stockage du navigateur.", "bad");
    return false;
  }
}

export function consume(storage, scope, target, id) {
  if (!scope || typeof id !== "string" || !/^[-a-f0-9]{36}$/.test(id)) return null;
  const key = scope + target + ":" + id;
  const raw = storage.getItem(key);
  storage.removeItem(key);
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    const age = Date.now() - data?.at;
    return age >= 0 && age < 600000 ? data : null;
  } catch {
    return null;
  }
}
