"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import type { InputType } from "./types";
export function InputPanel({ onSubmit, submitting, error }: { onSubmit: (message: string, inputType: InputType) => void; submitting: boolean; error: string | null }) {
 const [message, setMessage] = useState(""); const [inputType, setInputType] = useState<InputType>("text");
 const [reading, setReading] = useState(false); const [progress, setProgress] = useState(0); const [ocrError, setOcrError] = useState<string | null>(null); const fileRef = useRef<HTMLInputElement>(null);
 async function readPhoto(event: React.ChangeEvent<HTMLInputElement>) {
  const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
  setOcrError(null); if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) { setOcrError("Choose an image smaller than 10 MB, or type the message instead."); return; }
  setReading(true); setProgress(0);
  let worker: Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>> | undefined;
  try { const { createWorker } = await import("tesseract.js"); worker = await createWorker("eng",1,{ logger: m => { if (m.status === "recognizing text") setProgress(Math.round(m.progress * 100)); } }); const { data: { text } } = await worker.recognize(file); const extracted = text.trim(); if (!extracted) throw new Error("No text"); if (extracted.length > 5000) { setOcrError("This image has too much text. Choose a smaller section or shorten the text below before checking."); } setMessage(extracted.slice(0,5000)); setInputType("photo"); }
  catch { setOcrError("We couldn't read that photo. Try a clearer image or type the message instead."); }
  finally { await worker?.terminate(); setReading(false); }
 }
 const busy = submitting || reading;
 return <div className="page-content"><Link className="back-link" href="/">← Home</Link><h1>Check a Message</h1><p>Take a minute. Look for warning signs before you respond.</p><form onSubmit={event => { event.preventDefault(); if (!busy && message.trim()) onSubmit(message.trim(),inputType); }}>
 <label className="field-label" htmlFor="check-message">Paste or type the message</label><textarea id="check-message" className="message-field" rows={7} maxLength={5000} value={message} disabled={busy} placeholder="A text, email, or what a caller said…" onChange={event => {setMessage(event.target.value);setInputType("text");}} aria-describedby="check-private" />
 <p className="small-note" id="check-private">Remove private details such as passwords, codes, and account numbers.</p>{inputType === "photo" && !reading && <p className="small">Text read from your photo. Review it before checking.</p>}
 {reading && <p className="notice" role="status">Reading your photo… {progress}%</p>}
 <div className="button-row"><button type="submit" className="action" disabled={busy || !message.trim()}>{submitting ? "Checking…" : "Check this message"}</button><button type="button" className="action secondary" disabled={busy} onClick={() => fileRef.current?.click()}>Upload a screenshot or photo</button><input ref={fileRef} type="file" accept="image/*" hidden onChange={readPhoto} aria-label="Upload a photo of a message" /></div>
 {(error || ocrError) && <p className="error" role="alert">{error || ocrError}</p>}<p className="small-note">AI can miss warning signs. This check cannot confirm who sent a message.</p></form></div>;
}
