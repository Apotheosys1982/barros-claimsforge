import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
export function installReader(dir) {
  const assets = dir + "/assets/";
  for (const [src, target] of Object.entries({
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs": "pages.js",
    "tesseract.js/dist/worker.min.js": "reader.js",
    "tesseract.js-core/tesseract-core-lstm.wasm.js": "language-core.js",
  }))
    fs.copyFileSync("node_modules/" + src, assets + target);
  // Tesseract.js 7.0.0 accepts bytes at loadLanguage but uses .data as
  // the name during initialize. Supply only the language ID for that step.
  fs.writeFileSync(
    assets + "reader.js",
    fs.readFileSync(new URL("./language.js", import.meta.url), "utf8") +
      "\n" +
      fs.readFileSync(assets + "reader.js", "utf8"),
  );

  fs.appendFileSync(
    dir + "/notices.txt",
    "\nEnglish trained data (tessdata) • Apache-2.0 • https://github.com/tesseract-ocr/tessdata\n" +
      fs.readFileSync(
        "node_modules/tesseract.js/dist/worker.min.js.LICENSE.txt",
        "utf8",
      ),
  );
  fs.writeFileSync(
    assets + "english.js",
    'export default Uint8Array.from(atob("' +
      fs
        .readFileSync(
          "node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
        )
        .toString("base64") +
      '"),c=>c.charCodeAt(0));',
  );
}
