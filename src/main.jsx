import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  MessageCircle,
  ChartNoAxesCombined,
  Plus,
  Search,
  ArrowUpRight,
  ArrowUp,
  ArrowLeft,
  Menu,
  Paperclip,
  Trash2,
  CheckCheck,
  Leaf,
  Smile,
  Meh,
  Frown,
  FileText,
  GraduationCap,
  BriefcaseBusiness,
  BookOpen,
  ShieldCheck,
  Clock3,
  Coins,
  Activity,
  X,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  Download,
  Sparkles,
  MapPin,
  Check,
  PanelLeft,
  ExternalLink,
  BarChart3,
  LockKeyhole,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import "./style.css";
import { readResume } from "./files";
import { profile, sample } from "./jobs";
import { source } from "./knowledge";

const options = [
  [
    GraduationCap,
    "Explore programs",
    "Compare the Accelerator plans",
    "What is the difference between the two Accelerator plans?",
  ],
  [
    BriefcaseBusiness,
    "Find matching jobs",
    "Use a résumé or try a sample",
    null,
  ],
  [
    CalendarDays,
    "Check the schedule",
    "See cohort dates and timings",
    "When does the next Accelerator cohort start?",
  ],
  [
    BookOpen,
    "Plan my AI career",
    "Get a roadmap for beginners",
    "What is the career roadmap for a software engineer moving into AI?",
  ],
];
const labels = ["Happy", "Neutral", "Not happy"];
const times = (ms) =>
  new Date(ms).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
const short = (ms) =>
  new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const sum = (xs, f) => xs.reduce((n, x) => n + f(x), 0);
const stats = (turns) => turns.flatMap((t) => t.stages);
const count = (t, i) => sum(stats(t), (s) => s[i]);
const tokens = (t) => count(t, 1) + count(t, 2);
const costLabel = (turns) => {
  if (turns.some((t) => t.cost === null)) return "Cost unknown";
  const total = sum(turns, (t) => t.cost || 0);
  return total ? "~$" + total.toFixed(7).replace(/0+$/, "") : "$0.00";
};
const storeKey = "sprig.v1";
function restore() {
  try {
    return JSON.parse(localStorage.getItem(storeKey)) || [];
  } catch {
    return [];
  }
}
function Mark() {
  return (
    <div className="agentMark">
      <img src="/mark.svg" alt="" />
      <i />
    </div>
  );
}
function Usage({ turns }) {
  const stages = stats(turns);
  return (
    <>
      <div className="usageTotal">
        <span>{tokens(turns).toLocaleString()} tokens</span>
        <strong>{costLabel(turns)}</strong>
      </div>
      <table>
        <thead>
          <tr>
            <th>Stage</th>
            <th>Input</th>
            <th>Output</th>
          </tr>
        </thead>
        <tbody>
          {[...new Set(stages.map((s) => s[0]))].map((label) => {
            let group = stages.filter((s) => s[0] === label);
            return (
              <tr key={label}>
                <td>{label}</td>
                <td>{sum(group, (s) => s[1])}</td>
                <td>{sum(group, (s) => s[2])}</td>
              </tr>
            );
          })}
          <tr>
            <th>Total</th>
            <th>{count(turns, 1)}</th>
            <th>{count(turns, 2)}</th>
          </tr>
        </tbody>
      </table>
      <p className="note">
        Only the Gemini row contributes to estimated model cost. Its output
        includes thinking tokens. Other rows count local WordPiece tokens for
        comparison. Hosting and portal charges are excluded. Missing provider
        usage makes the cost unknown.
      </p>
    </>
  );
}
function Dashboard({ chats, open, back }) {
  const [filter, setFilter] = useState("");
  const turns = chats
    .filter((c) => !filter || c.id === filter)
    .flatMap((c) => c.turns);
  const categories = [...new Set(turns.map((t) => t.category))]
    .map((c) => [c, turns.filter((t) => t.category === c).length])
    .sort((a, b) => b[1] - a[1]);
  const human = turns.filter((t) => t.rating),
    ai = turns.filter((t) => !t.rating);
  const pct = (x, n) => (n ? Math.round((100 * x) / n) : 0);
  return (
    <div className="dash">
      <div className="dashwrap">
        <div className="dashhead">
          <div>
            <span className="over">THIS BROWSER</span>
            <h1>Conversation analytics</h1>
          </div>
          <select
            aria-label="Filter by conversation"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All conversations</option>
            {chats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title.slice(0, 37)}
              </option>
            ))}
          </select>
        </div>
        {!turns.length && (
          <div className="notice">
            Your dashboard fills in as you chat.{" "}
            <button onClick={back}>Start chatting →</button>
          </div>
        )}
        <div className="metrics">
          {[
            [MessageCircle, "Questions", turns.length],
            [
              Smile,
              "Human satisfaction",
              human.length
                ? pct(
                    human.filter((t) => t.rating === "Happy").length,
                    human.length,
                  ) + "%"
                : "—",
            ],
            [Activity, "Tokens", tokens(turns).toLocaleString()],
            [Coins, "Est. model cost", costLabel(turns)],
          ].map(([Icon, label, value]) => (
            <section key={label}>
              <span>
                <Icon size={17} />
                {label}
              </span>
              <strong>{value}</strong>
            </section>
          ))}
        </div>
        <div className="panels">
          <section>
            <h3>Question categories</h3>
            {categories.length === 0
              ? "No questions yet"
              : categories.map(([c, n]) => (
                  <div className="bar" key={c}>
                    <span>{c}</span>
                    <div>
                      <i style={{ width: pct(n, turns.length) + "%" }} />
                    </div>
                    <b>{n}</b>
                  </div>
                ))}
          </section>
          <section>
            <h3>Feedback & sentiment</h3>
            {[human, ai].map((g, i) => (
              <div key={i} className="sentiment">
                <strong>{i ? "AI evaluated" : "Human provided"}</strong>
                <small>{g.length} responses</small>
                <div className="stack">
                  {labels.map((l, j) => (
                    <i
                      key={l}
                      className={"s" + j}
                      style={{
                        flex: g.filter((t) => (t.rating || t.sentiment) === l)
                          .length,
                      }}
                    />
                  ))}
                </div>
                <div className="legend">
                  {labels.map((l, j) => (
                    <span key={l}>
                      <i className={"s" + j} />
                      {l}{" "}
                      {g.filter((t) => (t.rating || t.sentiment) === l).length}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            <p className="note">
              Satisfaction is the happy share of human ratings. AI estimates
              cover unrated replies only.
            </p>
          </section>
          <section>
            <h3>Token breakdown</h3>
            <Usage turns={turns} />
          </section>
          <section>
            <h3>Conversations</h3>
            {chats
              .filter((c) => !filter || filter === c.id)
              .map((c) => (
                <button
                  className="threadline"
                  key={c.id}
                  onClick={() => open(c.id)}
                >
                  <span>
                    <b>{c.title}</b>
                    <small>
                      {c.turns.length} questions · {tokens(c.turns)} tokens ·{" "}
                      {c.turns.filter((t) => t.rating).length} rated
                    </small>
                  </span>
                  <ChevronRight size={17} />
                </button>
              ))}
          </section>
        </div>
        {turns.length > 0 && (
          <section className="ledger">
            <h3>Response details</h3>
            {turns.map((t) => (
              <details key={t.at}>
                <summary>
                  {t.q}
                  <small>
                    {t.rating ? "Human" : "AI"} · {t.rating || t.sentiment} ·{" "}
                    {t.ms} ms
                  </small>
                </summary>
                <Usage turns={[t]} />
              </details>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
function JobList({ jobs }) {
  const [all, show] = useState(false);
  return (
    <div>
      {jobs.slice(0, all ? 8 : 3).map((j, i) => (
        <div key={j.url} className="job">
          <a href={j.url} target="_blank" rel="noreferrer">
            {j.title}
            <ArrowUpRight size={17} />
          </a>
          {j.company && <b>{j.company}</b>}
          <small>
            {[j.location, j.mode, j.experience].filter(Boolean).join(" · ")}
          </small>
          {!!j.matches.length && (
            <div className="tags">
              {j.matches.map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
          )}
          {!!j.gaps.length && <small>Also listed · {j.gaps.join(", ")}</small>}
          {j.short && (
            <small className="warn">May require more experience</small>
          )}
        </div>
      ))}
      {jobs.length > 3 && (
        <button className="textBtn" onClick={() => show(!all)}>
          {all ? "Show fewer" : "See " + (jobs.length - 3) + " more roles"}{" "}
          <ChevronDown size={14} />
        </button>
      )}
    </div>
  );
}
function Turn({ t, rate, modal }) {
  return (
    <article>
      <div className="question">
        {t.profile && t.category === "Résumé matching" && (
          <FileText size={17} />
        )}
        {t.q}
        <small>
          {times(t.at)} <CheckCheck size={16} />
        </small>
      </div>
      <div className="response">
        <img src="/mark.svg" alt="Sprig" />
        <div className="bubble">
          {(t.citations || [t]).map((part, i) => (
            <div key={i} className="claim">
              <p>{part.text}</p>
              {part.section && (
                <a
                  className="source"
                  href={source}
                  target="_blank"
                  rel="noreferrer"
                >
                  <BookOpen size={14} />
                  Alumnx guide · §{part.section}
                  {part.id != null && " · #" + part.id}
                  <ArrowUpRight size={13} />
                </a>
              )}
            </div>
          ))}
          {t.profile && (
            <details className="profile">
              <summary>
                {t.profile.skills.length} skills · {t.profile.degree} ·{" "}
                {experience(t.profile)}
              </summary>
              {t.profile.skills.join(", ")}
            </details>
          )}
          {!!t.jobs?.length && <JobList jobs={t.jobs} />}
          {t.error && (
            <a href="https://alumnx.com/jobs" target="_blank" rel="noreferrer">
              Open Alumnx Jobs ↗
            </a>
          )}
          <div className="meta">
            <button onClick={() => modal({ kind: "Query usage", turns: [t] })}>
              <Activity size={13} /> {t.engine && t.engine + " · "}
              {tokens([t])} tokens · {costLabel([t])}
            </button>
            <small>{times(t.at)}</small>
          </div>
        </div>
      </div>
      <div className="ratings">
        {[Smile, Meh, Frown].map((Ic, i) => (
          <button
            key={i}
            title={labels[i]}
            aria-label={labels[i]}
            aria-pressed={t.rating === labels[i]}
            onClick={() => rate(t.rating === labels[i] ? null : labels[i])}
          >
            <Ic size={17} />
          </button>
        ))}
        <small>{t.rating || "Rate reply"}</small>
      </div>
    </article>
  );
}
function experience(p) {
  return p.years != null
    ? p.years + " yr" + (p.years === 1 ? "" : "s") + " experience"
    : p.starter
      ? "Early career"
      : "Experience unclear";
}
export function App() {
  const [chats, update] = useState(restore);
  const [id, choose] = useState(chats[0]?.id);
  const [modal, pop] = useState(null),
    [query, set] = useState(""),
    [search, find] = useState("");
  const [pending, wait] = useState(null),
    [dash, view] = useState(false),
    [drawer, toggle] = useState(false);
  const [error, alert] = useState(""),
    [saved, saving] = useState(true);
  const scroll = useRef(),
    input = useRef(),
    picker = useRef();
  const chat = chats.find((c) => c.id === id),
    turns = chat?.turns || [];
  const open = (which) => {
    choose(which);
    view(false);
    toggle(false);
    set("");
    alert("");
    pop(null);
    find("");
  };
  useEffect(() => {
    try {
      localStorage.setItem(storeKey, JSON.stringify(chats));
      saving(true);
    } catch {
      saving(false);
    }
  }, [chats]);
  useEffect(() => {
    if (scroll.current) {
      let box = scroll.current;
      box.scrollTop = box.scrollHeight;
      const last = box.querySelector("article:last-of-type");
      if (last && last.offsetHeight > box.clientHeight)
        box.scrollTop = last.offsetTop - 16;
    }
  }, [id, turns.length, pending, dash]);
  useEffect(() => {
    const onkey = (e) => {
      if (e.key === "Escape") {
        pop(null);
        toggle(false);
      }
    };
    window.addEventListener("keydown", onkey);
    return () => window.removeEventListener("keydown", onkey);
  }, []);
  async function send(raw, p, city) {
    const q = raw.trim();
    if (!q || pending) return;
    const target = id || crypto.randomUUID();
    const at = Date.now();
    const prev = turns.at(-1);
    const prior = prev
      ? {
          id: prev.id ?? turns.findLast((t) => t.id != null)?.id,
          category: prev.category,
          keyword: prev.keyword,
          jobs: prev.jobs,
          profile: prev.profile,
        }
      : undefined;
    wait({ q, target });
    choose(target);
    set("");
    alert("");
    pop(null);
    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q, prior, profile: p, city }),
        signal: AbortSignal.timeout(32000),
      });
      const result = await resp.json();
      if (!resp.ok) throw Error(result.error);
      const next = {
        id: target,
        title: chat?.title || q,
        turns: [...turns, { q, at, ...result }],
      };
      update((c) => [next, ...c.filter((x) => x.id !== target)]);
    } catch (e) {
      alert(e.message || "Connection failed. Please retry.");
      set(q);
    } finally {
      wait(null);
    }
  }
  const upload = async (file) => {
    if (!file) return;
    pop({ kind: "Reading on this device…" });
    try {
      const p = await readResume(file);
      pop({ kind: "Review your profile", p });
    } catch (e) {
      pop({ kind: "Attach résumé", error: e.message.slice(0, 110) });
    }
  };
  const attach = () => pop({ kind: "Attach résumé" });
  const rate = (at, rating) =>
    update((cs) =>
      cs.map((c) =>
        c.id === id
          ? {
              ...c,
              turns: c.turns.map((t) => (t.at === at ? { ...t, rating } : t)),
            }
          : c,
      ),
    );
  const filtered = chats.filter((c) =>
    c.turns.some((t) =>
      (t.q + " " + t.text).toLowerCase().includes(search.toLowerCase()),
    ),
  );
  return (
    <main className={drawer ? "opened" : ""}>
      <div className="veil" onClick={() => toggle(false)} />
      <aside>
        <div className="brand">
          <img src="/mark.svg" alt="" />
          Sprig<span>ALUMNX</span>
          <button className="mobile" onClick={() => toggle(false)}>
            <X />
          </button>
        </div>
        <div className="switch">
          <button
            className={!dash ? "active" : ""}
            onClick={() => {
              view(false);
              toggle(false);
            }}
          >
            <MessageCircle />
            Chats
          </button>
          <button
            className={dash ? "active" : ""}
            onClick={() => {
              view(true);
              toggle(false);
            }}
          >
            <ChartNoAxesCombined />
            Analytics
          </button>
        </div>
        <button className="new" onClick={() => open(undefined)}>
          <Plus size={19} /> New chat
        </button>
        <label className="search">
          <Search size={17} />
          <input
            placeholder="Search chats"
            aria-label="Search chats"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
        </label>
        <div className="over recent">RECENT CHATS</div>
        <div className="history">
          {filtered.map((c) => (
            <div
              className={"thread " + (!dash && c.id === id ? "selected" : "")}
              key={c.id}
            >
              <button onClick={() => open(c.id)}>
                <MessageCircle size={16} />
                <span>
                  <b>{c.title}</b>
                  <small>
                    {short(c.turns.at(-1).at)} · {c.turns.length}{" "}
                    {c.turns.length === 1 ? "question" : "questions"}
                  </small>
                </span>
              </button>
              <button
                aria-label={"Delete " + c.title}
                disabled={!!pending}
                onClick={() => pop({ kind: "Delete this chat?", remove: c.id })}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          {!filtered.length && (
            <div className="empty">
              <MessageCircle size={22} />
              {chats.length
                ? "No chats found"
                : "Your conversations will appear here"}
            </div>
          )}
        </div>
        <div className="foot">
          <a href={source} target="_blank" rel="noreferrer">
            <BookOpen size={17} />
            Knowledge base
            <ArrowUpRight size={15} />
          </a>
          <button onClick={() => pop({ kind: "Privacy & storage" })}>
            <ShieldCheck size={17} />
            {saved ? "Stored on this device" : "Storage unavailable"}
            <ChevronRight size={15} />
          </button>
        </div>
      </aside>
      <div className="body">
        <header>
          <button
            className="mobile"
            aria-label="Menu"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <Mark />
          <div>
            <h2>Sprig</h2>
            <small>Alumnx AI assistant</small>
          </div>
          <button
            className="usage"
            onClick={() => pop({ kind: "Conversation usage", turns })}
          >
            <Activity size={16} />
            <span>{tokens(turns).toLocaleString()} tokens</span>
            <i />
            {costLabel(turns)}
          </button>
          <button
            className="mobile"
            aria-label="New chat"
            onClick={() => open(undefined)}
          >
            <Plus />
          </button>
        </header>
        {dash ? (
          <Dashboard chats={chats} open={open} back={() => view(false)} />
        ) : (
          <div
            className="chat"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!pending) upload(e.dataTransfer.files[0]);
            }}
          >
            <div ref={scroll} className="scroll">
              {(!turns.length && pending?.target !== id) ||
              (!turns.length && !pending) ? (
                <div className="intro">
                  <img className="mascot" src="/sprig.svg" alt="" />
                  <h1>
                    Hey, I’m Sprig<span>.</span>
                  </h1>
                  <p>
                    Ask about Alumnx programs or find jobs that fit your skills.
                  </p>
                  <div className="cards">
                    {options.map(([Icon, title, sub, prompt], i) => (
                      <button
                        key={title}
                        disabled={!!pending}
                        onClick={() => (prompt ? send(prompt) : attach())}
                      >
                        <i className={"color" + i}>
                          <Icon size={22} />
                        </i>
                        <span>
                          <b>{title}</b>
                          <small>{sub}</small>
                        </span>
                        <ArrowUpRight size={17} />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="messages">
                  {turns.map((t) => (
                    <Turn
                      t={t}
                      key={t.at}
                      modal={pop}
                      rate={(v) => rate(t.at, v)}
                    />
                  ))}
                  {pending?.target === id && (
                    <>
                      <div className="question">{pending.q}</div>
                      <div className="typing">
                        <i />
                        <i />
                        <i />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="dock">
              {error && <div className="warn">{error}</div>}
              {turns.length > 0 && !pending && (
                <div className="quick">
                  {(turns.at(-1).jobs?.length
                    ? ["Bengaluru only", "Find Python jobs", "Explore programs"]
                    : ["Compare plans", "Who teaches?", "Find AI engineer jobs"]
                  ).map((x) => (
                    <button key={x} onClick={() => send(x)}>
                      {x}
                    </button>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(query);
                }}
                className="composer"
              >
                <button
                  type="button"
                  title="Attach résumé"
                  aria-label="Attach résumé"
                  onClick={attach}
                  disabled={!!pending}
                >
                  <Paperclip size={21} />
                </button>
                <textarea
                  rows="1"
                  ref={input}
                  maxLength="600"
                  aria-label="Message Sprig"
                  value={query}
                  placeholder="Message Sprig…"
                  onChange={(e) => set(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      send(query);
                    }
                  }}
                />
                <button
                  className="send"
                  aria-label="Send message"
                  disabled={!query.trim() || !!pending}
                >
                  <ArrowUp size={22} />
                </button>
              </form>
              <div className="hint">
                <LockKeyhole size={12} /> Chats stay in this browser. Verify
                details before applying.
              </div>
            </div>
          </div>
        )}
      </div>
      <input
        hidden
        ref={picker}
        type="file"
        accept=".pdf,.docx"
        onChange={(e) => {
          upload(e.target.files[0]);
          e.target.value = "";
        }}
      />
      {modal && (
        <div className="overlay" onClick={() => pop(null)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-label={modal.kind}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dialogHead">
              <h2>{modal.kind}</h2>
              <button aria-label="Close" onClick={() => pop(null)}>
                <X size={20} />
              </button>
            </div>
            {modal.turns && <Usage turns={modal.turns} />}
            {modal.remove && (
              <>
                <p>
                  This removes the conversation and its analytics from this
                  browser.
                </p>
                <button
                  className="new danger"
                  onClick={() => {
                    update((cs) => cs.filter((c) => c.id !== modal.remove));
                    open(id === modal.remove ? undefined : id);
                  }}
                >
                  Delete chat
                </button>
              </>
            )}
            {modal.kind === "Privacy & storage" && (
              <>
                <p>
                  Your messages, ratings, extracted skills and job results are
                  saved in this browser. Delete a chat from the sidebar to
                  remove its data. People using this browser profile may see
                  your conversations.
                </p>
                <p>
                  Questions go to the Sprig server. When Gemini is enabled,
                  Google receives the guide question, prior topic and up to
                  three guide passages. Files stay on your device. Only a
                  reviewed skills summary or a job keyword goes to Alumnx Jobs.
                  Never enter passwords or private contact information.
                </p>
              </>
            )}
            {modal.kind === "Attach résumé" && (
              <>
                {modal.error && <p className="warn">{modal.error}</p>}
                <button className="drop" onClick={() => picker.current.click()}>
                  <FileText size={32} />
                  <b>Choose a résumé</b>
                  <small>PDF or Word (.docx) · up to 5 MB</small>
                </button>
                <p className="note">
                  The file stays on this device. Review the extracted profile
                  before sending it to Alumnx Jobs.
                </p>
                <button
                  className="new"
                  onClick={() =>
                    pop({
                      kind: "Review your profile",
                      p: profile(sample),
                      sample: true,
                    })
                  }
                >
                  <Sparkles size={17} />
                  Try a fictional résumé
                </button>
              </>
            )}
            {modal.p && (
              <>
                <p>
                  {modal.sample ? "Sample profile · " : ""}
                  {modal.p.degree} · {experience(modal.p)}
                </p>
                <div className="tags">
                  {modal.p.skills.map((s) => (
                    <button
                      title={"Remove " + s}
                      key={s}
                      onClick={() =>
                        pop({
                          ...modal,
                          p: {
                            ...modal.p,
                            skills: modal.p.skills.filter((z) => z !== s),
                          },
                        })
                      }
                    >
                      {s} <X size={12} />
                    </button>
                  ))}
                </div>
                <label className="location">
                  Preferred city (optional)
                  <input
                    maxLength={40}
                    placeholder="e.g. Bengaluru"
                    value={modal.city || ""}
                    onChange={(e) => pop({ ...modal, city: e.target.value })}
                  />
                </label>
                <p className="note">
                  Only the degree, experience level and selected skills go to
                  Alumnx Jobs. The city filters the returned shortlist. Click a
                  skill to remove it.
                </p>
                <button
                  className="new"
                  disabled={!modal.p.skills.length}
                  onClick={() =>
                    send(
                      "Find jobs for " +
                        (modal.sample ? "the sample" : "my") +
                        " résumé" +
                        (modal.city ? " in " + modal.city : ""),
                      modal.p,
                      modal.city,
                    )
                  }
                >
                  Find matching jobs
                  <ArrowUpRight size={18} />
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
