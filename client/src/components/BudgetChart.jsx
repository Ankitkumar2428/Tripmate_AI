import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const CATEGORY_META = [
  { key: 'transportation', label: 'Transportation', color: '#38bdf8' },
  { key: 'accommodation', label: 'Accommodation', color: '#a855f7' },
  { key: 'food', label: 'Food & Dining', color: '#34d399' },
  { key: 'activities', label: 'Activities', color: '#f59e0b' },
  { key: 'miscellaneous', label: 'Miscellaneous', color: '#94a3b8' },
];

export default function BudgetChart({ budgetBreakdown, targetBudget, travellers }) {
  if (!budgetBreakdown) return null;

  const data = CATEGORY_META.map((cat) => ({
    name: cat.label,
    value: Number(budgetBreakdown[cat.key] || 0),
    color: cat.color,
  })).filter((item) => item.value > 0);

  const totalEstimated = Number(budgetBreakdown.totalEstimated || 0);
  const perPerson = Number(
    budgetBreakdown.perPersonEstimated || Math.round(totalEstimated / Math.max(1, travellers || 1))
  );

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-center">
      <div className="lg:col-span-5 h-72 relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={98}
              paddingAngle={3}
              dataKey="value"
              stroke="rgba(15,23,42,0.8)"
              strokeWidth={2}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Estimated']}
              contentStyle={{
                backgroundColor: '#0f172a',
                borderColor: 'rgba(148,163,184,0.25)',
                borderRadius: '12px',
                color: '#f8fafc',
                fontSize: '12px',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[11px] uppercase tracking-wider text-slate-400">Est. Total</span>
          <span className="text-lg font-bold font-mono-num text-white">
            ₹{totalEstimated.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5">
            <div className="text-xs text-slate-400">Your Target</div>
            <div className="text-base font-bold font-mono-num text-white mt-0.5">
              ₹{Number(targetBudget || 0).toLocaleString('en-IN')}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5">
            <div className="text-xs text-slate-400">AI Estimated Total</div>
            <div className="text-base font-bold font-mono-num text-cyan-300 mt-0.5">
              ₹{totalEstimated.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5">
            <div className="text-xs text-slate-400">Per Person</div>
            <div className="text-base font-bold font-mono-num text-violet-300 mt-0.5">
              ₹{perPerson.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {CATEGORY_META.map((cat) => {
            const val = Number(budgetBreakdown[cat.key] || 0);
            const pct = totalEstimated > 0 ? Math.round((val / totalEstimated) * 100) : 0;
            return (
              <div key={cat.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-slate-200 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                    {cat.label}
                  </div>
                  <div className="font-mono-num text-slate-300">
                    ₹{val.toLocaleString('en-IN')} <span className="text-slate-500">({pct}%)</span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: cat.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
