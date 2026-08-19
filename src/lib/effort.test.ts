import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { scoreEffort, type EffortActivity } from "./effort";

const cool: EffortActivity = {
  id: "cool",
  sport: "run",
  name: "Cool morning 8k",
  startedAt: "2026-08-14T11:00:00.000Z",
  distanceM: 8120,
  avgPaceSecPerKm: 315,
  avgHr: 156,
  tempC: 12,
  humidityPct: 52,
  heatIndexC: 11,
  loadScore: 48,
};

const hot: EffortActivity = {
  id: "hot",
  sport: "run",
  name: "August heat slog",
  startedAt: "2026-08-07T11:30:00.000Z",
  distanceM: 8050,
  avgPaceSecPerKm: 348,
  avgHr: 172,
  tempC: 33,
  humidityPct: 74,
  heatIndexC: 41,
  loadScore: 55,
};

describe("effort scoring", () => {
  it("does not treat a hot slow run as getting worse", () => {
    const result = scoreEffort(hot, [cool]);
    assert.ok(result.effortScore > (hot.loadScore ?? 0));
    assert.match(result.effortRead, /grim|heat/i);
    assert.match(result.effortRead, /not a fitness loss/);
    assert.equal(result.peerId, "cool");
    assert.ok((result.paceDeltaSec ?? 0) > 20);
  });
});
