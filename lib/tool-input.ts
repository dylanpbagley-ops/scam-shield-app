export class InputError extends Error {}
export async function readToolBody(request:Request):Promise<Record<string,unknown>> {
 const origin=request.headers.get("origin");if(origin&&origin!==new URL(request.url).origin)throw new InputError("Please use the tool on the ScamSavvy website.");
 if(Number(request.headers.get("content-length"))>60000)throw new InputError("This request is too long.");
 if(!request.body)throw new InputError("Please enter something to check.");
 const reader=request.body.getReader();const chunks:Uint8Array[]=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>60000){await reader.cancel();throw new InputError("This request is too long.");}chunks.push(value);}}finally{reader.releaseLock();}
 const joined=new Uint8Array(size);let offset=0;for(const chunk of chunks){joined.set(chunk,offset);offset+=chunk.length;}
 try{const parsed=JSON.parse(new TextDecoder().decode(joined));if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw new Error();return parsed;}catch{throw new InputError("Please send a valid request.");}
}
export function boundedText(value:unknown,limit:number,label:string):string {
 if(typeof value!=="string"||!value.trim())throw new InputError(`Please enter ${label}.`);
 if(value.length>limit)throw new InputError(`${label} is too long. Please shorten it.`);
 return value.trim();
}
export function outputText(value:unknown,limit:number):string|undefined {return typeof value==="string"&&value.trim()?value.trim().slice(0,limit):undefined;}
