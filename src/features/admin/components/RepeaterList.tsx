import { useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button, Icon, IconButton, Modal, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import styles from './AdminBlocks.module.css';

export interface RepeaterListProps<T extends { id: string }> {
  items: T[];
  getItemTitle: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => ReactNode;
  onAdd: () => void;
  onDelete: (id: string) => void;
  onMove: (fromIndex: number, toIndex: number) => void;
  onDuplicate?: (item: T) => void;
  addLabel?: string;
  defaultCollapsed?: boolean;
  emptyMessage?: string;
}

export function RepeaterList<T extends { id: string }>({
  items,
  getItemTitle,
  renderItem,
  onAdd,
  onDelete,
  onMove,
  onDuplicate,
  addLabel = 'Add item',
  defaultCollapsed = false,
  emptyMessage = 'No entries added yet. Use the button below to add the first item.',
}: RepeaterListProps<T>) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() =>
    defaultCollapsed ? new Set(items.map((item) => item.id)) : new Set(),
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allCollapsed = items.length > 0 && items.every((item) => collapsedIds.has(item.id));

  const handleToggleAll = () => {
    if (allCollapsed) {
      setCollapsedIds(new Set());
    } else {
      setCollapsedIds(new Set(items.map((item) => item.id)));
    }
  };

  return (
    <div className={styles.repeaterList}>
      {items.length === 0 ? (
        <div className={styles.repeaterEmpty}>{emptyMessage}</div>
      ) : (
        items.map((item, index) => {
          const isCollapsed = collapsedIds.has(item.id);
          return (
            <div
              key={item.id}
              className={cn(
                styles.repeaterItem,
                dragIndex === index && styles.repeaterItemDragging,
              )}
              onDragOver={(event) => {
                if (dragIndex !== null) event.preventDefault();
              }}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== index) {
                  onMove(dragIndex, index);
                }
                setDragIndex(null);
              }}
            >
              <div className={styles.repeaterBar}>
                <div className={styles.repeaterTitleGroup}>
                  <button
                    type="button"
                    draggable
                    aria-label={`Drag to reorder ${getItemTitle(item, index)}`}
                    className={styles.dragHandle}
                    onDragStart={() => setDragIndex(index)}
                    onDragEnd={() => setDragIndex(null)}
                  >
                    <Icon icon={GripVertical} size="xs" />
                  </button>
                  <button
                    type="button"
                    className={styles.repeaterTitleBtn}
                    aria-expanded={!isCollapsed}
                    onClick={() => toggleCollapse(item.id)}
                  >
                    <Icon icon={isCollapsed ? ChevronRight : ChevronDown} size="xs" />
                    <span>{getItemTitle(item, index)}</span>
                  </button>
                </div>

                <div className={styles.repeaterActions}>
                  <IconButton
                    icon={ArrowUp}
                    size="sm"
                    variant="quiet"
                    aria-label="Move item up"
                    disabled={index === 0}
                    onClick={() => onMove(index, index - 1)}
                  />
                  <IconButton
                    icon={ArrowDown}
                    size="sm"
                    variant="quiet"
                    aria-label="Move item down"
                    disabled={index === items.length - 1}
                    onClick={() => onMove(index, index + 1)}
                  />
                  {onDuplicate ? (
                    <IconButton
                      icon={Copy}
                      size="sm"
                      variant="quiet"
                      aria-label="Duplicate item"
                      onClick={() => onDuplicate(item)}
                    />
                  ) : null}
                  <IconButton
                    icon={Trash2}
                    size="sm"
                    variant="quiet"
                    aria-label="Delete item"
                    onClick={() => setConfirmDeleteId(item.id)}
                  />
                </div>
              </div>

              {!isCollapsed ? (
                <div className={styles.repeaterBody}>{renderItem(item, index)}</div>
              ) : null}
            </div>
          );
        })
      )}

      <div className={styles.repeaterFooter}>
        <Button size="sm" variant="secondary" leftIcon={Plus} onClick={onAdd}>
          {addLabel}
        </Button>
        {items.length > 1 ? (
          <Button size="sm" variant="quiet" onClick={handleToggleAll}>
            {allCollapsed ? 'Expand all' : 'Collapse all'}
          </Button>
        ) : null}
      </div>

      <Modal
        open={confirmDeleteId !== null}
        onClose={() => setConfirmDeleteId(null)}
        title="Confirm removal"
        description="This removes the item from your draft. You can discard draft changes before publishing."
        size="sm"
      >
        <Text size="sm">Are you sure you want to remove this entry?</Text>
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setConfirmDeleteId(null)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              if (confirmDeleteId) onDelete(confirmDeleteId);
              setConfirmDeleteId(null);
            }}
          >
            Remove item
          </Button>
        </div>
      </Modal>
    </div>
  );
}
