import React from 'react';
import styles from '@/features/auth/components/auth-motion.module.css';

/** Re-mounts on every navigation between auth pages, giving each page a gentle fade in. */
export default function AuthTemplate({ children }: { children: React.ReactNode }) {
  return <div className={styles.page}>{children}</div>;
}
