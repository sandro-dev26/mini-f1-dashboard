import { useState, useEffect } from "react";
import { changeTheme } from "./components/scripts/theme";
import { getF1Overview, getNextGP } from "./fetch";
import type { F1Overview, F1Session } from "./fetch";
import ShortcutDeploy from "./components/shortcut";
import WdcStandings from "./components/standings-components/WdcStandings";
import WccStandings from "./components/standings-components/WccStandings";
import SessionStandings from "./components/standings-components/DriversResults";
import SessionTeamsStandings from "./components/standings-components/ConstructorsStandings";

// ---------- localStorage cache helpers ----------
const OVERVIEW_KEY = "f1_overview_v2";
const NEXT_GP_KEY = "f1_next_gp_v2";
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour; entries older than this are ignored

const isSession = (v: unknown): v is F1Session =>
  typeof v === "object" &&
  v !== null &&
  typeof (v as F1Session).session_key === "number";

const isOverview = (v: unknown): v is F1Overview =>
  typeof v === "object" && v !== null && isSession((v as F1Overview).session);

function readCache<T>(key: string, isValid: (v: unknown) => v is T): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed?.savedAt !== "number" ||
      Date.now() - parsed.savedAt > CACHE_TTL_MS
    ) {
      return null;
    }
    return isValid(parsed.data) ? parsed.data : null;
  } catch {
    return null; // corrupt JSON, storage blocked, etc.
  }
}

function writeCache(key: string, data: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // storage full or blocked: just skip caching
  }
}

export function App() {
  const [showJson, setShowJson] = useState(false);

  const sunIcon = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );

  const moonIcon = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "light" || saved === "dark") {
        return saved;
      }
      localStorage.setItem("theme", "dark");
      return "dark";
    } catch {
      return "dark";
    }
  });

  function handleThemeToggle() {
    const nextTheme = changeTheme();
    setTheme(nextTheme);
  }

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.remove("light");
    } else {
      document.documentElement.classList.add("light");
    }
  }, [theme]);

  const [overview, setOverview] = useState<F1Overview | null | undefined>(
    undefined,
  );
  const [nextGP, setNextGP] = useState<F1Session | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;

    // Each item is checked in the cache and fetched independently
    async function loadOverview() {
      try {
        const cached = readCache(OVERVIEW_KEY, isOverview);
        if (cached) {
          if (!cancelled) setOverview(cached);
          return;
        }

        const fresh = await getF1Overview();
        if (!fresh) {
          if (!cancelled) setOverview(null);
          return;
        }

        writeCache(OVERVIEW_KEY, fresh);
        if (!cancelled) setOverview(fresh);
      } catch (error) {
        if (!cancelled) setOverview(null);
        console.error("Failed loading F1 overview", error);
      }
    }

    async function loadNextGP() {
      try {
        const cached = readCache(NEXT_GP_KEY, isSession);
        if (cached) {
          if (!cancelled) setNextGP(cached);
          return;
        }

        const fresh = await getNextGP();
        if (!fresh) {
          if (!cancelled) setOverview(null);
          return;
        }

        writeCache(NEXT_GP_KEY, fresh);
        if (!cancelled) setNextGP(fresh);
      } catch (error) {
        if (!cancelled) setOverview(null);
        console.error("Failed loading next GP", error);
      }
    }

    // Both share the rate limiter inside fetch.ts, so running them together is safe
    loadOverview();
    loadNextGP();

    return () => {
      cancelled = true;
    };
  }, []);
  return (
    <div
      className={`flex flex-col flex-start ${theme === "dark" ? "bg-slate-950 text-white selection:bg-red-700 selection:text-white" : "bg-slate-50 text-black selection:bg-red-500 selection:text-white"} min-h-screen p-6`}
    >
      <button
        onClick={handleThemeToggle}
        className={`flex justify-center items-center sticky top-6 z-50 ${theme === "dark" ? "bg-slate-800/50 hover:bg-slate-700/50 active:bg-slate-950/50 inset-shadow-white/30" : "bg-slate-200/50 hover:bg-slate-300/50 active:bg-slate-50/50 inset-shadow-black/15"} w-10 h-10 rounded-full backdrop-blur-xs inset-shadow-2xs active:inset-shadow-sm transition-all duration-200 hover:scale-[1.05] active:scale-[0.95]`}
      >
        {theme === "dark" ? moonIcon : sunIcon}
      </button>
      <h1 className="text-4xl text-red-500 font-semibold mt-20 w-76 hover:text-red-700">
        Mini F1 Dashboard
      </h1>
      <p
        className={`text-sm ${theme === "dark" ? "text-neutral-300" : "text-neutral-600"} w-76 mb-12`}
      >
        This Is{" "}
        <span className="font-bold text-red-500 hover:text-red-700">
          Mini Dashboard For F1 Drivers,{" "}
        </span>
        Where You Can View Driver Cards With Their Data
      </p>

      <main className="flex flex-col gap-10">
        {overview?.driverStandings === undefined ? (
          <p>Loading...</p>
        ) : overview?.driverStandings === null ? (
          <p>Couldn't Load WDC Data</p>
        ) : (
          <WdcStandings data={overview.driverStandings} currentTheme={theme} />
        )}

        {overview?.constructorStandings === undefined ? (
          <p>Loading...</p>
        ) : overview.constructorStandings === null ? (
          <p>Couldn't Load WCC Data</p>
        ) : (
          <WccStandings
            data={overview.constructorStandings}
            currentTheme={theme}
          />
        )}

        {overview?.results === undefined ? (
          <p>Loading...</p>
        ) : overview.results === null ? (
          <p>Couldn't Load Data</p>
        ) : (
          <SessionStandings data={overview?.results} currentTheme={theme} />
        )}

        {overview?.teamResults === undefined ? (
          <p>Loading...</p>
        ) : overview.teamResults === null ? (
          <p>Couldn't Load Data</p>
        ) : (
          <SessionTeamsStandings
            data={overview?.teamResults}
            currentTheme={theme}
          />
        )}
      </main>

      {nextGP ? (
        <div className="flex flex-col mt-20">
          <h2 className="text-4xl">Upcoming GP</h2>
          <div className="flex flex-col text-xl mt-4">
            <h3>
              Contury:{" "}
              <span className="text-2xl text-red-500 font-semibold font-sans">
                {nextGP?.country_name}
              </span>
            </h3>
            <h3>
              Track:{" "}
              <span className="text-2xl text-red-500 font-semibold font-sans">
                {nextGP?.circuit_short_name}
              </span>
            </h3>
            {nextGP.date_start && (
              <>
                <h3>
                  Date:{" "}
                  <span className="text-2xl text-red-500 font-semibold font-sans">
                    {new Date(nextGP.date_start).toLocaleDateString(undefined, {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </h3>
                <h3>
                  Time (Your Time):{" "}
                  <span className="text-2xl text-red-500 font-semibold font-sans">
                    {new Date(nextGP.date_start).toLocaleTimeString(undefined, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </h3>
              </>
            )}
            <h3>
              Status:{" "}
              <span className="text-2xl text-red-500 font-semibold font-sans">
                {nextGP?.is_cancelled ? "Canceled" : "Confirmed"}
              </span>
            </h3>
          </div>
        </div>
      ) : (
        <div>
          <h2 className="text-4xl mt-12 mb-4">Upcoming GP</h2>
          <span
            className={`text-2xl font-light ${theme === "dark" ? "text-neutral-200 hover:text-neutral-400" : "text-neutral-900 hover:text-neutral-700"}`}
          >
            Loading...
          </span>
        </div>
      )}

      <ShortcutDeploy onTrigger={() => setShowJson(!showJson)} />
      {showJson && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-slate-900 text-green-400 p-6 rounded-xl max-w-4xl w-full max-h-[85vh] overflow-y-auto text-xs border border-slate-700 shadow-2xl flex flex-col">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-700">
              <span className="font-bold text-sm">Raw API Output</span>
              <button
                onClick={() => setShowJson(false)}
                className="bg-slate-800 hover:bg-slate-700 text-white px-3 py-1 rounded-md text-xs transition-all"
              >
                Close
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4">
              <div>
                <h3 className="text-white font-bold mb-1 text-sm">
                  1. overview (getF1Overview)
                </h3>
                <pre className="bg-slate-950 p-3 rounded-lg overflow-x-auto whitespace-pre">
                  {JSON.stringify(overview, null, 2)}
                </pre>
              </div>

              <div>
                <h3 className="text-white font-bold mb-1 mt-16 text-sm">
                  2. nextGP (getNextGP)
                </h3>
                <pre className="bg-slate-950 p-3 rounded-lg overflow-x-auto whitespace-pre">
                  {JSON.stringify(nextGP, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      <span
        className={`text-sm ${theme === "dark" ? "text-neutral-300 hover:text-neutral-400" : "text-neutral-600 hover:text-neutral-500"} mt-8 mb-2 select-none`}
      >
        <span className="flex justify-center items-center mr-1 border w-4 h-4 rounded-full text-[0.7rem]">
          !
        </span>
        Disclaimer: This website is an unofficial, non-commercial fan project
        built strictly for educational and portfolio demonstration purposes. It
        is not affiliated with, endorsed by, or associated with the Formula 1
        companies, FIA, or any specific racing team. All product names, logos,
        and brands are property of their respective owners.
      </span>
    </div>
  );
}

export default App;
