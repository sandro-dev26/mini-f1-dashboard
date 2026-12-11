const BASE = "https://api.openf1.org/v1";

// ---------- types ----------

export interface F1Session {
  session_key: number;
  meeting_key: number;
  session_type: string;
  session_name: string;
  date_start: string;
  date_end: string;
  circuit_short_name: string;
  country_name: string;
  location: string;
  year: number;
  is_cancelled: boolean;
}

export interface DriverInfo {
  driver_number: number;
  broadcast_name: string;
  full_name: string;
  name_acronym: string;
  team_name: string;
  team_colour: string;
  first_name: string;
  last_name: string;
  headshot_url: string | null;
}

export interface ChampionshipDriverRow {
  driver_number: number;
  points_current: number;
  points_start: number;
  position_current: number;
  position_start: number;
}

export interface ChampionshipTeamRow {
  team_name: string;
  points_current: number;
  points_start: number;
  position_current: number;
  position_start: number;
}

export interface SessionResultRow {
  driver_number: number;
  position: number | null;
  points: number | null;
  dnf: boolean;
  dns: boolean;
  dsq: boolean;
  number_of_laps: number | null;
  gap_to_leader: number | string | null;
  duration: number | null;
}

export type DriverStanding = ChampionshipDriverRow & { driver?: DriverInfo };
export type RaceResult = SessionResultRow & { driver?: DriverInfo };

export interface TeamResult {
  team_name: string;
  team_colour: string;
  points: number;
}

export interface F1Overview {
  session: F1Session;
  grid: DriverInfo[] | null;
  driverStandings: DriverStanding[] | null;
  constructorStandings: ChampionshipTeamRow[] | null;
  results: RaceResult[] | null;
  teamResults: TeamResult[] | null;
}

// ---------- helper ----------

// --- rate limiting (free tier: ~3 requests/second) ---
// Request *starts* are spaced MIN_GAP_MS apart (400ms = max 2.5 req/s), shared
// by every function in this file. This is throttling, not caching: nothing is stored.
const MIN_GAP_MS = 400;
const MAX_RETRIES = 2;
let nextSlot = 0;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function waitForSlot() {
  const now = Date.now();
  const start = Math.max(now, nextSlot);
  nextSlot = start + MIN_GAP_MS; // reserved synchronously, so parallel callers queue up
  if (start > now) await sleep(start - now);
}

// Returns [] for "no results" (404), null for any real failure
async function getJson<T>(path: string): Promise<T[] | null> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    await waitForSlot();
    try {
      const res = await fetch(`${BASE}${path}`);
      if (res.status === 404) return [];

      if (res.status === 429) {
        if (attempt === MAX_RETRIES) return null;
        // Respect Retry-After if the API sends it (and the browser exposes it)
        const retryAfter = Number(res.headers.get("Retry-After"));
        await sleep(retryAfter > 0 ? retryAfter * 1000 : 1000 * (attempt + 1));
        continue;
      }

      if (!res.ok) return null;
      return (await res.json()) as T[];
    } catch {
      return null; // network error
    }
  }
  return null;
}

// ---------- sessions ----------

// Most recent finished Grand Prix (looks back to last year during early-season/off-season)
export async function getLatestRaceSession(): Promise<F1Session | null> {
  const now = Date.now();
  const year = new Date().getFullYear();

  for (const y of [year, year - 1]) {
    const races = await getJson<F1Session>(
      `/sessions?year=${y}&session_name=Race`,
    );
    if (races === null) return null;

    const finished = races
      .filter((s) => !s.is_cancelled && new Date(s.date_end).getTime() < now)
      .sort((a, b) => +new Date(a.date_start) - +new Date(b.date_start));

    if (finished.length) return finished[finished.length - 1];
  }
  return null;
}

// Next upcoming Grand Prix (rolls into next year if this season is over)
export async function getNextGP(): Promise<F1Session | null> {
  const now = Date.now();
  const year = new Date().getFullYear();

  for (const y of [year, year + 1]) {
    const races = await getJson<F1Session>(
      `/sessions?year=${y}&session_name=Race`,
    );
    if (races === null) return null;

    const upcoming = races
      .filter((s) => !s.is_cancelled && new Date(s.date_start).getTime() > now)
      .sort((a, b) => +new Date(a.date_start) - +new Date(b.date_start));

    if (upcoming.length) return upcoming[0];
  }
  return null;
}

// ---------- one call for the whole dashboard ----------

// Returns null if the latest session can't be determined.
// Otherwise each section is individually null if its request failed or was empty.
export async function getF1Overview(): Promise<F1Overview | null> {
  const session = await getLatestRaceSession();
  if (!session) return null;

  const key = session.session_key;

  const [drivers, driverRows, teamRows, resultRows] = await Promise.all([
    getJson<DriverInfo>(`/drivers?session_key=${key}`),
    getJson<ChampionshipDriverRow>(`/championship_drivers?session_key=${key}`),
    getJson<ChampionshipTeamRow>(`/championship_teams?session_key=${key}`),
    getJson<SessionResultRow>(`/session_result?session_key=${key}`),
  ]);

  const byNumber = new Map((drivers ?? []).map((d) => [d.driver_number, d]));

  const driverStandings: DriverStanding[] | null = driverRows?.length
    ? driverRows
        .map((r) => ({ ...r, driver: byNumber.get(r.driver_number) }))
        .sort((a, b) => a.position_current - b.position_current)
    : null;

  const constructorStandings: ChampionshipTeamRow[] | null = teamRows?.length
    ? [...teamRows].sort((a, b) => a.position_current - b.position_current)
    : null;

  // DNF/DNS/DSQ rows have position null, so they sort to the bottom
  const results: RaceResult[] | null = resultRows?.length
    ? resultRows
        .map((r) => ({ ...r, driver: byNumber.get(r.driver_number) }))
        .sort((a, b) => (a.position ?? 99) - (b.position ?? 99))
    : null;

  // Team results for this race = sum of each team's drivers' points
  let teamResults: TeamResult[] | null = null;
  if (results) {
    const totals = new Map<string, TeamResult>();
    for (const r of results) {
      if (!r.driver) continue;
      const t = totals.get(r.driver.team_name) ?? {
        team_name: r.driver.team_name,
        team_colour: r.driver.team_colour,
        points: 0,
      };
      t.points += r.points ?? 0;
      totals.set(r.driver.team_name, t);
    }
    teamResults = [...totals.values()].sort((a, b) => b.points - a.points);
  }

  return {
    session,
    grid: drivers,
    driverStandings,
    constructorStandings,
    results,
    teamResults,
  };
}
