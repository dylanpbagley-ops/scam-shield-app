"use client";

import { useState } from "react";
import { ScenarioPicker } from "./ScenarioPicker";
import { ChatView } from "./ChatView";
import { DebriefView } from "./DebriefView";
import type { ChatMessage, Debrief, Scenario } from "./types";

type Stage = "picker" | "chat" | "debrief";
type ChatStatus = "idle" | "sending" | "error";
type DebriefStatus = "loading" | "success" | "error";

const GENERIC_ERROR = "Something went wrong. Please try again.";

async function parseJsonSafe(res: Response) {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export function PracticeExperience() {
  const [stage, setStage] = useState<Stage>("picker");
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatStatus, setChatStatus] = useState<ChatStatus>("idle");
  const [pendingRetry, setPendingRetry] = useState<ChatMessage[] | null>(null);

  const [pickerPendingMode, setPickerPendingMode] = useState<"custom" | "random" | null>(null);
  const [pickerError, setPickerError] = useState<string | null>(null);

  const [debriefStatus, setDebriefStatus] = useState<DebriefStatus>("loading");
  const [debrief, setDebrief] = useState<Debrief | null>(null);

  function beginScenario(s: Scenario) {
    setScenario(s);
    setMessages([{ role: "assistant", content: s.startMessage }]);
    setChatStatus("idle");
    setPendingRetry(null);
    setStage("chat");
  }

  function selectFixed(s: Scenario) {
    beginScenario(s);
  }

  async function generate(mode: "custom" | "random", description?: string) {
    setPickerPendingMode(mode);
    setPickerError(null);
    try {
      const res = await fetch("/api/practice/scenario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, description }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data.error || GENERIC_ERROR);
      beginScenario({
        id: data.scenario.id,
        title: data.scenario.title,
        description: data.scenario.description,
        startMessage: data.scenario.startMessage,
        source: data.scenario.source,
        personaDescription: data.scenario.personaDescription,
      });
    } catch (err) {
      setPickerError(err instanceof Error ? err.message : GENERIC_ERROR);
    } finally {
      setPickerPendingMode(null);
    }
  }

  async function sendToApi(payloadMessages: ChatMessage[]) {
    if (!scenario) return;
    setChatStatus("sending");
    try {
      const res = await fetch("/api/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: payloadMessages,
          scenarioId: scenario.source === "fixed" ? scenario.id : undefined,
          personaDescription: scenario.source !== "fixed" ? scenario.personaDescription : undefined,
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data.error || GENERIC_ERROR);
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply as string }]);
      setChatStatus("idle");
      setPendingRetry(null);
    } catch {
      setChatStatus("error");
      setPendingRetry(payloadMessages);
    }
  }

  function sendMessage(text: string) {
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    void sendToApi(next);
  }

  function retrySend() {
    if (pendingRetry) void sendToApi(pendingRetry);
  }

  async function fetchDebrief() {
    if (!scenario) return;
    setDebriefStatus("loading");
    try {
      const res = await fetch("/api/debrief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, scenarioTitle: scenario.title, scenarioSource: scenario.source }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) throw new Error(data.error || GENERIC_ERROR);
      setDebrief(data as Debrief);
      setDebriefStatus("success");
    } catch {
      setDebriefStatus("error");
    }
  }

  function finishAndReview() {
    setStage("debrief");
    void fetchDebrief();
  }

  function restart() {
    setStage("picker");
    setScenario(null);
    setMessages([]);
    setDebrief(null);
    setPickerError(null);
    setPendingRetry(null);
  }

  if (stage === "picker") {
    return (
      <ScenarioPicker
        onSelectFixed={selectFixed}
        onGenerate={generate}
        pendingMode={pickerPendingMode}
        error={pickerError}
      />
    );
  }

  if (stage === "chat" && scenario) {
    return (
      <ChatView
        scenario={scenario}
        messages={messages}
        status={chatStatus}
        onSend={sendMessage}
        onRetry={retrySend}
        onFinish={finishAndReview}
      />
    );
  }

  return (
    <DebriefView
      status={debriefStatus}
      debrief={debrief}
      scenarioTitle={scenario?.title ?? "Practice Scenario"}
      onRetry={fetchDebrief}
      onRestart={restart}
    />
  );
}
