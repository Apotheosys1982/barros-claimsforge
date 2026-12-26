import React from "react";
import { createRoot } from "react-dom/client";
import Workspace from "./workspace.jsx";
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
  const [view, change] = React.useState("Overview");
  const [approval, ask] = React.useState(null);
  function navigate(next) {
    change(next);
    window.scrollTo(0, 0);
    requestAnimationFrame(() =>
      document.querySelector("main h1")?.focus({ preventScroll: true }),
    );
  }
  return (
    <Documents
      sandbox
      app={application}
      api={local}
      onImported={() => navigate("Order review")}
      requestApproval={(order, execute) => ask({ order, execute })}
      layout={(props) => (
        <Workspace
          {...props}
          view={view}
          navigate={navigate}
          catalog={catalog}
          source={source}
          approval={approval}
          closeApproval={() => ask(null)}
        />
      )}
    />
  );
}
createRoot(document.getElementById("root")).render(<Sandbox />);
