import type { SessionResultRow } from "../../fetch";
interface SessionStandingsProps {
  data: SessionResultRow[];
  currentTheme: "dark" | "light";
}

const current_year = new Date().getFullYear();

function SessionStandings({ data, currentTheme }: SessionStandingsProps) {
  const sorted = data.toSorted(
    (a, b) =>
      (a.position ?? Number.POSITIVE_INFINITY) -
      (b.position ?? Number.POSITIVE_INFINITY),
  );

  return (
    <div className="w-full overflow-x-auto">
      <h2 className="text-xl font-semibold mb-2">
        Latest Race Standings {current_year}
      </h2>
      <table
        className={`w-full min-w-120 border-collapse border-2 ${currentTheme === "dark" ? "border-slate-800" : "border-slate-200"}`}
      >
        <thead>
          <tr
            className={`text-left ${currentTheme === "dark" ? "bg-slate-800" : "bg-slate-200"} [&_th]:px-3 [&_th]:py-2 [&_th]:font-normal`}
          >
            <th>Pos</th>
            <th>Number</th>
            <th>Gap</th>
            <th>Points</th>
            <th>Laps completed</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((d) => (
            <tr
              key={d.driver_number}
              className={`text-left ${currentTheme === "dark" ? "bg-slate-900 hover:bg-slate-700 [&_td]:border-slate-800" : "bg-slate-100 hover:bg-slate-300 [&_td]:border-slate-200"} [&_td]:px-3 [&_td]:py-2 [&_td]:border-r-2`}
            >
              <td
                className="font-bold"
                style={{
                  borderColor: d.position === 1 ? "#fb2c36" : undefined,
                }}
              >
                {d.position ?? (d.dnf ? "DNF" : "-")}
              </td>
              <td>{d.driver_number}</td>
              <td>
                {d.gap_to_leader !== null
                  ? typeof d.gap_to_leader === "number"
                    ? `${d.gap_to_leader}s`
                    : d.gap_to_leader
                  : d.dnf
                    ? "DNF"
                    : "-"}
              </td>
              <td>{d.points ?? "-"}</td>
              <td>{d.number_of_laps}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default SessionStandings;
