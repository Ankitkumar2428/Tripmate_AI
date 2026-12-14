import {
  Cpu,
  Compass,
  Calendar,
  Wallet,
  Building2,
  MessageSquareText,
  Layers,
  CloudSun,
  CheckCircle2,
  Loader2,
  Clock,
  XCircle,
} from 'lucide-react';

const AGENT_ICONS = {
  orchestrator_init: Cpu,
  destination_agent: Compass,
  weather_agent: CloudSun,
  itinerary_agent: Calendar,
  budget_agent: Wallet,
  accommodation_agent: Building2,
  assistant_agent: MessageSquareText,
  orchestrator_finalize: Layers,
};

export const INITIAL_WORKFLOW_STEPS = [
  {
    agentId: 'orchestrator_init',
    name: 'Travel Orchestrator',
    task: 'Understanding travel requirements & resolving location coordinates',
    status: 'pending',
    durationMs: 0,
    summary: '',
  },
  {
    agentId: 'destination_agent',
    name: 'Destination Research Agent',
    task: 'Researching attractions, hidden gems & local experiences',
    status: 'pending',
    durationMs: 0,
    summary: '',
  },
  {
    agentId: 'weather_agent',
    name: 'Weather Intelligence Agent',
    task: 'Fetching Open-Meteo forecast & weather-aware scheduling advice',
    status: 'pending',
    durationMs: 0,
    summary: '',
  },
  {
    agentId: 'itinerary_agent',
    name: 'Itinerary Planning Agent',
    task: 'Creating balanced day-by-day schedules after research & weather barrier',
    status: 'pending',
    durationMs: 0,
    summary: '',
  },
  {
    agentId: 'budget_agent',
    name: 'Budget Optimization Agent',
    task: 'Calculating INR expense breakdown & budget tiers',
    status: 'pending',
    durationMs: 0,
    summary: '',
  },
  {
    agentId: 'accommodation_agent',
    name: 'Accommodation & Transport Agent',
    task: 'Finding stays, intercity transit & local transport',
    status: 'pending',
    durationMs: 0,
    summary: '',
  },
  {
    agentId: 'assistant_agent',
    name: 'Travel Assistant Agent',
    task: 'Preparing packing, weather, food & safety tips',
    status: 'pending',
    durationMs: 0,
    summary: '',
  },
  {
    agentId: 'orchestrator_finalize',
    name: 'Travel Orchestrator',
    task: 'Checking itinerary-budget consistency & unifying travel plan',
    status: 'pending',
    durationMs: 0,
    summary: '',
  },
];

export default function AgentActivityPanel({ steps = INITIAL_WORKFLOW_STEPS, isRunning = false }) {
  const completedCount = steps.filter((s) => s.status === 'completed').length;
  const progressPct = Math.round((completedCount / Math.max(1, steps.length)) * 100);

  return (
    <section
      aria-label="Multi-Agent Workflow Activity"
      className="glass-card rounded-3xl p-6 space-y-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isRunning
                  ? 'bg-cyan-400 animate-pulse shadow-[0_0_10px_#22d3ee]'
                  : completedCount === steps.length
                  ? 'bg-emerald-400'
                  : 'bg-slate-500'
              }`}
            />
            <h2 className="text-base font-bold text-white">Agent Activity Panel</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Live backend orchestration stream (sequential + parallel LLM execution)
          </p>
        </div>
        <span className="font-mono-num text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-700/70 text-cyan-300">
          {completedCount}/{steps.length}
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
        <div
          className="h-full bg-gradient-to-r from-violet-500 via-blue-500 to-cyan-400 transition-all duration-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <ol className="space-y-2.5">
        {steps.map((step, index) => {
          const Icon = AGENT_ICONS[step.agentId] || Cpu;
          const isStepRunning = step.status === 'running';
          const isCompleted = step.status === 'completed';
          const isFailed = step.status === 'failed';

          const borderClass = isStepRunning
            ? 'border-cyan-400/50 bg-cyan-500/10'
            : isCompleted
            ? 'border-emerald-500/35 bg-emerald-500/5'
            : isFailed
            ? 'border-rose-500/45 bg-rose-500/10'
            : 'border-slate-800 bg-slate-900/50';

          return (
            <li
              key={`${step.agentId}-${index}`}
              className={`rounded-2xl border px-4 py-3 transition-all ${borderClass}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      isStepRunning
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : isCompleted
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : isFailed
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{step.name}</div>
                    <div className="text-xs text-slate-400 mt-0.5 leading-snug">{step.task}</div>
                    {step.summary && (
                      <div className="text-xs text-emerald-300/90 mt-1.5 font-medium">{step.summary}</div>
                    )}
                    {step.error && (
                      <div className="text-xs text-rose-300 mt-1.5 font-medium">{step.error}</div>
                    )}
                  </div>
                </div>

                <div className="shrink-0 flex flex-col items-end gap-1">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                      isStepRunning
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30'
                        : isCompleted
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                        : isFailed
                        ? 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {isStepRunning && <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />}
                    {isCompleted && <CheckCircle2 className="w-3 h-3" aria-hidden="true" />}
                    {isFailed && <XCircle className="w-3 h-3" aria-hidden="true" />}
                    {step.status === 'pending' && <Clock className="w-3 h-3" aria-hidden="true" />}
                    {step.status}
                  </span>
                  {step.durationMs > 0 && (
                    <span className="font-mono-num text-[10px] text-slate-500">
                      {(step.durationMs / 1000).toFixed(1)}s
                    </span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
