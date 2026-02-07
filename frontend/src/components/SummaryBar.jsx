import { useMemo } from "react";
import { HOURS_PER_YEAR, computeAutomation, getWeights } from "../data/mockData";

function formatNumber(n) {
  if (n >= 1e12) return (n / 1e12).toFixed(1) + "T";
  if (n >= 1e9) return (n / 1e9).toFixed(1) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
  return n.toLocaleString();
}

export default function SummaryBar({ occupations, sliderValues, weightMode }) {
  const stats = useMemo(() => {
    let totalHours = 0;
    let automatableHours = 0;

    for (const occ of occupations) {
      const occHours = occ.employment * HOURS_PER_YEAR;
      const autoPct = computeAutomation(getWeights(occ, weightMode), sliderValues);
      totalHours += occHours;
      automatableHours += occHours * autoPct;
    }

    const pct = totalHours > 0 ? (automatableHours / totalHours) * 100 : 0;
    const equivJobs = Math.round(automatableHours / HOURS_PER_YEAR);

    return { totalHours, automatableHours, pct, equivJobs };
  }, [occupations, sliderValues, weightMode]);

  return (
    <div className="bg-slate-900 rounded-xl p-5 mb-6 border border-slate-700/50">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Total Labor Hours"
          value={formatNumber(stats.totalHours)}
          sublabel="per year"
        />
        <StatCard
          label="Automatable Hours"
          value={formatNumber(stats.automatableHours)}
          sublabel="per year"
          className="text-amber-400"
        />
        <StatCard
          label="Automation Rate"
          value={`${stats.pct.toFixed(1)}%`}
          sublabel="of all labor hours"
          className="text-orange-400"
          highlight
        />
        <StatCard
          label="Equivalent Jobs"
          value={formatNumber(stats.equivJobs)}
          sublabel="full-time equivalent"
          className="text-red-400"
        />
      </div>

      {/* Progress bar */}
      <div className="mt-4 h-3 bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${Math.min(stats.pct, 100)}%`,
            background: `linear-gradient(90deg, #22c55e ${0}%, #eab308 ${50}%, #ef4444 ${100}%)`
          }}
        />
      </div>
      <div className="flex justify-between mt-1 text-xs text-slate-500">
        <span>0%</span>
        <span>25%</span>
        <span>50%</span>
        <span>75%</span>
        <span>100%</span>
      </div>
    </div>
  );
}

function StatCard({ label, value, sublabel, className = "", highlight = false }) {
  return (
    <div className={`text-center ${highlight ? "relative" : ""}`}>
      <div className="text-xs uppercase tracking-wider text-slate-400 mb-1">{label}</div>
      <div className={`text-2xl md:text-3xl font-bold tabular-nums ${className || "text-white"}`}>
        {value}
      </div>
      <div className="text-xs text-slate-500 mt-0.5">{sublabel}</div>
    </div>
  );
}
