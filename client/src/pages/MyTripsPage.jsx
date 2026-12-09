import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Calendar,
  Users,
  Eye,
  Pencil,
  Trash2,
  PlusCircle,
  Compass,
  MessageSquareText,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import DestinationImage from '../components/DestinationImage';
import ConfirmDialog from '../components/ConfirmDialog';
import EditTripDialog from '../components/EditTripDialog';
import api from '../api/client';
import { useToast } from '../context/ToastContext';

export default function MyTripsPage() {
  const { showToast } = useToast();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [styleFilter, setStyleFilter] = useState('All');

  const [tripToDelete, setTripToDelete] = useState(null);
  const [tripToEdit, setTripToEdit] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await api.get('/trips');
        if (active) setTrips(res.data?.trips || []);
      } catch (err) {
        showToast(err.response?.data?.message || 'Failed to load trips.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [showToast]);

  const filteredTrips = useMemo(() => {
    const q = query.trim().toLowerCase();
    return trips.filter((t) => {
      const matchesStyle = styleFilter === 'All' || t.travelStyle === styleFilter;
      const matchesQuery =
        !q ||
        t.destination?.toLowerCase().includes(q) ||
        t.source?.toLowerCase().includes(q) ||
        t.title?.toLowerCase().includes(q);
      return matchesStyle && matchesQuery;
    });
  }, [trips, query, styleFilter]);

  const handleDeleteConfirm = async () => {
    if (!tripToDelete) return;
    try {
      await api.delete(`/trips/${tripToDelete._id}`);
      setTrips((prev) => prev.filter((t) => t._id !== tripToDelete._id));
      showToast('Trip deleted successfully.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not delete trip.', 'error');
    } finally {
      setTripToDelete(null);
    }
  };

  const handleEditSave = async (updates) => {
    if (!tripToEdit) return;
    try {
      const res = await api.put(`/trips/${tripToEdit._id}`, updates);
      const updated = res.data.trip;
      setTrips((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
      showToast('Trip updated successfully.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update trip.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#060914]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">My Trips</h1>
            <p className="text-sm text-slate-400 mt-1">
              View, edit, chat with AI about, or manage all your generated itineraries.
            </p>
          </div>
          <Link
            to="/plan"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 transition"
          >
            <PlusCircle className="w-4 h-4" /> Plan New Trip
          </Link>
        </div>

        {/* Search & Filter */}
        <search className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search trips by destination or origin"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by destination, origin, or trip title..."
              className="w-full min-h-[44px] rounded-xl bg-slate-900/90 border border-slate-700/80 pl-10 pr-4 text-sm text-white placeholder:text-slate-500"
            />
          </div>
          <select
            aria-label="Filter by travel style"
            value={styleFilter}
            onChange={(e) => setStyleFilter(e.target.value)}
            className="min-h-[44px] rounded-xl bg-slate-900/90 border border-slate-700/80 px-4 text-sm text-white"
          >
            {['All', 'Budget', 'Moderate', 'Luxury', 'Adventure', 'Family', 'Romantic'].map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All Travel Styles' : s}
              </option>
            ))}
          </select>
        </search>

        {/* Trips Grid */}
        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="glass-card rounded-2xl h-72 animate-pulse" />
            ))}
          </div>
        ) : filteredTrips.length === 0 ? (
          <div className="glass-card rounded-3xl p-12 text-center space-y-3">
            <Compass className="w-10 h-10 text-cyan-400 mx-auto" />
            <h2 className="text-lg font-bold text-white">No matching trips found</h2>
            <p className="text-sm text-slate-400">
              {trips.length === 0
                ? 'Generate your first AI travel itinerary to see it saved here.'
                : 'Try clearing your search or travel style filter.'}
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTrips.map((trip) => (
              <article
                key={trip._id}
                className="glass-card rounded-2xl overflow-hidden flex flex-col group hover:border-cyan-400/35 transition"
              >
                <div className="relative">
                  <DestinationImage destination={trip.destination} className="h-44 w-full" />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-950/75 text-cyan-200 border border-white/15">
                    {trip.travelStyle}
                  </span>
                  <span className="absolute bottom-3 right-3 px-3 py-1 rounded-lg text-xs font-bold font-mono-num bg-slate-950/85 text-emerald-300 border border-emerald-400/25">
                    ₹{Number(trip.budget || 0).toLocaleString('en-IN')}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-white line-clamp-1">
                      {trip.title || `${trip.durationDays}-Day ${trip.destination} Trip`}
                    </h2>
                    <div className="text-xs text-slate-400 mt-1">
                      {trip.source} → {trip.destination}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mt-3">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                        {new Date(trip.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} •{' '}
                        {trip.durationDays}d
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-violet-400" />
                        {trip.travellers} pax
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex items-center gap-2">
                    <Link
                      to={`/trips/${trip._id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/30 transition"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Trip
                    </Link>
                    <Link
                      to={`/trips/${trip._id}/chat`}
                      title="Chat with AI Assistant"
                      aria-label={`Chat about ${trip.destination}`}
                      className="p-2 rounded-xl text-slate-300 hover:text-cyan-300 bg-slate-900/80 hover:bg-slate-800 border border-slate-700/70 transition"
                    >
                      <MessageSquareText className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setTripToEdit(trip)}
                      title="Edit Trip"
                      aria-label={`Edit ${trip.destination}`}
                      className="p-2 rounded-xl text-slate-300 hover:text-white bg-slate-900/80 hover:bg-slate-800 border border-slate-700/70 transition"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTripToDelete(trip)}
                      title="Delete Trip"
                      aria-label={`Delete ${trip.destination}`}
                      className="p-2 rounded-xl text-slate-300 hover:text-rose-300 bg-slate-900/80 hover:bg-rose-500/15 border border-slate-700/70 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <ConfirmDialog
        open={Boolean(tripToDelete)}
        destructive
        title="Delete this trip?"
        message={`Are you sure you want to permanently delete "${
          tripToDelete?.title || tripToDelete?.destination
        }" and its AI chat history?`}
        confirmLabel="Delete Trip"
        cancelLabel="Keep Trip"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setTripToDelete(null)}
      />

      <EditTripDialog
        open={Boolean(tripToEdit)}
        trip={tripToEdit}
        onClose={() => setTripToEdit(null)}
        onSave={handleEditSave}
      />
    </div>
  );
}
