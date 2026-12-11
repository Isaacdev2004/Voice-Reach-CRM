"use client";

import { useEffect, useState } from "react";
import { LuxuryCard } from "@/components/crm/luxury-card";

type History = {
  optedOut: boolean;
  messages: { message_sid: string; body: string; kind: string; created_at: string }[];
};

export function CustomerCareHistory({ contactId }: { contactId: string }) {
  const [history, setHistory] = useState<History | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/contacts/${encodeURIComponent(contactId)}/customer-care`, { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 404) return;
        if (!response.ok) throw new Error("History unavailable");
        const data: History = await response.json();
        if (!controller.signal.aborted) setHistory(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [contactId]);

  if (!history && !error) return null;
  return (
    <LuxuryCard>
      <h2>Customer Care SMS</h2>
      {error ? <p role="alert">Customer Care history is temporarily unavailable.</p> : history && (
        <>
          {history.optedOut && <p>SMS is suppressed for this contact.</p>}
          {history.messages.length === 0 && <p>No Customer Care replies recorded.</p>}
          {history.messages.map((message) => (
            <article key={message.message_sid}>
              <small>
                {message.kind === "stop" ? "Opt-out" : message.kind === "help" ? "Help request" : "Reply"} ·{" "}
                {new Date(message.created_at).toLocaleString()}
              </small>
              <p className="whitespace-pre-wrap break-words">{message.body}</p>
            </article>
          ))}
        </>
      )}
    </LuxuryCard>
  );
}
