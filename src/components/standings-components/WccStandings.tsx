import type { ChampionshipTeamRow } from "../../fetch";
interface WccStandingsProps {
  data: ChampionshipTeamRow[];
  currentTheme: "dark" | "light";
}

const current_year = new Date().getFullYear();

function WccStandings({ data, currentTheme }: WccStandingsProps) {
  const sorted = data.toSorted(
    (a, b) => a.position_current - b.position_current,
  );

  return (
    <div className="w-full overflow-x-auto">
      <h2 className="text-xl font-semibold mb-2">
        WCC Standings {current_year}
      </h2>
      <table
        className={`w-full min-w-full border-collapse border-2 ${currentTheme === "dark" ? "border-slate-800" : "border-slate-200"}`}
      >
        <thead>
          <tr
            className={`text-left ${currentTheme === "dark" ? "bg-slate-800" : "bg-slate-200"} [&_th]:px-3 [&_th]:py-2 [&_th]:font-normal`}
          >
            <th>Pos</th>
            <th>Name</th>
            <th>Points</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((d) => (
            <tr
              key={d.position_current}
              className={`text-left ${currentTheme === "dark" ? "bg-slate-900 hover:bg-slate-700 [&_td]:border-slate-800" : "bg-slate-100 hover:bg-slate-300 [&_td]:border-slate-200"} [&_td]:px-3 [&_td]:py-2 [&_td]:border-r-2`}
            >
              <td
                className="font-bold"
                style={{
                  borderColor: d.position_current === 1 ? "#fb2c36" : undefined,
                }}
              >
                {d.position_current ?? "-"}
              </td>
              <td>{d.team_name ?? "-"}</td>
              <td>{d.points_current ?? "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default WccStandings;
