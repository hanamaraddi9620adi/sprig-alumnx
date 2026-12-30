import fs from "node:fs";
import { createHash } from "node:crypto";
import { facts } from "./src/knowledge.js";
fs.mkdirSync("model", { recursive: true });
for (const [name, url, hash] of [
  [
    "encoder.onnx",
    "onnx/model_quantized.onnx",
    "afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1",
  ],
  [
    "vocab.txt",
    "vocab.txt",
    "07eced375cec144d27c900241f3e339478dec958f92fddbc551f295c992038a3",
  ],
]) {
  const file = "model/" + name;
  if (!fs.existsSync(file)) {
    const r = await fetch(
      "https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/main/" + url,
    );
    if (!r.ok) throw Error("Model download failed: " + r.status);
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  }
  if (createHash("sha256").update(fs.readFileSync(file)).digest("hex") !== hash)
    throw Error("Unexpected model file " + name);
}
const { embed } = await import("./src/encoder.js");
const anchors = {
  Happy: [
    "Thanks, that was very helpful!",
    "Great, this works perfectly.",
    "I love it, exactly what I needed",
    "Awesome answer, I understand now.",
    "Yes, that solved the issue.",
  ],
  Neutral: [
    "How do I join this course?",
    "Tell me more about the schedule",
    "Please find engineering jobs",
    "What is the price?",
    "Can you explain this program?",
    "Okay, what else?",
  ],
  "Not happy": [
    "This is frustrating, I am disappointed.",
    "No, this is wrong and unhelpful",
    "That did not answer my question.",
    "It still does not work.",
    "I am confused, this makes no sense",
    "You keep repeating yourself.",
  ],
};
const vectors = async (rows) =>
  Promise.all(
    rows.map(async (row) => (await embed(row)).vec.map((x) => +x.toFixed(6))),
  );
const topics = await vectors(
  facts.map((f) => f.category + " " + f.terms + ". " + f.text),
);
for (let key in anchors) anchors[key] = await vectors(anchors[key]);
fs.writeFileSync("model/index.json", JSON.stringify({ topics, anchors }));
console.log("Indexed", topics.length, "answers");
