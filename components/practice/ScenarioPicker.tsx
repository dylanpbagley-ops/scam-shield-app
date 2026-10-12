"use client";
import Link from "next/link";
import type { Category } from "@/lib/practice-types";
export function ScenarioPicker({onSelect,pending,error}:{onSelect:(category?:Category)=>void;pending:boolean;error:string|null}) {
 return <div className="page-content"><Link className="back-link" href="/">← Home</Link><h1>Practice Studio</h1><p>Practice what to do when you&apos;re unsure who to trust.</p><button className="action full" disabled={pending} onClick={()=>onSelect()}>{pending?"Choosing a conversation…":"Start a practice conversation"}</button><p className="small-note">Some situations are legitimate. Others are scams. Take a minute and decide how to respond.</p><section className="section-rule"><h2>Or choose a situation</h2><div className="scenario-list">{([["family","Family","A call from someone who says they're a relative."],["banking","Banking","A call about activity on your account."],["shopping","Shopping","A message about an order or payment."]] as const).map(([category,title,description])=><button key={category} className="path-button" disabled={pending} onClick={()=>onSelect(category)}><span><h3>{title}</h3><p>{description}</p></span><span aria-hidden="true">→</span></button>)}</div></section>{error&&<p className="error" role="alert">{error}</p>}</div>;
}

