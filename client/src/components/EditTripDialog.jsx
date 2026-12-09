import { useEffect, useId, useRef, useState } from 'react';
import { X, Save, Loader2 } from 'lucide-react';

const STYLES = ['Budget', 'Moderate', 'Luxury', 'Adventure', 'Family', 'Romantic'];

export default function EditTripDialog({ open, trip, onClose, onSave }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  const [title, setTitle] = useState('');
  const [budget, setBudget] = useState(10000);
  const [travellers, setTravellers] = useState(1);
  const [travelStyle, setTravelStyle] = useState('Moderate');
  const [userNotes, setUserNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (trip) {
      setTitle(trip.title || `${trip.durationDays}-Day Trip to ${trip.destination}`);
      setBudget(trip.budget || 10000);
      setTravellers(trip.travellers || 1);
      setTravelStyle(trip.travelStyle || 'Moderate');
      setUserNotes(trip.userNotes || '');
    }
  }, [trip, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = '';
      onClose?.();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        budget: Number(budget),
        travellers: Number(travellers),
        travelStyle,
        userNotes: userNotes.trim(),
      });
      dialogRef.current?.close();
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId}>
      <div className="glass-card rounded-2xl p-6 border border-slate-700/70">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <h1 id={titleId} className="text-lg font-bold text-white">
            Edit Trip Details
          </h1>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close edit dialog"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="edit-trip-title" className="block text-sm font-medium text-slate-200 mb-1.5">
              Trip Title
            </label>
            <input
              id="edit-trip-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[46px] rounded-xl bg-slate-900/90 border border-slate-700 px-3.5 text-sm text-white"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="edit-trip-budget" className="block text-sm font-medium text-slate-200 mb-1.5">
                Budget (INR)
              </label>
              <input
                id="edit-trip-budget"
                type="number"
                min={1000}
                required
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-slate-900/90 border border-slate-700 px-3.5 text-sm text-white font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="edit-trip-travellers" className="block text-sm font-medium text-slate-200 mb-1.5">
                Travellers
              </label>
              <input
                id="edit-trip-travellers"
                type="number"
                min={1}
                max={30}
                required
                value={travellers}
                onChange={(e) => setTravellers(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-slate-900/90 border border-slate-700 px-3.5 text-sm text-white font-mono-num"
              />
            </div>

            <div>
              <label htmlFor="edit-trip-style" className="block text-sm font-medium text-slate-200 mb-1.5">
                Travel Style
              </label>
              <select
                id="edit-trip-style"
                value={travelStyle}
                onChange={(e) => setTravelStyle(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-slate-900/90 border border-slate-700 px-3 text-sm text-white"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="edit-trip-notes" className="block text-sm font-medium text-slate-200 mb-1.5">
              Personal Notes
            </label>
            <textarea
              id="edit-trip-notes"
              rows={3}
              value={userNotes}
              onChange={(e) => setUserNotes(e.target.value)}
              placeholder="Add flight reminders, booking references, or personal checklists..."
              className="w-full rounded-xl bg-slate-900/90 border border-slate-700 p-3.5 text-sm text-white"
            />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-200 bg-slate-800 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-cyan-500 hover:brightness-110 disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
