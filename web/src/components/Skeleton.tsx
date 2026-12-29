import type { CSSProperties } from 'react';
import styles from './Skeleton.module.css';

interface BoneProps {
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  className?: string;
}

/** A placeholder block where content will appear. Hidden from screen readers: a skeleton comes with a status message. */
export function Bone({ width = '100%', height = '1em', className }: BoneProps) {
  return <span className={className ? `${styles.bone} ${className}` : styles.bone} style={{ width, height }} aria-hidden="true" />;
}

/** Announces the wait to screen readers when no visible message does. */
export function LoadingStatus({ children }: { children: React.ReactNode }) {
  return (
    <span role="status" className={styles.visuallyHidden}>
      {children}
    </span>
  );
}
