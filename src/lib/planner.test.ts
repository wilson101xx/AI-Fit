import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateInitialPlan, planAdjustments } from "./planner";

const goal = {
  id: "goal_1",
  sport: "run",
  eventName: "Coastal Half",
  eventDate: "2026-10-18",
  priority: "A",
};

describe("planner", () => {
  it("builds an explainable multi-week block from load + goal", () => {
    const sessions = generateInitialPlan({
      goal,
      recentWeeklyLoads: [210, 230, 240],
      recovery: { date: "2026-08-19", readinessScore: 72 },
      calendar: [{ date: "2026-08-22", title: "Conference AM", kind: "unavailable" }],
      forecast: [{ date: "2026-08-20", tempC: 34, humidityPct: 70, heatIndexC: 42 }],
      today: "2026-08-19",
    });

    assert.ok(sessions.length >= 21);
    const blocked = sessions.find((session) => session.scheduledDate === "2026-08-22");
    assert.equal(blocked?.sessionType, "rest");
    const hotDay = sessions.find((session) => session.scheduledDate === "2026-08-20");
    assert.ok(hotDay?.rationale.includes("Heat") || hotDay?.weatherOutlook);
    assert.ok(sessions.every((session) => session.rationale.length > 0));
    assert.ok(sessions.some((session) => session.sessionType === "long"));
  });

  it("adjusts from recovery without wiping the plan", () => {
    const existing = [
      { id: "1", scheduledDate: "2026-08-20", sessionType: "intervals", status: "planned", title: "Intervals" },
      { id: "2", scheduledDate: "2026-08-21", sessionType: "easy", status: "planned", title: "Easy" },
      { id: "3", scheduledDate: "2026-09-10", sessionType: "long", status: "planned", title: "Long" },
    ];
    const changes = planAdjustments({
      goal,
      recentWeeklyLoads: [220],
      recovery: { date: "2026-08-19", readinessScore: 52 },
      calendar: [],
      forecast: [],
      existing,
      adherenceRate: 0.8,
      today: "2026-08-19",
    });

    assert.equal(changes.length, 1);
    assert.equal(changes[0]?.sessionType, "easy");
    assert.equal(changes[0]?.sessionDate, "2026-08-20");
  });
});
