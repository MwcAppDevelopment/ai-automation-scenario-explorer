import { useMemo } from "react";
import { computeAutomation, HOURS_PER_YEAR, getWeights } from "../data/mockData";

function formatEmp(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
  return n.toLocaleString();
}

function automationColor(pct) {
  if (pct >= 75) return "text-red-400";
  if (pct >= 50) return "text-orange-400";
  if (pct >= 25) return "text-amber-400";
  return "text-green-400";
}

function automationBg(pct) {
  if (pct >= 75) return "bg-red-500";
  if (pct >= 50) return "bg-orange-500";
  if (pct >= 25) return "bg-amber-500";
  return "bg-green-500";
}

export default function SectorRollup({ occupations, sliderValues, weightMode }) {
  const sectors = useMemo(() => {
    const map = {};

    for (const occ of occupations) {
      const autoPct = computeAutomation(getWeights(occ, weightMode), sliderValues);
      const occHours = occ.employment * HOURS_PER_YEAR;
      const autoHours = occHours * autoPct;

      if (!map[occ.sector]) {
        map[occ.sector] = {
          name: occ.sector,
          employment: 0,
          totalHours: 0,
          automatableHours: 0,
          totalWageWeighted: 0,
          occupationCount: 0,
        };
      }
      const s = map[occ.sector];
      s.employment += occ.employment;
      s.totalHours += occHours;
      s.automatableHours += autoHours;
      s.totalWageWeighted += occ.medianWage * occ.employment;
      s.occupationCount += 1;
    }

    return Object.values(map)
      .map((s) => ({
        ...s,
        autoPct: s.totalHours > 0 ? (s.automatableHours / s.totalHours) * 100 : 0,
        avgWage: s.employment > 0 ? Math.round(s.totalWageWeighted / s.employment) : 0,
      }))
      .sort((a, b) => b.autoPct - a.autoPct);
  }, [occupations, sliderValues, weightMode]);

  const maxEmployment = Math.max(...sectors.map((s) => s.employment));

  return (
    <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-700/50">
        <h3 className="text-sm font-semibold text-slate-200">Sector Summary</h3>
      </div>
      <div className="divide-y divide-slate-800/50">
        {sectors.map((sector) => (
          <div key={sector.name} className="px-4 py-3 hover:bg-slate-800/20 transition-colors">
            <div className="flex items-center justify-between mb-1.5">
              <div>
                <span className="text-sm font-medium text-slate-200">{sector.name}</span>
                <span className="text-xs text-slate-500 ml-2">
                  {sector.occupationCount} occupation{sector.occupationCount !== 1 ? "s" : ""}
                </span>
              </div>
              <span className={`text-lg font-bold tabular-nums ${automationColor(sector.autoPct)}`}>
                {sector.autoPct.toFixed(1)}%
              </span>
            </div>

            {/* Stacked bar: total employment with automated portion */}
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <div className="h-5 bg-slate-800 rounded overflow-hidden relative">
                  {/* Employment bar (background) */}
                  <div
                    className="absolute inset-y-0 left-0 bg-slate-700/60 rounded"
                    style={{ width: `${(sector.employment / maxEmployment) * 100}%` }}
                  />
                  {/* Automated portion */}
                  <div
                    className={`absolute inset-y-0 left-0 rounded transition-all duration-500 opacity-80 ${automationBg(sector.autoPct)}`}
                    style={{
                      width: `${(sector.employment / maxEmployment) * (sector.autoPct / 100) * 100}%`,
                    }}
                  />
                  {/* Labels inside bar */}
                  <div className="absolute inset-0 flex items-center px-2 text-xs">
                    <span className="text-white/80 font-medium drop-shadow-sm">
                      {formatEmp(sector.employment)} workers
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-xs text-slate-400 w-24 text-right">
                <div>Avg: ${(sector.avgWage / 1000).toFixed(0)}K/yr</div>
                <div className={automationColor(sector.autoPct)}>
                  {formatEmp(Math.round(sector.automatableHours / HOURS_PER_YEAR))} jobs eq.
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
