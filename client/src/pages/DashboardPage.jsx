import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  Compass,
  Wallet,
  Calendar,
  ArrowRight,
  Sparkles,
  MapPin,
  Briefcase,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import DestinationImage from '../components/DestinationImage';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

const QUICK_SUGGESTIONS = [
  {
    destination: 'Manali',
    source: 'Delhi',
    days: 4,
    budget: 12000,
    travellers: 2,
    style: 'Budget',
    interests: ['Nature', 'Adventure'],
    transport: 'Bus',
    tag: 'Budget Mountain Trip',
  },
  {
    destination: 'Jaipur',
    source: 'Delhi',
    days: 3,
    budget: 25000,
    travellers: 4,
    style: 'Family',
    interests: ['Historical Places', 'Food', 'Shopping'],
    transport: 'Train',
    tag: 'Family Heritage',
  },
  {
    destination: 'Rishikesh',
    source: 'Delhi',
    days: 2,
    budget: 9000,
    travellers: 2,
    style: 'Adventure',
    interests: ['Adventure', 'Spiritual Places', 'Nature'],
    transport: 'Bus',
    tag: 'Rafting & Camping',
  },
  {
    destination: 'Goa',
    source: 'Mumbai',
    days: 4,
    budget: 24000,
    travellers: 2,
    style: 'Moderate',
    interests: ['Beaches', 'Food', 'Adventure'],
    transport: 'Train',
    tag: 'Coastal Getaway',
  },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadTrips() {
      try {
        const res = await api.get('/trips');
        if (active) setTrips(res.data?.trips || []);
      } catch {
        // handled cleanly with empty state
      } finally {
        if (active) setLoading(false);
      }
    }
    loadTrips();
    return () => {
      active = false;
    };
  }, []);

  const totalTrips = trips.length;
  const savedTrips = trips.filter((t) => t.isSaved !== false);
  const avgBudget = totalTrips
    ? Math.round(trips.reduce((sum, t) => sum + Number(t.budget || 0), 0) / totalTrips)
    : 0;
  const uniqueDestinations = new Set(trips.map((t) => (t.destination || '').toLowerCase())).size;

  const launchQuickSuggestion = (item) => {
    const start = new Date();
    start.setDate(start.getDate() + 14);
    const end = new Date(start);
    end.setDate(start.getDate() + item.days - 1);

    navigate('/plan', {
      state: {
        prefill: {
          source: item.source,
          destination: item.destination,
          startDate: start.toISOString().slice(0, 10),
          endDate: end.toISOString().slice(0, 10),
          travellers: item.travellers,
          budget: item.budget,
          travelStyle: item.style,
          interests: item.interests,
          preferredTransport: item.transport,
        },
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#060914] relative">
      <div className="pointer-events-none fixed inset-0">
        <div className="aurora-orb-1 absolute -top-36 -left-24 w-96 h-96 rounded-full bg-violet-600/15 blur-[130px]" />
        <div className="aurora-orb-2 absolute top-1/2 right-0 w-96 h-96 rounded-full bg-cyan-500/10 blur-[130px]" />
      </div>

      <Navbar />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome Banner */}
        <section className="glass-card rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300 mb-2">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Multi-Agent Workspace
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              Welcome back, {user?.name?.split(' ')[0] || 'Traveller'}
            </h1>
            <p className="text-sm text-slate-300 mt-1.5 max-w-xl">
              Orchestrate a new personalized trip with 6 specialized AI agents or revisit your saved itineraries.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/trips"
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium text-slate-200 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 transition"
            >
              <Briefcase className="w-4 h-4" aria-hidden="true" />
              My Trips ({totalTrips})
            </Link>
            <Link
              to="/plan"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:brightness-110 shadow-lg shadow-blue-600/25 transition"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              Create New Trip
            </Link>
          </div>
        </section>

        {/* Stats */}
        <section aria-label="Travel statistics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              Total Trips Planned
              <Compass className="w-4 h-4 text-cyan-400" aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold font-mono-num text-white mt-2">{totalTrips}</div>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              Saved Itineraries
              <Briefcase className="w-4 h-4 text-violet-400" aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold font-mono-num text-white mt-2">{savedTrips.length}</div>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              Destinations Explored
              <MapPin className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold font-mono-num text-white mt-2">{uniqueDestinations}</div>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              Average Budget
              <Wallet className="w-4 h-4 text-amber-400" aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold font-mono-num text-white mt-2">
              ₹{avgBudget.toLocaleString('en-IN')}
            </div>
          </div>
        </section>

        {/* Recent Trips */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">Recent Trips & Saved Itineraries</h2>
            {trips.length > 0 && (
              <Link to="/trips" className="text-sm font-medium text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1">
                View all <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          {loading ? (
            <div className="grid md:grid-cols-3 gap-5">
              {[1, 2, 3].map((n) => (
                <div key={n} className="glass-card rounded-2xl h-64 animate-pulse" />
              ))}
            </div>
          ) : trips.length === 0 ? (
            <div className="glass-card rounded-3xl p-10 text-center space-y-4">
              <Compass className="w-10 h-10 text-cyan-400 mx-auto" aria-hidden="true" />
              <div>
                <h3 className="text-lg font-bold text-white">No trips planned yet</h3>
                <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
                  Start your first multi-agent itinerary below or pick a quick destination suggestion to pre-fill the planner.
                </p>
              </div>
              <Link
                to="/plan"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-cyan-500"
              >
                <PlusCircle className="w-4 h-4" /> Plan My First Trip
              </Link>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-5">
              {trips.slice(0, 3).map((trip) => (
                <Link
                  key={trip._id}
                  to={`/trips/${trip._id}`}
                  className="glass-card rounded-2xl overflow-hidden group hover:border-cyan-400/40 transition flex flex-col"
                >
                  <div className="relative">
                    <DestinationImage destination={trip.destination} className="h-40 w-full" />
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-950/75 text-cyan-200 border border-white/10">
                      {trip.travelStyle}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition line-clamp-1">
                        {trip.title || `${trip.durationDays}-Day ${trip.destination} Trip`}
                      </h3>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-1.5">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> {trip.durationDays} Days
                        </span>
                        <span className="font-mono-num text-emerald-300 font-semibold">
                          ₹{Number(trip.budget || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                    <div className="mt-4 text-xs font-semibold text-cyan-300 inline-flex items-center gap-1">
                      Open Itinerary & Map <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Quick Travel Suggestions */}
        <section className="space-y-4 pb-8">
          <div>
            <h2 className="text-xl font-bold text-white">Quick Travel Suggestions</h2>
            <p className="text-sm text-slate-400 mt-1">
              Click any curated scenario to pre-fill the Trip Planning Form.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {QUICK_SUGGESTIONS.map((item) => (
              <button
                key={item.destination}
                type="button"
                onClick={() => launchQuickSuggestion(item)}
                className="glass-card rounded-2xl overflow-hidden text-left group hover:border-violet-400/40 transition"
              >
                <div className="relative">
                  <DestinationImage destination={item.destination} className="h-32 w-full" />
                  <span className="absolute bottom-2.5 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-950/80 text-white border border-white/10">
                    {item.tag}
                  </span>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white group-hover:text-cyan-300 transition">
                      {item.destination}
                    </span>
                    <span className="font-mono-num text-xs text-emerald-300 font-semibold">
                      ₹{item.budget.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    From {item.source} • {item.days} days • {item.travellers} pax
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
