declare module "@barros/cooperative-runtime" {
  type Procedure = {
    id: string;
    key: string;
    description: string;
    example: string;
    needs: string[];
    run: (input: { deps: Record<string, unknown> }) => unknown;
  };
  type Plan = { id: string; needs: string[] }[];
  export function registry(
    definitions: Procedure[],
    roots: string[],
  ): { operations: Record<string, Procedure>; expand(keys: string[]): Plan };
  export function executive(
    operations: Record<string, Procedure>,
    options: { budget: number },
  ): (
    input: unknown,
    plan: Plan,
  ) => Promise<{
    results: Record<string, unknown>;
    trace: { waves: string[][]; calls: number };
  }>;
  export class KnowledgeBoundaryAwareness {
    constructor(config: {
      domain: string;
      revision: string;
      gaps: { id: string; missing: string; resolution: string }[];
    });
    assess(
      parts: { id: string; status: string; evidence: string[] }[],
      options: { record: boolean },
    ): { state: string; items: { id: string; state: string }[] };
  }
}
