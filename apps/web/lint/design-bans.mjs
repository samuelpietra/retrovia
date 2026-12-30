/** What DESIGN.md rules out, wherever a class or a style can be written. */
export const designBans = {
  'no-raw-color': {
    pattern: /#(?:[\da-f]{3,4}){1,2}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab)\(/i,
    message: 'Use a color token of apps/web/app/globals.css.',
  },
  'no-transition-all': {
    pattern: /\btransition-all\b|\btransition(?:-property)?:\s*all\b/,
    message: 'Name what moves, such as transition-colors.',
  },
  'no-fixed-screen-height': {
    pattern: /\bh-screen\b|\b100vh\b/,
    message:
      'The bars of a phone cover part of this height. Use dvh, such as min-h-dvh.',
  },
  'no-gradient': {
    pattern:
      /\bbg-(?:gradient|linear|radial|conic)\b|\bbg-clip-text\b|\bgradient\(/,
    message: 'DESIGN.md has no gradients, on a surface or on a text.',
  },
};

/** What only exists in a class of Tailwind. */
export const classBans = {
  'no-value-outside-scale': {
    // Only what ends in a bracket: "data-[state=checked]:" is a condition.
    pattern:
      /(?:^|[\s:])!?-?(?:[a-z][\w-]*-\[[^\]\s]+\]|\[[a-z-]+:[^\]\s]+\])(?:\/[\w.]+)?!?(?=\s|$)/,
    message: 'Use a value of the scale, or add a token to globals.css.',
  },
  'no-z-index-outside-scale': {
    pattern: /\bz-(?!(?:0|[1-5]0|auto)(?![\w-]))\d+/,
    message: 'Use z-0, z-10, z-20, z-30, z-40, z-50 or z-auto.',
  },
};
