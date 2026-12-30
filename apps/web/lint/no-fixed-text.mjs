// Attributes that never hold text for people. Every other one is checked, so a
// new text prop is covered from the start.
const technicalAttributes = [
  'aria-hidden',
  'aria-live',
  'autoCapitalize',
  'autoComplete',
  'className',
  'clearClassName',
  'd',
  'data-.+',
  'defaultValue',
  'fill',
  'href',
  'id',
  'inputMode',
  'key',
  'kind',
  'lang',
  'layout',
  'method',
  'motion',
  'move',
  'strokeLinejoin',
  'transform',
  'name',
  'rel',
  'role',
  'src',
  'target',
  'timeZone',
  'type',
  'value',
  'variant',
  'viewBox',
];

const child = ':matches(JSXElement, JSXFragment)';
const attribute = `JSXAttribute[name.name!=/^(${technicalAttributes.join('|')})$/]`;
const expression = `:matches(${child}, ${attribute}) > JSXExpressionContainer`;
const choice = ':matches(ConditionalExpression, LogicalExpression)';
const words = '[value=/\\p{L}/u]';

const selectors = [
  `JSXText${words}`,
  `${attribute} > Literal${words}`,
  `${expression} > Literal${words}`,
  `${expression} > ${choice} > Literal${words}`,
  `${expression} > TemplateLiteral > TemplateElement[value.raw=/\\p{L}/u]`,
  `VariableDeclarator[id.name="metadata"] Property[key.name=/^(title|description)$/] > Literal`,
];

export const noFixedText = [
  'error',
  ...selectors.map((selector) => ({
    selector,
    message:
      'Put the text in packages/shared/messages, in every language, and read it with useTranslations.',
  })),
];
