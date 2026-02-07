import { useMemo, useState, useCallback, useEffect } from "react";
import { computeAutomation, HOURS_PER_YEAR, capabilities, getWeights } from "../data/mockData";

function formatWage(wage) {
  if (!wage) return "N/A";
  return "$" + wage.toLocaleString();
}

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

const SORT_KEYS = {
  title: (a, b) => a.title.localeCompare(b.title),
  employment: (a, b) => b.employment - a.employment,
  wage: (a, b) => b.medianWage - a.medianWage,
  automation: (a, b) => b._autoPct - a._autoPct,
  hours: (a, b) => b._autoHours - a._autoHours,
};

export default function OccupationTable({ occupations, sliderValues, searchQuery, weightMode }) {
  const [sortKey, setSortKey] = useState("automation");
  const [sortAsc, setSortAsc] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const PAGE_SIZE = 50;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const enriched = useMemo(() => {
    return occupations.map((occ) => {
      const weights = getWeights(occ, weightMode);
      const autoPct = computeAutomation(weights, sliderValues);
      return {
        ...occ,
        _weights: weights,
        _autoPct: autoPct,
        _autoHours: autoPct * occ.employment * HOURS_PER_YEAR,
      };
    });
  }, [occupations, sliderValues, weightMode]);

  const filtered = useMemo(() => {
    let list = enriched;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (occ) =>
          occ.title.toLowerCase().includes(q) ||
          occ.sector.toLowerCase().includes(q)
      );
    }
    const sortFn = SORT_KEYS[sortKey];
    if (sortFn) {
      list = [...list].sort((a, b) => (sortAsc ? -sortFn(a, b) : sortFn(a, b)));
    }
    return list;
  }, [enriched, searchQuery, sortKey, sortAsc]);

  // Reset visible count when search/sort changes
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [searchQuery, sortKey, sortAsc]);

  const handleSort = useCallback((key) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  }, [sortKey]);

  const SortHeader = ({ label, sKey, className = "" }) => {
    const active = sortKey === sKey;
    return (
      <th
        className={`px-3 py-2.5 text-xs uppercase tracking-wider font-semibold cursor-pointer select-none hover:text-white transition-colors ${
          active ? "text-white" : "text-slate-400"
        } ${className}`}
        onClick={() => handleSort(sKey)}
      >
        <span className="inline-flex items-center gap-1">
          {label}
          {active && (
            <span className="text-blue-400">{sortAsc ? "↑" : "↓"}</span>
          )}
        </span>
      </th>
    );
  };

  return (
    <div className="bg-slate-900/50 rounded-xl border border-slate-700/50 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-700/50">
              <SortHeader label="Occupation" sKey="title" className="text-left" />
              <SortHeader label="Sector" sKey="title" className="text-left hidden md:table-cell" />
              <SortHeader label="Employment" sKey="employment" className="text-right" />
              <SortHeader label="Median Wage" sKey="wage" className="text-right hidden lg:table-cell" />
              <SortHeader label="Automation %" sKey="automation" className="text-right" />
              <SortHeader label="Auto. Hours" sKey="hours" className="text-right hidden md:table-cell" />
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, visibleCount).map((occ) => {
              const isExpanded = expandedId === occ.id;
              const pct = occ._autoPct * 100;
              return (
                <OccupationRow
                  key={occ.id}
                  occ={occ}
                  pct={pct}
                  isExpanded={isExpanded}
                  sliderValues={sliderValues}
                  onToggle={() => setExpandedId(isExpanded ? null : occ.id)}
                />
              );
            })}
          </tbody>
        </table>
      </div>
      {filtered.length === 0 && (
        <div className="text-center py-8 text-slate-500">
          No occupations match your search.
        </div>
      )}
      {filtered.length > visibleCount && (
        <div className="px-4 py-3 border-t border-slate-700/50 text-center">
          <button
            onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
            className="px-4 py-1.5 text-sm font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors border border-slate-700/50 cursor-pointer"
          >
            Show more ({filtered.length - visibleCount} remaining)
          </button>
        </div>
      )}
      <div className="px-4 py-2 border-t border-slate-700/50 text-xs text-slate-500">
        Showing {Math.min(visibleCount, filtered.length)} of {filtered.length} occupations
        {filtered.length !== occupations.length && ` (${occupations.length} total)`}
      </div>
    </div>
  );
}

function OccupationRow({ occ, pct, isExpanded, sliderValues, onToggle }) {
  return (
    <>
      <tr
        className="border-b border-slate-800/50 hover:bg-slate-800/30 cursor-pointer transition-colors"
        onClick={onToggle}
      >
        <td className="px-3 py-2.5">
          <div className="flex items-center gap-2">
            <span className={`text-xs transition-transform ${isExpanded ? "rotate-90" : ""}`}>▸</span>
            <span className="text-sm text-slate-200 font-medium">{occ.title}</span>
          </div>
        </td>
        <td className="px-3 py-2.5 text-xs text-slate-400 hidden md:table-cell">{occ.sector}</td>
        <td className="px-3 py-2.5 text-sm text-right text-slate-300 tabular-nums">
          {formatEmp(occ.employment)}
        </td>
        <td className="px-3 py-2.5 text-sm text-right text-slate-300 tabular-nums hidden lg:table-cell">
          {formatWage(occ.medianWage)}
        </td>
        <td className="px-3 py-2.5 text-right">
          <div className="flex items-center justify-end gap-2">
            <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden hidden sm:block">
              <div
                className={`h-full rounded-full transition-all duration-300 ${automationBg(pct)}`}
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
            <span className={`text-sm font-bold tabular-nums ${automationColor(pct)}`}>
              {pct.toFixed(1)}%
            </span>
          </div>
        </td>
        <td className="px-3 py-2.5 text-sm text-right text-slate-400 tabular-nums hidden md:table-cell">
          {formatEmp(Math.round(occ._autoHours))}
        </td>
      </tr>
      {isExpanded && (
        <tr>
          <td colSpan="6" className="bg-slate-800/40 px-4 py-3 border-b border-slate-700/30">
            <OccupationDetail occ={occ} sliderValues={sliderValues} />
          </td>
        </tr>
      )}
    </>
  );
}

function OccupationDetail({ occ, sliderValues }) {
  const capMap = useMemo(() => {
    const m = new Map();
    for (const c of capabilities) m.set(c.id, c);
    return m;
  }, []);

  // Use the pre-resolved _weights from the enriched data
  const activeWeights = occ._weights;

  const entries = useMemo(() => {
    return Object.entries(activeWeights)
      .sort((a, b) => b[1] - a[1])
      .map(([capId, weight]) => {
        const cap = capMap.get(capId);
        const sliderVal = sliderValues[capId] ?? 0;
        const automated = weight * (sliderVal / 100);
        return { capId, cap, weight, sliderVal, automated };
      });
  }, [activeWeights, sliderValues, capMap]);

  return (
    <div>
      <h4 className="text-xs uppercase tracking-wider text-slate-400 mb-2 font-semibold">
        Capability Profile — {occ.title}
      </h4>
      <div className="space-y-1.5">
        {entries.map(({ capId, cap, weight, sliderVal, automated }) => (
          <div key={capId} className="flex items-center gap-3 text-xs">
            <div className="w-40 md:w-52 text-slate-300 truncate" title={cap?.description}>
              {cap?.name || capId}
            </div>
            <div className="flex-1 flex items-center gap-2">
              <div className="w-full h-3 bg-slate-700 rounded-full overflow-hidden relative">
                <div
                  className="absolute inset-y-0 left-0 bg-slate-600 rounded-full"
                  style={{ width: `${weight * 100}%` }}
                />
                <div
                  className={`absolute inset-y-0 left-0 rounded-full transition-all duration-300 ${automationBg(sliderVal)}`}
                  style={{ width: `${automated * 100}%` }}
                />
              </div>
            </div>
            <div className="w-12 text-right text-slate-400 tabular-nums">
              {(weight * 100).toFixed(0)}%
            </div>
            <div className={`w-12 text-right font-bold tabular-nums ${automationColor(sliderVal)}`}>
              {sliderVal}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 pt-2 border-t border-slate-700/30 flex justify-between text-xs text-slate-400">
        <span>Weight = share of labor time</span>
        <span>
          Total automated:{" "}
          <span className={`font-bold ${automationColor(computeAutomation(activeWeights, sliderValues) * 100)}`}>
            {(computeAutomation(activeWeights, sliderValues) * 100).toFixed(1)}%
          </span>
        </span>
      </div>
    </div>
  );
}
