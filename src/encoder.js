import fs from "node:fs";
import path from "node:path";
import ort from "onnxruntime-node";
const file = (name) => path.join(process.cwd(), "model", name);
const vocab = new Map(
  fs
    .readFileSync(file("vocab.txt"), "utf8")
    .trimEnd()
    .split(/\r?\n/)
    .map((w, i) => [w, i]),
);
export function pieces(text) {
  const result = [];
  for (let w of text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .match(/[\p{L}\p{N}]+|[^\s]/gu) || []) {
    let token = [];
    while (w) {
      let n = Math.min(w.length, 40);
      while (n && !vocab.has((token.length ? "##" : "") + w.slice(0, n))) n--;
      if (!n) {
        token = [100];
        break;
      }
      token.push(vocab.get((token.length ? "##" : "") + w.slice(0, n)));
      w = w.slice(n);
    }
    result.push(...token);
  }
  return result;
}
let model;
export function dot(x, y) {
  return x.reduce((sum, val, i) => sum + val * y[i], 0);
}
export async function embed(text) {
  const input = [101, ...pieces(text).slice(0, 254), 102];
  const tensor = (values) =>
    new ort.Tensor("int64", BigInt64Array.from(values, BigInt), [
      1,
      input.length,
    ]);
  model ??= ort.InferenceSession.create(file("encoder.onnx"), {
    intraOpNumThreads: 1,
    interOpNumThreads: 1,
  });
  const result = await (
    await model
  ).run({
    input_ids: tensor(input),
    attention_mask: tensor(input.map(() => 1)),
    token_type_ids: tensor(input.map(() => 0)),
  });
  const data = result.last_hidden_state.data;
  const values = Array(384).fill(0);
  for (let i = 0; i < data.length; i++) values[i % 384] += data[i];
  const norm = Math.hypot(...values) || 1;
  return { vec: values.map((x) => x / norm), tokens: input.length };
}
