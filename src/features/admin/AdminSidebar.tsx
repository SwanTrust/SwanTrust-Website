import { NavLink } from 'react-router-dom';
import { Icon, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useContentStore } from '@/store/contentStore';
import { ADMIN_NAV_GROUPS } from './adminNav';
import styles from './AdminShell.module.css';

interface AdminSidebarProps {
  shortName: string;
  onNavigate?: () => void;
}

export function AdminSidebar({ shortName, onNavigate }: AdminSidebarProps) {
  const draft = useContentStore((state) => state.draft);
  const published = useContentStore((state) => state.published);

  return (
    <div className={styles.navGroup}>
      <div className={styles.sidebarBrand}>
        <Text as="div" size="base" weight="semibold" tone="navy" measure={false}>
          {shortName}
        </Text>
        <Text as="div" size="xs" tone="muted" measure={false}>
          Draft & Publish Console
        </Text>
      </div>

      {ADMIN_NAV_GROUPS.map((group) => (
        <div key={group.groupLabel} className={styles.navGroup}>
          <div className={styles.navGroupLabel}>{group.groupLabel}</div>
          {group.items.map((item) => {
            const dirty = item.isDirty ? item.isDirty(draft, published) : false;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) => cn(styles.navLink, isActive && styles.navLinkActive)}
              >
                <span className={styles.navLinkInner}>
                  <Icon icon={item.icon} size="sm" />
                  <span>{item.label}</span>
                </span>
                {dirty ? (
                  <span
                    className={styles.dirtyDot}
                    title="Unsaved draft changes"
                    aria-label="Unsaved draft changes"
                  />
                ) : null}
              </NavLink>
            );
          })}
        </div>
      ))}
    </div>
  );
}
