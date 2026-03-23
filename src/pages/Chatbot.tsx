import React, { useState, useRef, useEffect } from "react";
import {
  MessageSquare,
  Send,
  Bot,
  Stethoscope,
  Loader2,
  Trash2,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useStore } from "../store/useStore";
import { createChatSession } from "../lib/gemini";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";

export default function Chatbot() {
  const { chatHistory, addChatMessage, clearChatHistory } = useStore();
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [chatSession, setChatSession] = useState<any>(null);

  useEffect(() => {
    setChatSession(createChatSession());
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !chatSession) return;

    const userMessage = input.trim();
    setInput("");

    addChatMessage({
      id: Date.now().toString(),
      role: "user",
      content: userMessage,
      timestamp: new Date().toISOString(),
    });

    setLoading(true);

    try {
      const result = await chatSession.sendMessage({ message: userMessage });

      addChatMessage({
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: result.text,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Chat error:", error);
      addChatMessage({
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content:
          "I'm sorry, I encountered an error processing your request. Please try again.",
        timestamp: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-7rem)] md:h-[calc(100vh-8rem)] max-w-4xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in duration-500">
      {/* Chat Header */}
      <div className="bg-slate-50 border-b border-slate-200 p-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-teal-100 p-2 rounded-lg text-teal-800">
            <Bot size={24} />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900">
              Clinical AI Assistant
            </h2>
            <p className="text-xs text-slate-500 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span>
              Online
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={clearChatHistory}
          className="text-slate-500 hover:text-red-600 hover:bg-red-50"
          title="Clear Chat"
        >
          <Trash2 size={18} />
        </Button>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
        {chatHistory.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4">
            <div className="bg-teal-50 p-4 rounded-full text-teal-700 mb-2">
              <MessageSquare size={48} strokeWidth={1.5} />
            </div>
            <p className="text-lg font-medium text-slate-700">
              How can I assist you, Doctor?
            </p>
            <p className="text-sm max-w-md text-center">
              Ask about clinical guidelines, drug interactions, or differential
              diagnoses.
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-4">
              {[
                "What are the latest guidelines for hypertension?",
                "List common side effects of Lisinopril.",
                "Differential diagnosis for acute RLQ pain",
              ].map((q, i) => (
                <button
                  key={i}
                  onClick={() => setInput(q)}
                  className="text-xs bg-white border border-slate-200 px-3 py-1.5 rounded-full hover:bg-teal-50 hover:text-teal-800 hover:border-teal-200 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          chatHistory.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 ${
                  msg.role === "user"
                    ? "bg-teal-700 text-white"
                    : "bg-blue-100 text-blue-800"
                }`}
              >
                {msg.role === "user" ? (
                  <Stethoscope size={16} />
                ) : (
                  <Bot size={18} />
                )}
              </div>
              <div
                className={`max-w-[80%] rounded-2xl px-5 py-3.5 shadow-sm ${
                  msg.role === "user"
                    ? "bg-teal-700 text-white rounded-tr-sm"
                    : "bg-white border border-slate-200 text-slate-800 rounded-tl-sm"
                }`}
              >
                {msg.role === "user" ? (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <div className="prose prose-sm max-w-none prose-p:leading-relaxed prose-a:text-teal-700 prose-headings:text-slate-900 prose-strong:text-slate-900">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                )}
                <span
                  className={`text-[10px] block mt-2 opacity-70 ${msg.role === "user" ? "text-teal-100 text-right" : "text-slate-400"}`}
                >
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>
          ))
        )}
        {loading && (
          <div className="flex gap-4">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center shrink-0 mt-1">
              <Bot size={18} />
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-5 py-4 shadow-sm flex items-center gap-2">
              <Loader2 className="animate-spin text-teal-700" size={16} />
              <span className="text-sm text-slate-500">
                Analyzing clinical data...
              </span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input */}
      <div className="p-3 md:p-4 bg-white border-t border-slate-200 shrink-0">
        <form
          onSubmit={handleSend}
          className="flex gap-2 md:gap-3 max-w-4xl mx-auto relative"
        >
          <Input
            placeholder="Type your clinical query here..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            className="flex-1 h-12 md:h-14 pl-4 pr-14 rounded-full border-slate-300 focus:border-teal-500 focus:ring-teal-500 shadow-sm text-sm md:text-base"
          />
          <Button
            type="submit"
            disabled={loading || !input.trim()}
            size="icon"
            className="absolute right-1.5 top-1.5 bottom-1.5 h-9 w-9 md:h-11 md:w-11 rounded-full bg-teal-700 hover:bg-teal-800 shadow-sm transition-transform active:scale-95"
          >
            <Send size={18} className="ml-0.5" />
          </Button>
        </form>
        <p className="text-center text-[10px] md:text-xs text-slate-400 mt-2 md:mt-3">
          AI can make mistakes. Always verify important medical information with
          clinical judgment.
        </p>
      </div>
    </div>
  );
}
