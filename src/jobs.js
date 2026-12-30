const skills = [
  "Python",
  "Java",
  "JavaScript",
  "TypeScript",
  "SQL",
  "C++",
  "C#",
  "Rust",
  "Golang",
  "Ruby",
  "PHP",
  "React",
  "Angular",
  "Vue",
  "Next.js",
  "Node.js",
  "Express",
  "FastAPI",
  "Django",
  "Flask",
  "Spring Boot",
  "HTML",
  "CSS",
  "Docker",
  "Kubernetes",
  "Git",
  "Linux",
  "AWS",
  "Azure",
  "GCP",
  "REST",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "Kafka",
  "Spark",
  "Pandas",
  "NumPy",
  "Power BI",
  "Tableau",
  "Excel",
  "Statistics",
  "Machine Learning",
  "Deep Learning",
  "Computer Vision",
  "OpenCV",
  "TensorFlow",
  "PyTorch",
  "Scikit-learn",
  "XGBoost",
  "NLP",
  "LLM",
  "RAG",
  "LangChain",
  "LangGraph",
  "Generative AI",
  "AI Agents",
  "Vector Databases",
  "Google ADK",
  "MCP",
  "Data Science",
  "Data Analysis",
  "Figma",
  "UI/UX",
  "Android",
  "Flutter",
  "Kotlin",
  "Salesforce",
  "ETL",
  "DevOps",
  "Data Engineering",
  "Automation",
  "Selenium",
  "Product Management",
  "Data Structures",
  "Algorithms",
  "Blockchain",
];
const norm = (x) =>
  x
    .toLowerCase()
    .replace(/\bllms\b/g, "llm")
    .replace(/\bgen\s?ai\b/g, "generative ai")
    .replace(/\bml\b/g, "machine learning")
    .replace(/\bsklearn\b/g, "scikit-learn")
    .replace(/\b(js|javascript)\b/g, "javascript")
    .replace(/\breact\.javascript/g, "react")
    .replace(/\bnodejs/g, "node.javascript")
    .replace(/\bpostgres\b/g, "postgresql")
    .replace(/\brestful\b/g, "rest")
    .replace(/[-.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
export function profile(text) {
  const t = " " + norm(text).replace(/[^a-z0-9+#/]+/g, " ") + " ";
  const found = skills.filter((x) => t.includes(" " + norm(x) + " "));
  const yrs = text.match(
    /(\d{1,2}(?:\.\d+)?)\+?\s*(?:years?|yrs?)\b(?:\s+of)?(?:\s+(?:professional|relevant|industry|work|hands.on|software|development))*\s+(?:experience|working|in\b)/i,
  );
  const degree = text.match(
    /\b(?:B\.?\s?Tech|B\.?E\.?(?=\s+(?:in|[A-Z]))|M\.?\s?Tech|MCA|BCA|MBA|Ph\.?D|B\.?Sc|M\.?Sc|Bachelor(?:'s)?(?:\s+of\s+\w+)?|Master(?:'s)?(?:\s+of\s+\w+)?)\b/g,
  )?.[0];
  const starter =
    /\b(student|undergraduate|fresher|intern(ship)?s?|entry.level)\b/i.test(
      text,
    );
  return {
    skills: found,
    degree: degree || "Degree unclear",
    years: yrs ? Number(yrs[1]) : null,
    starter,
  };
}
export function parseJobs(text) {
  const parts = text.split(/^\s*\d+[.)]\s+\*\*/m).slice(1);
  const rows = parts.flatMap((p) => {
    const [heading, ...lines] = p.split("\n");
    const [title, company = ""] = heading.split(/\*\*\s*(?:at\s+)?/);
    const meta = lines.join(" ");
    const field = (name) =>
      meta
        .match(
          new RegExp(name + ":\\s*(.+?)(?=\\s*\\|\\s*\\w+:|\\s+Apply:|$)", "i"),
        )?.[1]
        .trim() || "";
    const url = field("Apply");
    if (!/^https:\/\/(?:www\.)?alumnx\.com\/jobs\/[\w-]+\/?$/.test(url))
      return [];
    return [
      {
        title: title.slice(0, 135),
        company: company.slice(0, 80),
        url,
        location: field("Location").slice(0, 100),
        experience: field("Experience"),
        mode: field("Mode"),
        skills: field("Skills").split(/,\s*/).filter(Boolean).slice(0, 15),
      },
    ];
  });
  if (
    !rows.length &&
    !/(no (?:matching |relevant )?(jobs|results|matches)|couldn.t find|not find|no .*found)/i.test(
      text,
    )
  )
    throw Error("Unrecognized response");
  return [...new Map(rows.map((j) => [j.url, j])).values()];
}
export function rank(rows, p, city = "") {
  const have = new Set((p?.skills || []).map(norm));
  const loc = city.toLowerCase().replace("bangalore", "bengaluru");
  return rows
    .map((r, i) => {
      const matches = r.skills.filter((x) => have.has(norm(x)));
      const gaps = r.skills.filter((x) => !have.has(norm(x)));
      const min =
        r.experience.match(/\d+/)?.[0] ??
        (/fresher/i.test(r.experience) ? 0 : null);
      const years = p?.years ?? (p?.starter ? 0 : null);
      const short = years != null && min != null && years < Number(min);
      const near =
        !!loc &&
        (r.location + " " + r.mode)
          .toLowerCase()
          .replace("bangalore", "bengaluru")
          .includes(loc);
      const score =
        (matches.length / Math.max(1, r.skills.length)) * 55 +
        (short ? -42 : years != null && min != null ? 18 : 0) +
        (near ? 30 : 0) +
        12 / (1 + i);
      return { ...r, matches, gaps, short, near, score };
    })
    .sort((a, b) => b.score - a.score);
}
export const sample =
  "B.Tech in Computer Science. 1 year of experience in software development. Built an AI search tool with Python, FastAPI, SQL, RAG, LangChain, LangGraph and vector databases. Deployed REST services with Docker. Machine learning intern.";
export function queryPlan(q, prior) {
  const city = q.match(
    /\b(bengaluru|bangalore|hyderabad|mumbai|chennai|pune|delhi|gurugram|noida|remote|kolkata|india)\b/i,
  )?.[0];
  const key = q
    .replace(
      /\b(can|you|show|me|please|find|look|for|search|jobs?|openings?|opportunities|roles?|positions?|vacancies|in|near|based|only|i|want|as|a|an|the|some|any|matching|my|resume|résumé|list|what|about|are|there|hiring|available|now|alumnx|on|portal|board|with|filter|from)\b/gi,
      " ",
    )
    .replace(city || "\0", "")
    .replace(/[^\p{L}\p{N}+#. ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return { city: city || "", keyword: (key || prior || "AI").slice(0, 65) };
}
