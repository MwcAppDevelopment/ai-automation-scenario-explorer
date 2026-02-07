import { WEIGHT_MODES } from "../data/mockData";
import Tooltip from "./Tooltip";

const modes = Object.values(WEIGHT_MODES);

export default function WeightModeToggle({ activeMode, onModeChange }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold hidden sm:inline">
        Weights
      </span>
      <div className="flex rounded-lg border border-slate-700/50 overflow-hidden">
        {modes.map((mode) => (
          <Tooltip key={mode.id} text={mode.description}>
            <button
              onClick={() => onModeChange(mode.id)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeMode === mode.id
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800/50 text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              {mode.label}
            </button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}
