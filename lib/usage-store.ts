import type { Client } from "@libsql/client";
export class AllowanceError extends Error {}
export async function prepareUsageStore(db:Client){await db.batch([
 "CREATE TABLE IF NOT EXISTS tool_buckets (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)",
 "CREATE TABLE IF NOT EXISTS tool_totals (month TEXT PRIMARY KEY, requests INTEGER NOT NULL DEFAULT 0, reserved_cents INTEGER NOT NULL DEFAULT 0)",
 "CREATE TABLE IF NOT EXISTS tool_metrics (day TEXT NOT NULL, tool TEXT NOT NULL, successes INTEGER NOT NULL DEFAULT 0, errors INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,tool))",
 ],"write");}
type Reservation={session:string;network:string;paid:boolean;budget:number;requestLimit:number;now?:number};
const queues=new WeakMap<Client,Promise<void>>();
// A single native SQLite connection cannot host overlapping write transactions.
// Other instances still coordinate through the database's write transaction.
export async function withUsageConnection<T>(db:Client,run:()=>Promise<T>):Promise<T> {
 const previous=queues.get(db)??Promise.resolve();let release!:()=>void;const current=new Promise<void>(resolve=>{release=resolve;});queues.set(db,current);await previous;
 try{return await run();}finally{release();if(queues.get(db)===current)queues.delete(db);}
}
export async function reserveAllowance(db:Client,params:Reservation) {
 return withUsageConnection(db,async()=>{for(let attempt=0;;attempt++){try{return await reserveTransaction(db,params);}catch(error){const code=error&&typeof error==="object"&&"code" in error?String(error.code):"";if(!code.includes("SQLITE_BUSY")||attempt>=20)throw error;await new Promise(resolve=>setTimeout(resolve,25));}}});
}
async function reserveTransaction(db:Client,params:Reservation) {
 const now=params.now??Date.now();const window=Math.floor(now/600000);const tx=await db.transaction("write");
 try{
  for(const [key,limit] of [[`session:${window}:${params.session}`,80],[`network:${window}:${params.network}`,3000]] as const){const result=await tx.execute({sql:"INSERT INTO tool_buckets(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count",args:[key,(window+1)*600000]});if(Number(result.rows[0].count)>limit)throw new AllowanceError("Please take a short break and try again. Resources is still available.");}
  const month=new Date(now).toISOString().slice(0,7);const reserved=params.paid?10:0;
  await tx.execute({sql:"INSERT OR IGNORE INTO tool_totals(month) VALUES(?)",args:[month]});
  const update=await tx.execute({sql:"UPDATE tool_totals SET requests=requests+1,reserved_cents=reserved_cents+? WHERE month=? AND requests<? AND reserved_cents+?<=? RETURNING requests",args:[reserved,month,params.requestLimit,reserved,params.paid?params.budget:Number.MAX_SAFE_INTEGER]});
  if(update.rows.length===0)throw new AllowanceError("This tool has reached its current allowance. Resources is still available while we restore access.");
  await tx.execute({sql:"DELETE FROM tool_buckets WHERE expires<?",args:[now]});await tx.commit();
 }catch(error){await tx.rollback();throw error;}finally{tx.close();}
}
