import { describe, expect, it } from 'vitest';
import { withChartNavigationLock } from '../scripts/charts/navigation.ts';

describe('chart navigation lock', () => {
  it('runs concurrent operations sequentially and returns their results', async () => {
    const order: string[] = [];
    let finishFirst!: () => void;
    const first = withChartNavigationLock(async () => {
      order.push('first-start');
      await new Promise<void>(resolve => { finishFirst = resolve; });
      order.push('first-end');
      return 1;
    });
    const second = withChartNavigationLock(async () => {
      order.push('second');
      return 2;
    });

    await Promise.resolve();
    expect(order).toEqual(['first-start']);
    finishFirst();
    await expect(Promise.all([first, second])).resolves.toEqual([1, 2]);
    expect(order).toEqual(['first-start', 'first-end', 'second']);
  });

  it('releases the queue after an operation rejects', async () => {
    const failed = withChartNavigationLock(async () => {
      throw new Error('navigation failed');
    });
    const next = withChartNavigationLock(async () => 'completed');
    await expect(failed).rejects.toThrow('navigation failed');
    await expect(next).resolves.toBe('completed');
  });
});
