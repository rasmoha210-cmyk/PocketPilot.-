// src/floatingAiPanel.tsx
// Floating PocketPilot AI Messaging Panel (bottom-right launcher, minimize/expand/close, typing dots, history & action confirmation)

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  History,
  Maximize2,
  Minimize2,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';
import {
  AiChatMessage,
  AiConversation,
  ProposedAiAction,
  SUGGESTED_AI_QUESTIONS
} from './aiAssistantService';

export const FloatingAiAssistant: React.FC<{
  conversations: AiConversation[];
  activeConversationId: string | null;
  messages: AiChatMessage[];
  typing: boolean;
  onOpenPanel?: () => void;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onSendMessage: (text: string) => Promise<void>;
  onConfirmAction: (messageId: string, action: ProposedAiAction) => Promise<void>;
  onCancelAction: (messageId: string) => Promise<void>;
}> = ({
  conversations,
  activeConversationId,
  messages,
  typing,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onSendMessage,
  onConfirmAction,
  onCancelAction
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [input, setInput] = useState('');
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, typing, isOpen, isMinimized]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || typing) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          setIsMinimized(false);
        }}
        aria-label="Open PocketPilot AI"
        title="PocketPilot AI"
        style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 45 }}
        className="w-13 h-13 w-[52px] h-[52px] rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30 flex items-center justify-center transition-transform active:scale-95"
      >
        <Sparkles className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div
      style={{ position: 'fixed', bottom: '16px', right: '16px', zIndex: 50 }}
      className={`${
        isExpanded
          ? 'w-[calc(100vw-32px)] sm:w-[540px] max-h-[82vh]'
          : 'w-[calc(100vw-32px)] sm:w-[375px] max-h-[72vh]'
      } bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all`}
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="truncate">
            <p className="text-xs font-bold leading-tight truncate">PocketPilot AI</p>
            <p className="text-[10px] text-emerald-300 leading-tight">Finance Coach & Actions</p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowHistory((h) => !h)}
            title="Conversation History"
            aria-label="Toggle conversation history"
            className={`p-1.5 rounded-lg text-xs ${
              showHistory ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <History className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onNewConversation}
            title="New Conversation"
            aria-label="New conversation"
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsMinimized((m) => !m)}
            title={isMinimized ? 'Restore' : 'Minimize'}
            aria-label="Minimize panel"
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800"
          >
            {isMinimized ? <ChevronDown className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsMinimized(false);
              setIsExpanded((e) => !e);
            }}
            title={isExpanded ? 'Compact size' : 'Expand panel'}
            aria-label="Expand panel"
            className="hidden sm:inline-flex p-1.5 rounded-lg text-slate-300 hover:bg-slate-800"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            title="Close"
            aria-label="Close AI panel"
            className="p-1.5 rounded-lg text-slate-300 hover:bg-rose-600 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {showHistory && (
            <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-2.5 max-h-40 overflow-y-auto space-y-1.5 shrink-0">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Saved Conversations ({conversations.length})
                </span>
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  className="text-[11px] text-emerald-600 font-medium"
                >
                  Done
                </button>
              </div>
              {conversations.length === 0 ? (
                <p className="text-[11px] text-slate-400 px-1 py-1">No past conversations yet.</p>
              ) : (
                conversations.map((c) => (
                  <div
                    key={c.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs ${
                      c.id === activeConversationId
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 font-semibold'
                        : 'hover:bg-white dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectConversation(c.id);
                        setShowHistory(false);
                      }}
                      className="truncate text-left flex-1"
                    >
                      {c.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteConversation(c.id)}
                      aria-label="Delete conversation"
                      className="text-slate-400 hover:text-rose-600 p-0.5 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/60 dark:bg-slate-950/40">
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Ask me about your **budgets, savings goals, spending trends, or PocketPilot features**, or ask me to prepare an action like creating a budget or savings goal.
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-500">Suggested questions:</p>
                  {SUGGESTED_AI_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={typing}
                      onClick={() => void onSendMessage(q)}
                      className="w-full text-left px-3 py-2 rounded-xl bg-white dark:bg-slate-900 hover:border-emerald-500 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-emerald-600 text-white rounded-br-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800 rounded-bl-sm'
                  }`}
                >
                  {m.content}
                </div>

                {m.proposedAction && m.actionStatus === 'pending' && (
                  <div className="mt-2 max-w-[92%] p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2">
                    <p className="text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                      Confirm Action: {m.proposedAction.summary}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyActionId === m.id}
                        onClick={async () => {
                          setBusyActionId(m.id);
                          try {
                            await onConfirmAction(m.id, m.proposedAction!);
                          } finally {
                            setBusyActionId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold"
                      >
                        <Check className="w-3 h-3" />
                        Confirm
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === m.id}
                        onClick={() => void onCancelAction(m.id)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {m.proposedAction && m.actionStatus && m.actionStatus !== 'pending' && (
                  <span className="mt-1 text-[10px] font-medium text-slate-500 capitalize">
                    Action {m.actionStatus}
                  </span>
                )}
              </div>
            ))}

            {/* Animated 3-dot Typing Indicator */}
            {typing && (
              <div className="flex items-start">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input Form */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask PocketPilot AI..."
              disabled={typing}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={typing || !input.trim()}
              aria-label="Send message"
              className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </>
      )}
    </div>
  );
};
