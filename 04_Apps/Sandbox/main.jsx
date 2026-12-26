import React from "react";
import { createRoot } from "react-dom/client";
import { Layers, ArrowUpRight, ShieldCheck, BookOpen } from "lucide-react";
import Documents from "../../05_Packages/OrderReview/Documents.jsx";
import { ledger, intake } from "../../05_Packages/OrderReview/intake.js";
import catalog from "../../05_Packages/OrderReview/registries.json";
import "./surface.css";

// One transient ledger per document lifetime. No HTTP adapter or private credentials.
const application = { id: "training", ops: ["import", "inspect", "approve"] };
const actor = {
  user: "Sandbox reviewer",
  records: "all",
  scopes: ["orders.read", "orders.inspect", "orders.approve"],
};
const store = ledger(true);
async function local(_, { app, op, body }) {
  if (app !== application.id) throw Error("Unknown workspace");
  return intake(store, op, body, actor, true);
}
const source = "https://github.com/Apotheosys1982/barros-claimsforge";
function Sandbox() {
  return (
    <>
      <header>
        <div className="wrap">
          <div className="brand">
            <Layers />
            ClaimsForge
          </div>
          <a href={source} rel="noreferrer" target="_blank">
            GitHub <ArrowUpRight />
          </a>
        </div>
      </header>
      <main className="wrap">
        <div className="intro">
          <h1>Purchase order review</h1>
          <span>
            <ShieldCheck /> Local processing
          </span>
        </div>
        <Documents sandbox app={application} api={local} />
        <details className="catalog">
          <summary>
            <BookOpen /> Training registry &amp; practice guide
          </summary>
          <p>
            Choose <b>Check order</b> to find the quantity error in MAIL-02. Use
            the verified values, then approve the simulated order. For OCR,
            download <b>Sample scan</b> and drop the PDF into the reader.
          </p>
          <p>
            For your own fictional order, use one product, a unique order number
            and a price from the table. Unknown customer or price combinations
            stay on hold.
          </p>
          <table>
            <thead>
              <tr>
                <th>Customer</th>
                <th>Product</th>
                <th>Unit price</th>
              </tr>
            </thead>
            <tbody>
              {catalog.prices.map(([account, sku, cents]) => (
                <tr key={account + sku}>
                  <td>{catalog.customers.find((x) => x[0] === account)[1]}</td>
                  <td>{sku}</td>
                  <td>${(cents / 100).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </main>
      <footer className="wrap">
        <span>BARROS · ClaimsForge 0.5.1</span>
        <a href="/notices.txt" target="_blank" rel="noreferrer">
          Third-party notices
        </a>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")).render(<Sandbox />);
