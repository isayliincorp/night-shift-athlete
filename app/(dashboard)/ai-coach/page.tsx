"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Bot, Send, Plus, ChevronLeft, Loader2, Settings } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/store/appStore";
import type { AIConversation, AIMessage } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

const SUGGESTED_PROMPTS = [
  "How did my workout perform this week?",
  "Am I on track for my cut target?",
  "What should I eat before today's workout?",
  "How is my sleep affecting my training?",
  "Give me a deload plan",
  "What supplements should I prioritize?",
  "What's my weakest lift right now?",
  "Should I adjust calories based on recent trends?",
];

function renderMarkdown(text: string) {
  // Simple markdown: bold, bullets, code
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/^• (.*)/gm, "<li>$1</li>")
    .replace(/^- (.*)/gm, "<li>$1</li>")
    .replace(/`(.*?)`/g, "<code class=\"bg-border px-1 rounded text-amber-400 text-xs\">$1</code>")
    .replace(/\n/g, "<br/>");
}

export default function AICoachPage() {
  const router = useRouter();
  const supabase = createClient();
  const { profile } = useAppStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AIMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [showSidebar, setShowSidebar] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);

      const { data } = await supabase
        .from("ai_conversations")
        .select("*")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(20);
      setConversations(data ?? []);
    }
    init();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingText]);

  async function loadConversation(convId: string) {
    setActiveConvId(convId);
    setShowSidebar(false);
    const { data } = await supabase
      .from("ai_messages")
      .select("*")
      .eq("conversation_id", convId)
      .order("created_at");
    setMessages(data ?? []);
  }

  async function newConversation() {
    if (!userId) return;
    const { data } = await supabase
      .from("ai_conversations")
      .insert({ user_id: userId, title: "New conversation" })
      .select()
      .single();
    if (data) {
      setConversations(prev => [data, ...prev]);
      setActiveConvId(data.id);
      setMessages([]);
      setShowSidebar(false);
    }
  }

  async function sendMessage(text: string) {
    if (!text.trim() || streaming) return;
    if (!userId) return;

    let convId: string = activeConvId ?? "";
    if (!convId) {
      const { data } = await supabase
        .from("ai_conversations")
        .insert({ user_id: userId, title: text.slice(0, 40) })
        .select()
        .single();
      if (!data) return;
      convId = data.id;
      setActiveConvId(convId);
      setConversations(prev => [data, ...prev]);
    }

    const userMsg: AIMessage = {
      id: `temp-${Date.now()}`,
      conversation_id: convId,
      user_id: userId,
      role: "user",
      content: text,
      created_at: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setStreaming(true);
    setStreamingText("");

    const history = [...messages, userMsg].map(m => ({ role: m.role, content: m.content }));

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, conversation_id: convId }),
      });

      if (!res.ok) {
        const errText = await res.text();
        setMessages(prev => [...prev, {
          id: `err-${Date.now()}`, conversation_id: convId!, user_id: userId,
          role: "assistant" as const, content: `Error: ${errText || "AI unavailable. Check your API key in Settings."}`,
          created_at: new Date().toISOString(),
        }]);
        setStreaming(false);
        return;
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let full = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6);
              if (data === "[DONE]") break;
              try {
                const { text } = JSON.parse(data);
                if (text) { full += text; setStreamingText(full); }
              } catch {}
            }
          }
        }
      }

      const assistantMsg: AIMessage = {
        id: `stream-${Date.now()}`,
        conversation_id: convId,
        user_id: userId,
        role: "assistant",
        content: full,
        created_at: new Date().toISOString(),
      };
      setMessages(prev => [...prev, assistantMsg]);
      setStreamingText("");
    } catch {
      setMessages(prev => [...prev, {
        id: `err-${Date.now()}`, conversation_id: convId!, user_id: userId,
        role: "assistant" as const, content: "Connection error. Please try again.",
        created_at: new Date().toISOString(),
      }]);
    } finally {
      setStreaming(false);
    }
  }

  if (!profile?.ai_features_enabled) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-8 text-center">
        <div className="w-16 h-16 bg-blue-500/10 border border-blue-500/30 rounded-2xl flex items-center justify-center mb-4">
          <Bot size={28} className="text-blue-400" />
        </div>
        <h2 className="font-heading text-2xl text-white mb-2 tracking-wide">AI COACH</h2>
        <p className="text-muted text-sm mb-6 max-w-xs">Connect your OpenAI API key to unlock personalised AI coaching based on your actual training data.</p>
        <button onClick={() => router.push("/settings")} className="flex items-center gap-2 text-amber-500 hover:text-amber-400 text-sm min-h-0 h-auto">
          <Settings size={14} /> Configure in Settings
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Conversation sidebar */}
      <div className={cn(
        "absolute inset-y-0 left-0 z-30 w-64 bg-surface border-r border-border flex flex-col transition-transform duration-200 md:relative md:translate-x-0",
        showSidebar ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <span className="font-heading text-sm text-white tracking-wide">CONVERSATIONS</span>
          <button onClick={newConversation} className="text-muted hover:text-amber-500 min-h-0 h-auto"><Plus size={16} /></button>
        </div>
        <div className="overflow-y-auto flex-1 py-2">
          {conversations.map(conv => (
            <button key={conv.id} onClick={() => loadConversation(conv.id)}
              className={cn(
                "w-full text-left px-4 py-2.5 text-sm transition-colors min-h-0 h-auto",
                activeConvId === conv.id ? "bg-amber-500/10 text-amber-500" : "text-muted hover:text-white hover:bg-border"
              )}>
              <div className="truncate">{conv.title}</div>
              <div className="text-[10px] text-muted mt-0.5">{conv.updated_at.split("T")[0]}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Main chat */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0">
          <button onClick={() => setShowSidebar(!showSidebar)} className="md:hidden text-muted hover:text-white min-h-0 h-auto">
            <ChevronLeft size={18} />
          </button>
          <Bot size={18} className="text-blue-400 shrink-0" />
          <div className="flex-1">
            <span className="font-heading text-base text-white tracking-wide">AI COACH</span>
            <span className="text-muted text-xs ml-2">GPT-4o</span>
          </div>
          <button onClick={newConversation} className="text-muted hover:text-white min-h-0 h-auto">
            <Plus size={16} />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3">
          {messages.length === 0 && !streaming && (
            <div className="flex flex-col items-center justify-center flex-1 text-center">
              <Bot size={40} className="text-muted mb-4" />
              <p className="text-muted text-sm mb-6 max-w-xs">Ask me anything about your training, nutrition, or recovery.</p>
              <div className="flex flex-wrap gap-2 justify-center max-w-sm">
                {SUGGESTED_PROMPTS.slice(0, 6).map(prompt => (
                  <button key={prompt} onClick={() => sendMessage(prompt)}
                    className="px-3 py-2 bg-surface border border-border rounded-full text-xs text-muted hover:text-white hover:border-[#3a3a42] transition-colors min-h-0 h-auto text-left">
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map(msg => (
            <div key={msg.id} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
              <div className={cn(
                "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm",
                msg.role === "user"
                  ? "bg-amber-500/20 border border-amber-500/30 text-white rounded-tr-sm"
                  : "bg-surface border border-border text-white rounded-tl-sm"
              )}>
                {msg.role === "assistant" ? (
                  <div dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }} className="leading-relaxed" />
                ) : (
                  <p className="leading-relaxed">{msg.content}</p>
                )}
              </div>
            </div>
          ))}

          {/* Streaming */}
          {streaming && (
            <div className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm bg-surface border border-border text-white">
                {streamingText ? (
                  <div dangerouslySetInnerHTML={{ __html: renderMarkdown(streamingText) }} className="leading-relaxed" />
                ) : (
                  <div className="flex gap-1 items-center py-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-muted animate-bounce" style={{ animationDelay: "0ms" }} />
                    <div className="w-1.5 h-1.5 rounded-full bg-muted animate-bounce" style={{ animationDelay: "150ms" }} />
                    <div className="w-1.5 h-1.5 rounded-full bg-muted animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                )}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="px-4 py-3 border-t border-border shrink-0">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage(input)}
              placeholder="Ask your AI coach..."
              disabled={streaming}
              className="flex-1 bg-surface border border-border rounded-xl px-4 h-11 text-sm text-white placeholder:text-muted focus:border-blue-500 focus:outline-none disabled:opacity-50"
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={streaming || !input.trim()}
              className="w-11 h-11 bg-blue-500 hover:bg-blue-400 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl flex items-center justify-center transition-colors min-h-0"
            >
              {streaming ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
