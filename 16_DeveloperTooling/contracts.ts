import { orderFields, receipt, intakeCommand } from "../03_Contracts/intake";
import { z } from "zod";
import { mkdirSync, writeFileSync } from "node:fs";
import { tables, action, command } from "../03_Contracts";
for (const [name, schema] of Object.entries({
  ...Object.fromEntries(
    Object.entries(tables.shape).map(([k, v]) => [k, v.element]),
  ),
  ProposedAction: action,
  Command: command,
  PurchaseOrderFields: orderFields,
  OrderSubmissionReceipt: receipt,
  IntakeCommand: intakeCommand,
})) {
  const folder =
    "03_Contracts/" +
    (name === "ProposedAction"
      ? "AgentContracts"
      : name.endsWith("Command")
        ? "APIContracts"
        : "DomainSchemas");
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    folder + "/" + name + ".schema.json",
    JSON.stringify(z.toJSONSchema(schema), null, 2) + "\n",
  );
}
