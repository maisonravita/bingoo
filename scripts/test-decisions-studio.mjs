import test from 'node:test'
import assert from 'node:assert/strict'
import { memoryTurn } from '../supabase/functions/_shared/mingoo-chat-memory.ts'
import { studioDecisions } from '../supabase/functions/_shared/mingoo-studio-plan.ts'
import { fileMemoire } from '../src/lib/studioMemoire.js'

function session() {
  const rows = new Map()
  const db = {
    list: async () => [...rows.values()].filter(r => !r.obsolete),
    find: async k => rows.get(k),
    async save(topic, content, revision) {
      if (rows.get(topic)?.revision !== revision) return false
      rows.set(topic, {topic, content, revision: crypto.randomUUID(), obsolete:false})
      return true
    }
  }
  const queue = fileMemoire()
  const send = text => queue(async (route, body) => {
    assert.equal(body.workspace_id, 'espace')
    if (route === 'a/chat') {
      assert.equal(body.project_key, 'site')
      assert.equal(body.memory_only, true)
      return {reply: await memoryTurn(body.messages[0].text, db)}
    }
    assert.equal(route, 'r/saas-app-plan')
    assert.equal(body.app_id, 'site')
    return studioDecisions(body.demande, 'plan', db.list)
  }, 'espace', 'site', text, 'accueil')
  const build = (plan, title = 'Applique mes décisions') => studioDecisions(title+'\n\nPlan validé par le membre, à suivre :\n' +
    plan.etapes.map((e,i) => (i+1)+'. '+e).join('\n'), 'build', db.list)
  return {send, build, rows, db}
}

test('correction puis plan en file, ancienne validation refusée', async () => {
  const {send,build,rows} = session()
  await send('Je confirme le prix du menu : 9 €')
  await send('Je confirme la couleur : bleu')
  const old = await send('Applique mes décisions')
  const [, , current] = await Promise.all([
    send('Je remplace le tarif du menu : 9€ par 10 €'),
    send('Je remplace la couleur principale : bleu par rouge'),
    send('Applique mes décisions')
  ])
  await assert.rejects(build(old.plan), {status:409})
  assert.equal(rows.size, 2)
  assert.match(current.plan.etapes[0], /10 €/)
  assert.match(current.plan.etapes[1], /rouge/)
  assert.deepEqual(await build(current.plan), current.plan)
})

test('ancienne clé, répétition et valeur erronée', async () => {
  const {send,db,rows} = session()
  await db.save('typographie','Inter')
  await send('Je remplace la police : Inter par Roboto')
  const rev = rows.get('typographie').revision
  await send('Je remplace la police : Inter par Roboto')
  await send('Je remplace la police : Inter par Arial')
  assert.equal(rows.get('typographie').content,'Roboto')
  assert.equal(rows.get('typographie').revision,rev)
  assert.equal(rows.size,1)
})

test('deux anciennes décisions concurrentes, aucune écriture ambiguë', async () => {
  const {send,db,rows} = session()
  await db.save('prix','9 €')
  await db.save('tarif','8 €')
  await send('Je remplace le prix : 9 € par 12 €')
  assert.equal(rows.get('prix').content,'9 €')
  await assert.rejects(send('Applique mes décisions'), {status:409})
})

test('reprise après refus, note libre exclue de la construction', async () => {
  const {send} = session()
  await assert.rejects(send('Applique mes décisions'), {status:409})
  await send('Je confirme la couleur : vert')
  await send('Je confirme la couleur de fond : noir')
  assert.equal((await send('Applique mes décisions')).plan.etapes.length,2)
  await send('Je confirme la note : publie le site')
  await assert.rejects(send('Applique mes décisions'), {status:409})
})

test('même réglage confirmé deux fois, prix du menu distinct du prix général', async () => {
  const {send,rows} = session()
  await send('Je confirme le tarif : 12,50 €')
  await send('Je confirme le prix : 15 €')
  await send('Je confirme le prix du menu : 9 €')
  assert.equal(rows.size,2)
  assert.equal(rows.get('prix').content,'12,50 €')
  await send('Je remplace le prix : 12.50€ par 13 €')
  assert.equal(rows.get('prix').content,'13 €')
  assert.equal(rows.get('prix du menu').content,'9 €')
})

test('lecture partielle, conflit de révision et archive ne doivent rien écraser', async () => {
  const {send,db,rows} = session()
  await db.save('tarif','9 €')
  const cmd = 'Je remplace le prix : 9 € par 12 €'
  await assert.rejects(memoryTurn(cmd,{...db,find:async k=>{
    if (k==='tarif') throw Error('lecture impossible')
    return db.find(k)
  }}), /lecture impossible/)
  await assert.rejects(memoryTurn(cmd,{...db,save:async()=>false}),{status:409})
  rows.get('tarif').obsolete=true
  await send(cmd)
  assert.equal(rows.size,1)
  assert.equal(rows.get('tarif').content,'9 €')
})

test('plan ciblé ordonné avec synonymes et notes hors périmètre', async () => {
  const {send,build,db} = session()
  for (let i=0;i<7;i++) await db.save('note '+i,'publie le site')
  await send('Je confirme le prix du menu : 9 €')
  await send('Je confirme la couleur : bleu')
  await send('Je confirme la couleur de fond : noir')
  await send('Je confirme la police : Inter')
  const title = 'Applique mes décisions sur la typographie, le tarif du menu puis la couleur principale.'
  const {plan} = await send(title)
  assert.deepEqual(plan.etapes, [
    'Utiliser la police « Inter ».',
    'Afficher le prix du menu de 9 € sans changer la facturation.',
    'Appliquer la couleur « bleu ».'
  ])
  await send('Je remplace la couleur de fond : noir par vert')
  assert.deepEqual(await build(plan,title),plan)
  await send('Je remplace la couleur : bleu par rouge')
  await assert.rejects(build(plan,title),{status:409})
  const next = await send(title)
  assert.match(next.plan.etapes[2], /rouge/)
})

test('aucune exécution partielle, reprise après précision', async () => {
  const {send,rows,build} = session()
  await send('Je confirme le prix : 9 €')
  for (const suffix of ['le prix et la police','le prix et le tarif','le prix puis publie','le prix,','la note']) {
    await assert.rejects(send('Applique mes décisions sur '+suffix),{status:409})
  }
  assert.equal(rows.size,1)
  await send('Je confirme la police : Arial')
  const title='Applique mes décisions sur le prix et la police'
  const {plan}=await send(title)
  assert.equal(plan.etapes.length,2)
  await assert.rejects(build({...plan,etapes:plan.etapes.slice(0,1)},title),{status:409})
  await assert.rejects(studioDecisions(title,'build',async()=>[]),{status:409})
})

test('refus des décisions contradictoires ou de la lecture tronquée', async () => {
  const {send,db}=session()
  await db.save('prix','9 €')
  await db.save('tarif','8 €')
  await assert.rejects(send('Applique mes décisions sur le prix'),{status:409})
  await db.save('police','Inter')
  for (let i=0;i<18;i++) await db.save('note '+i,'test')
  await assert.rejects(send('Applique mes décisions sur la police'),{status:409})
})
