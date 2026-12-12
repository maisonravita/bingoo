import {test,mock} from 'node:test'
import assert from 'node:assert/strict'
const admin={}
mock.module('../supabase/functions/_shared/core.ts',{namedExports:{admin}})
const {combinedBrief}=await import('../supabase/functions/_shared/mingoo-brief.ts')
const {HttpError}=await import('../supabase/functions/_shared/http.ts')
function setup(fail=[]) {
  const calls=[]
  admin.rpc=async (name,args)=>{
    assert.equal(name,'mingoo_impact_v1')
    calls.push(['impact',args.space_id,args.days_count])
    const period={du:'2026-01-01',au_exclu:'2026-01-08',prospects_crees:3}
    return {data:[period,period],error:fail.includes('impact')}
  }
  admin.from=name=>{
    assert.equal(name,'radar_opps')
    return new Proxy({}, {get(target,key,chain){
      if(key==='then') return resolve=>resolve({data:[],error:fail.includes('denied')?{code:'42501'}:fail.includes('radar')})
      return (...args)=>{
        if(key==='eq' && args[0]==='workspace_id') calls.push(['radar',args[1]])
        return chain
      }
    }})
  }
  return calls
}
const query='Fais-moi mon bilan Impact des 7 derniers jours puis montre-moi mes opportunités'
test('ordre, espace, période et progression',async()=>{
  const calls=setup(), events=[]
  const result=await combinedBrief('A',query,s=>events.push(s))
  assert.deepEqual(calls,[['impact','A',7],['radar','A']])
  assert.deepEqual(events,result.steps)
  assert.equal(events.length,2)
  assert.match(result.reply,/Prospects ajoutés · 3/)
  assert.match(result.reply,/Aucune piste exploitable/)
})
test('ordre inverse et durées',async()=>{
  for(const days of [30,90]){
    const calls=setup()
    await combinedBrief('B','Mes opportunités + bilan impact sur '+days+' jours')
    assert.deepEqual(calls,[['radar','B'],['impact','B',days]])
  }
})
test('aucune interception des demandes simples ou comportant un envoi',async()=>{
  const calls=setup()
  for (const msg of ['Bilan Impact','Mes opportunités',query+' puis envoie un mail','Bilan Impact sur 8 jours et mes opportunités','Bilan Impact et bilan Impact'])
    assert.equal(await combinedBrief('A',msg),null)
  await assert.rejects(combinedBrief('',query),{status:403})
  assert.deepEqual(calls,[])
})
for (const name of ['impact','radar']) test('résultat partiel si panne '+name,async()=>{
  const calls=setup([name])
  const result=await combinedBrief('A',query)
  assert.equal(calls.length,2)
  assert.equal(result.steps.length,1)
  assert.match(result.reply,/indisponible. Réessaie/)
  assert.match(result.reply,name==='impact'?/Aucune piste/:/Prospects ajoutés/)
})
test('double panne signalée',async()=>{
  setup(['radar','impact'])
  await assert.rejects(combinedBrief('A',query),{status:503})
})
test('arrêt immédiat si accès refusé',async()=>{
  const calls=setup()
  admin.rpc=async()=>{throw new HttpError(403,'refus')}
  await assert.rejects(combinedBrief('A',query),{status:403})
  assert.deepEqual(calls,[])
})

test('refus retourné par la base, même sans exception',async()=>{
  const calls=setup(['denied'])
  await assert.rejects(combinedBrief('A','Mes opportunités puis mon bilan Impact'),{status:403})
  assert.deepEqual(calls,[['radar','A']])
  admin.rpc=async()=>({data:null,error:{code:'42501'}})
  await assert.rejects(combinedBrief('A',query),{status:403})
  assert.equal(calls.length,1)
})
