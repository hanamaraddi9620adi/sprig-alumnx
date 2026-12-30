import { unzipSync, strFromU8 } from "fflate";
import { profile } from "./jobs";
export async function readResume(file) {
  if (file.size > 5 * 1024 * 1024) throw Error("Choose a file under 5 MB.");
  const data = new Uint8Array(await file.arrayBuffer());
  let text = "";
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = (
      await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
    ).default;
    const task = pdf.getDocument({
      data,
      isEvalSupported: false,
      stopAtErrors: true,
    });
    try {
      const doc = await task.promise;
      for (let page = 1; page <= Math.min(10, doc.numPages); page++) {
        const c = await (await doc.getPage(page)).getTextContent();
        text += " " + c.items.map((x) => x.str).join(" ");
      }
    } finally {
      await task.destroy();
    }
  } else if (/\.docx$/i.test(file.name)) {
    const xml = unzipSync(data, {
      filter: (e) =>
        e.name === "word/document.xml" && e.originalSize <= 5000000,
    })["word/document.xml"];
    if (!xml) throw Error("Could not read this Word file. Try a DOCX or PDF.");
    const doc = new DOMParser().parseFromString(
      strFromU8(xml),
      "application/xml",
    );
    text = Array.from(
      doc.getElementsByTagNameNS("*", "t"),
      (n) => n.textContent,
    ).join(" ");
  } else throw Error("Choose a PDF or a Word .docx file.");
  if (text.trim().length < 30)
    throw Error("No readable text. Try a text PDF or DOCX instead of a scan.");
  const p = profile(text.slice(0, 65000));
  if (!p.skills.length)
    throw Error(
      "No matching skills found in the text. Try a more detailed résumé.",
    );
  return p;
}
