import { describe, expect, it } from 'vitest';
import { keptReadOf } from '@helpers';

describe('Given what the browser kept of the stories read', () => {
  it.each([
    ['nothing', null, []],
    ['some stories', '["film","libro"]', ['film', 'libro']],
    ['something that is not a story among them', '["film",3,null]', ['film']],
    ['something else', '{"film":true}', []],
    ['something nobody can read', '["film"', []],
  ])('Then with %s they are the ones it can read', (_case, saved, ids) => {
    expect.assertions(1);

    expect(keptReadOf(saved)).toEqual(ids);
  });
});
