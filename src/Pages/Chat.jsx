import { useState, useRef, useEffect, useCallback } from "react";
import { useSelector } from "react-redux";
import {
  Sparkles, Send, Trash2, CalendarDays, Wallet, Building2, Users, Hourglass, Star,
} from "lucide-react";
import { useSendAIChatMessageMutation } from "../store/api";
import "../PageCss/Tokens.css";
import "../PageCss/Chat.css";

// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────
const SUGGESTED_PROMPTS = [
  { Icon: CalendarDays, text: "What's on my schedule today?" },
  { Icon: Wallet,       text: "How much revenue did I make this month?" },
  { Icon: Building2,    text: "Show me my clinic status" },
  { Icon: Users,        text: "How many patients have I seen this week?" },
  { Icon: Hourglass,    text: "List my upcoming appointments" },
  { Icon: Star,         text: "What is my current rating?" },
];

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function formatTime(date) {
  return date.toLocaleTimeString("en-EG", { hour: "2-digit", minute: "2-digit" });
}

// Very light markdown → readable text (bold, line breaks)
function renderAIText(text) {
  if (!text) return null;
  const lines = text.split("\n");
  // Split into lines, handle **bold**
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((part, j) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={j}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });
    return (
      <span key={i}>
        {parts}
        {i < lines.length - 1 && <br />}
      </span>
    );
  });
}

// ─────────────────────────────────────────────
// AI CHAT PAGE
// ─────────────────────────────────────────────
export default function AIChatPage() {
  const { user } = useSelector((s) => s.auth);
  const doctorName = user?.name || "Doctor";
  const initials = doctorName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  // POST -> mutation. مفيش caching هنا أصلًا لإن كل رسالة
  // عندها history مختلف، فالهدف بس استبدال fetch اليدوي بالـ hook.
  const [sendAIChatMessage] = useSendAIChatMessageMutation();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const textareaRef    = useRef(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 120) + "px";
  }, [input]);

  const sendMessage = useCallback(async (text) => {
    const trimmed = (text || input).trim();
    if (!trimmed || loading) return;

    const userMsg = { role: "user", content: trimmed, time: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    // Build history for multi-turn (exclude current message)
    const history = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    try {
      const data = await sendAIChatMessage({ message: trimmed, history }).unwrap();
      const reply = data.reply || "Sorry, I couldn't get a response. Please try again.";

      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: reply, time: new Date() },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Connection error. Please check your network and try again.",
          time: new Date(),
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
      // Re-focus textarea after response
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  }, [input, loading, messages, sendAIChatMessage]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => setMessages([]);

  return (
    <div className="aic-page">

      {/* ── PAGE HEADER ── */}
      <div className="aic-header">
        <span className="aic-header__icon"><Sparkles size={22} strokeWidth={1.8} /></span>
        <div className="aic-header__text">
          <h1>AI Assistant</h1>
          <p>Ask anything about your clinics, appointments, patients, or financials.</p>
        </div>
        {messages.length > 0 && (
          <button className="aic-clear" onClick={clearChat}>
            <Trash2 size={14} /> Clear chat
          </button>
        )}
      </div>

      {/* ── CHAT WINDOW ── */}
      <div className="aic-window">

        {/* Messages / empty state */}
        <div className="aic-messages">
          {messages.length === 0 ? (
            <div className="aic-empty">
              <span className="aic-empty__ring"><Sparkles size={28} strokeWidth={1.6} /></span>
              <h3>Hi Dr. {doctorName.split(" ")[0]}</h3>
              <p>I have full visibility into your schedule, clinics, and finances. Ask me anything.</p>
              <div className="aic-suggestions">
                {SUGGESTED_PROMPTS.map(({ Icon, text }) => (
                  <button key={text} className="aic-suggestion" onClick={() => sendMessage(text)}>
                    <Icon size={16} strokeWidth={1.8} />
                    <span>{text}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg, i) => {
                const isUser = msg.role === "user";
                return (
                  <div key={i} className={`aic-msg${isUser ? " aic-msg--user" : ""}`}>
                    {/* Avatar */}
                    <div className={`aic-avatar${isUser ? " aic-avatar--user" : " aic-avatar--ai"}`}>
                      {isUser ? initials : <Sparkles size={14} />}
                    </div>

                    {/* Bubble + time */}
                    <div className="aic-msg__col">
                      <div
                        dir="auto"
                        className={`aic-bubble${isUser ? " aic-bubble--user" : " aic-bubble--ai"}${msg.isError ? " aic-bubble--error" : ""}`}
                      >
                        {isUser ? msg.content : renderAIText(msg.content)}
                      </div>
                      <div className="aic-time">{formatTime(msg.time)}</div>
                    </div>
                  </div>
                );
              })}

              {/* Typing indicator */}
              {loading && (
                <div className="aic-msg">
                  <div className="aic-avatar aic-avatar--ai"><Sparkles size={14} /></div>
                  <div className="aic-typing" aria-label="Assistant is typing">
                    <span /><span /><span />
                  </div>
                </div>
              )}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input row */}
        <div className="aic-input">
          <textarea
            ref={textareaRef}
            dir="auto"
            className="aic-textarea"
            rows={1}
            placeholder="Ask about today's schedule, revenue, patients…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
          />
          <button
            className="aic-send"
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            title="Send (Enter)"
            aria-label="Send"
          >
            <Send size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Footer note */}
        <div className="aic-note">
          Answers are based on your live clinic data · Press Enter to send, Shift+Enter for new line
        </div>
      </div>
    </div>
  );
}