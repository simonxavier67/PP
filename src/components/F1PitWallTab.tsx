"use client";

import { useMemo, useState } from "react";
import {
  F1_PRE_FINALE_DRIVERS,
  F1_PRE_FINALE_TEAMS,
} from "@/lib/fallbackData";
import type { F1ApiResponse } from "@/lib/types";

interface F1PitWallTabProps {
  f1: F1ApiResponse;
  favoriteF1Teams: string[];
  favoriteF1Drivers: string[];
}

const FINALE_POINTS = [25, 18, 15, 12, 10];
const DEFAULT_TOP5 = ["VER", "PIA", "ANT", "RUS", "NOR"];

export function F1PitWallTab({
  f1,
  favoriteF1Teams,
  favoriteF1Drivers,
}: F1PitWallTabProps) {
  const [mode, setMode] = useState<"drivers" | "constructors">("drivers");
  const [simTop5, setSimTop5] = useState<string[]>(DEFAULT_TOP5);

  const simEligible = useMemo(() => f1.drivers.slice(0, 10), [f1.drivers]);

  const simOutcome = useMemo(() => {
    const isOfficial = simTop5.every((c, i) => c === DEFAULT_TOP5[i]);
    if (isOfficial) {
      const rbr = f1.constructors.find((c) =>
        c.team.toLowerCase().includes("red bull")
      );
      const mcl = f1.constructors.find((c) =>
        c.team.toLowerCase().includes("mclaren")
      );
      const rus = f1.drivers.find((d) => d.code === "RUS");
      const nor = f1.drivers.find((d) => d.code === "NOR");
      const ham = f1.drivers.find((d) => d.code === "HAM");
      return {
        isOfficial: true,
        rbrPts: rbr?.pts ?? 485,
        mclPts: mcl?.pts ?? 484,
        p3Team: (rbr?.pts ?? 485) >= (mcl?.pts ?? 484) ? "Red Bull Racing" : "McLaren",
        p3DriverList: [
          { name: rus?.driver ?? "George Russell", pts: rus?.pts ?? 294 },
          { name: nor?.driver ?? "Lando Norris", pts: nor?.pts ?? 284 },
          { name: ham?.driver ?? "Lewis Hamilton", pts: ham?.pts ?? 283 },
        ].sort((a, b) => b.pts - a.pts),
      };
    }

    const driverPts: Record<string, number> = { ...F1_PRE_FINALE_DRIVERS };
    const teamPts: Record<string, number> = { ...F1_PRE_FINALE_TEAMS };

    // Add simulated P1..P5
    simTop5.forEach((code, idx) => {
      const add = FINALE_POINTS[idx] || 0;
      driverPts[code] = (driverPts[code] ?? 0) + add;
      const drv = f1.drivers.find((d) => d.code === code);
      if (drv) {
        teamPts[drv.team] = (teamPts[drv.team] ?? 0) + add;
      }
    });

    // Preserve realistic P6..P10 base points for non-picked drivers (HAM 8, LEC 6, HAD 4, GAS 2, BEA 1)
    const minorFinishers: Array<[string, number]> = [
      ["HAM", 8],
      ["LEC", 6],
      ["HAD", 4],
      ["GAS", 2],
      ["BEA", 1],
    ];
    for (const [code, pts] of minorFinishers) {
      if (!simTop5.includes(code)) {
        driverPts[code] = (driverPts[code] ?? 0) + pts;
        const drv = f1.drivers.find((d) => d.code === code);
        if (drv) teamPts[drv.team] = (teamPts[drv.team] ?? 0) + pts;
      }
    }

    const rbrPts = teamPts["Red Bull Racing"] ?? 485;
    const mclPts = teamPts["McLaren"] ?? 484;

    return {
      isOfficial: false,
      rbrPts,
      mclPts,
      p3Team: rbrPts >= mclPts ? "Red Bull Racing" : "McLaren",
      p3DriverList: [
        { name: "George Russell", pts: driverPts.RUS ?? 282 },
        { name: "Lando Norris", pts: driverPts.NOR ?? 274 },
        { name: "Lewis Hamilton", pts: driverPts.HAM ?? 275 },
      ].sort((a, b) => b.pts - a.pts),
    };
  }, [simTop5, f1.constructors, f1.drivers]);

  function applyPreset(preset: "appeal" | "piastri" | "hadjar" | "reset") {
    if (preset === "appeal") setSimTop5(["VER", "PIA", "ANT", "NOR", "RUS"]);
    else if (preset === "piastri") setSimTop5(["PIA", "VER", "ANT", "RUS", "NOR"]);
    else if (preset === "hadjar") setSimTop5(["HAD", "VER", "PIA", "ANT", "RUS"]);
    else setSimTop5(DEFAULT_TOP5);
  }

  return (
    <div className="panel-stack">
      <div className="section-header">
        <div>
          <h2 className="section-title">
            {f1.event.season} Formula 1 Standings &amp; Pit Wall
          </h2>
          <p className="section-sub">
            {f1.sourceMode === "live"
              ? "Live Drivers' & Constructors' standings synced from Jolpica/Ergast F1 API."
              : "Official final 2026 standings across all 23 rounds (post-Abu Dhabi 5s penalty for Norris)."}
          </p>
        </div>

        <div style={{ display: "inline-flex", gap: 6 }}>
          <button
            type="button"
            className={`btn ${mode === "drivers" ? "btn-accent" : ""}`}
            onClick={() => setMode("drivers")}
          >
            Drivers&apos; (WDC)
          </button>
          <button
            type="button"
            className={`btn ${mode === "constructors" ? "btn-accent" : ""}`}
            onClick={() => setMode("constructors")}
          >
            Constructors&apos; (WCC)
          </button>
        </div>
      </div>

      {/* Interactive Abu Dhabi Appeal & What-If Simulator */}
      <div className="surface-card card-pad" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
            paddingBottom: 12,
            borderBottom: "1px solid var(--border-soft)",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 900 }}>
                Abu Dhabi Appeal &amp; What-If Replay Simulator
              </h3>
              <span className="badge badge-win mono">
                OFFICIAL: RBR 485 – MCL 484
              </span>
            </div>
            <p style={{ margin: "3px 0 0", fontSize: 12, color: "var(--fg-muted)" }}>
              McLaren filed notice of intent to appeal Norris&apos;s 5s penalty. Flip any Top 5 finish to see how WCC P3 and WDC P3 shift.
            </p>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button type="button" className="btn btn-sm" onClick={() => applyPreset("appeal")}>
              If McLaren Win Appeal
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyPreset("piastri")}>
              If Piastri Held P1
            </button>
            <button type="button" className="btn btn-sm" onClick={() => applyPreset("hadjar")}>
              If Hadjar Won Pole
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => applyPreset("reset")}>
              Official Final
            </button>
          </div>
        </div>

        <div className="grid-5">
          {simTop5.map((code, idx) => (
            <label
              key={`sim-p-${idx}`}
              style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11.5 }}
            >
              <span className="mono" style={{ fontWeight: 800, color: "var(--fg-muted)" }}>
                P{idx + 1} (+{FINALE_POINTS[idx]} pts)
              </span>
              <select
                className="select-control"
                value={code}
                onChange={(e) => {
                  const next = [...simTop5];
                  next[idx] = e.target.value;
                  setSimTop5(next);
                }}
              >
                {simEligible.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.code} · {d.driver.split(" ").pop()}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>

        <div className="grid-2">
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 12,
              background: "var(--surface-alt)",
              border: "1px solid var(--border-soft)",
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 800, color: "var(--fg-muted)", textTransform: "uppercase" }}>
              Simulated WCC P3 Battle ({simOutcome.isOfficial ? "Official Result" : "What-If Scenario"})
            </div>
            <div style={{ fontSize: 15, fontWeight: 900, marginTop: 4 }}>
              {simOutcome.p3Team} take P3
            </div>
            <div className="mono tabular" style={{ fontSize: 12.5, marginTop: 4 }}>
              Red Bull Racing: <strong>{simOutcome.rbrPts}</strong> pts · McLaren:{" "}
              <strong>{simOutcome.mclPts}</strong> pts (Δ{" "}
              {Math.abs(simOutcome.rbrPts - simOutcome.mclPts)} pt)
            </div>
          </div>

          <div
            style={{
              padding: "12px 14px",
              borderRadius: 12,
              background: "var(--surface-alt)",
              border: "1px solid var(--border-soft)",
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 800, color: "var(--fg-muted)", textTransform: "uppercase" }}>
              Simulated WDC P3 Battle (RUS vs NOR vs HAM)
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 6 }}>
              {simOutcome.p3DriverList.map((d, i) => (
                <span
                  key={d.name}
                  className={`badge tabular ${i === 0 ? "badge-win" : "badge-neutral"}`}
                >
                  P{i + 3} {d.name.split(" ").pop()} ({d.pts})
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Official Standings Table */}
      <div className="surface-card" style={{ overflow: "hidden" }}>
        <div className="table-wrap">
          {mode === "drivers" ? (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pos</th>
                  <th>Driver</th>
                  <th>Constructor</th>
                  <th style={{ textAlign: "center" }}>Wins</th>
                  <th style={{ textAlign: "center" }}>Gap</th>
                  <th style={{ textAlign: "right" }}>Points</th>
                </tr>
              </thead>
              <tbody>
                {f1.drivers.map((d) => {
                  const leaderPts = f1.drivers[0]?.pts ?? d.pts;
                  const gap = d.pos === 1 ? "—" : `-${leaderPts - d.pts}`;
                  const isMyDriver = favoriteF1Drivers.includes(d.code);
                  const isMyTeam = favoriteF1Teams.some((t) =>
                    d.team.toLowerCase().includes(t.toLowerCase())
                  );
                  return (
                    <tr
                      key={`${d.pos}-${d.code}`}
                      className={isMyDriver || isMyTeam ? "row-fav" : ""}
                    >
                      <td className="mono tabular" style={{ fontWeight: 800 }}>
                        {d.pos}
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <span
                            style={{
                              width: 4,
                              height: 18,
                              borderRadius: 99,
                              background: d.color,
                              display: "inline-block",
                            }}
                          />
                          <strong style={{ fontSize: 13.5 }}>{d.driver}</strong>
                          <span className="mono" style={{ fontSize: 11, color: "var(--fg-muted)" }}>
                            #{d.num} {d.code}
                          </span>
                          {isMyDriver && (
                            <span className="badge badge-info">MY DRIVER</span>
                          )}
                          {d.badge && (
                            <span className="badge badge-win">{d.badge}</span>
                          )}
                        </div>
                      </td>
                      <td style={{ color: "var(--fg-muted)", fontWeight: 600 }}>
                        {d.team}
                      </td>
                      <td className="tabular" style={{ textAlign: "center", fontWeight: 700 }}>
                        {d.wins}
                      </td>
                      <td
                        className="mono tabular"
                        style={{ textAlign: "center", color: "var(--fg-muted)" }}
                      >
                        {gap}
                      </td>
                      <td
                        className="mono tabular"
                        style={{ textAlign: "right", fontWeight: 900, fontSize: 14 }}
                      >
                        {d.pts}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pos</th>
                  <th>Constructor</th>
                  <th>Driver Lineup</th>
                  <th style={{ textAlign: "center" }}>Gap</th>
                  <th style={{ textAlign: "right" }}>Points</th>
                </tr>
              </thead>
              <tbody>
                {f1.constructors.map((c) => {
                  const leaderPts = f1.constructors[0]?.pts ?? c.pts;
                  const gap = c.pos === 1 ? "—" : `-${leaderPts - c.pts}`;
                  const isMyTeam = favoriteF1Teams.some((t) =>
                    c.team.toLowerCase().includes(t.toLowerCase())
                  );
                  return (
                    <tr
                      key={`${c.pos}-${c.team}`}
                      className={isMyTeam ? "row-fav" : ""}
                    >
                      <td className="mono tabular" style={{ fontWeight: 800 }}>
                        {c.pos}
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <span
                            style={{
                              width: 4,
                              height: 18,
                              borderRadius: 99,
                              background: c.color,
                              display: "inline-block",
                            }}
                          />
                          <strong style={{ fontSize: 13.5 }}>{c.team}</strong>
                          {isMyTeam && (
                            <span className="badge badge-info">MY TEAM</span>
                          )}
                          {c.badge && (
                            <span
                              className={`badge ${
                                c.pos <= 3 ? "badge-win" : "badge-draw"
                              }`}
                            >
                              {c.badge}
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ color: "var(--fg-muted)" }}>{c.drivers}</td>
                      <td
                        className="mono tabular"
                        style={{ textAlign: "center", color: "var(--fg-muted)" }}
                      >
                        {gap}
                      </td>
                      <td
                        className="mono tabular"
                        style={{ textAlign: "right", fontWeight: 900, fontSize: 14 }}
                      >
                        {c.pts}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
