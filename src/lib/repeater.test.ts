import { describe, expect, it } from 'vitest';
import {
  duplicateArrayItem,
  makeStableId,
  moveArrayItem,
  removeArrayItemById,
  updateArrayItemById,
} from './repeater';

interface DemoItem {
  id: string;
  title: string;
}

const SAMPLE_ITEMS: DemoItem[] = [
  { id: 'item-1', title: 'First' },
  { id: 'item-2', title: 'Second' },
  { id: 'item-3', title: 'Third' },
];

describe('repeater array helpers', () => {
  it('reorders items cleanly forward and backward', () => {
    expect(moveArrayItem(SAMPLE_ITEMS, 0, 2).map((i) => i.id)).toEqual([
      'item-2',
      'item-3',
      'item-1',
    ]);
    expect(moveArrayItem(SAMPLE_ITEMS, 2, 0).map((i) => i.id)).toEqual([
      'item-3',
      'item-1',
      'item-2',
    ]);
  });

  it('ignores out-of-bounds or no-op move indices', () => {
    expect(moveArrayItem(SAMPLE_ITEMS, -1, 1)).toEqual(SAMPLE_ITEMS);
    expect(moveArrayItem(SAMPLE_ITEMS, 0, 5)).toEqual(SAMPLE_ITEMS);
    expect(moveArrayItem(SAMPLE_ITEMS, 1, 1)).toEqual(SAMPLE_ITEMS);
  });

  it('removes and updates items by stable id', () => {
    const removed = removeArrayItemById(SAMPLE_ITEMS, 'item-2');
    expect(removed.map((i) => i.id)).toEqual(['item-1', 'item-3']);

    const updated = updateArrayItemById(SAMPLE_ITEMS, 'item-2', (item) => ({
      ...item,
      title: 'Updated Second',
    }));
    expect(updated[1]?.title).toBe('Updated Second');
  });

  it('duplicates an item directly after the original with a fresh id', () => {
    const first = SAMPLE_ITEMS[0];
    expect(first).toBeDefined();
    if (!first) return;
    const duplicated = duplicateArrayItem(SAMPLE_ITEMS, first, 'copy', (copy) => ({
      ...copy,
      title: `${copy.title} (Copy)`,
    }));
    expect(duplicated).toHaveLength(4);
    expect(duplicated[1]?.title).toBe('First (Copy)');
    expect(duplicated[1]?.id).not.toBe('item-1');
    expect(duplicated[1]?.id.startsWith('copy-')).toBe(true);
  });

  it('generates prefixed stable IDs', () => {
    const id = makeStableId('camp');
    expect(id.startsWith('camp-')).toBe(true);
  });
});
