import { strictEqual } from "node:assert/strict";
import { test } from "node:test";
import { getTrialDaysForTier, PLANS, TRIAL_DAYS } from "./plans";

test("each paid plan gets one 30-day trial and Free stays no-cost", () => {
  strictEqual(TRIAL_DAYS, 30);

  for (const plan of PLANS) {
    strictEqual(getTrialDaysForTier(plan.tier), plan.tier === "free" ? 0 : 30);
  }
});