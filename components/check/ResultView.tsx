"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import type { AnalyzeResult } from "./types";
const labels = {danger:"High concern",caution:"Some concern",unsure:"Can't tell from this message",safe:"No obvious warning signs"};
export function ResultView({result,message,onReset}:{result:AnalyzeResult;message:string;onReset:()=>void}) {
 const heading=useRef<HTMLHeadingElement>(null);useEffect(()=>{heading.current?.focus();},[]);
 return <div className="page-content"><button className="back-link" onClick={onReset}>← Check a Message</button><div><span className={`status-label ${result.riskLevel}`}>{labels[result.riskLevel]}</span></div><h1 ref={heading} tabIndex={-1}>{result.verdict}</h1><section className="next-action"><h2>What to do next</h2><p>{result.nextStep}</p></section>{result.whyThisMatters && <section><h2>{result.riskLevel === "safe" ? "What this check can tell you" : "Why pause?"}</h2><p>{result.whyThisMatters}</p></section>}
 {Boolean(result.warningSigns?.length) && <details className="accordion"><summary>Why this raised concern</summary><ul>{result.warningSigns?.map((sign,index)=><li key={index}>{sign}</li>)}</ul></details>}
 <details className="accordion"><summary>View the message you checked</summary><p className="review-message">{message}</p></details><p className="small-note">AI can miss details. This result does not verify the sender or guarantee that a message is safe.</p><div className="button-row"><button className="action" onClick={onReset}>Check another message</button><Link className="action secondary" href="/resources?help=responded">I may have already responded</Link></div></div>;
}
