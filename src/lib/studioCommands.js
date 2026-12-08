// Pure command engine shared by future manual controls and Mingoo adapters.
// Persistence and authorization belong to the server adapter, not this module.
const kinds = new Set(["text", "shape", "image", "group"]);
const validId = id => typeof id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(id);
const fail = message => { throw new Error(message); };
const clone = value => structuredClone(value);
export function createStudioDocument(id) {
  if (!validId(id)) fail("Identifiant invalide");
  return { id, revision: 0, layers: [] };
}
export function applyStudioCommands(document, commands, expectedRevision) {
  if (document.revision !== expectedRevision) fail("Version obsolète");
  if (!Array.isArray(commands) || !commands.length || commands.length > 100) fail("Lot invalide");
  const next = clone(document);
  for (const command of commands) {
    const { type, id } = command;
    if (!validId(id)) fail("Identifiant invalide");
    const index = next.layers.findIndex(layer => layer.id === id);
    if (type === "add") {
      if (index !== -1 || !kinds.has(command.kind)) fail("Calque invalide");
      next.layers.push({ id, kind: command.kind, name: command.kind, x: 0, y: 0, opacity: 1, visible: true, text: "" });
      continue;
    }
    if (index === -1) fail("Calque introuvable");
    const layer = next.layers[index];
    switch (type) {
      case "remove": next.layers.splice(index, 1); break;
      case "move":
        if (![command.x, command.y].every(Number.isFinite)) fail("Position invalide");
        layer.x = command.x; layer.y = command.y; break;
      case "rename":
        if (typeof command.name !== "string" || !command.name.trim() || command.name.length > 120) fail("Nom invalide");
        layer.name = command.name.trim(); break;
      case "visibility":
        if (typeof command.visible !== "boolean") fail("Visibilité invalide");
        layer.visible = command.visible; break;
      case "opacity":
        if (!Number.isFinite(command.opacity) || command.opacity < 0 || command.opacity > 1) fail("Opacité invalide");
        layer.opacity = command.opacity; break;
      case "text":
        if (layer.kind !== "text" || typeof command.text !== "string" || command.text.length > 10000) fail("Texte invalide");
        layer.text = command.text; break;
      case "reorder":
        if (!Number.isInteger(command.index) || command.index < 0 || command.index >= next.layers.length) fail("Ordre invalide");
        next.layers.splice(index, 1); next.layers.splice(command.index, 0, layer); break;
      default: fail("Commande inconnue");
    }
  }
  next.revision++;
  return next;
}
export function restoreStudioVersion(current, previous, expectedRevision) {
  if (current.revision !== expectedRevision || current.id !== previous.id || previous.revision >= current.revision) fail("Version invalide");
  return { ...clone(previous), revision: current.revision + 1 };
}
