import { useState, useRef, useEffect } from "react";

// ─────────────────────────────────────────────
// MOCK DATA
// ─────────────────────────────────────────────
const MOCK_CONVERSATIONS = [
  {
    id: "1",
    patient: { name: "Sara Rashed",   avatar: null, initials: "SR" },
    lastMsg: "شكراً دكتور، هتعمل زي ما قلت",
    lastTime: "9:14 AM",
    unread: 2,
    online: true,
    messages: [
      { id: "m1", from: "patient", text: "صباح الخير دكتور، عندي سؤال عن الدواء",        time: "9:00 AM" },
      { id: "m2", from: "doctor",  text: "أهلاً سارة، تفضلي",                             time: "9:02 AM" },
      { id: "m3", from: "patient", text: "هل ممكن آخد الكبسولة على معدة فاضية؟",         time: "9:05 AM" },
      { id: "m4", from: "doctor",  text: "لا، خديها بعد الأكل عشان متأثرش على المعدة", time: "9:08 AM" },
      { id: "m5", from: "patient", text: "شكراً دكتور، هتعمل زي ما قلت",                time: "9:14 AM" },
    ],
  },
  {
    id: "2",
    patient: { name: "Karim Mostafa", avatar: null, initials: "KM" },
    lastMsg: "Ok doctor, see you Monday",
    lastTime: "Yesterday",
    unread: 0,
    online: false,
    messages: [
      { id: "m1", from: "patient", text: "Doctor, I need to reschedule my appointment", time: "Mon 10:00 AM" },
      { id: "m2", from: "doctor",  text: "Sure Karim, what day works for you?",          time: "Mon 10:15 AM" },
      { id: "m3", from: "patient", text: "Monday at 2 PM if possible",                  time: "Mon 10:18 AM" },
      { id: "m4", from: "doctor",  text: "That works perfectly, I'll book it for you",  time: "Mon 10:20 AM" },
      { id: "m5", from: "patient", text: "Ok doctor, see you Monday",                   time: "Mon 10:21 AM" },
    ],
  },
  {
    id: "3",
    patient: { name: "Nour Adel",     avatar: null, initials: "NA" },
    lastMsg: "تمام، ربنا يشفيك",
    lastTime: "Tue",
    unread: 1,
    online: true,
    messages: [
      { id: "m1", from: "patient", text: "دكتور، الألم اتخف كتير بعد الجلسة",          time: "Tue 4:00 PM" },
      { id: "m2", from: "doctor",  text: "الحمد لله، استمري على العلاج",               time: "Tue 4:05 PM" },
      { id: "m3", from: "patient", text: "تمام، ربنا يشفيك",                           time: "Tue 4:06 PM" },
    ],
  },
  {
    id: "4",
    patient: { name: "Hassan Gamal",  avatar: null, initials: "HG" },
    lastMsg: "Understood, I'll follow the diet plan",
    lastTime: "Mon",
    unread: 0,
    online: false,
    messages: [
      { id: "m1", from: "doctor",  text: "Hassan, please avoid fatty foods this week",  time: "Mon 1:00 PM" },
      { id: "m2", from: "patient", text: "Understood, I'll follow the diet plan",        time: "Mon 1:10 PM" },
    ],
  },
];

// ─────────────────────────────────────────────
// ICONS
// ─────────────────────────────────────────────
function SearchIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>; }
function SendIcon()    { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>; }
function AttachIcon()  { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>; }
function BackIcon()    { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>; }
function EmojiIcon()   { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>; }

// ─────────────────────────────────────────────
// CSS
// ─────────────────────────────────────────────
const CSS = `
  .msg-root {
    display: flex;
    height: calc(100vh - 58px - 48px);
    background: var(--surface, #fff);
    border-radius: 14px;
    border: 1px solid var(--border, #e4eaf3);
    overflow: hidden;
    box-shadow: 0 1px 4px rgba(0,0,0,.07), 0 4px 16px rgba(26,86,160,.06);
  }

  /* ── LEFT PANEL ── */
  .msg-list-panel {
    width: 300px;
    flex-shrink: 0;
    border-right: 1px solid var(--border, #e4eaf3);
    display: flex;
    flex-direction: column;
    background: #fafcff;
  }
  .msg-list-header {
    padding: 18px 16px 12px;
    border-bottom: 1px solid var(--border, #e4eaf3);
  }
  .msg-list-title {
    font-size: .95rem;
    font-weight: 700;
    color: var(--text, #0d1520);
    margin-bottom: 10px;
  }
  .msg-search {
    display: flex;
    align-items: center;
    gap: 8px;
    background: var(--bg, #f0f4fa);
    border: 1px solid var(--border, #e4eaf3);
    border-radius: 9px;
    padding: 7px 11px;
    color: var(--soft, #94a3b8);
  }
  .msg-search input {
    border: none;
    background: transparent;
    outline: none;
    font-size: .8rem;
    color: var(--text, #0d1520);
    width: 100%;
    font-family: inherit;
  }
  .msg-search input::placeholder { color: var(--soft, #94a3b8); }

  .msg-conv-list { flex: 1; overflow-y: auto; }
  .msg-conv-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 11px 14px;
    cursor: pointer;
    transition: background .13s;
    border-bottom: 1px solid rgba(228,234,243,.5);
    position: relative;
  }
  .msg-conv-item:hover { background: var(--brand-light, #eff6ff); }
  .msg-conv-item--active {
    background: var(--brand-light, #eff6ff);
    border-right: 3px solid var(--brand, #1a56a0);
  }
  .msg-conv-avatar {
    width: 40px; height: 40px;
    border-radius: 50%;
    background: var(--brand, #1a56a0);
    color: #fff;
    display: flex; align-items: center; justify-content: center;
    font-size: .75rem; font-weight: 700;
    flex-shrink: 0;
    position: relative;
  }
  .msg-conv-online {
    position: absolute; bottom: 1px; right: 1px;
    width: 10px; height: 10px; border-radius: 50%;
    background: #22c55e; border: 2px solid #fafcff;
  }
  .msg-conv-body { flex: 1; min-width: 0; }
  .msg-conv-name {
    font-size: .82rem; font-weight: 600;
    color: var(--text, #0d1520);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .msg-conv-preview {
    font-size: .73rem; color: var(--muted, #64748b);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    margin-top: 2px;
  }
  .msg-conv-meta {
    display: flex; flex-direction: column; align-items: flex-end; gap: 4px;
    flex-shrink: 0;
  }
  .msg-conv-time { font-size: .65rem; color: var(--soft, #94a3b8); }
  .msg-conv-badge {
    min-width: 18px; height: 18px; border-radius: 10px;
    background: var(--brand, #1a56a0); color: #fff;
    font-size: .6rem; font-weight: 700;
    display: flex; align-items: center; justify-content: center;
    padding: 0 4px;
  }

  /* ── RIGHT PANEL ── */
  .msg-chat-panel {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .msg-chat-header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 18px;
    border-bottom: 1px solid var(--border, #e4eaf3);
    background: var(--surface, #fff);
  }
  .msg-chat-back {
    display: none;
    width: 32px; height: 32px;
    border-radius: 8px;
    border: none; background: var(--bg, #f0f4fa);
    align-items: center; justify-content: center;
    cursor: pointer; color: var(--muted, #64748b);
  }
  .msg-chat-header-avatar {
    width: 38px; height: 38px;
    border-radius: 50%;
    background: var(--brand, #1a56a0);
    color: #fff;
    display: flex; align-items: center; justify-content: center;
    font-size: .72rem; font-weight: 700;
    flex-shrink: 0;
    position: relative;
  }
  .msg-chat-header-online {
    position: absolute; bottom: 1px; right: 1px;
    width: 9px; height: 9px; border-radius: 50%;
    background: #22c55e; border: 2px solid var(--surface, #fff);
  }
  .msg-chat-header-info { flex: 1; }
  .msg-chat-header-name { font-size: .88rem; font-weight: 700; color: var(--text, #0d1520); }
  .msg-chat-header-status { font-size: .72rem; color: #22c55e; font-weight: 500; }
  .msg-chat-header-status--offline { color: var(--soft, #94a3b8); }

  /* ── MESSAGES AREA ── */
  .msg-chat-body {
    flex: 1;
    overflow-y: auto;
    padding: 20px 20px 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: #f8fafd;
  }

  .msg-bubble-row {
    display: flex;
    align-items: flex-end;
    gap: 8px;
  }
  .msg-bubble-row--doctor { flex-direction: row-reverse; }

  .msg-bubble-avatar {
    width: 28px; height: 28px;
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: .62rem; font-weight: 700;
    flex-shrink: 0;
  }
  .msg-bubble-avatar--patient { background: var(--brand-light, #eff6ff); color: var(--brand, #1a56a0); }
  .msg-bubble-avatar--doctor  { background: var(--brand, #1a56a0);        color: #fff; }

  .msg-bubble {
    max-width: 68%;
    padding: 9px 13px;
    border-radius: 14px;
    font-size: .82rem;
    line-height: 1.55;
    position: relative;
  }
  .msg-bubble--patient {
    background: var(--surface, #fff);
    color: var(--text, #0d1520);
    border: 1px solid var(--border, #e4eaf3);
    border-bottom-left-radius: 4px;
    box-shadow: 0 1px 3px rgba(0,0,0,.05);
  }
  .msg-bubble--doctor {
    background: var(--brand, #1a56a0);
    color: #fff;
    border-bottom-right-radius: 4px;
  }
  .msg-bubble-time {
    font-size: .62rem;
    margin-top: 4px;
    display: block;
  }
  .msg-bubble-time--patient { color: var(--soft, #94a3b8); }
  .msg-bubble-time--doctor  { color: rgba(255,255,255,.65); text-align: right; }

  /* ── INPUT AREA ── */
  .msg-input-area {
    padding: 12px 16px;
    border-top: 1px solid var(--border, #e4eaf3);
    background: var(--surface, #fff);
    display: flex;
    align-items: flex-end;
    gap: 10px;
  }
  .msg-input-box {
    flex: 1;
    background: var(--bg, #f0f4fa);
    border: 1px solid var(--border, #e4eaf3);
    border-radius: 12px;
    display: flex;
    align-items: flex-end;
    padding: 8px 12px;
    gap: 8px;
    transition: border-color .15s;
  }
  .msg-input-box:focus-within { border-color: var(--brand, #1a56a0); }
  .msg-input-box textarea {
    flex: 1;
    border: none;
    background: transparent;
    outline: none;
    font-size: .83rem;
    color: var(--text, #0d1520);
    resize: none;
    font-family: inherit;
    max-height: 100px;
    line-height: 1.5;
    min-height: 20px;
  }
  .msg-input-box textarea::placeholder { color: var(--soft, #94a3b8); }
  .msg-input-icon-btn {
    width: 28px; height: 28px;
    border: none; background: transparent;
    cursor: pointer; color: var(--soft, #94a3b8);
    display: flex; align-items: center; justify-content: center;
    border-radius: 7px; transition: color .13s, background .13s;
    flex-shrink: 0;
  }
  .msg-input-icon-btn:hover { background: var(--brand-light, #eff6ff); color: var(--brand, #1a56a0); }
  .msg-send-btn {
    width: 40px; height: 40px;
    border-radius: 11px;
    background: var(--brand, #1a56a0);
    border: none; cursor: pointer;
    color: #fff;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
    transition: background .13s, transform .1s;
  }
  .msg-send-btn:hover  { background: #1e40af; }
  .msg-send-btn:active { transform: scale(.93); }
  .msg-send-btn:disabled { background: var(--border, #e4eaf3); cursor: default; }

  /* ── EMPTY STATE ── */
  .msg-empty {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: var(--soft, #94a3b8);
    gap: 10px;
    padding: 40px;
  }
  .msg-empty-icon {
    width: 60px; height: 60px;
    border-radius: 16px;
    background: var(--brand-light, #eff6ff);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.8rem;
    margin-bottom: 6px;
  }
  .msg-empty-title { font-size: .9rem; font-weight: 600; color: var(--muted, #64748b); }
  .msg-empty-sub   { font-size: .78rem; text-align: center; max-width: 220px; }

  /* ── MOBILE ── */
  @media (max-width: 700px) {
    .msg-root { height: calc(100vh - 58px - 70px); border-radius: 10px; }
    .msg-list-panel {
      width: 100%;
      display: var(--list-display, flex);
    }
    .msg-chat-panel {
      display: var(--chat-display, none);
    }
    .msg-chat-back { display: flex; }
    .msg-conv-item--active { border-right-width: 2px; }
  }
`;

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
export default function MessagesPage() {
  const [conversations, setConversations] = useState(MOCK_CONVERSATIONS);
  const [activeId, setActiveId]           = useState(null);
  const [input, setInput]                 = useState("");
  const [search, setSearch]               = useState("");
  const [mobileView, setMobileView]       = useState("list"); // "list" | "chat"
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  const active = conversations.find((c) => c.id === activeId) || null;

  const filtered = conversations.filter((c) =>
    c.patient.name.toLowerCase().includes(search.toLowerCase()) ||
    c.lastMsg.toLowerCase().includes(search.toLowerCase())
  );

  // auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeId, active?.messages?.length]);

  // mark as read on open
  const openConversation = (id) => {
    setActiveId(id);
    setMobileView("chat");
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unread: 0 } : c))
    );
  };

  const sendMessage = () => {
    const text = input.trim();
    if (!text || !activeId) return;
    const newMsg = {
      id: `m${Date.now()}`,
      from: "doctor",
      text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeId
          ? { ...c, messages: [...c.messages, newMsg], lastMsg: text, lastTime: "Now" }
          : c
      )
    );
    setInput("");
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // mobile CSS vars
  const mobileListDisplay = mobileView === "list" ? "flex" : "none";
  const mobileChatDisplay = mobileView === "chat" ? "flex" : "none";

  return (
    <>
      <style>{CSS}</style>
      <div
        className="msg-root"
        style={{ "--list-display": mobileListDisplay, "--chat-display": mobileChatDisplay }}
      >
        {/* ── LEFT: conversation list ── */}
        <div className="msg-list-panel">
          <div className="msg-list-header">
            <div className="msg-list-title">Messages</div>
            <div className="msg-search">
              <SearchIcon />
              <input
                placeholder="Search patients…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="msg-conv-list">
            {filtered.length === 0 && (
              <div style={{ padding: "20px 16px", fontSize: ".78rem", color: "var(--soft)" }}>
                No conversations found.
              </div>
            )}
            {filtered.map((conv) => (
              <div
                key={conv.id}
                className={`msg-conv-item${activeId === conv.id ? " msg-conv-item--active" : ""}`}
                onClick={() => openConversation(conv.id)}
              >
                <div className="msg-conv-avatar">
                  {conv.patient.initials}
                  {conv.online && <div className="msg-conv-online" />}
                </div>
                <div className="msg-conv-body">
                  <div className="msg-conv-name">{conv.patient.name}</div>
                  <div className="msg-conv-preview">{conv.lastMsg}</div>
                </div>
                <div className="msg-conv-meta">
                  <div className="msg-conv-time">{conv.lastTime}</div>
                  {conv.unread > 0 && (
                    <div className="msg-conv-badge">{conv.unread}</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── RIGHT: chat area ── */}
        <div className="msg-chat-panel">
          {!active ? (
            <div className="msg-empty">
              <div className="msg-empty-icon">💬</div>
              <div className="msg-empty-title">Select a conversation</div>
              <div className="msg-empty-sub">Choose a patient from the list to start messaging</div>
            </div>
          ) : (
            <>
              {/* header */}
              <div className="msg-chat-header">
                <button
                  className="msg-chat-back"
                  onClick={() => { setMobileView("list"); setActiveId(null); }}
                >
                  <BackIcon />
                </button>
                <div className="msg-chat-header-avatar">
                  {active.patient.initials}
                  {active.online && <div className="msg-chat-header-online" />}
                </div>
                <div className="msg-chat-header-info">
                  <div className="msg-chat-header-name">{active.patient.name}</div>
                  <div className={`msg-chat-header-status${active.online ? "" : " msg-chat-header-status--offline"}`}>
                    {active.online ? "Online" : "Offline"}
                  </div>
                </div>
              </div>

              {/* messages */}
              <div className="msg-chat-body">
                {active.messages.map((msg) => {
                  const isDoc = msg.from === "doctor";
                  return (
                    <div key={msg.id} className={`msg-bubble-row${isDoc ? " msg-bubble-row--doctor" : ""}`}>
                      <div className={`msg-bubble-avatar msg-bubble-avatar--${msg.from}`}>
                        {isDoc ? "Dr" : active.patient.initials}
                      </div>
                      <div>
                        <div className={`msg-bubble msg-bubble--${msg.from}`}>
                          {msg.text}
                        </div>
                        <span className={`msg-bubble-time msg-bubble-time--${msg.from}`}>
                          {msg.time}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {/* input */}
              <div className="msg-input-area">
                <div className="msg-input-box">
                  <button className="msg-input-icon-btn" title="Attach file"><AttachIcon /></button>
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    placeholder="Type a message…"
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value);
                      e.target.style.height = "auto";
                      e.target.style.height = e.target.scrollHeight + "px";
                    }}
                    onKeyDown={handleKeyDown}
                  />
                  <button className="msg-input-icon-btn" title="Emoji"><EmojiIcon /></button>
                </div>
                <button
                  className="msg-send-btn"
                  onClick={sendMessage}
                  disabled={!input.trim()}
                  title="Send"
                >
                  <SendIcon />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}