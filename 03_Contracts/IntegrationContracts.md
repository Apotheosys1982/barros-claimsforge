# Prototype boundary

GET /api returns the active projection, history and revision. POST /api takes application/json matching APIContracts/Command.schema.json with the current revision and exact loopback origin. Responses replace the browser projection. HTTP 400 means the command was rejected. Reload before retrying. The client cannot supply SQL, adapter URLs, approvals as records, proposed actions, credential fields or arbitrary tool names.

The mock lookup accepts an associated Case and returns a sales line, purchase order, packs, billing, available stock and provenance. Warehouse and Accounting respond on the next simulation tick. The only warehouse write accepts a validated ProposedAction bound to the current approval and rejects duplicate lines or keys. See 05_Packages/Integrations. No email send, credit, return or inventory adjustment command exists. Run npm run contracts after editing index.ts. Zod is authoritative. Cross-record rules live in Domain.
