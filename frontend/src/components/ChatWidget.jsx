import { useState } from "react";
import { postChat } from "../api";

/** Floating visitor chat. Hidden unless the studio switched it on in the admin. */
export default function ChatWidget({ greeting }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => [{ role: "assistant", content: greeting }]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    const next = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setSending(true);
    setError("");
    try {
      const res = await postChat(next);
      setMessages((m) => [...m, { role: "assistant", content: res.reply }]);
      if (res.lead_saved) {
        setMessages((m) => [...m, { role: "assistant", content: "Thanks! A designer will reply within one business day." }]);
      }
    } catch (err) {
      setError(err.message || "Chat is unavailable right now.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="Chat with the studio"
          className="flex h-[min(70vh,480px)] w-[min(92vw,360px)] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl"
        >
          <ul className="flex-1 space-y-3 overflow-y-auto p-4 text-sm" aria-live="polite">
            {messages.map((m, i) => (
              <li
                key={i}
                className={`max-w-[85%] rounded-2xl px-3 py-2 ${
                  m.role === "user" ? "ml-auto bg-accent text-onaccent" : "bg-canvas text-fg"
                }`}
              >
                {m.content}
              </li>
            ))}
            {sending && <li className="text-fg/60">Typing…</li>}
          </ul>
          {error && <p role="alert" className="px-4 pb-2 text-sm text-accent">{error}</p>}
          <form onSubmit={onSubmit} className="flex gap-2 border-t border-line p-3">
            <label className="sr-only" htmlFor="chat-input">Your message</label>
            <input
              id="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1000}
              placeholder="Ask about services or prices"
              className="min-h-11 flex-1 rounded-full border border-line bg-canvas px-4 text-sm"
            />
            <button type="submit" disabled={sending} className="btn-primary min-h-11 px-4 text-sm">
              Send
            </button>
          </form>
        </section>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="btn-primary min-h-12 rounded-full px-5 shadow-lg"
      >
        {open ? "Close chat" : "Chat with us"}
      </button>
    </div>
  );
}
