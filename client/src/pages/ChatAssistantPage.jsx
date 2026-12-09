import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Send,
  Sparkles,
  CheckCircle2,
  Loader2,
  MessageSquareText,
  Wand2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import api from '../api/client';
import { useToast } from '../context/ToastContext';

const QUICK_PROMPTS = [
  'Can you reduce my trip budget?',
  'Replace Day 2 activities with adventure activities.',
  'Suggest cheaper hotels.',
  'Add more sightseeing places.',
  'Make the itinerary suitable for children.',
  'What local food should I try?',
];

export default function ChatAssistantPage() {
  const { tripId } = useParams();
  const { showToast } = useToast();

  const [trip, setTrip] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [applyingMsgId, setApplyingMsgId] = useState(null);

  const bottomRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function loadContext() {
      try {
        const [tripRes, chatRes] = await Promise.all([
          api.get(`/trips/${tripId}`),
          api.get(`/chat/${tripId}`),
        ]);
        if (active) {
          setTrip(tripRes.data.trip);
          setMessages(chatRes.data.conversation?.messages || []);
        }
      } catch (err) {
        showToast(err.response?.data?.message || 'Could not load trip chat.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadContext();
    return () => {
      active = false;
    };
  }, [tripId, showToast]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || sending) return;

    setInput('');
    const optimisticUserMsg = {
      _id: `temp-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);
    setSending(true);

    try {
      const res = await api.post(`/chat/${tripId}`, { message: trimmed });
      setMessages(res.data.conversation?.messages || []);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== optimisticUserMsg._id));
      setInput(trimmed);
      showToast(err.response?.data?.message || 'AI Assistant failed to respond.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleApplyModification = async (messageId) => {
    setApplyingMsgId(messageId);
    try {
      const res = await api.post(`/chat/${tripId}/apply/${messageId}`);
      setTrip(res.data.trip);
      setMessages(res.data.conversation?.messages || []);
      showToast('Trip modifications saved to your itinerary!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to apply modifications.', 'error');
    } finally {
      setApplyingMsgId(null);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="min-h-screen bg-[#060914] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-4">
        {/* Top bar */}
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={`/trips/${tripId}`}
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition"
              aria-label="Back to trip results"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <MessageSquareText className="w-4 h-4 text-cyan-400" />
                AI Travel Assistant
              </h1>
              {trip && (
                <p className="text-xs text-slate-400">
                  Context: {trip.destination} ({trip.durationDays} days • ₹
                  {Number(trip.budget || 0).toLocaleString('en-IN')} • {trip.travelStyle})
                </p>
              )}
            </div>
          </div>

          <Link
            to={`/trips/${tripId}`}
            className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-400/25"
          >
            View Updated Trip Plan
          </Link>
        </div>

        {/* Chat window */}
        <div className="flex-1 glass-card rounded-3xl p-4 sm:p-6 flex flex-col min-h-[500px] max-h-[70vh]">
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {loading ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-cyan-400" /> Loading trip context...
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 py-10 space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Ask anything about your {trip?.destination || 'trip'} plan
                  </h2>
                  <p className="text-sm text-slate-400 mt-1 max-w-md">
                    Request budget trims, day replacements, kid-friendly adjustments, hotel alternatives, or local
                    food recommendations.
                  </p>
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const mod = msg.suggestedModification;

                return (
                  <div
                    key={msg._id || idx}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white rounded-br-sm'
                          : 'bg-slate-900/90 border border-slate-800 text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      {msg.content}
                    </div>

                    {!isUser && mod?.hasChanges && (
                      <div className="mt-2 max-w-[85%] rounded-2xl bg-cyan-950/50 border border-cyan-400/35 p-3.5 space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-bold text-cyan-200">
                          <Wand2 className="w-4 h-4 text-cyan-400" />
                          Proposed Itinerary / Budget Modification
                        </div>
                        <p className="text-xs text-slate-300">{mod.summary}</p>
                        {mod.applied ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                            <CheckCircle2 className="w-4 h-4" /> Changes applied to saved trip
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleApplyModification(msg._id)}
                            disabled={applyingMsgId === msg._id}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-emerald-600 to-cyan-600 hover:brightness-110 disabled:opacity-60 transition"
                          >
                            {applyingMsgId === msg._id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            Confirm & Apply Changes to Saved Trip
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex items-start">
                <div className="rounded-2xl bg-slate-900/90 border border-slate-800 px-4 py-3 text-xs text-cyan-300 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Travel Assistant Agent is reviewing your trip context...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Quick prompts */}
          <div className="pt-3 mt-3 border-t border-slate-800/80 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(q)}
                className="px-3 py-1.5 rounded-full text-xs bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-cyan-200 transition"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="mt-3 flex items-end gap-2.5"
          >
            <label htmlFor="chat-input" className="visually-hidden">
              Ask the AI Travel Assistant
            </label>
            <textarea
              id="chat-input"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question or request an itinerary modification..."
              className="flex-1 min-h-[48px] max-h-32 rounded-xl bg-slate-900/90 border border-slate-700 px-4 py-3 text-sm text-white placeholder:text-slate-500 resize-y"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="h-[48px] px-5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white font-semibold text-sm inline-flex items-center gap-2 hover:brightness-110 disabled:opacity-50 transition"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
