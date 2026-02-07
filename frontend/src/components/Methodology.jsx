import { useState } from "react";

export default function Methodology() {
  const [open, setOpen] = useState(false);

  return (
    <div className="mb-4 bg-slate-900/70 rounded-xl border border-slate-700/50 overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full px-5 py-3 flex items-center justify-between text-left cursor-pointer hover:bg-slate-800/30 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className={`text-xs text-slate-400 transition-transform ${open ? "rotate-90" : ""}`}>
            ▸
          </span>
          <span className="text-sm font-semibold text-slate-200">
            Methodology, Data Sources & Limitations
          </span>
        </div>
        <span className="text-xs text-slate-500">
          {open ? "Collapse" : "Read before using"}
        </span>
      </button>

      {open && (
        <div className="px-5 pb-5 border-t border-slate-700/30">
          <div className="prose prose-sm prose-invert max-w-none mt-4 text-slate-300 leading-relaxed space-y-4">

            <section>
              <h3 className="text-sm font-semibold text-slate-100 mb-1">What this tool does</h3>
              <p className="text-sm">
                This tool estimates what share of labor hours <em>could theoretically be performed by AI</em> across
                ~1,000 U.S. occupations, given user-defined assumptions about AI capability levels. It is an
                exploratory scenario planner — not a forecast. The outputs change entirely based on the inputs
                you choose, and no preset represents a prediction.
              </p>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-slate-100 mb-1">What this tool does not do</h3>
              <ul className="text-sm list-disc pl-5 space-y-1">
                <li>
                  <strong>It does not predict job losses.</strong> Technical automation potential is not the same
                  as actual displacement. Economic, legal, social, and organizational factors all determine
                  whether technically automatable work is actually automated.
                </li>
                <li>
                  <strong>It does not account for new job creation.</strong> Historically, technology both displaces
                  and creates work. This tool only measures the displacement side of that equation.
                </li>
                <li>
                  <strong>It does not model wages, inequality, or welfare.</strong> Automation can raise productivity
                  and wages even in occupations it partially affects. The economic effects are complex and
                  context-dependent.
                </li>
              </ul>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-slate-100 mb-1">Data sources</h3>
              <ul className="text-sm list-disc pl-5 space-y-1">
                <li>
                  <strong>O*NET 30.1</strong> (U.S. Department of Labor) — Occupation descriptions, task statements,
                  Detailed Work Activities (DWAs), and task importance/relevance ratings. O*NET catalogs ~2,000
                  distinct work activities across ~1,000 occupations.
                </li>
                <li>
                  <strong>BLS Occupational Employment and Wage Statistics (OEWS), May 2024</strong> — National
                  employment counts and median wages by Standard Occupational Classification (SOC) code.
                </li>
                <li>
                  <strong>Claude (Anthropic)</strong> — Used to generate the AI capability taxonomy (clustering
                  O*NET work activities into capability groups) and the time-estimated weight mode (estimating
                  how a typical workday is divided across capabilities for each occupation). These are AI-generated
                  outputs, not empirical measurements.
                </li>
              </ul>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-slate-100 mb-1">How the computation works</h3>
              <ol className="text-sm list-decimal pl-5 space-y-1">
                <li>
                  O*NET's ~2,000 Detailed Work Activities are clustered into a set of fundamental
                  AI capabilities (the sliders on the left). Each capability represents a class of
                  tasks that share underlying skill requirements.
                </li>
                <li>
                  Each occupation is profiled by mapping its O*NET tasks to capabilities. The weight
                  each capability receives — representing its share of the occupation's labor time — depends
                  on which <strong>weight mode</strong> you select (see below).
                </li>
                <li>
                  When you set a capability slider to X%, the model assumes X% of that capability's
                  labor time is automatable. Each occupation's total automation rate is the weighted sum
                  across all its capabilities.
                </li>
                <li>
                  Aggregate statistics (total automatable hours, equivalent jobs) are computed by weighting
                  each occupation by its BLS employment count.
                </li>
              </ol>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-slate-100 mb-1">Two weight modes — toggle between them</h3>
              <p className="text-sm mb-2">
                The tool offers two different methods for estimating how an occupation's labor time is
                distributed across capabilities. <strong>We recommend toggling between both modes</strong> to
                see how sensitive the results are to this choice. If the two modes produce very different
                automation estimates for an occupation, that's a signal the estimate is uncertain.
              </p>
              <ul className="text-sm list-disc pl-5 space-y-2">
                <li>
                  <strong>Importance-Weighted</strong> — Uses O*NET's task importance and relevance ratings
                  as a proxy for time spent. Each task in O*NET has a numeric importance score (how critical
                  is this task to the occupation?) and a relevance score (how many incumbents perform it?).
                  We multiply importance × relevance for each task, map tasks to capabilities, and normalize
                  so the weights sum to 100%. This method is systematic and grounded in survey data, but it
                  can overweight tasks that are critical but infrequent — for example, a lifeguard's
                  emergency rescue skills score as highly important even though most hours are spent on
                  routine monitoring.
                </li>
                <li>
                  <strong>Time-Estimated</strong> — Uses AI-generated estimates (produced by Claude) of how a
                  typical 8-hour workday is actually divided across capabilities. For each occupation, the model
                  was given the occupation title, description, and capability list, and asked to estimate the
                  percentage of a typical day spent on each. This method may better reflect actual time allocation,
                  but the estimates are AI-generated approximations — they are not based on time-diary studies or
                  direct observation. They reflect the AI model's training data about how these jobs typically
                  work, which may contain biases or inaccuracies.
                </li>
              </ul>
              <p className="text-sm mt-2">
                Neither method is "correct." They represent two different approximations of the same unknown
                quantity (how workers actually spend their time), each with different strengths and failure modes.
                Use the toggle in the header bar to switch between them and compare.
              </p>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-slate-100 mb-1">Key limitations & assumptions</h3>
              <ul className="text-sm list-disc pl-5 space-y-1">
                <li>
                  <strong>Capability clustering is approximate.</strong> Grouping thousands of work activities
                  into a tractable number of capability dimensions necessarily loses nuance. Two activities
                  in the same cluster may differ in real-world automation difficulty.
                </li>
                <li>
                  <strong>Importance-weighted mode uses importance as a proxy for time.</strong> O*NET provides
                  task importance and relevance scores, not precise time-use data. We use these as proxies for
                  labor time share, which introduces measurement error — particularly for tasks that are
                  critical but infrequent.
                </li>
                <li>
                  <strong>Time-estimated mode uses AI-generated estimates, not empirical data.</strong> The
                  time-share weights in this mode were produced by an AI model (Claude), not derived from
                  time-diary studies, direct workplace observation, or worker self-reports. The AI's estimates
                  reflect patterns in its training data about how these occupations typically work, which may
                  be incomplete, stereotyped, or outdated. These estimates have not been validated against
                  ground-truth time-use data.
                </li>
                <li>
                  <strong>Slider values are subjective.</strong> There is no objective scale for "how capable
                  is AI at X." The presets represent rough plausible estimates, not consensus forecasts.
                  Reasonable people will disagree on appropriate values.
                </li>
                <li>
                  <strong>Occupations are not monolithic.</strong> Two people with the same job title may
                  spend their time very differently. O*NET profiles represent averages across incumbents.
                </li>
                <li>
                  <strong>"Automatable" ≠ "automated."</strong> Adoption depends on cost, regulation, public
                  acceptance, organizational inertia, and many other factors not modeled here.
                </li>
                <li>
                  <strong>Employment data uses BLS national cross-industry figures.</strong> Some O*NET
                  specializations share a single BLS employment count, which is split evenly among them.
                  This is an approximation.
                </li>
              </ul>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-slate-100 mb-1">Intended use</h3>
              <p className="text-sm">
                This tool is designed for exploration and education — to help users build intuition about
                how AI capabilities connect to the structure of work. It is not designed to support policy
                decisions, investment theses, or workforce planning without substantial additional analysis.
                The authors have no agenda regarding whether automation is "good" or "bad" — that depends
                entirely on context, policy, and implementation.
              </p>
            </section>

          </div>
        </div>
      )}
    </div>
  );
}
