"use client";
import { useEffect, useRef, useState } from "react";
import type { PublicScenario, PracticeMessage } from "@/lib/practice-types";
import { MAX_PARTICIPANT_REPLIES } from "@/lib/practice-types";
// The runtime constant is shared; private scenario definitions are NOT imported by this component.
export function ChatView({scenario,messages,busy,error,ready,onSend,onRetry,onFinish}:{scenario:PublicScenario;messages:PracticeMessage[];busy:boolean;error:string|null;ready:boolean;onSend:(text:string)=>void;onRetry:()=>void;onFinish:()=>void}) {
 const [text,setText]=useState("");const heading=useRef<HTMLHeadingElement>(null);const end=useRef<HTMLDivElement>(null);const previousCount=useRef(messages.length);
 useEffect(()=>{heading.current?.focus();},[]);
 useEffect(()=>{if(messages.length>previousCount.current){end.current?.scrollIntoView({block:"nearest"});}previousCount.current=messages.length;},[messages.length]);
 const replies=messages.filter(m=>m.role==="user").length;const atLimit=replies>=MAX_PARTICIPANT_REPLIES;
 return <div className="page-content"><div className="chat-top"><div><p className="eyebrow">Practice Studio</p><h1 ref={heading} tabIndex={-1}>{scenario.title}</h1></div><button className="text-link" disabled={busy} onClick={onFinish}>Finish and review</button></div><div className="chat-log" role="log" aria-label="Practice conversation" aria-relevant="additions">{messages.map((message,index)=><div key={index} className={`chat-bubble ${message.role=== "user"?"user":""}`}><span className="sr-only">{message.role==="user"?"You":"Conversation partner"}: </span>{message.content}</div>)}<div ref={end}/></div>
 {busy&&<p role="status" className="small">Replying…</p>}{error&&<div className="error" role="alert"><p>{error}</p><button className="action secondary" onClick={onRetry} disabled={busy}>Try that reply again</button></div>}
 <details className="accordion"><summary>Need a hint?</summary><p>{scenario.hint}</p></details>
 {(ready||replies>=5)&&<div className="notice"><p className="mb-0">{atLimit?"You've reached the end of this practice. Finish when you're ready to review.":"Ready to review? You can finish or keep practicing."}</p></div>}
 <form className="composer" onSubmit={event=>{event.preventDefault();if(text.trim()&&!busy&&!error&&!atLimit){onSend(text.trim());setText("");}}}><label className="field-label" htmlFor="practice-reply">Your reply</label><textarea className="message-field" id="practice-reply" rows={2} maxLength={1000} value={text} onChange={event=>setText(event.target.value)} disabled={busy||Boolean(error)||atLimit} placeholder="Type what you would say…"/><button className="action full mt-3" disabled={!text.trim()||busy||Boolean(error)||atLimit} type="submit">Send reply</button></form></div>;
}

