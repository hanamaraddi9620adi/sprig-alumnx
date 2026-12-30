// Run with --baseline before activation, or --live after activation.
// Uses only public production endpoints and the project's fictional sample.
import assert from "node:assert/strict";
import { profile, sample } from "../src/jobs.js";
import { facts } from "../src/knowledge.js";
import { model, meter } from "../src/gemini.js";

const mode = process.argv[2];
assert.ok(
  ["--baseline", "--live"].includes(mode),
  "Choose --baseline or --live",
);
const live = mode === "--live";
const host = "https://sprig-alumnx.vercel.app";
const send = async (q, extra = {}) => {
  const r = await fetch(host + "/api/chat", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(32000),
    headers: { "Content-Type": "application/json", Origin: host },
    body: JSON.stringify({ q, ...extra }),
  });
  assert.equal(r.status, 200);
  const result = await r.json();
  assert.ok(!result.error, "A service returned an error");
  return result;
};
let cost = 0;
function verifyGuide(result, expected) {
  assert.equal(result.engine, live ? "Gemini 3.1 Flash-Lite" : "Guide");
  assert.ok(expected.test(result.text), "Expected guide detail missing");
  if (!live) {
    assert.equal(result.cost, 0);
    assert.equal(facts[result.id]?.section, result.section);
    return;
  }
  assert.ok(result.citations?.length, "Missing model citations");
  for (const c of result.citations) {
    assert.equal(facts[c.id]?.section, c.section);
    assert.ok(c.text && facts[c.id].text.includes(c.text), "Citation mismatch");
  }
  const stage = result.stages.find((s) => s[0] === result.engine);
  assert.ok(stage?.[1] > 0 && stage[2] > 0, "No Gemini token counts");
  const bill = meter({
    promptTokenCount: stage[1],
    candidatesTokenCount: stage[2],
  });
  assert.ok(
    result.cost > 0 && Math.abs(result.cost - bill.cost) < 1e-9,
    "Usage mismatch",
  );
  cost += result.cost;
  console.log(model, "input", stage[1], "output", stage[2]);
}
function noGeneration(result) {
  assert.equal(result.cost, 0);
  assert.ok(!result.stages.some((s) => s[0].startsWith("Gemini")));
}
const page = await fetch(host);
assert.ok(page.ok && (await page.text()).includes("Sprig"));
const pdf = await fetch(host + "/Sprig-Architecture.pdf");
assert.ok(
  pdf.ok && pdf.headers.get("content-type")?.includes("application/pdf"),
);
const plans = await send(
  "Compare both Accelerator plans and give both prices.",
);
verifyGuide(plans, /20,060/);
assert.match(plans.text, /25,000/);
const mentor = await send("What is Personalized AI Mentorship?");
verifyGuide(mentor, /mentor|leader|CXO/i);
const fee = await send("How much does it cost?", {
  prior: { id: mentor.id, category: mentor.category },
});
verifyGuide(fee, /1,25,000/);
const missing = await send("What is your refund policy?");
assert.equal(missing.category, "Unanswered");
noGeneration(missing);
const keyword = await send("Find Python jobs");
const matched = await send("Match my resume", { profile: profile(sample) });
for (const r of [keyword, matched]) {
  noGeneration(r);
  assert.ok(r.jobs?.length && r.jobs.length <= 8, "No jobs to validate");
  assert.ok(
    r.jobs.every((j) => /^https:\/\/(www\.)?alumnx\.com\/jobs\//.test(j.url)),
  );
  assert.equal(new Set(r.jobs.map((j) => j.url)).size, r.jobs.length);
}
const filtered = await send("Bengaluru only", {
  prior: {
    jobs: matched.jobs,
    profile: matched.profile,
    keyword: matched.keyword,
  },
});
assert.equal(filtered.category, "Job filter");
assert.ok(
  filtered.jobs.every(
    (j) => j.near && matched.jobs.some((k) => k.url === j.url),
  ),
);
noGeneration(filtered);
console.log(
  "PASS",
  mode,
  "Guide, follow-up, abstention, keyword, profile, city filter, PDF. Estimated Gemini USD",
  cost,
);
