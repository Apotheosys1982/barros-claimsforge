import {installReader} from "../05_Packages/DocumentReader/assets.js"
import fs from "node:fs"
const dir="04_Apps/Web/dist"
fs.writeFileSync(dir+"/notices.txt",["pdfjs-dist","papaparse","tesseract.js","tesseract.js-core"].map(n=>fs.readFileSync("node_modules/"+n+"/LICENSE"+(n==="tesseract.js"?".md":""),"utf8")).join("\n"))
fs.copyFileSync("05_Packages/OrderReview/example.pdf",dir+"/assets/example.pdf")
installReader(dir)