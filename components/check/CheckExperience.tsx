"use client";
import { useRef, useState } from "react";
import { InputPanel } from "./InputPanel";
import { ResultView } from "./ResultView";
import type { AnalyzeResult, InputType } from "./types";
export function CheckExperience() {
 const [result,setResult] = useState<AnalyzeResult | null>(null); const [message,setMessage] = useState(""); const [submitting,setSubmitting] = useState(false); const [error,setError] = useState<string | null>(null); const inFlight = useRef(false);
 async function submit(text: string,inputType: InputType) { if(inFlight.current) return; inFlight.current=true;setSubmitting(true);setError(null);try {const response=await fetch("/api/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:text,inputType})});const data=await response.json();if(!response.ok)throw new Error(data.error || "We couldn't check the message. Try again.");setMessage(text);setResult(data);window.scrollTo(0,0);}catch(error){setError(error instanceof Error?error.message:"We couldn't check the message. Try again.");}finally{setSubmitting(false);inFlight.current=false;} }
 if(result)return <ResultView result={result} message={message} onReset={()=>{setResult(null);setMessage("");setError(null);window.scrollTo(0,0);}}/>;
 return <InputPanel onSubmit={submit} submitting={submitting} error={error}/>;
}
