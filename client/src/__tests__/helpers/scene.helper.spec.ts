import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { rainDrops } from '@helpers';

describe('Given the drops of the rain', () => {
  it('Then they are the same every time, over the whole width', () => {
    expect.assertions(4);

    const drops = rainDrops();

    expect(rainDrops()).toEqual(drops);
    expect(drops).toHaveLength(CONSTANTS.SCENE.DROPS);
    expect(Math.min(...drops.map(({ x }) => x))).toBeLessThan(6);
    expect(Math.max(...drops.map(({ x }) => x))).toBeGreaterThan(95);
  });

  it('Then each starts within the clouds, somewhere along its fall', () => {
    expect.assertions(2);

    const drops = rainDrops();

    expect(drops.filter(({ y }) => y < 0 || y > 14)).toEqual([]);
    expect(drops.filter(({ along }) => along < 0 || along >= 1)).toEqual([]);
  });
});
