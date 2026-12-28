import type { CSSProperties } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { colorVar } from '../../lib/arBlock';

export interface ArButtonProps {
  text: string;
  href: string;
  color?: string;
  bg?: string;
  transparent?: boolean;
  className?: string;
}

export function ArButton({ text, href, color, bg, transparent, className = '' }: ArButtonProps) {
  const style = { '--ar-btn-color': colorVar(color), '--ar-btn-bg': colorVar(bg) } as CSSProperties;
  return (
    <Link
      to={href || '#'}
      className={`button ar-btn${transparent ? ' ar-btn--transparent' : ''} ${className}`.trim()}
      style={style}
    >
      {text}
    </Link>
  );
}
