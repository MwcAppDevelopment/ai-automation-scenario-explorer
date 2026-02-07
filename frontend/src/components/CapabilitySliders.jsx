import { useMemo, useCallback } from "react";
import { capabilities, categoryOrder, scenarioPresets } from "../data/mockData";
import Tooltip from "./Tooltip";

const categoryColors = {
  Cognitive: { bg: "bg-blue-500/15", border: "border-blue-500/30", slider: "accent-blue-500", text: "text-blue-400", dot: "bg-blue-500" },
  Physical: { bg: "bg-emerald-500/15", border: "border-emerald-500/30", slider: "accent-emerald-500", text: "text-emerald-400", dot: "bg-emerald-500" },
  Perceptual: { bg: "bg-violet-500/15", border: "border-violet-500/30", slider: "accent-violet-500", text: "text-violet-400", dot: "bg-violet-500" },
  Social: { bg: "bg-amber-500/15", border: "border-amber-500/30", slider: "accent-amber-500", text: "text-amber-400", dot: "bg-amber-500" },
  Creative: { bg: "bg-rose-500/15", border: "border-rose-500/30", slider: "accent-rose-500", text: "text-rose-400", dot: "bg-rose-500" },
};

export default function CapabilitySliders({ sliderValues, onSliderChange, onPresetSelect }) {
  const grouped = useMemo(() => {
    const groups = {};
    for (const cap of capabilities) {
      if (!groups[cap.category]) groups[cap.category] = [];
      groups[cap.category].push(cap);
    }
    return groups;
  }, []);

  const handleSlider = useCallback((capId, value) => {
    onSliderChange(capId, parseInt(value, 10));
  }, [onSliderChange]);

  return (
    <div className="space-y-4">
      {/* Scenario Presets */}
      <div>
        <h3 className="text-xs uppercase tracking-wider text-slate-400 mb-2 font-semibold">Scenarios</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {Object.keys(scenarioPresets).map((name) => (
            <button
              key={name}
              onClick={() => onPresetSelect(name)}
              className="px-2 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors border border-slate-700/50 hover:border-slate-600 cursor-pointer"
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-700/50" />

      {/* Capability sliders grouped by category */}
      {categoryOrder.map((category) => {
        const caps = grouped[category];
        if (!caps) return null;
        const colors = categoryColors[category] || categoryColors.Cognitive;

        return (
          <div key={category}>
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-2 h-2 rounded-full ${colors.dot}`} />
              <h3 className={`text-xs uppercase tracking-wider font-semibold ${colors.text}`}>
                {category}
              </h3>
            </div>
            <div className="space-y-3">
              {caps.map((cap) => (
                <SliderRow
                  key={cap.id}
                  cap={cap}
                  value={sliderValues[cap.id] ?? 0}
                  onChange={handleSlider}
                  colors={colors}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SliderRow({ cap, value, onChange, colors }) {
  return (
    <div className="group">
      <div className="flex items-baseline justify-between mb-0.5">
        <Tooltip text={cap.description}>
          <label className="text-xs text-slate-300 leading-tight cursor-help border-b border-dotted border-slate-600">
            {cap.name}
          </label>
        </Tooltip>
        <span className={`text-xs font-mono font-bold tabular-nums ml-2 ${
          value >= 75 ? "text-red-400" : value >= 50 ? "text-amber-400" : value >= 25 ? "text-yellow-400" : "text-slate-500"
        }`}>
          {value}
        </span>
      </div>
      <input
        type="range"
        min="0"
        max="100"
        value={value}
        onChange={(e) => onChange(cap.id, e.target.value)}
        className={`w-full h-1.5 rounded-full appearance-none cursor-pointer bg-slate-700 ${colors.slider}
          [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5
          [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md
          [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-slate-400
          [&::-webkit-slider-thumb]:hover:scale-125 [&::-webkit-slider-thumb]:transition-transform`}
      />
    </div>
  );
}
