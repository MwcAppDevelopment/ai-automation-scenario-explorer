import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { capabilities, computeAutomation, getWeights, HOURS_PER_YEAR } from "../data/mockData";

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

function formatEmp(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
  return n.toLocaleString();
}

function formatWage(wage) {
  if (!wage) return "N/A";
  return "$" + wage.toLocaleString();
}

const capMap = new Map(capabilities.map((c) => [c.id, c]));

// All capability IDs in display order
const allCapIds = capabilities.map((c) => c.id);

export default function OccupationExplorer({ occupations, sliderValues, weightMode }) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [customWeights, setCustomWeights] = useState({}); // { occId: { capId: weight } }
  const [searchText, setSearchText] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClick(e) {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target) &&
        inputRef.current && !inputRef.current.contains(e.target)
      ) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const searchResults = useMemo(() => {
    if (!searchText.trim()) return [];
    const q = searchText.toLowerCase();
    return occupations
      .filter((o) => o.title.toLowerCase().includes(q) && !selectedIds.includes(o.id))
      .slice(0, 12);
  }, [searchText, occupations, selectedIds]);

  const selectedOccs = useMemo(() => {
    return selectedIds
      .map((id) => occupations.find((o) => o.id === id))
      .filter(Boolean);
  }, [selectedIds, occupations]);

  const addOccupation = useCallback((occ) => {
    if (selectedIds.length >= 10) return;
    setSelectedIds((prev) => [...prev, occ.id]);
    setSearchText("");
    setShowDropdown(false);
  }, [selectedIds]);

  const removeOccupation = useCallback((occId) => {
    setSelectedIds((prev) => prev.filter((id) => id !== occId));
    setCustomWeights((prev) => {
      const next = { ...prev };
      delete next[occId];
      return next;
    });
  }, []);

  const getActiveWeights = useCallback((occ) => {
    if (customWeights[occ.id]) return customWeights[occ.id];
    return getWeights(occ, weightMode);
  }, [customWeights, weightMode]);

  const handleWeightChange = useCallback((occId, capId, newValue, defaultWeights) => {
    setCustomWeights((prev) => {
      const current = prev[occId] || { ...defaultWeights };
      const oldVal = current[capId] || 0;
      const diff = newValue - oldVal;

      // Distribute the diff proportionally across other capabilities
      const others = Object.keys(current).filter((k) => k !== capId);
      const othersSum = others.reduce((s, k) => s + (current[k] || 0), 0);

      const updated = { ...current, [capId]: newValue };

      if (othersSum > 0 && diff !== 0) {
        for (const k of others) {
          const proportion = (current[k] || 0) / othersSum;
          updated[k] = Math.max(0, Math.round(((current[k] || 0) - diff * proportion) * 100) / 100);
        }
      }

      // Normalize to sum to 1.0
      const sum = Object.values(updated).reduce((a, b) => a + b, 0);
      if (sum > 0) {
        for (const k of Object.keys(updated)) {
          updated[k] = Math.round((updated[k] / sum) * 100) / 100;
        }
        // Fix rounding
        const finalSum = Object.values(updated).reduce((a, b) => a + b, 0);
        const diff2 = Math.round((1.0 - finalSum) * 100) / 100;
        if (diff2 !== 0) {
          updated[capId] = Math.round((updated[capId] + diff2) * 100) / 100;
        }
      }

      return { ...prev, [occId]: updated };
    });
  }, []);

  const resetWeights = useCallback((occId) => {
    setCustomWeights((prev) => {
      const next = { ...prev };
      delete next[occId];
      return next;
    });
  }, []);

  // Compute shared capability stats across selected occupations
  const sharedStats = useMemo(() => {
    if (selectedOccs.length < 2) return null;
    const totals = {};
    for (const occ of selectedOccs) {
      const w = getActiveWeights(occ);
      for (const capId of allCapIds) {
        if (!totals[capId]) totals[capId] = { sum: 0, count: 0 };
        if (w[capId]) {
          totals[capId].sum += w[capId];
          totals[capId].count += 1;
        }
      }
    }
    return Object.entries(totals)
      .filter(([, v]) => v.count >= 2)
      .map(([capId, v]) => ({
        capId,
        name: capMap.get(capId)?.name || capId,
        avgWeight: v.sum / selectedOccs.length,
        sharedCount: v.count,
      }))
      .sort((a, b) => b.avgWeight - a.avgWeight);
  }, [selectedOccs, getActiveWeights]);

  return (
    <div>
      {/* Search/Add */}
      <div className="mb-6 relative">
        <div className="flex items-center gap-3 mb-2">
          <h3 className="text-sm font-semibold text-slate-200">
            Compare Occupations
          </h3>
          <span className="text-xs text-slate-500">
            {selectedIds.length}/10 selected
          </span>
        </div>
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            placeholder="Search to add an occupation..."
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            className="w-full max-w-lg px-3 py-2 rounded-lg bg-slate-800 border border-slate-700/50 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-slate-600 focus:ring-1 focus:ring-slate-600"
            disabled={selectedIds.length >= 10}
          />
          {showDropdown && searchResults.length > 0 && (
            <div
              ref={dropdownRef}
              className="absolute top-full mt-1 w-full max-w-lg bg-slate-800 border border-slate-700 rounded-lg shadow-xl z-20 max-h-64 overflow-y-auto"
            >
              {searchResults.map((occ) => (
                <button
                  key={occ.id}
                  onClick={() => addOccupation(occ)}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-slate-700 transition-colors cursor-pointer flex items-center justify-between"
                >
                  <span className="text-slate-200">{occ.title}</span>
                  <span className="text-xs text-slate-500">{occ.sector}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Selected tags */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {selectedOccs.map((occ) => (
              <span
                key={occ.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700"
              >
                {occ.title}
                <button
                  onClick={() => removeOccupation(occ.id)}
                  className="text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Empty state */}
      {selectedOccs.length === 0 && (
        <div className="text-center py-16 text-slate-500">
          <div className="text-3xl mb-3">&#x1F50D;</div>
          <p className="text-sm">Search for occupations above to start comparing</p>
          <p className="text-xs mt-1">You can select up to 10 occupations</p>
        </div>
      )}

      {/* Shared capabilities summary */}
      {sharedStats && sharedStats.length > 0 && (
        <div className="mb-6 bg-slate-900/50 rounded-xl border border-slate-700/50 p-4">
          <h4 className="text-xs uppercase tracking-wider text-slate-400 mb-2 font-semibold">
            Shared Capabilities Across {selectedOccs.length} Occupations
          </h4>
          <div className="flex flex-wrap gap-2">
            {sharedStats.slice(0, 8).map((s) => (
              <span
                key={s.capId}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-slate-800 border border-slate-700/50"
              >
                <span className="text-slate-300">{s.name}</span>
                <span className="text-slate-500">
                  avg {(s.avgWeight * 100).toFixed(0)}%
                </span>
                <span className="text-slate-600">
                  ({s.sharedCount}/{selectedOccs.length})
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Occupation cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {selectedOccs.map((occ) => (
          <OccupationCard
            key={occ.id}
            occ={occ}
            sliderValues={sliderValues}
            weightMode={weightMode}
            activeWeights={getActiveWeights(occ)}
            isCustom={!!customWeights[occ.id]}
            onWeightChange={handleWeightChange}
            onReset={resetWeights}
            onRemove={removeOccupation}
          />
        ))}
      </div>
    </div>
  );
}

function OccupationCard({
  occ, sliderValues, weightMode, activeWeights, isCustom,
  onWeightChange, onReset, onRemove,
}) {
  const autoPct = computeAutomation(activeWeights, sliderValues) * 100;
  const defaultWeights = getWeights(occ, weightMode);

  const entries = useMemo(() => {
    // Show all capabilities that exist in the profile, sorted by weight
    return Object.entries(activeWeights)
      .sort((a, b) => b[1] - a[1])
      .map(([capId, weight]) => {
        const cap = capMap.get(capId);
        const sliderVal = sliderValues[capId] ?? 0;
        const automated = weight * (sliderVal / 100);
        return { capId, cap, weight, sliderVal, automated };
      });
  }, [activeWeights, sliderValues]);

  return (
    <div className="bg-slate-900/70 rounded-xl border border-slate-700/50 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-700/30 flex items-start justify-between">
        <div>
          <h4 className="text-sm font-semibold text-slate-200">{occ.title}</h4>
          <div className="flex items-center gap-3 mt-0.5 text-xs text-slate-500">
            <span>{formatEmp(occ.employment)} employed</span>
            <span>{formatWage(occ.medianWage)}/yr</span>
            <span className="text-slate-600">{occ.sector}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <div className={`text-xl font-bold tabular-nums ${automationColor(autoPct)}`}>
              {autoPct.toFixed(1)}%
            </div>
            <div className="text-xs text-slate-500">automatable</div>
          </div>
          <button
            onClick={() => onRemove(occ.id)}
            className="ml-2 text-slate-600 hover:text-red-400 transition-colors cursor-pointer text-lg"
            title="Remove"
          >
            ×
          </button>
        </div>
      </div>

      {/* Column headers */}
      <div className="px-4 pt-3 pb-1.5 flex items-center gap-2 text-[10px] uppercase tracking-wider text-slate-500 font-semibold border-b border-slate-800/50">
        <div className="w-2 flex-shrink-0" />
        <div className="w-32 md:w-40">Capability</div>
        <div className="flex-1 text-center">% of Time</div>
        <div className="w-12 text-right">Time</div>
        <div className="w-14 text-right">Auto</div>
      </div>

      {/* Capability breakdown */}
      <div className="px-4 py-2 space-y-3">
        {entries.map(({ capId, cap, weight, sliderVal, automated }) => (
          <div key={capId} className="flex items-center gap-2">
            {/* Automated indicator */}
            <div
              className={`w-2 h-2 rounded-full flex-shrink-0 ${
                sliderVal >= 50 ? automationBg(sliderVal) : "bg-slate-700"
              }`}
              title={sliderVal >= 50 ? "Substantially automated at current AI level" : "Not substantially automated"}
            />
            {/* Name */}
            <div className="w-32 md:w-40 text-xs text-slate-300 truncate" title={cap?.description}>
              {cap?.name || capId}
            </div>
            {/* Editable weight slider — styled to match sidebar */}
            <input
              type="range"
              min="0"
              max="50"
              step="1"
              value={Math.round(weight * 100)}
              onChange={(e) =>
                onWeightChange(occ.id, capId, parseInt(e.target.value, 10) / 100, defaultWeights)
              }
              className="flex-1 h-1.5 rounded-full appearance-none cursor-pointer bg-slate-700 accent-blue-500
                [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5
                [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md
                [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-slate-400
                [&::-webkit-slider-thumb]:hover:scale-125 [&::-webkit-slider-thumb]:transition-transform"
            />
            {/* Time weight % */}
            <div className="w-12 text-right text-xs text-slate-300 tabular-nums font-mono font-bold">
              {(weight * 100).toFixed(0)}%
            </div>
            {/* Contribution to automation */}
            <div className={`w-14 text-right text-xs tabular-nums font-mono font-bold ${automationColor(sliderVal)}`}>
              {(automated * 100).toFixed(1)}%
            </div>
          </div>
        ))}
      </div>

      {/* Footer with total and reset */}
      <div className="px-4 py-2.5 border-t border-slate-700/30 flex items-center justify-between">
        <div className="text-xs text-slate-500">
          Total time:{" "}
          <span className="font-mono font-bold text-slate-300 tabular-nums">
            {Math.round(entries.reduce((s, e) => s + e.weight, 0) * 100)}%
          </span>
          <span className="text-slate-600 ml-2">
            — adjusting one slides the others to keep 100%
          </span>
        </div>
        {isCustom && (
          <button
            onClick={() => onReset(occ.id)}
            className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer ml-3 whitespace-nowrap"
          >
            Reset to default
          </button>
        )}
      </div>
    </div>
  );
}
