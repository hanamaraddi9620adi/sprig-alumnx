import { Resvg } from "@resvg/resvg-js";
import { writeFileSync } from "node:fs";
const green = "#075946",
  ink = "#123c32",
  muted = "#456359",
  mint = "#ddf5e4",
  blue = "#e3edff",
  amber = "#fff0d2";
let s =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1240" viewBox="0 0 1600 1240"><rect width="1600" height="1240" fill="#f5f8f3"/>';
function rect(x, y, w, h, c, r = 24, b = "none") {
  s +=
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" fill="' +
    c +
    '" rx="' +
    r +
    '" stroke="' +
    b +
    '" stroke-width="2"/>';
}
function text(x, y, str, n = 24, c = ink, weight = 400, anchor = "start") {
  s +=
    '<text x="' +
    x +
    '" y="' +
    y +
    '" font-family="Segoe UI" font-size="' +
    n +
    '" font-weight="' +
    weight +
    '" fill="' +
    c +
    '" text-anchor="' +
    anchor +
    '">' +
    str.replaceAll("&", "&amp;") +
    "</text>";
}
function arrow(path, x, y, dir = 0) {
  s +=
    '<path d="' +
    path +
    '" stroke="#518372" fill="none" stroke-width="3"/><path d="M-8 -13L0 0L8 -13Z" transform="translate(' +
    x +
    " " +
    y +
    ") rotate(" +
    dir +
    ')" fill="#518372"/>';
}
function box(x, y, w, title, detail, shade = "#fff") {
  rect(x, y, w, 114, shade, 17, "#c5dbcf");
  text(x + 22, y + 43, title, 26, ink, 700);
  detail.forEach((l, i) => text(x + 22, y + 73 + 26 * i, l, 20, muted));
}
rect(0, 0, 1600, 154, green, 0);
text(
  60,
  49,
  "SPRIG     /     ALUMNX AI LABS                                           FDE TALENT HUNT     •     SYSTEM ARCHITECTURE",
  19,
  "#d3efbe",
  700,
);
text(
  56,
  111,
  "How a message becomes a verified answer or job shortlist",
  46,
  "#fff",
  700,
);
text(60, 205, "01    CHAT & ANSWERS", 19, green, 700);
text(
  573,
  205,
  "02    VERCEL FUNCTION     /     POST  /api/chat",
  19,
  green,
  700,
);
text(1100, 205, "03    SOURCES & TOOLS", 19, green, 700);
box(
  55,
  234,
  450,
  "Chat or résumé",
  ["Send a question, select a chat or attach", "a PDF or Word document."],
  mint,
);
box(55, 410, 450, "Extract & review locally", [
  "PDF.js or DOCX XML → skills, education",
  "and experience. The file stays here.",
]);
box(
  569,
  234,
  465,
  "Validate & route",
  [
    "Check request size, origin and rate.",
    "Resolve follow-ups using prior context.",
  ],
  mint,
);
box(569, 410, 465, "Knowledge search", [
  "Select up to 3 passages by topic,",
  "MiniLM similarity and keyword overlap.",
]);
box(
  1095,
  410,
  450,
  "Alumnx knowledge base",
  ["42 passages, each tagged by section.", "Scan 384-D vectors in memory."],
  blue,
);
box(569, 590, 465, "Job search", [
  "Send a keyword or a reviewed profile.",
  "Only two search tools are allowed.",
]);
box(
  1095,
  590,
  450,
  "Alumnx Jobs MCP",
  ["search_jobs_by_keyword", "search_jobs_by_resume"],
  blue,
);
box(1095, 770, 450, "Validate & rank", [
  "Check portal URLs. Rank by skills,",
  "experience, city and original order.",
]);
box(
  55,
  770,
  450,
  "Reply in the thread",
  [
    "Show a cited answer, a clear limit or",
    "job links, matches and skill gaps.",
  ],
  mint,
);
box(
  569,
  770,
  465,
  "Check evidence or job results",
  [
    "Check IDs and exact text or abstain.",
    "Show a retry if a jobs tool fails.",
  ],
  amber,
);
box(55, 958, 450, "Local chat history", [
  "Keep messages, feedback and context",
  "in this browser. Delete by conversation.",
]);
box(569, 958, 465, "Measure each turn", [
  "Track latency, local text volumes and",
  "Gemini usage at standard token rates.",
]);
box(
  1095,
  958,
  450,
  "Conversation analytics",
  [
    "Use human ratings first. Estimate missing",
    "sentiment with MiniLM and context.",
  ],
  mint,
);
arrow("M280 348V410", 280, 410);
arrow("M505 288H569", 569, 288, -90);
arrow("M505 463H537V322H569", 569, 322, -90);
arrow("M801 348V410", 801, 410);
arrow("M960 348V371H1064V566H959V590", 959, 590);
arrow("M1095 465H1034", 1034, 465, 90);
arrow("M1034 648H1095", 1095, 648, -90);
arrow("M1320 704V770", 1320, 770);
arrow("M1095 827H1034", 1034, 827, 90);
box(
  55,
  590,
  450,
  "Gemini 3.1 Flash-Lite",
  [
    "Compose a cited reply from guide text.",
    "No key? Serve the local passage.",
  ],
  mint,
);
arrow("M609 524V550H280V590", 280, 590);
arrow("M280 704V732H610V770", 610, 770);
arrow("M569 827H505", 505, 827, 90);
arrow("M280 884V958", 280, 958);
arrow("M801 884V958", 801, 958);
arrow("M505 1015H569", 569, 1015, -90);
arrow("M1034 1015H1095", 1095, 1015, -90);
text(1110, 319, "The private MCP URL stays in", 23, muted, 600);
text(1110, 349, "the server environment.", 23, muted, 600);
text(1110, 255, "Gemini never receives job results", 21, muted, 600);
text(1110, 280, "or the reviewed profile.", 21, muted, 600);
text(815, 387, "Question", 18, muted, 600);
text(962, 555, "Jobs", 18, muted, 600);
rect(55, 1127, 1490, 70, green, 15);
text(82, 1172, "Hanamaraddi Kanakannavar", 23, "white", 700);
text(
  1510,
  1172,
  "sprig-alumnx.vercel.app     /     React   ·   Vite   ·   Node.js   ·   MiniLM   ·   Gemini   ·   MCP",
  22,
  "#e0f4d5",
  500,
  "end",
);
s += "</svg>";
writeFileSync("docs/architecture.svg", s);
for (const [file, width] of [["docs/architecture.png", 2400]])
  writeFileSync(
    file,
    new Resvg(s, { fitTo: { mode: "width", value: width } }).render().asPng(),
  );
