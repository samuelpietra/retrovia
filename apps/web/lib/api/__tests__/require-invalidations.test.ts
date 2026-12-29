import { type MutationInvalidatesContext, Verbs } from 'orval';
import { expect, test } from 'vitest';
import { requireInvalidations } from '../require-invalidations';

const context: MutationInvalidatesContext = {
  mutations: ['createVehicle', 'signOut'].map((name) => ({
    operationId: name,
    operationName: name,
    verb: Verbs.POST,
    path: `/${name}`,
    pathParams: [],
    tags: [],
  })),
  queries: [],
};

const createVehicle = {
  onMutations: ['createVehicle'],
  invalidates: ['listVehicles'],
};

test('refuses an action that does not say what it makes outdated', () => {
  const generate = requireInvalidations([createVehicle]);

  expect(() => generate(context)).toThrow('signOut');
});

test('accepts an action that makes nothing outdated', () => {
  const rules = [createVehicle, { onMutations: ['signOut'], invalidates: [] }];

  expect(requireInvalidations(rules)(context)).toEqual(rules);
});
