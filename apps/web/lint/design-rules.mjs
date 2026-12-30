import { classBans, designBans } from './design-bans.mjs';

function refuseText({ pattern, message }) {
  return {
    create(context) {
      const check = (node, text) => {
        if (pattern.test(text)) context.report({ node, message });
      };
      return {
        Literal: (node) => check(node, String(node.value)),
        TemplateElement: (node) => check(node, node.value.raw),
      };
    },
  };
}

function refuseCode(selector, message) {
  return {
    create: (context) => ({
      [selector]: (node) => context.report({ node, message }),
    }),
  };
}

const child = ':matches(JSXElement, JSXFragment)';
const and = 'LogicalExpression[operator="&&"]';

export const designRules = {
  ...Object.fromEntries(
    Object.entries({ ...designBans, ...classBans }).map(([name, ban]) => [
      name,
      refuseText(ban),
    ]),
  ),
  'no-svg-gradient': refuseCode(
    'JSXOpeningElement[name.name=/^(linear|radial)Gradient$/]',
    designBans['no-gradient'].message,
  ),
  'no-sparkle-icon': refuseCode(
    'ImportSpecifier[imported.name=/^mdi(Creation|Shimmer|StarFourPoints|StarShooting|AutoFix|MagicStaff)/]',
    'DESIGN.md has no sparkle icons.',
  ),
  'no-own-spinner': refuseCode(
    ':matches(Literal[value=/\\banimate-spin\\b/], TemplateElement[value.raw=/\\banimate-spin\\b/])',
    'Use the loading state of Button, or Spinner from @/components/ui/spinner.',
  ),
  'dialog-has-title': refuseCode(
    'JSXElement[openingElement.name.name=/^(Alert)?DialogContent$/]:not(:has(JSXOpeningElement[name.name=/^(Alert)?DialogTitle$/]))',
    'Give the dialog a title, so a screen reader can announce it.',
  ),
  'no-and-in-jsx': refuseCode(
    `:matches(${child} > JSXExpressionContainer > ${and}, JSXAttribute > JSXExpressionContainer > ${and}[right.type=/^JSX/])`,
    'Use a ternary with null: a zero on the left of && shows up on the screen.',
  ),
};
