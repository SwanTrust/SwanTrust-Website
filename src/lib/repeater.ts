export function makeStableId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${String(Date.now())}-${rand}`;
}

export function moveArrayItem<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  if (moved === undefined) {
    return [...items];
  }
  next.splice(toIndex, 0, moved);
  return next;
}

export function removeArrayItemById<T extends { id: string }>(
  items: readonly T[],
  id: string,
): T[] {
  return items.filter((item) => item.id !== id);
}

export function updateArrayItemById<T extends { id: string }>(
  items: readonly T[],
  id: string,
  updater: (item: T) => T,
): T[] {
  return items.map((item) => (item.id === id ? updater(item) : item));
}

export function duplicateArrayItem<T extends { id: string }>(
  items: readonly T[],
  target: T,
  idPrefix: string,
  labelTransform?: (copy: T) => T,
): T[] {
  const index = items.findIndex((item) => item.id === target.id);
  const cloned: T = { ...target, id: makeStableId(idPrefix) };
  const finalItem = labelTransform ? labelTransform(cloned) : cloned;
  if (index < 0) {
    return [...items, finalItem];
  }
  const next = [...items];
  next.splice(index + 1, 0, finalItem);
  return next;
}
