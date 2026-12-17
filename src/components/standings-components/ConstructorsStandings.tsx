import type { TeamResult } from "../../fetch";
interface SessionTeamsStandingsProps {
  data: TeamResult[];
  currentTheme: "dark" | "light";
}

const current_year = new Date().getFullYear();

function SessionTeamsStandings({
  data,
  currentTheme,
}: SessionTeamsStandingsProps) {
  const sorted = data
    .toSorted((a, b) => b.points - a.points)
    .map((team, i) => ({ ...team, position: i + 1 }));

  return (
    <div className="w-full overflow-x-auto">
      <h2 className="text-xl font-semibold mb-2">
        Latest Team Standings {current_year}
      </h2>
      <table
        className={`w-full min-w-120 border-collapse border-2 ${currentTheme === "dark" ? "border-slate-800" : "border-slate-200"}`}
      >
        <thead>
          <tr
            className={`text-left ${currentTheme === "dark" ? "bg-slate-800" : "bg-slate-200"} [&_th]:px-3 [&_th]:py-2 [&_th]:font-normal`}
          >
            <th>Pos</th>
            <th>Team</th>
            <th>Points</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((d) => (
            <tr
              key={d.position}
              className={`text-left ${currentTheme === "dark" ? "bg-slate-900 hover:bg-slate-700 [&_td]:border-slate-800" : "bg-slate-100 hover:bg-slate-300 [&_td]:border-slate-200"} [&_td]:px-3 [&_td]:py-2 [&_td]:border-r-2`}
            >
              <td
                className="font-bold"
                style={{
                  borderColor: d.position === 1 ? "#fb2c36" : undefined,
                }}
              >
                {d.position}
              </td>
              <td>{d.team_name}</td>
              <td>{d.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default SessionTeamsStandings;
