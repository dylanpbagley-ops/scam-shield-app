"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import type { PracticeMessage } from "@/lib/practice-types";
export type PracticeReview = {takeaway:string;observation:string;nextStep:string;outcome:"legitimate"|"fraudulent";explanation:string};
export function DebriefView({review,messages,busy,error,onRetry,onRestart}:{review:PracticeReview|null;messages:PracticeMessage[];busy:boolean;error:string|null;onRetry:()=>void;onRestart:()=>void}) {
 const heading=useRef<HTMLHeadingElement>(null);useEffect(()=>{heading.current?.focus();},[review,busy]);
 return <div className="page-content"><p className="eyebrow">Practice Studio · Your review</p><h1 className="review-title" ref={heading} tabIndex={-1}>{busy?"Preparing your review…":review?.takeaway||"Your practice review"}</h1>{busy&&<p role="status">Looking at the conversation.</p>}{error&&<div className="error" role="alert"><p>{error}</p><button className="action secondary" onClick={onRetry}>Try the review again</button></div>}{review&&<><p>{review.observation}</p><h2>Your next step</h2><p>{review.nextStep}</p><section className="section-rule"><h2>What was happening</h2><p>This scenario was {review.outcome === "legitimate"?"legitimate":"a scam"}. {review.explanation}</p></section><details className="accordion"><summary>Review the conversation</summary>{messages.map((m,index)=><p className="review-message" key={index}><strong>{m.role==="user"?"You":"Conversation partner"}:</strong> {m.content}</p>)}</details><p className="small-note">AI feedback may miss details.</p></>}<div className="button-row"><button className="action" disabled={busy} onClick={onRestart}>Practice again</button><Link className="action secondary" href="/">Back to home</Link></div></div>;
}

