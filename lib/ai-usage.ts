import { createClient, type Client } from "@libsql/client";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { cookies } from "next/headers";
import { AllowanceError, prepareUsageStore, reserveAllowance, withUsageConnection } from "./usage-store.ts";

export class AvailabilityError extends Error { constructor(message:string,public status=429){super(message);} }
type Tool="analyze"|"practice"|"debrief";
let client:Client|undefined;let ready:Promise<void>|undefined;
function usageClient():Client {
 const url=process.env.DATABASE_URL||"file:./data/scamshield.db";
 if(process.env.VERCEL && !url.startsWith("libsql://") && !url.startsWith("https://"))throw new AvailabilityError("This tool is temporarily unavailable. You can still use the guidance on Resources.",503);
 if(!client){if(url.startsWith("file:"))mkdirSync(dirname(url.slice(5)),{recursive:true});client=createClient({url,authToken:process.env.DATABASE_AUTH_TOKEN});}return client;
}
async function initialize(db:Client){if(!ready){ready=prepareUsageStore(db).catch(error=>{ready=undefined;throw error;});}await ready;}
function signature(value:string){return createHmac("sha256",process.env.TOOL_SESSION_SECRET||process.env.GROQ_API_KEY||"local-development-only").update(value).digest("hex");}
async function identity(request:Request){const jar=await cookies();const raw=jar.get("ss-tool-session")?.value||"";let id=raw.slice(0,32);const expected=Buffer.from(signature(id));const received=Buffer.from(raw.slice(33));const valid=/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(raw)&&expected.length===received.length&&timingSafeEqual(expected,received);if(!valid){id=randomBytes(16).toString("hex");jar.set("ss-tool-session",`${id}.${signature(id)}`,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/"});}const network=request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"local";return {id,network:signature(`${new Date().toISOString().slice(0,10)}:${network}`).slice(0,32)};}
export async function reserveUsage(request:Request,tool:Tool,paid:boolean) {
 const budget=Number(process.env.AI_MONTHLY_BUDGET_CENTS||0);if(paid&&(!Number.isFinite(budget)||budget<10))throw new AvailabilityError("Practice is temporarily unavailable. You can still use Check a Message or the guidance on Resources.",503);
 const db=usageClient();await initialize(db);const {id,network}=await identity(request);const ceiling=Number(process.env.AI_MONTHLY_REQUEST_LIMIT||10000);
 try{await reserveAllowance(db,{session:id,network,paid,budget:Math.floor(budget),requestLimit:Number.isFinite(ceiling)&&ceiling>0?Math.floor(ceiling):10000});}catch(error){if(error instanceof AllowanceError)throw new AvailabilityError(error.message);throw error;}
 // Paid reservations deliberately aren't refunded. Each call's maximum is reserved, including failed requests.
 void tool;
}
export async function recordToolOutcome(tool:Tool,success:boolean){try{const db=usageClient();await initialize(db);await withUsageConnection(db,()=>db.execute({sql:"INSERT INTO tool_metrics(day,tool,successes,errors) VALUES(?,?,?,?) ON CONFLICT(day,tool) DO UPDATE SET successes=successes+excluded.successes,errors=errors+excluded.errors",args:[new Date().toISOString().slice(0,10),tool,success?1:0,success?0:1]}));}catch{console.warn("ScamSavvy usage counter unavailable");}}
export async function getToolUsageSummary(){const db=usageClient();await initialize(db);const monthly=await db.execute("SELECT month,requests,reserved_cents FROM tool_totals ORDER BY month DESC LIMIT 12");const daily=await db.execute("SELECT day,tool,successes,errors FROM tool_metrics ORDER BY day DESC LIMIT 90");return {monthly:monthly.rows,daily:daily.rows};}
