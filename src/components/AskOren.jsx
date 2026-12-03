import { useEffect, useRef, useState } from "react";
import Sparkle from "./Sparkle";
import { answer, STARTER_QUESTIONS } from "../lib/askOren";

// Side drawer. It stays mounted so the conversation survives closing it and switching tabs.
export default function AskOren({ ctx, open, onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Grow the box with the question, up to a few lines.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  const ask = (text) => {
    const question = text.trim();
    if (!question || thinking) return;
    setMessages((m) => [...m, { role: "user", text: question }]);
    setInput("");
    setThinking(true);
    setTimeout(() => {
      setMessages((m) => [...m, { role: "assistant", ...answer(question, ctx) }]);
      setThinking(false);
    }, 450);
  };

  const reset = () => {
    setMessages([]);
    setInput("");
    inputRef.current?.focus();
  };

  const lastAssistant = messages.findLastIndex((m) => m.role === "assistant");
  const empty = messages.length === 0 && !thinking;

  return (
    <aside id="ask-oren-drawer" className={`ask-drawer ${open ? "open" : ""}`} aria-label="Ask Oren"
      aria-hidden={!open} inert={!open}>
      <header className="ask-header">
        <Sparkle size={16} />
        <strong>Ask Oren</strong>
        <span className="ask-context">{ctx.headline.year}</span>
        <div className="ask-header-actions">
          {!empty && (
            <button type="button" className="ask-icon-btn" onClick={reset} title="New conversation" aria-label="New conversation">
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M12 5v14M5 12h14" /></svg>
            </button>
          )}
          <button type="button" className="ask-icon-btn" onClick={onClose} title="Close" aria-label="Close Ask Oren">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
      </header>

      <div className="ask-messages" ref={listRef} aria-live="polite">
        {empty ? (
          <div className="ask-welcome">
            <div className="ask-welcome-icon"><Sparkle size={28} white /></div>
            <h2>Hi Meera, what would you like to know?</h2>
            <p>I can work through Nimbus Cement's CCTS position, plant emissions, physical hazards and carbon price scenarios.</p>
            <div className="ask-suggestions">
              {STARTER_QUESTIONS.map((q) => (
                <button type="button" key={q} className="ask-suggestion" onClick={() => ask(q)}>{q}</button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m, idx) => (
              <div key={idx} className={`ask-msg ${m.role}`}>
                {m.role === "assistant" && <span className="ask-avatar"><Sparkle size={12} white /></span>}
                <div className="ask-bubble">
                  {m.text.split("\n\n").map((para, i) => <p key={i}>{para}</p>)}
                  {m.bullets && <ul>{m.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>}
                  {idx === lastAssistant && !thinking && m.followUps?.length > 0 && (
                    <div className="ask-chips">
                      {m.followUps.map((f) => (
                        <button type="button" key={f} className="ask-chip" onClick={() => ask(f)}>{f}</button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="ask-msg assistant">
                <span className="ask-avatar"><Sparkle size={12} white /></span>
                <div className="ask-bubble ask-typing" aria-label="Oren is thinking"><span /><span /><span /></div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="ask-compose">
        <form className="ask-input" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
          <textarea ref={inputRef} rows={1} value={input} onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(input); } }}
            placeholder="Ask about liability, plants or hazards" aria-label="Your question" />
          <button type="submit" className="ask-send" disabled={!input.trim() || thinking} aria-label="Send">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M12 19V5M5 12l7-7 7 7" /></svg>
          </button>
        </form>
        <div className="ask-footnote">Answers are worked out by rules from the plant, CCTS and hazard data on this dashboard. No language model is used.</div>
      </div>
    </aside>
  );
}
