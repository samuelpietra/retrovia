const matchers = ['toBe', 'toEqual', 'toStrictEqual'];
const fixedValues = ['Literal', 'ArrayExpression', 'ObjectExpression'];

function isImported(node, sourceCode) {
  for (let scope = sourceCode.getScope(node); scope; scope = scope.upper) {
    const variable = scope.set.get(node.name);
    if (variable) return variable.defs[0]?.type === 'ImportBinding';
  }
  return false;
}

export const codeRules = {
  'explain-disable': {
    create(context) {
      return {
        Program() {
          for (const comment of context.sourceCode.getAllComments()) {
            if (!/^\s*eslint-disable(?!.*\s--\s+\S)/s.test(comment.value)) {
              continue;
            }
            context.report({
              // Before the first column, or the comment would silence this too.
              loc: { line: comment.loc.start.line, column: -1 },
              message: 'Say why, after two hyphens: "eslint-disable x -- why".',
            });
          }
        },
      };
    },
  },
  'no-constant-echo': {
    create(context) {
      return {
        'CallExpression[callee.object.callee.name="expect"]'(node) {
          const [actual] = node.callee.object.arguments;
          if (
            actual?.type === 'Identifier' &&
            matchers.includes(node.callee.property.name) &&
            fixedValues.includes(node.arguments[0]?.type) &&
            isImported(actual, context.sourceCode)
          ) {
            context.report({
              node,
              message:
                'This repeats the value of a constant. Test what the code does with it.',
            });
          }
        },
      };
    },
  },
  'no-source-as-text': {
    create(context) {
      const message = 'Test what the code does, not how it is written.';
      return {
        'Program:has(ImportDeclaration[source.value=/^(node:)?fs/]) :not(ImportDeclaration, ImportExpression) > Literal[value=/\\.[cm]?[jt]sx?$/]'(
          node,
        ) {
          context.report({ node, message });
        },
        'ImportDeclaration[source.value=/\\?raw$/]'(node) {
          context.report({ node, message });
        },
      };
    },
  },
};
