import {readFileSync,writeFileSync,appendFileSync} from "node:fs";
import {join} from "node:path";
const dir=process.env.RUNNER_TEMP;
async function query(sql){
  const res=await fetch("https://api.supabase.com/v1/projects/fbsjbnnmzazylmquzryo/database/query",{
    method:"POST",signal:AbortSignal.timeout(20000),headers:{Authorization:"Bearer "+process.env.SUPABASE_ACCESS_TOKEN,"Content-Type":"application/json","User-Agent":"bingoo-ci"},
    body:JSON.stringify({query:sql})
  });
  if(!res.ok)throw Error("Queue unavailable "+res.status);
  return res.json();
}
if(process.argv[2]==="claim"){
  await query("update public.mingoo_visual_v1 set state='failed',finished_at=now() where state='running' and attempts>=2 and started_at<now()-interval '12 minutes'");
  const rows=await query(`with todo as (
 select id from public.mingoo_visual_v1 where state='queued' or (state='running' and started_at<now()-interval '12 minutes' and attempts<2)
 order by created_at limit 5 for update skip locked
)
update public.mingoo_visual_v1 a set state='running',started_at=now(),attempts=attempts+1
from todo where a.id=todo.id returning a.id,a.origin,a.attempts`);
  writeFileSync(join(dir,"visual-jobs.json"),JSON.stringify(rows),{mode:0o600});
  appendFileSync(process.env.GITHUB_OUTPUT,"work="+(rows.length?"yes":"no")+"\n");
}else if(process.argv[2]==="finish"){
  const jobs=JSON.parse(readFileSync(join(dir,"visual-jobs.json"),"utf8"));
  const results=JSON.parse(readFileSync(join(dir,"visual-results.json"),"utf8"));
  for(const {id,attempts} of jobs){
    if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)||![1,2].includes(attempts))throw Error("Bad claim");
    const report=results[id];
    const valid=Array.isArray(report)&&report.length===2&&report.every((row,i)=>row?.width===[390,1440][i]&&
      Object.values(row).every(v=>Number.isSafeInteger(v)&&v>=0&&v<100000000));
    const data=Buffer.from(JSON.stringify(valid?report:null)).toString("hex");
    await query("update public.mingoo_visual_v1 set state='"+(valid?"done":"failed")+"',finished_at=now(),report=convert_from(decode('"+data+"','hex'),'UTF8')::jsonb where state='running' and id='"+id+"' and attempts="+attempts);
  }
}