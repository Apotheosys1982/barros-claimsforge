import "./verify-surface.mjs";
import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";
import { installReader } from "../../05_Packages/DocumentReader/assets.js";
const out = "dist";
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out + "/assets", { recursive: true });
// Always resolve sandbox dependencies against this independent lockfile.
const alias = Object.fromEntries(
  [
    "react",
    "react-dom",
    "lucide-react",
    "papaparse",
    "pdfjs-dist",
    "tesseract.js",
  ].map((name) => [name, path.resolve("node_modules", name)]),
);
alias["@barros/document-reader"] = path.resolve(
  "../../05_Packages/DocumentReader/read-document.js",
);
const built = await build({
  entryPoints: ["main.jsx"],
  bundle: true,
  format: "esm",
  splitting: true,
  alias,
  metafile: true,
  minify: true,
  legalComments: "eof",
  target: "es2022",
  outdir: out,
  chunkNames: "assets/[name]-[hash]",
  assetNames: "assets/[name]-[hash]",
  loader: { ".webp": "file", ".woff2": "file" },
});
for (const name of Object.keys(built.metafile.inputs)) {
  if (
    !/^(node_modules\/|\.\.\/\.\.\/05_Packages\/(OrderReview|DocumentReader|Surface)\/|(main|workspace)\.jsx$|port\.webp$|surface\.css$)/.test(
      name,
    ) ||
    name.includes("cooperative-runtime")
  )
    throw Error("Unexpected sandbox dependency " + name);
}
const pkg = JSON.parse(fs.readFileSync("package.json"));
const notices = Object.keys(pkg.dependencies)
  .filter((n) => !n.includes("tesseract.js-data"))
  .concat("scheduler")
  .map((n) => {
    const base = "node_modules/" + n;
    return (
      n +
      "\n" +
      fs.readFileSync(
        base +
          "/" +
          fs.readdirSync(base).find((f) => /^LICENSE(\.\w+)?$/i.test(f)),
        "utf8",
      )
    );
  });
fs.writeFileSync(out + "/notices.txt", notices.join("\n\n"));
installReader(out);
fs.copyFileSync(
  "../../05_Packages/OrderReview/example.pdf",
  out + "/assets/example.pdf",
);
fs.copyFileSync("_headers", out + "/_headers");
const html = fs
  .readFileSync("../Web/index.html", "utf8")
  .replace("#090e0d", "#0b513b")
  .replace("/main.tsx", "/main.js")
  .replace("</head>", '<link rel="stylesheet" href="/main.css"></head>')
  .replace("ClaimsForge · BARROS", "ClaimsForge · Purchase order sandbox")
  .replace(
    "Practice claims reconciliation and purchase order review in a local, synthetic training environment.",
    "Read purchase orders, compare entries with synthetic records and try a local approval. No live submission.",
  );
fs.writeFileSync(out + "/index.html", html);
console.log(
  "Built isolated sandbox",
  Object.keys(built.metafile.inputs).length,
  "inputs",
);
import presentPublicIdentity from "../../presentation/install.mjs";
presentPublicIdentity("dist");
