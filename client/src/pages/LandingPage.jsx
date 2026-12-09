import { Link, useNavigate } from 'react-router-dom';
import {
  Compass,
  Calendar,
  Wallet,
  Building2,
  MessageSquareText,
  Cpu,
  ArrowRight,
  Sparkles,
  Map,
  CheckCircle2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import DestinationImage from '../components/DestinationImage';
import { useAuth } from '../context/AuthContext';

const AGENTS = [
  {
    name: 'Travel Orchestrator',
    role: 'Central Coordinator',
    icon: Cpu,
    accent: 'from-violet-500 to-purple-500',
    desc: 'Validates requirements, coordinates sequential and parallel agent execution, and checks itinerary-budget consistency.',
  },
  {
    name: 'Destination Research Agent',
    role: 'Discovery & Geo Specialist',
    icon: Compass,
    accent: 'from-cyan-500 to-blue-500',
    desc: 'Finds must-visit landmarks, hidden gems, and authentic experiences enriched with OpenStreetMap coordinates.',
  },
  {
    name: 'Itinerary Planning Agent',
    role: 'Schedule Architect',
    icon: Calendar,
    accent: 'from-blue-500 to-indigo-500',
    desc: 'Builds balanced morning, afternoon, and evening plans clustered by proximity to prevent rushed travel.',
  },
  {
    name: 'Budget Optimization Agent',
    role: 'INR Cost Analyst',
    icon: Wallet,
    accent: 'from-emerald-500 to-teal-500',
    desc: 'Splits expenses across stay, transit, food, and activities with Low, Medium, and Premium tier comparisons.',
  },
  {
    name: 'Accommodation & Transport Agent',
    role: 'Stays & Transit Advisor',
    icon: Building2,
    accent: 'from-amber-500 to-orange-500',
    desc: 'Suggests suitable hotels, hostels, trains, buses, and local transport while clearly marking AI estimates.',
  },
  {
    name: 'Travel Assistant Agent',
    role: 'Conversational Co-Pilot',
    icon: MessageSquareText,
    accent: 'from-pink-500 to-rose-500',
    desc: 'Delivers packing lists, local food picks, safety tips, and conversational itinerary edits saved to your plan.',
  },
];

const SCENARIOS = [
  {
    title: 'Manali Budget Escape',
    destination: 'Manali',
    source: 'Delhi',
    days: 4,
    budget: 12000,
    travellers: 2,
    style: 'Budget',
    interests: ['Nature', 'Adventure', 'Food'],
    transport: 'Bus',
    summary: '4-day Himalayan backpacker itinerary with Old Manali cafes, Solang Valley, and hostel + Volvo bus budget optimization.',
  },
  {
    title: 'Jaipur Family Heritage',
    destination: 'Jaipur',
    source: 'Mumbai',
    days: 3,
    budget: 25000,
    travellers: 4,
    style: 'Family',
    interests: ['Historical Places', 'Food', 'Shopping'],
    transport: 'Train',
    summary: '3-day royal Pink City family trip balancing Amber Fort, City Palace, comfortable stays, and Rajasthani thalis.',
  },
  {
    title: 'Rishikesh Adventure Weekend',
    destination: 'Rishikesh',
    source: 'Delhi',
    days: 2,
    budget: 9000,
    travellers: 2,
    style: 'Adventure',
    interests: ['Adventure', 'Nature', 'Spiritual Places'],
    transport: 'Bus',
    summary: 'Action-packed 2 days featuring white-water rafting, riverside camping, Ganga Aarti, and local cafe hopping.',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleTryScenario = (scenario) => {
    const start = new Date();
    start.setDate(start.getDate() + 10);
    const end = new Date(start);
    end.setDate(start.getDate() + scenario.days - 1);

    const prefill = {
      source: scenario.source,
      destination: scenario.destination,
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      travellers: scenario.travellers,
      budget: scenario.budget,
      travelStyle: scenario.style,
      interests: scenario.interests,
      preferredTransport: scenario.transport,
    };

    if (isAuthenticated) {
      navigate('/plan', { state: { prefill } });
    } else {
      navigate('/register', { state: { prefill } });
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#060914]">
      {/* Animated background orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="aurora-orb-1 absolute -top-40 -left-32 w-[34rem] h-[34rem] rounded-full bg-violet-600/20 blur-[130px]" />
        <div className="aurora-orb-2 absolute top-1/3 -right-32 w-[30rem] h-[30rem] rounded-full bg-cyan-500/15 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 w-[28rem] h-[28rem] rounded-full bg-blue-600/15 blur-[130px]" />
      </div>

      <Navbar />

      <main className="relative z-10">
        {/* Hero */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-7">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-300 text-xs font-semibold tracking-wide uppercase">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Powered by 6 Collaborating AI Agents
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
                Your Personal{' '}
                <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                  AI Travel Planner
                </span>
              </h1>

              <p className="text-lg text-slate-300 max-w-2xl leading-relaxed">
                TripMate AI replaces hours of fragmented research with genuine multi-agent orchestration. Six
                specialized LLM agents collaborate in real time to research destinations, craft clustered daily
                itineraries, optimize INR budgets, recommend stays, and adapt plans conversationally.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  to={isAuthenticated ? '/plan' : '/register'}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:brightness-110 shadow-xl shadow-blue-600/25 transition"
                >
                  {isAuthenticated ? 'Plan a New Trip' : 'Get Started Free'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                {!isAuthenticated && (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-semibold text-slate-200 glass-panel hover:bg-white/10 transition"
                  >
                    Sign In to Dashboard
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg">
                <div className="glass-panel rounded-xl p-3.5">
                  <div className="text-xl font-bold text-white">5 + 1</div>
                  <div className="text-xs text-slate-400 mt-0.5">Specialized Agents</div>
                </div>
                <div className="glass-panel rounded-xl p-3.5">
                  <div className="text-xl font-bold text-cyan-300">Live SSE</div>
                  <div className="text-xs text-slate-400 mt-0.5">Agent Pipeline Stream</div>
                </div>
                <div className="glass-panel rounded-xl p-3.5">
                  <div className="text-xl font-bold text-violet-300">OSM + Meteo</div>
                  <div className="text-xs text-slate-400 mt-0.5">Maps & Weather Data</div>
                </div>
              </div>
            </div>

            {/* Hero visual card */}
            <div className="lg:col-span-5">
              <div className="glass-card rounded-3xl p-5 space-y-4">
                <div className="relative rounded-2xl overflow-hidden">
                  <DestinationImage destination="Manali" className="h-56 w-full" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                    <div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-medium mb-1.5">
                        <CheckCircle2 className="w-3 h-3" /> Budget Verified
                      </span>
                      <h2 className="text-lg font-bold text-white">4-Day Manali Escape</h2>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-300">Est. Total</div>
                      <div className="text-lg font-bold font-mono-num text-cyan-300">₹11,400</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Orchestrated Agent Pipeline
                  </div>
                  {[
                    ['Destination Research Agent', 'Mapped 8 attractions & 2 hidden gems'],
                    ['Itinerary Planning Agent', 'Clustered 4 days (Morning / Afternoon / Evening)'],
                    ['Budget Optimization Agent', 'Allocated stay, Volvo transit, food & activities'],
                    ['Travel Assistant Agent', 'Ready for live conversational plan edits'],
                  ].map(([title, sub]) => (
                    <div
                      key={title}
                      className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/75 border border-slate-800 px-3.5 py-2.5"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">{title}</div>
                        <div className="text-[11px] text-slate-400">{sub}</div>
                      </div>
                      <span className="shrink-0 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Agents Showcase */}
        <section id="agents" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold text-white">Multi-Agent Architecture</h2>
            <p className="mt-3 text-slate-300 text-sm sm:text-base">
              Every trip is generated by independent backend LLM agents passing structured JSON under a central
              orchestrator.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {AGENTS.map((agent) => {
              const Icon = agent.icon;
              return (
                <article
                  key={agent.name}
                  className="glass-card rounded-2xl p-6 hover:border-cyan-400/35 transition group"
                >
                  <div
                    className={`w-11 h-11 rounded-xl bg-gradient-to-br ${agent.accent} flex items-center justify-center mb-4 shadow-lg`}
                  >
                    <Icon className="w-5 h-5 text-white" aria-hidden="true" />
                  </div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-cyan-300/90">
                    {agent.role}
                  </div>
                  <h3 className="text-lg font-bold text-white mt-1">{agent.name}</h3>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">{agent.desc}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Real-world Scenarios */}
        <section id="scenarios" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-3xl font-bold text-white">Real-World Scenarios</h2>
              <p className="mt-2 text-slate-300 text-sm sm:text-base">
                Launch a pre-configured scenario directly into the multi-agent planner.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {SCENARIOS.map((sc) => (
              <div
                key={sc.title}
                className="glass-card rounded-2xl overflow-hidden flex flex-col group hover:border-violet-400/40 transition"
              >
                <div className="relative">
                  <DestinationImage destination={sc.destination} className="h-44 w-full" />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-semibold bg-slate-950/75 border border-white/15 text-cyan-200 backdrop-blur-md">
                    {sc.style}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-white">{sc.title}</h3>
                    <span className="text-sm font-bold font-mono-num text-emerald-300">
                      ₹{sc.budget.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {sc.source} → {sc.destination} • {sc.days} Days • {sc.travellers} Travellers
                  </div>
                  <p className="text-sm text-slate-300 mt-3 flex-1 leading-relaxed">{sc.summary}</p>
                  <button
                    type="button"
                    onClick={() => handleTryScenario(sc)}
                    className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-white/10 hover:bg-gradient-to-r hover:from-violet-600 hover:to-cyan-500 border border-white/10 transition"
                  >
                    Try This Scenario <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 pb-24">
          <div className="glass-card rounded-3xl p-8 sm:p-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-white text-center">How TripMate AI Works</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-10">
              {[
                ['01', 'Share Preferences', 'Enter origin, destination, dates, INR budget, travel style, and interests.'],
                ['02', 'Watch Agents Collaborate', 'Live SSE workflow streams sequential + parallel execution across all 6 agents.'],
                ['03', 'Explore Maps & Charts', 'Inspect day-wise plans, Recharts budget breakdowns, Leaflet maps, and weather.'],
                ['04', 'Refine via Chat & Export', 'Ask the AI Assistant to adjust days or costs, save to MongoDB, and export PDF.'],
              ].map(([step, title, desc]) => (
                <div key={step} className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5">
                  <div className="text-xs font-bold font-mono-num text-cyan-400">STEP {step}</div>
                  <h3 className="text-base font-bold text-white mt-2">{title}</h3>
                  <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex justify-center">
              <Link
                to={isAuthenticated ? '/plan' : '/register'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 transition"
              >
                <Map className="w-4 h-4" aria-hidden="true" />
                Start Planning Your Trip
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
