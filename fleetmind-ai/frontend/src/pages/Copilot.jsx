import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, AreaChart, Area, CartesianGrid } from 'recharts';
import { api } from '../api';

const SUGGESTIONS = [
  'Show fleet summary',
  'Show high risk vehicles',
  'Show active vehicles',
  'Show charging vehicles',
  'Show maintenance vehicles',
  'Show low battery vehicles',
  'Show critical alerts',
  'Which batteries should be replaced?',
  'Which charger is overloaded?'
];
const CHAT_STORAGE_KEY = "fleetmind-ai-chat";
export default function Copilot() {
  const user = null;

  const username = user?.name || "";

  const greeting = username
    ? `Hi ${username}, I'm your FleetMind AI Copilot.`
    : "Hi! I'm your FleetMind AI Copilot.";

  const defaultMessage = [
    {
      role: "ai",
      text: `${greeting} Ask me about vehicle health, charging stations, alerts or maintenance — I'll pull live fleet data and explain what's happening.`,
      list: [],
      chart: null
    }
  ];
  const [messages, setMessages] = useState(() => {

  const savedChat = localStorage.getItem(CHAT_STORAGE_KEY);

  if (savedChat) {

    return JSON.parse(savedChat);

  }

  return defaultMessage;

});
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing]);
  useEffect(() => {

  localStorage.setItem(

    CHAT_STORAGE_KEY,

    JSON.stringify(messages)

  );

}, [messages]);

  async function send(query) {
    const q = query.trim();
    if (!q) return;
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setInput('');
    setTyping(true);
    try {
      const res = await api.askCopilot(q);
      setMessages((m) => [...m, { role: 'ai', ...res }]);
    } catch {
      setMessages((m) => [...m, { role: 'ai', text: 'Something went wrong reaching the fleet data service. Please try again.', list: [], chart: null }]);
    } finally {
      setTyping(false);
    }
  }
  function clearChat() {

  localStorage.removeItem(CHAT_STORAGE_KEY);

  setMessages(defaultMessage);

}

  return (
    <div className="chat-shell fade-in">
      <div className="chat-scroll" ref={scrollRef}>
        {messages.map((m, i) => (
          <div key={i} className={`chat-msg ${m.role}`}>
            <div className="chat-avatar" style={{ background: m.role === 'ai' ? 'linear-gradient(135deg, var(--purple), var(--blue))' : 'linear-gradient(135deg, var(--cyan), var(--blue))' }}>
              {m.role === 'ai' ? <Bot size={15} color="#05121f" /> : <User size={14} color="#05121f" />}
            </div>
            <div className={`chat-bubble ${m.role}`}>
              <p style={{ margin: 0 }}>{m.text}</p>
              {m.list && m.list.length > 0 && (
                <ul style={{ margin: '10px 0 0 0', paddingLeft: 18 }}>
                  {m.list.map((l, li) => <li key={li} style={{ marginBottom: 4, fontSize: 12.5 }}>{l}</li>)}
                </ul>
              )}
              {m.chart && m.chart.data && m.chart.data.length > 0 && (
                <div style={{ height: 140, marginTop: 12 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    {m.chart.type === 'area' ? (
                      <AreaChart data={m.chart.data}>
                        <defs>
                          <linearGradient id="chatGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--cyan)" stopOpacity={0.4} />
                            <stop offset="100%" stopColor="var(--cyan)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="rgba(148,197,255,0.08)" vertical={false} />
                        <XAxis dataKey="day" tick={{ fill: '#5c7092', fontSize: 9 }} axisLine={false} tickLine={false} />
                        <YAxis hide />
                        <Tooltip contentStyle={{ background: '#0d1526', border: '1px solid rgba(148,197,255,0.2)', borderRadius: 10, fontSize: 11 }} />
                        <Area type="monotone" dataKey="health" stroke="var(--cyan)" strokeWidth={2} fill="url(#chatGrad)" />
                      </AreaChart>
                    ) : (
                      <BarChart data={m.chart.data}>
                        <XAxis dataKey="name" tick={{ fill: '#5c7092', fontSize: 9 }} axisLine={false} tickLine={false} />
                        <YAxis hide />
                        <Tooltip contentStyle={{ background: '#0d1526', border: '1px solid rgba(148,197,255,0.2)', borderRadius: 10, fontSize: 11 }} />
                        <Bar dataKey="value" fill="var(--blue)" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        ))}
        {typing && (
          <div className="chat-msg ai">
            <div className="chat-avatar" style={{ background: 'linear-gradient(135deg, var(--purple), var(--blue))' }}>
              <Bot size={15} color="#05121f" />
            </div>
            <div className="chat-bubble ai">
              <div className="typing-dots"><span /><span /><span /></div>
            </div>
          </div>
        )}
      </div>

      <div className="chat-suggestions">
        {SUGGESTIONS.map((s) => (
          <button key={s} className="suggestion-chip" onClick={() => send(s)}>{s}</button>
        ))}
        <button
    className="suggestion-chip"
    onClick={clearChat}
>
    Clear Chat
</button>
      </div>
      

      <form
        className="chat-input-bar"
        onSubmit={(e) => { e.preventDefault(); send(input); }}
      >
        <Sparkles size={16} color="var(--purple)" />
        <input
          placeholder="Ask FleetMind AI about your fleet..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" className="chat-send"><Send size={15} /></button>
      </form>
    </div>
  );
}
