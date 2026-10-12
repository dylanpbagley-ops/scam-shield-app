import { AvailabilityError, recordToolOutcome } from "./ai-usage";
import { InputError } from "./tool-input";
export async function toolError(error:unknown,tool:"analyze"|"practice"|"debrief") {
 if(error instanceof InputError)return Response.json({error:error.message},{status:400});
 if(error instanceof AvailabilityError)return Response.json({error:error.message},{status:error.status});
 await recordToolOutcome(tool,false);
 // Never log the SDK's raw error object: it can include request contents.
 const status=error&&typeof error==="object"&&"status" in error?Number(error.status):0;
 console.warn(`ScamSavvy ${tool} request failed (${status||"internal"})`);
 return Response.json({error:status===429?"This tool is busy right now. Please try again shortly. Resources is still available.":"We couldn't complete this request. Try again, or use Resources for a next step."},{status:status===429?429:503});
}
