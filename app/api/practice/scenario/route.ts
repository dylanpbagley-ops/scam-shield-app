import { chooseScenario, publicScenario } from "@/lib/practice-scenarios";
import type { Category } from "@/lib/practice-types";
import { readToolBody, InputError } from "@/lib/tool-input";
export async function POST(request:Request) {
 try {const {category}=await readToolBody(request);if(category!==undefined&&!(["family","banking","shopping"] as unknown[]).includes(category))throw new InputError("Please choose a listed situation.");return Response.json({scenario:publicScenario(chooseScenario(category as Category|undefined))});}
 catch(error){return Response.json({error:error instanceof InputError?error.message:"Couldn't choose a situation. Try again."},{status:400});}
}
