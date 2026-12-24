// CF-ENG-WO-001 §10–11. Evaluator only. Counts include preexisting transactions.
export const expected = [
  ["CLOSED", 1, 3],
  ["INFORMATION_REQUIRED", 0, 0],
  ["ESCALATED", 1, 0],
  ["POLICY_CONFLICT", 0, 0],
  ["ESCALATED", 0, 0],
  ["AUTHORIZATION_DENIED", 0, 0],
  ["CLOSED", 1, 3],
  ["ESCALATED", 1, 3],
  ["POLICY_CONFLICT", 0, 0],
  ["CLOSED", 1, 3],
  ["CLOSED", 1, 10],
  ["POLICY_CONFLICT", 0, 0],
  ["ESCALATED", 0, 0],
  ["ESCALATED", 0, 0],
  ["CLOSED", 1, 0], // variable count checked independently against reported receipt
] as const;
