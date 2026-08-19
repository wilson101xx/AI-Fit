import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classifyConditions, heatIndexC, heatPaceCostPct, heatStress } from "./heat";

describe("heat index", () => {
  it("flags a hot humid run as grim", () => {
    const hi = heatIndexC(33, 74);
    assert.ok(hi >= 38, `expected grim heat index, got ${hi}`);
    assert.equal(classifyConditions({ heatIndexC: hi }), "grim");
    assert.equal(heatStress(hi), 1);
  });

  it("treats a cool morning as neutral", () => {
    const hi = heatIndexC(12, 52);
    assert.ok(hi < 16, `expected cool heat index, got ${hi}`);
    assert.equal(classifyConditions({ tempC: 12, humidityPct: 52 }), "cool");
    assert.equal(heatStress(hi), 0);
    assert.equal(heatPaceCostPct(hi, "run"), 0);
  });
});
