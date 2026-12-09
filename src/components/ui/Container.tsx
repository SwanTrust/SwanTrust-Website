import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import styles from './Container.module.css';

export type ContainerWidth = 'narrow' | 'default' | 'wide';

export interface ContainerProps {
  children: ReactNode;
  width?: ContainerWidth;
  className?: string;
}

export function Container({ children, width = 'default', className }: ContainerProps) {
  return <div className={cn(styles.container, styles[width], className)}>{children}</div>;
}
