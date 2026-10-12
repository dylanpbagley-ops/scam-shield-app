import { findScenario, validateConversation, conversationPrompt } from "@/lib/practice-scenarios";
import { getPracticeAIProvider, runJsonChat } from "@/lib/practice-ai";
import { reserveUsage, recordToolOutcome } from "@/lib/ai-usage";
import { readToolBody, InputError, outputText } from "@/lib/tool-input";
import { toolError } from "@/lib/tool-response";
export async function POST(request:Request) {
 try {const body=await readToolBody(request);const scenario=findScenario(body.scenarioId);if(!scenario)throw new InputError("Please start a new practice conversation.");let messages;try{messages=validateConversation(body.messages);}catch{throw new InputError("This conversation couldn't be read. Please start a new practice.");}if(messages[0].content!==scenario.startMessage)throw new InputError("Please start a new practice conversation.");await reserveUsage(request,"practice",getPracticeAIProvider()==="claude");const raw=await runJsonChat({system:conversationPrompt(scenario),userContent:JSON.stringify(messages),maxTokens:getPracticeAIProvider()==="claude"?500:3072,jsonSchema:{reply:{type:"string"},readyToReview:{type:"boolean"}}});const reply=outputText(raw.reply,900);if(!reply)throw new Error("Missing reply");await recordToolOutcome("practice",true);return Response.json({reply,readyToReview:raw.readyToReview===true});}catch(error){return toolError(error,"practice");}
}
