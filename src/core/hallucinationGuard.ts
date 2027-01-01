export interface GroundingCheckInput {
  goal: string;
  plannedArgs: Record<string, unknown>;
  allowlistedIds?: string[];
}

export interface GroundingCheckResult {
  grounded: boolean;
  ungroundedTokens: string[];
  checkedTokens: string[];
}

function extractGroundedNumbersAndIds(text: string): Set<string> {
  const tokens = new Set<string>();
  const upper = text.toUpperCase();
  for (const match of upper.matchAll(/\b(?:ORD|SKU|MDU|INV|TXN)-[A-Z0-9-]+\b/g)) {
    tokens.add(match[0]);
  }
  for (const match of upper.matchAll(/\b\d+(?:\.\d+)?\b/g)) {
    tokens.add(match[0]);
  }
  return tokens;
}

/**
 * Verifies that critical numeric quantities and order/SKU identifiers inside planned tool arguments
 * exist in the original user goal or approved context (mitigating hallucinated refund amounts or IDs).
 */
export function verifyPlanGrounding(input: GroundingCheckInput): GroundingCheckResult {
  const groundedSet = extractGroundedNumbersAndIds(input.goal);
  for (const id of input.allowlistedIds ?? []) {
    groundedSet.add(id.trim().toUpperCase());
  }

  const serializedArgs = JSON.stringify(input.plannedArgs);
  const candidateTokens = Array.from(extractGroundedNumbersAndIds(serializedArgs));
  const ungroundedTokens = candidateTokens.filter((tok) => !groundedSet.has(tok));

  return {
    grounded: ungroundedTokens.length === 0,
    ungroundedTokens,
    checkedTokens: candidateTokens,
  };
}
