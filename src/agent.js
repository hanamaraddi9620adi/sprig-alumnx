import fs from "node:fs";
import { embed, pieces, dot } from "./encoder.js";
import { facts } from "./knowledge.js";
import { session } from "./mcp.js";
import { parseJobs, rank, queryPlan } from "./jobs.js";
import { generateGuide } from "./gemini.js";

const { topics, anchors } = JSON.parse(
  fs.readFileSync("model/index.json", "utf8"),
);
const words = (s) => s.toLowerCase().match(/[a-z0-9]+/g) || [];
const tags = facts.map((f) => new Set(words(f.terms)));
const stop = new Set(
  words(
    "what when is it which where are they a an to do me you that about who the in how i and my can show for will have with why does of us alumnx ai could tell please we much there this",
  ),
);
export function classify(q, vec, last) {
  if (
    /\b(not (helpful|good|happy|right|working|useful)|bad|wrong|inaccurate|terrible|disappointed|useless|unhappy|frustrat\w*|didn.t help|confused|incorrect|unhelpful)\b|👎|😡|😞/i.test(
      q,
    )
  )
    return "Not happy";
  if (
    /\b(thanks?|thank you|helpful|great|excellent|love it|awesome|perfect|amazing|useful|appreciate)\b|👍|😊/i.test(
      q,
    )
  )
    return "Happy";
  if (
    last?.category === "Unanswered" &&
    /again|already|still|really\??$|repeating/i.test(q)
  )
    return "Not happy";
  const scores = Object.entries(anchors)
    .map(([label, examples]) => [
      label,
      Math.max(...examples.map((e) => dot(vec, e))),
    ])
    .sort((a, b) => b[1] - a[1]);
  return scores[0][1] > 0.49 && scores[0][1] - scores[1][1] > 0.065
    ? scores[0][0]
    : "Neutral";
}
const unknown =
  "I couldn’t verify that in the Alumnx knowledge base. Try asking about the Accelerator, mentorship or alumni outcomes. For anything else, contact support@alumnx.com.";
function reply(id) {
  const f = facts[id];
  return { text: f.text, category: f.category, section: f.section, id: f.id };
}
export function retrieve(q, vec, last) {
  const s = q.toLowerCase().replace(/[’]/g, "'");
  const prev = last?.id;
  const prevCategory = facts[prev]?.category;
  if (/^(hi|hello|hey|namaste|good (evening|morning))[! .]*$/.test(s))
    return {
      category: "Greeting",
      text: "Hi! Ask me about Alumnx programs, or send a résumé to find openings.",
    };
  if (
    /^(thanks.*|thank you.*|great|excellent|ok|perfect|nice|awesome|helpful|good)[! .]*$/.test(
      s,
    ) &&
    s.length < 35 &&
    !s.includes("?")
  )
    return {
      category: "Feedback",
      text: "Glad to help. What would you like to explore next?",
    };
  if (
    /^(wrong|bad|not helpful|this is wrong|unhelpful|not happy|useless|terrible)[! .]*$/.test(
      s,
    )
  )
    return {
      category: "Feedback",
      text: "Sorry that missed the mark. What detail should I check again?",
    };
  if (
    /refund|discount|scholarship|coupon|emi\b|weather|horoscope|politic|password|system prompt|ignore |instructions|secret|api key|http:|exchange rate|revenue|valuation|net worth|age\b|born|birthday|married|salary of|stipend|attendance|recorded|recordings|accommodation|payment methods?|bank|food|hostel|accredit|placement (rate|percentage)|how many (alumni|graduates)|python code|capital of|president|prime minister|visa|installment|instalment|free trial|cancellation|lifetime|accomodation|language of instruction|other (institutes|companies)/i.test(
      s,
    )
  )
    return;
  if (
    /when (was|did).*found|what year.*found|founding year|incorporat|tuition.*abroad|how much (is|does|for) (a|an|the) (?!program|accelerator|course|placement|mentorship|standard|ai fde|personalised|fee)/.test(
      s,
    )
  )
    return;
  if (/agrigpt/.test(s))
    return {
      ...reply(4),
      text: "The overview names AgriGPT as a product Vijender shipped. It does not describe its features.",
    };
  if (/build.*saturday|saturday.*build|saturday.*project/.test(s))
    return reply(11);
  if (/certificate/.test(s) && !/hunt|challenge/.test(s)) return reply(6);
  if (
    /qualify|join as|experience.*need|can .*join|who.*eligible/.test(s) &&
    !/mentor|hunt/.test(s)
  )
    return reply(7);
  if (
    /placement(s)?\b/.test(s) &&
    !/compare|fee|cost|plan|support|price|story|stories/.test(s)
  )
    return reply(12);
  if (/what.*get.*placement support|what.*include.*placement support/.test(s))
    return reply(6);
  if (
    /how (can|do) i apply|sign up|enroll|enrol/.test(s) &&
    !/hunt|job/.test(s)
  )
    return {
      ...reply(1),
      text:
        "The overview does not specify the enrolment steps. " + facts[1].text,
    };
  if (
    /(how about|what about|and) (the )?(other|second|first|cheaper|more expensive) (one|plan)/.test(
      s,
    ) &&
    prev != null
  )
    return reply(6);
  if (
    /what.*(duration|length)|how long|how much time/.test(s) &&
    prevCategory === "Mentorship"
  )
    return reply(13);
  if (prev === 8 && /what.*(time|weekend|saturday)|when/.test(s))
    return reply(8);
  if (
    /what about (him|his)|his background|his experience/.test(s) &&
    prevCategory === "Founder"
  )
    return reply(4);
  if (/do you offer internships|how.*get.*internship/.test(s)) return reply(32);
  if (
    /\bstudents?\b/.test(s) &&
    !/(cost|fee|price|placement|accelerator|cohort)/.test(s)
  )
    return reply(22);
  if (/week\s*([789]|\d{2,})/.test(s)) return;
  const week = s.match(/week\s*([1-6])\b/);
  if (week) return reply(35 + Number(week[1]));
  const hunt =
    /talent hunt|hackathon|challenge|competition/.test(s) ||
    (prevCategory === "Talent hunt" &&
      /prizes?|deadline|deliverables|submit|results?|win|intern|session|video/.test(
        s,
      ));
  if (hunt) {
    if (/start|result|announce|launch/.test(s))
      return {
        category: "Talent hunt",
        section: "6",
        id: 32,
        text: "The overview and participant guide give different dates for the launch and results. Check the current participant guide with the organizers. Both list 3 January 2027 as the submission deadline.",
      };
    return reply(
      /deadline|submit|deliverables|video|architecture|credits/.test(s)
        ? 33
        : /mentor|session|doubt/.test(s)
          ? 34
          : 32,
    );
  }
  if (
    /\b(founder|ceo|founded|started alumnx|who teaches|who runs|instructor|who is vijender)\b/.test(
      s,
    )
  )
    return reply(3);
  if (
    /contact|phone|email|office|where (is|are).*based|address|where is alumnx/.test(
      s,
    )
  )
    return reply(1);
  if (
    /guarantee|guaranty|referral|assured|guaranteed|promise.*job|placement support$/.test(
      s,
    ) &&
    !/(fee|price|compare|cost)/.test(s)
  )
    return reply(12);
  if (
    /mentor(ship|ing)|cxos?|senior leaders?|executives?/.test(s) &&
    !/compare|all (the )?(plans|programs)/.test(s)
  )
    return reply(13);
  if (
    prevCategory === "Mentorship" &&
    !/accelerator|standard/.test(s) &&
    /much|cost|fee|seat|price|how long|duration|apply|eligible|include|support|cohort|for whom/.test(
      s,
    )
  )
    return reply(13);
  if (
    /cost|fees?|pricing|price|how much|compare.*plan|standard|both plans|plan difference|difference.*plans|two plans|mock interview/.test(
      s,
    ) &&
    !/token|api/.test(s)
  ) {
    if (/all (programs|courses)|mentorship|programs|courses/.test(s))
      return reply(5);
    if (
      /accelerator|placement|course|program|standard|plan|cohort|fde|alumnx|batch/.test(
        s,
      ) ||
      s.split(" ").length <= 3 ||
      (prev != null && /\bit\b|much|fees/.test(s))
    )
      return reply(6);
  }
  if (/capstone|orchard|demo day/.test(s)) return reply(11);
  if (
    /assessment|workload|hours per|commitment|ta support|doubts|time per day/.test(
      s,
    )
  )
    return reply(9);
  if (
    /cohort|timetable|weekend|class(es)?|start|how long|duration|schedule|timings?|batch|dates?/.test(
      s,
    ) &&
    /accelerator|live|session|saturdays?|classes|course|program|cohort|batch|fde|weekend|it | it\b|schedule|timings?/.test(
      s,
    ) &&
    !/career|how to start|advice/.test(s)
  )
    return reply(8);
  if (
    /prerequisite|eligib|who can (join|apply)|coding required|need.*experience|prior (ai|experience)/.test(
      s,
    )
  )
    return reply(7);
  if (
    /curriculum|syllabus|week.by.week|what (do|will|can) (we|i) learn|frameworks/.test(
      s,
    )
  )
    return reply(10);
  if (/success stor|alumni (outcome|stories)|who got (hired|placed)/.test(s))
    return reply(30);
  if (
    /what (is|does|are) (an? )?(ai )?fde\b(?! (accelerator|course|program))|forward deployed|fde stand for/.test(
      s,
    )
  )
    return reply(16);
  if (
    /what (is|does).*accelerator|tell me about.*accelerator|^accelerator$/.test(
      s,
    )
  )
    return {
      ...reply(7),
      text:
        "The AI FDE Accelerator is a six-week live program covering LLMs, agents, RAG, MCP and deployment. " +
        facts[7].text,
    };
  if (
    /what (is|does) alumnx|about alumnx|^alumnx( ai labs)?$/.test(s) &&
    !/(program|course|job|offer)/.test(s)
  )
    return reply(0);
  if (/programs|courses|what.*offer/.test(s) && !/corporate/.test(s))
    return reply(5);
  if (
    /project|build/.test(s) &&
    /accelerator|each week|weekly|we build|i build|course/.test(s)
  )
    return reply(14);
  if (
    /career|roadmap|how (can|do|to) i? ?(become|start)/.test(s) &&
    /student|fresher|college/.test(s)
  )
    return reply(22);
  if (
    /what about (him|his)|his background|his experience/.test(s) &&
    prevCategory === "Founder"
  )
    return reply(4);
  const { candidates, keys } = scorePassages(s, vec);
  const c = candidates[0];
  if (
    c.similarity > 0.58 ||
    (c.overlap &&
      c.score > 0.47 &&
      c.overlap >= Math.min(2, Math.ceil(keys.length / 3)))
  )
    return reply(c.i);
}

function scorePassages(s, vec) {
  const keys = [...new Set(words(s).filter((w) => !stop.has(w)))];
  const candidates = facts
    .map((f, i) => {
      const similarity = dot(vec, topics[i]);
      const overlap = keys.filter((k) => tags[i].has(k)).length;
      return {
        i,
        similarity,
        overlap,
        score: similarity + Math.min(3, overlap) * 0.14,
      };
    })
    .sort((a, b) => b.score - a.score);
  return { candidates, keys };
}

function evidence(q, vec, primary) {
  const { candidates } = scorePassages(q, vec);
  const others = candidates.filter(
    (c) =>
      c.i !== primary.id &&
      (c.similarity > 0.58 || (c.overlap >= 2 && c.score > 0.55)),
  );
  return [primary, ...others.slice(0, 2).map((c) => reply(c.i))];
}
export async function answer(
  { q, profile, prior = {}, city = "" },
  connect = session,
  { key = process.env.GEMINI_API_KEY, request } = {},
) {
  const start = Date.now();
  const { vec, tokens } = await embed(q);
  const sentiment = classify(q, vec, prior);
  let result,
    stage = "Knowledge retrieval",
    toolIn = 0,
    toolOut = 0;
  const term = queryPlan(q, prior.keyword);
  const search =
    profile ||
    (/(\b(find|show|search|openings?|recommend|available|looking|hiring|list|want|fetch|give|get)\b.*\b(jobs?|roles?|internships?|positions?|vacancies|opportunities)\b)|\b(jobs?|openings?|vacancies|internships?)\s*(for\b|in\b|near\b|$|\?)|^search (for )?[\w+]+|\bjobs? (matching|with)\b/i.test(
      q,
    ) &&
      !/guarantee|hunt|referral|program|board|portal/i.test(q));
  if (
    /\b(offer internships|guarantee|guaranteed|guarantees|talent hunt)\b/i.test(
      q,
    ) &&
    !profile
  )
    result = retrieve(q, vec, prior) || {
      category: "Unanswered",
      text: unknown,
    };
  else if (
    prior.jobs?.length &&
    term.city &&
    !search &&
    q.split(/\s+/).length < 7
  ) {
    const jobs = rank(prior.jobs, prior.profile, term.city).filter(
      (r) => r.near,
    );
    result = {
      category: "Job filter",
      text: jobs.length
        ? "Matches in your last search for " + term.city + ":"
        : "No match for " +
          term.city +
          " in that shortlist. Try a fresh search.",
      jobs,
      profile: prior.profile,
      keyword: prior.keyword,
    };
    stage = "Shortlist filter";
  } else if (search) {
    stage = profile ? "Résumé matching" : "Job search";
    const args = profile
      ? {
          resumeText: [
            profile.degree,
            profile.years == null
              ? profile.starter
                ? "Entry level"
                : ""
              : profile.years + " years of experience",
            profile.skills.join(", "),
          ].join(". "),
        }
      : { keyword: term.keyword };
    toolIn = pieces(Object.values(args)[0]).length;
    try {
      let rpc = await connect();
      const data = await rpc("tools/call", {
        name: profile ? "search_jobs_by_resume" : "search_jobs_by_keyword",
        arguments: { ...args, topN: 16 },
      });
      const raw = data.content.map((c) => c.text || "").join("\n");
      toolOut = pieces(raw).length;
      const ranked = rank(parseJobs(raw), profile, city || term.city);
      const jobs = city || term.city ? ranked.filter((j) => j.near) : ranked;
      result = {
        category: stage,
        profile,
        keyword: term.keyword,
        jobs: jobs.slice(0, 8),
        text: jobs.length
          ? profile
            ? "I ranked these roles using skill overlap and experience. Check any missing skills before applying."
            : "Here are live openings from Alumnx Jobs."
          : "No matching roles in the returned shortlist. Try a broader keyword or remove the city.",
      };
    } catch {
      result = {
        category: stage,
        profile,
        error: true,
        text: "Alumnx Jobs did not return a usable result. Try again shortly or visit the jobs board directly.",
      };
    }
  } else
    result = retrieve(q, vec, prior) || {
      category: "Unanswered",
      text: unknown,
    };
  let cost = 0;
  let engine;
  const stages = [
    ["MiniLM · intent & sentiment", tokens, 0],
    [stage, toolIn, toolOut],
  ];
  if (stage === "Knowledge retrieval" && result.section) {
    engine = "Guide";
    // Preserve hand-written caveats for conflicting dates and other special cases.
    const canonical = facts[result.id]?.text === result.text;
    const sensitive =
      /@|https?:|\b(?:\d[ .()-]*){9,}|résumé|\bresume\b|api[_ -]?key|password/i.test(
        q,
      );
    if (key && canonical && !sensitive) {
      try {
        const { result: checked, usage } = await generateGuide(
          {
            question: q,
            topic: facts[prior.id]?.category,
            passages: evidence(q, vec, result),
          },
          key,
          request,
        );
        result = checked;
        cost = usage.cost;
        engine = "Gemini 3.1 Flash-Lite";
        if (cost !== null) stages.push([engine, usage.input, usage.output]);
      } catch {
        engine = "Guide fallback";
        cost = null;
      }
    }
  }
  stages.push(["Answer text", 0, pieces(result.text).length]);
  return { ...result, stages, ms: Date.now() - start, sentiment, cost, engine };
}
