import { useState, useCallback } from "react";
import {
  occupations,
  scenarioPresets,
} from "./data/mockData";
import SummaryBar from "./components/SummaryBar";
import CapabilitySliders from "./components/CapabilitySliders";
import OccupationTable from "./components/OccupationTable";
import SectorRollup from "./components/SectorRollup";
import Methodology from "./components/Methodology";
import WeightModeToggle from "./components/WeightModeToggle";
import OccupationExplorer from "./components/OccupationExplorer";

// Initialize sliders to the "Today" preset
const initialSliders = { ...scenarioPresets["Today (~2025)"] };

export default function App() {
  const [sliderValues, setSliderValues] = useState(initialSliders);
  const [activeView, setActiveView] = useState("occupations"); // "occupations" | "sectors" | "explorer"
  const [searchQuery, setSearchQuery] = useState("");
  const [activePreset, setActivePreset] = useState("Today (~2025)");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [weightMode, setWeightMode] = useState("importance");

  const handleSliderChange = useCallback((capId, value) => {
    setSliderValues((prev) => ({ ...prev, [capId]: value }));
    setActivePreset(null);
  }, []);

  const handlePresetSelect = useCallback((presetName) => {
    const preset = scenarioPresets[presetName];
    if (preset) {
      setSliderValues({ ...preset });
      setActivePreset(presetName);
    }
  }, []);

  const showSidebar = activeView !== "explorer";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-[1600px] mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">
                AI Economy Scenario Planner
              </h1>
              <p className="text-xs text-slate-400 max-w-xl">
                Using O*NET task data and BLS employment statistics to estimate
                the share of labor hours automatable across ~1,000 U.S. occupations
              </p>
            </div>
            <div className="flex items-center gap-3">
              <WeightModeToggle activeMode={weightMode} onModeChange={setWeightMode} />
              {activePreset && (
                <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full text-xs font-medium bg-blue-500/20 text-blue-300 border border-blue-500/30">
                  {activePreset}
                </span>
              )}
              {showSidebar && (
                <button
                  onClick={() => setSidebarOpen((p) => !p)}
                  className="lg:hidden px-3 py-1.5 rounded-lg bg-slate-800 text-sm text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
                >
                  {sidebarOpen ? "Hide Controls" : "Show Controls"}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1600px] mx-auto px-4 py-4">
        {/* Methodology */}
        <Methodology />

        {/* Summary Bar */}
        <SummaryBar occupations={occupations} sliderValues={sliderValues} weightMode={weightMode} />

        <div className="flex gap-4">
          {/* Sidebar — Capability Sliders (hidden in explorer view) */}
          {showSidebar && (
            <aside
              className={`${
                sidebarOpen ? "block" : "hidden"
              } lg:block w-72 xl:w-80 flex-shrink-0`}
            >
              <div className="sticky top-20 bg-slate-900/70 rounded-xl border border-slate-700/50 p-4 max-h-[calc(100vh-6rem)] overflow-y-auto">
                <CapabilitySliders
                  sliderValues={sliderValues}
                  onSliderChange={handleSliderChange}
                  onPresetSelect={handlePresetSelect}
                />
              </div>
            </aside>
          )}

          {/* Main content */}
          <main className="flex-1 min-w-0">
            {/* Toolbar: View toggle + Search */}
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <div className="flex rounded-lg border border-slate-700/50 overflow-hidden">
                {["occupations", "sectors", "explorer"].map((view) => (
                  <button
                    key={view}
                    onClick={() => setActiveView(view)}
                    className={`px-4 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                      activeView === view
                        ? "bg-slate-700 text-white"
                        : "bg-slate-800/50 text-slate-400 hover:text-white"
                    }`}
                  >
                    {view === "occupations" ? "Occupations" : view === "sectors" ? "Sectors" : "Explorer"}
                  </button>
                ))}
              </div>

              {activeView === "occupations" && (
                <div className="flex-1 max-w-sm">
                  <input
                    type="text"
                    placeholder="Search occupations..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700/50 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-slate-600 focus:ring-1 focus:ring-slate-600"
                  />
                </div>
              )}
            </div>

            {/* Views */}
            {activeView === "occupations" && (
              <OccupationTable
                occupations={occupations}
                sliderValues={sliderValues}
                searchQuery={searchQuery}
                weightMode={weightMode}
              />
            )}
            {activeView === "sectors" && (
              <SectorRollup
                occupations={occupations}
                sliderValues={sliderValues}
                weightMode={weightMode}
              />
            )}
            {activeView === "explorer" && (
              <OccupationExplorer
                occupations={occupations}
                sliderValues={sliderValues}
                weightMode={weightMode}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
