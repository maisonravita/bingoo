import { useState } from "react";
import { useStudioDocument } from "../lib/useStudioDocument.js";

export default function CreativeStudio({ projectId }) {
  return <Workspace key={projectId} projectId={projectId} />;
}
function Workspace({ projectId }) {
  const { document, execute, undo, redo, canUndo, canRedo, error } = useStudioDocument(projectId);
  const [selected, select] = useState(null);
  const layer = document.layers.find(l => l.id === selected);
  const run = (...commands) => execute(commands, document.revision);
  const edit = (type, props) => layer && run({ type, id: layer.id, ...props });
  const add = kind => {
    const id = crypto.randomUUID();
    run({type:"add",id,kind}, ...(kind === "text" ? [{type:"text",id,text:"Nouveau texte"}] : []));
    select(id);
  };
  const button = "rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-slate-100 disabled:opacity-40";
  const field = "w-full rounded-lg border border-slate-200 px-3 py-2";
  return <section className="min-h-screen bg-slate-50 text-[#0B1B33]">
    <header className="flex flex-wrap items-center gap-2 border-b bg-white p-4">
      <h1 className="mr-auto text-lg font-semibold">Bingoo! Creative Studio</h1>
      <button className={button} disabled={!canUndo} onClick={undo}>Annuler</button>
      <button className={button} disabled={!canRedo} onClick={redo}>Rétablir</button>
      <span className="text-xs text-slate-500">Version locale {document.revision}</span>
    </header>
    {error && <p role="alert" className="bg-red-50 p-3 text-red-800">{error}</p>}
    <div className="grid gap-3 p-3 lg:grid-cols-[220px_minmax(0,1fr)_260px]">
      <aside className="rounded-xl border bg-white p-4">
        <h2 className="mb-3 font-semibold">Calques</h2>
        <div className="mb-4 flex flex-wrap gap-2"><button className={button} onClick={()=>add("text")}>+ Texte</button><button className={button} onClick={()=>add("shape")}>+ Forme</button></div>
        <ul className="space-y-1">{[...document.layers].reverse().map(l=><li key={l.id}><button aria-pressed={selected===l.id} onClick={()=>select(l.id)} className={"w-full rounded-lg p-2 text-left text-sm "+(selected===l.id?"bg-blue-100":"hover:bg-slate-100")}>{l.name} {!l.visible && " · Masqué"}</button></li>)}</ul>
      </aside>
      <main className="min-w-0 overflow-auto rounded-xl border bg-slate-200 p-4">
        <div aria-label="Canevas" className="relative mx-auto h-[450px] w-[640px] overflow-hidden bg-white shadow-sm">
          {document.layers.filter(l=>l.visible).map(l=><button key={l.id} aria-label={l.name} onClick={()=>select(l.id)} style={{position:"absolute",left:l.x,top:l.y,opacity:l.opacity,outline:selected===l.id?"2px solid #1765E8":undefined}} className={l.kind==="shape"?"h-20 w-32 rounded bg-[#1765E8]":"whitespace-pre-wrap p-2 text-left text-xl"}>{l.kind==="text"?l.text:null}</button>)}
        </div>
      </main>
      <aside className="space-y-3 rounded-xl border bg-white p-4">
        <h2 className="font-semibold">Propriétés</h2>
        {!layer ? <p className="text-sm text-slate-500">Sélectionne un calque.</p> : <>
          <label className="block text-sm">Nom<input key={layer.id+layer.name} className={field} defaultValue={layer.name} onBlur={e=>{if(e.target.value!==layer.name)edit("rename",{name:e.target.value})}}/></label>
          {layer.kind==="text" && <label className="block text-sm">Texte<textarea key={layer.id+layer.text} className={field} defaultValue={layer.text} onBlur={e=>{if(e.target.value!==layer.text)edit("text",{text:e.target.value})}}/></label>}
          {["x","y"].map(axis=><label key={axis} className="block text-sm">{axis.toUpperCase()}<input key={layer.id+axis+layer[axis]} type="number" className={field} defaultValue={layer[axis]} onBlur={e=>{if(e.target.value!==""&&Number(e.target.value)!==layer[axis])edit("move",{x:layer.x,y:layer.y,[axis]:Number(e.target.value)})}}/></label>)}
          <label className="block text-sm">Opacité<input type="range" min="0" max="1" step=".05" value={layer.opacity} onChange={e=>edit("opacity",{opacity:Number(e.target.value)})}/></label>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={layer.visible} onChange={e=>edit("visibility",{visible:e.target.checked})}/>Visible</label>
          <button className={button} onClick={()=>edit("remove",{})}>Supprimer</button>
        </>}
      </aside>
    </div>
  </section>;
}
