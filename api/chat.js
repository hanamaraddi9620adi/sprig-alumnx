import { answer } from "../src/agent.js";
import { profile } from "../src/jobs.js";
const limits = new Map();
const clean = (s) => (typeof s === "string" ? s.slice(0, 600).trim() : "");
function safeProfile(p) {
  if (!Array.isArray(p?.skills)) return;
  const extracted = profile(p.skills.slice(0, 50).map(clean).join(", "));
  const degree =
    /^(?:B\.?E|B\.?Tech|M\.?Tech|MCA|BCA|MBA|Ph\.?D|[BM]\.?Sc|Bachelor(?:'s)?(?: of \w+)?|Master(?:'s)?(?: of \w+)?)$/i.test(
      clean(p.degree),
    )
      ? clean(p.degree)
      : "Degree unclear";
  return {
    ...extracted,
    degree,
    years:
      Number.isFinite(p.years) && p.years >= 0 && p.years <= 60
        ? p.years
        : null,
    starter: p.starter === true,
  };
}
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(405).json({ error: "Use JSON POST" });
  if (
    req.headers.origin &&
    new URL(req.headers.origin).host !== req.headers.host
  )
    return res.status(403).json({ error: "Origin mismatch" });
  const key = req.headers["x-real-ip"] || req.socket?.remoteAddress || "local";
  const now = Date.now();
  for (const [ip, row] of limits) if (row.until < now) limits.delete(ip);
  const row = limits.get(key) || { until: now + 60000, count: 0 };
  limits.set(key, row);
  if (++row.count > 30)
    return res
      .status(429)
      .json({ error: "Please wait one minute before trying again." });
  try {
    const body = req.body;
    if (!body || JSON.stringify(body).length > 24000)
      return res.status(400).json({ error: "Check request size" });
    const q = clean(body.q);
    if (!q) return res.status(400).json({ error: "Enter a question" });
    const last = body.prior || {};
    const prior = {
      id: Number.isInteger(last.id) ? last.id : undefined,
      category: clean(last.category),
      profile: safeProfile(last.profile),
      keyword: clean(last.keyword),
      jobs: Array.isArray(last.jobs)
        ? last.jobs
            .slice(0, 8)
            .filter((j) =>
              /^https:\/\/(?:www\.)?alumnx\.com\/jobs\/[\w-]+\/?$/.test(j.url),
            )
        : [],
    };
    const p = safeProfile(body.profile);
    if (p && !p.skills.length)
      return res
        .status(400)
        .json({ error: "No recognized skills. Try a text-based résumé." });
    return res
      .status(200)
      .json(await answer({ q, profile: p, prior, city: clean(body.city) }));
  } catch {
    return res
      .status(500)
      .json({ error: "Could not process that request. Please retry." });
  }
}
