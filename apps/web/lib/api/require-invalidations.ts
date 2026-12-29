import type { MutationInvalidatesConfig, MutationInvalidatesFn } from 'orval';

export function requireInvalidations(
  rules: MutationInvalidatesConfig,
): MutationInvalidatesFn {
  return ({ mutations }) => {
    const declared = new Set(rules.flatMap(({ onMutations }) => onMutations));
    const missing = mutations
      .map(({ operationName }) => operationName)
      .filter((name) => !declared.has(name));

    if (missing.length > 0) {
      throw new Error(
        `Say in lib/api/invalidations.ts what these actions make outdated, even if it is nothing: ${missing.join(', ')}`,
      );
    }
    return rules;
  };
}
