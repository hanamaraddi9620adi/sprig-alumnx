import test from "node:test";
import assert from "node:assert/strict";
import { answer } from "../src/agent.js";
import { validate, meter, prompt, unknown } from "../src/gemini.js";
import { facts } from "../src/knowledge.js";
import { profile, sample } from "../src/jobs.js";

const q = "Compare the two Accelerator plans";
const plan = { id: 6, text: facts[6].text };
const status = "answer";
const usageMetadata = {
  promptTokenCount: 500,
  candidatesTokenCount: 120,
  thoughtsTokenCount: 30,
  totalTokenCount: 650,
};
function simulated(text, inspect = () => {}) {
  return {
    key: "test-only",
    request: async (url, options) => {
      inspect(url, options);
      return Response.json({
        usageMetadata,
        candidates: [{ finishReason: "STOP", content: { parts: [{ text }] } }],
      });
    },
  };
}

test("Guide uses only bounded evidence and prior topic, then attaches source and metering", async () => {
  let call;
  const r = await answer(
    {
      q,
      prior: {
        id: 6,
        profile: { skills: ["PRIVATE"] },
        jobs: [{ title: "SECRET" }],
      },
    },
    undefined,
    simulated(JSON.stringify({ status, claims: [plan] }), (url, op) => {
      call = { url, op };
    }),
  );
  assert.match(call.url, /gemini-3\.1-flash-lite:generateContent$/);
  const payload = JSON.parse(call.op.body);
  assert.equal(payload.systemInstruction.parts[0].text, prompt);
  assert.equal(call.op.headers["x-goog-api-key"], "test-only");
  assert.doesNotMatch(call.op.body, /PRIVATE|SECRET|test-only/);
  const sent = JSON.parse(payload.contents[0].parts[0].text);
  assert.equal(sent.topic, "Accelerator");
  assert.equal(sent.passages[0].id, 6);
  assert.ok(sent.passages.length <= 3);
  assert.equal(r.citations[0].section, "3.1");
  assert.equal(r.text, plan.text);
  assert.equal(r.cost, 0.00035);
  assert.deepEqual(
    r.stages.find((s) => s[0].startsWith("Gemini")),
    ["Gemini 3.1 Flash-Lite", 500, 150],
  );
});
test("Two supported records remain separately cited", () => {
  const r = validate(
    { status, claims: [plan, { id: 7, text: facts[7].text }] },
    facts.slice(6, 8),
  );
  assert.deepEqual(
    r.citations.map((c) => c.id),
    [6, 7],
  );
});
test("Unknown IDs, altered conditions, numbers, dates or mixed valid and invalid claims fail closed", () => {
  for (const claims of [
    [{ ...plan, id: 19 }],
    [{ id: 6, text: "Standard costs ₹20,000 including GST." }],
    [{ id: 8, text: facts[8].text.replace("2027", "2028") }],
    [plan, { id: 7, text: "You are guaranteed a job." }],
    [{ id: 6, text: "₹25,000" }],
    [],
    [null],
  ]) {
    assert.equal(validate({ status, claims }, facts.slice(6, 9)).text, unknown);
  }
  assert.equal(
    validate({ status: "clarify", claims: [] }, [plan]).category,
    "Clarification",
  );
});
test("Malformed generation and missing evidence abstain while preserving reported charges", async () => {
  for (const raw of ["bad JSON", '{"status":"unknown","claims":[]}']) {
    const r = await answer({ q }, undefined, simulated(raw));
    assert.equal(r.text, unknown);
    assert.equal(r.cost, 0.00035);
    assert.equal(r.section, undefined);
  }
  assert.equal(meter(undefined).cost, null);
});
test("Keyless guide and provider outage keep a cited answer without exposing errors", async () => {
  const local = await answer({ q }, undefined, { key: "" });
  assert.equal(local.cost, 0);
  assert.equal(local.engine, "Guide");
  const fallback = await answer({ q }, undefined, {
    key: "test",
    request: async () => {
      throw Error("sensitive");
    },
  });
  assert.equal(fallback.text, local.text);
  assert.equal(fallback.section, "3.1");
  assert.equal(fallback.engine, "Guide fallback");
  assert.equal(fallback.cost, null);
});
test("Job searches, missing evidence, sensitive questions and conflict warnings bypass the LLM", async () => {
  let calls = 0;
  const stub = simulated("", () => calls++);
  const names = [];
  const connect = async () => async (_, args) => {
    names.push(args.name);
    return { content: [] };
  };
  for (const input of [
    { q: "Find Python jobs" },
    { q: "Match my resume", profile: profile(sample) },
    { q: "Refund policy?" },
    { q: "What are Accelerator fees? personal@example.com" },
    { q: "When are the Talent Hunt results?" },
    { q: "Hello" },
  ])
    await answer(input, connect, stub);
  assert.deepEqual(names, ["search_jobs_by_keyword", "search_jobs_by_resume"]);
  assert.equal(calls, 0);
});
