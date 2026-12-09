import { useEffect, useId, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sparkles, Loader2, AlertCircle, Calendar, Users, Wallet, MapPin } from 'lucide-react';
import Navbar from '../components/Navbar';
import AgentActivityPanel, { INITIAL_WORKFLOW_STEPS } from '../components/AgentActivityPanel';
import { streamTripGeneration } from '../api/client';
import { useToast } from '../context/ToastContext';

const TRAVEL_STYLES = ['Budget', 'Moderate', 'Luxury', 'Adventure', 'Family', 'Romantic'];
const INTEREST_OPTIONS = [
  'Adventure',
  'Nature',
  'Historical Places',
  'Food',
  'Shopping',
  'Beaches',
  'Spiritual Places',
];
const TRANSPORT_OPTIONS = ['Any', 'Train', 'Bus', 'Flight', 'Road Trip / Car'];

function defaultDates() {
  const start = new Date();
  start.setDate(start.getDate() + 10);
  const end = new Date(start);
  end.setDate(start.getDate() + 3);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export default function PlanTripPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const formId = useId();

  const defaults = defaultDates();
  const prefill = location.state?.prefill;

  const [source, setSource] = useState(prefill?.source || 'Delhi');
  const [destination, setDestination] = useState(prefill?.destination || '');
  const [startDate, setStartDate] = useState(prefill?.startDate || defaults.startDate);
  const [endDate, setEndDate] = useState(prefill?.endDate || defaults.endDate);
  const [travellers, setTravellers] = useState(prefill?.travellers || 2);
  const [budget, setBudget] = useState(prefill?.budget || 15000);
  const [travelStyle, setTravelStyle] = useState(prefill?.travelStyle || 'Moderate');
  const [interests, setInterests] = useState(prefill?.interests || ['Nature', 'Food']);
  const [preferredTransport, setPreferredTransport] = useState(prefill?.preferredTransport || 'Any');
  const [additionalRequirements, setAdditionalRequirements] = useState(prefill?.additionalRequirements || '');

  const [isGenerating, setIsGenerating] = useState(false);
  const [workflowSteps, setWorkflowSteps] = useState(INITIAL_WORKFLOW_STEPS);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (prefill) {
      setSource(prefill.source || 'Delhi');
      setDestination(prefill.destination || '');
      if (prefill.startDate) setStartDate(prefill.startDate);
      if (prefill.endDate) setEndDate(prefill.endDate);
      if (prefill.travellers) setTravellers(prefill.travellers);
      if (prefill.budget) setBudget(prefill.budget);
      if (prefill.travelStyle) setTravelStyle(prefill.travelStyle);
      if (prefill.interests) setInterests(prefill.interests);
      if (prefill.preferredTransport) setPreferredTransport(prefill.preferredTransport);
    }
  }, [prefill]);

  const toggleInterest = (item) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]
    );
  };

  const durationDays = (() => {
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
    return Math.floor((e - s) / (1000 * 60 * 60 * 24)) + 1;
  })();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (source.trim().length < 2 || destination.trim().length < 2) {
      setErrorMsg('Please enter both a starting location and destination.');
      return;
    }
    if (durationDays < 1 || durationDays > 21) {
      setErrorMsg('Please select valid departure and return dates (1 to 21 days).');
      return;
    }
    if (Number(budget) < 1000) {
      setErrorMsg('Budget must be at least ₹1,000.');
      return;
    }

    setIsGenerating(true);
    setWorkflowSteps(INITIAL_WORKFLOW_STEPS.map((s) => ({ ...s, status: 'pending', summary: '', error: '', durationMs: 0 })));

    try {
      const trip = await streamTripGeneration(
        {
          source: source.trim(),
          destination: destination.trim(),
          startDate,
          endDate,
          travellers: Number(travellers),
          budget: Number(budget),
          travelStyle,
          interests: interests.length ? interests : ['Nature', 'Sightseeing'],
          preferredTransport,
          additionalRequirements: additionalRequirements.trim(),
        },
        (progress) => {
          if (Array.isArray(progress.steps)) {
            setWorkflowSteps(progress.steps);
          }
        }
      );

      showToast('Your multi-agent travel plan is ready!', 'success');
      navigate(`/trips/${trip._id}`, { state: { trip } });
    } catch (err) {
      const msg = err.message || 'Failed to generate trip plan.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060914] relative">
      <div className="pointer-events-none fixed inset-0">
        <div className="aurora-orb-1 absolute -top-36 left-1/4 w-96 h-96 rounded-full bg-violet-600/15 blur-[130px]" />
        <div className="aurora-orb-2 absolute bottom-0 right-1/4 w-96 h-96 rounded-full bg-cyan-500/10 blur-[130px]" />
      </div>

      <Navbar />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Plan Your Trip with Multi-Agent AI</h1>
          <p className="text-sm text-slate-300 mt-1.5">
            Provide your preferences below and watch 6 specialized agents collaborate in real time.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left: Form */}
          <form
            id={formId}
            onSubmit={handleSubmit}
            className="lg:col-span-7 glass-card rounded-3xl p-6 sm:p-8 space-y-6"
          >
            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl bg-rose-500/10 border border-rose-400/35 px-4 py-3.5 text-sm text-rose-200"
              >
                <AlertCircle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Locations */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="trip-source" className="block text-sm font-medium text-slate-200 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" /> Starting Location *
                  </span>
                </label>
                <input
                  id="trip-source"
                  name="source"
                  type="text"
                  required
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="e.g. Delhi, Mumbai, Bengaluru"
                  className="w-full min-h-[48px] rounded-xl bg-slate-900/85 border border-slate-700/80 px-4 text-sm text-white placeholder:text-slate-500"
                />
              </div>

              <div>
                <label htmlFor="trip-destination" className="block text-sm font-medium text-slate-200 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-violet-400" /> Destination *
                  </span>
                </label>
                <input
                  id="trip-destination"
                  name="destination"
                  type="text"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Manali, Jaipur, Rishikesh"
                  className="w-full min-h-[48px] rounded-xl bg-slate-900/85 border border-slate-700/80 px-4 text-sm text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            {/* Dates */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="trip-start" className="block text-sm font-medium text-slate-200 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-cyan-400" /> Departure Date *
                  </span>
                </label>
                <input
                  id="trip-start"
                  name="startDate"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl bg-slate-900/85 border border-slate-700/80 px-4 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="trip-end" className="block text-sm font-medium text-slate-200 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-cyan-400" /> Return Date *
                    {durationDays > 0 && (
                      <span className="text-xs font-mono-num text-cyan-300">({durationDays} days)</span>
                    )}
                  </span>
                </label>
                <input
                  id="trip-end"
                  name="endDate"
                  type="date"
                  required
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl bg-slate-900/85 border border-slate-700/80 px-4 text-sm text-white"
                />
              </div>
            </div>

            {/* Travellers, Budget, Transport */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="trip-travellers" className="block text-sm font-medium text-slate-200 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-cyan-400" /> Travellers *
                  </span>
                </label>
                <input
                  id="trip-travellers"
                  name="travellers"
                  type="number"
                  min={1}
                  max={30}
                  required
                  value={travellers}
                  onChange={(e) => setTravellers(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl bg-slate-900/85 border border-slate-700/80 px-4 text-sm text-white font-mono-num"
                />
              </div>

              <div>
                <label htmlFor="trip-budget" className="block text-sm font-medium text-slate-200 mb-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5 text-emerald-400" /> Budget (INR ₹) *
                  </span>
                </label>
                <input
                  id="trip-budget"
                  name="budget"
                  type="number"
                  min={1000}
                  step={500}
                  required
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl bg-slate-900/85 border border-slate-700/80 px-4 text-sm text-white font-mono-num"
                />
              </div>

              <div>
                <label htmlFor="trip-transport" className="block text-sm font-medium text-slate-200 mb-1.5">
                  Preferred Transport
                </label>
                <select
                  id="trip-transport"
                  name="preferredTransport"
                  value={preferredTransport}
                  onChange={(e) => setPreferredTransport(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl bg-slate-900/85 border border-slate-700/80 px-3 text-sm text-white"
                >
                  {TRANSPORT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Travel Style (Radio group semantics) */}
            <fieldset>
              <legend className="text-sm font-medium text-slate-200 mb-2.5">Travel Style</legend>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {TRAVEL_STYLES.map((style) => {
                  const selected = travelStyle === style;
                  return (
                    <label
                      key={style}
                      className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-sm font-medium flex items-center justify-center transition ${
                        selected
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 shadow-sm shadow-cyan-500/20'
                          : 'bg-slate-900/70 border-slate-700/70 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <input
                        type="radio"
                        name="travelStyle"
                        value={style}
                        checked={selected}
                        onChange={() => setTravelStyle(style)}
                        className="visually-hidden"
                      />
                      {style}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Travel Interests (Checkbox group) */}
            <fieldset>
              <legend className="text-sm font-medium text-slate-200 mb-2.5">Travel Interests</legend>
              <div className="flex flex-wrap gap-2">
                {INTEREST_OPTIONS.map((item) => {
                  const checked = interests.includes(item);
                  return (
                    <label
                      key={item}
                      className={`cursor-pointer rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                        checked
                          ? 'bg-violet-500/25 border-violet-400 text-violet-100'
                          : 'bg-slate-900/70 border-slate-700/80 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <input
                        type="checkbox"
                        name="interests"
                        value={item}
                        checked={checked}
                        onChange={() => toggleInterest(item)}
                        className="visually-hidden"
                      />
                      {item}
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Additional Requirements */}
            <div>
              <label htmlFor="trip-notes" className="block text-sm font-medium text-slate-200 mb-1.5">
                Additional Requirements (Optional)
              </label>
              <textarea
                id="trip-notes"
                name="additionalRequirements"
                rows={3}
                value={additionalRequirements}
                onChange={(e) => setAdditionalRequirements(e.target.value)}
                placeholder="e.g., Vegetarian food only, travelling with seniors/kids, prefer relaxed mornings, river rafting..."
                className="w-full rounded-xl bg-slate-900/85 border border-slate-700/80 p-3.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>

            <button
              type="submit"
              disabled={isGenerating}
              className="w-full min-h-[54px] inline-flex items-center justify-center gap-2.5 rounded-2xl text-base font-bold text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:brightness-110 disabled:opacity-65 shadow-xl shadow-blue-600/25 transition"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Agents Collaborating...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Generate My Trip with AI
                </>
              )}
            </button>
          </form>

          {/* Right: Live Agent Activity Panel */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <AgentActivityPanel steps={workflowSteps} isRunning={isGenerating} />
          </div>
        </div>
      </main>
    </div>
  );
}
