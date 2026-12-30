import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BellRing, CheckCircle2, Info, MessageCircleMore, TriangleAlert, X } from 'lucide-react';
import type { ToastItem } from '../types';

export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="logo-mark">
      <defs>
        <linearGradient id="jg-logo-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF914F" />
          <stop offset="1" stopColor="#EB4A14" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#jg-logo-grad)" />
      <path
        d="M24 8.2c-6.7 0-12 5.1-12 11.5 0 8.4 12 20 12 20s12-11.6 12-20c0-6.4-5.3-11.5-12-11.5Z"
        fill="#FFF9F0"
      />
      <circle cx="24" cy="19.2" r="4.2" fill="#FF6A2B" />
      <circle cx="24" cy="19.2" r="1.7" fill="#FFF9F0" />
    </svg>
  );
}

export function Brand({ compact = false, onClick }: { compact?: boolean; onClick?: () => void }) {
  const inner = (
    <>
      <LogoMark size={compact ? 34 : 40} />
      <span className="brand-words">
        <span className="brand-hi">जनगण</span>
        {!compact && <span className="brand-en">LIVE POPULATION MAP</span>}
      </span>
    </>
  );
  if (onClick) {
    return (
      <button type="button" className="brand brand-btn" onClick={onClick} aria-label="JanGan home">
        {inner}
      </button>
    );
  }
  return <div className="brand">{inner}</div>;
}

export function Avatar({
  initials,
  color,
  size = 42,
  online,
  ring,
}: {
  initials: string;
  color: string;
  size?: number;
  online?: boolean;
  ring?: boolean;
}) {
  return (
    <span
      className={`avatar${ring ? ' avatar-ring' : ''}`}
      style={{
        width: size,
        height: size,
        background: color,
        fontSize: Math.max(11, Math.round(size * 0.36)),
      }}
    >
      {initials}
      {online !== undefined && <span className={`avatar-online${online ? ' is-on' : ''}`} />}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  width = 480,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="modal-layer" role="presentation">
      <div className="modal-backdrop" onClick={onClose} />
      <div className="modal-card" style={{ maxWidth: width }} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label="Band karein">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Toasts({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: string) => void }) {
  if (toasts.length === 0) return null;
  return createPortal(
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => {
        const Icon =
          t.kind === 'success'
            ? CheckCircle2
            : t.kind === 'error'
              ? TriangleAlert
              : t.kind === 'ping'
                ? BellRing
                : t.kind === 'reply'
                  ? MessageCircleMore
                  : Info;
        return (
          <div key={t.id} className={`toast toast-${t.kind}`}>
            <span className="toast-icon">
              <Icon size={18} />
            </span>
            <div className="toast-copy">
              <b>{t.title}</b>
              {t.body && <span>{t.body}</span>}
            </div>
            <button type="button" className="toast-x" onClick={() => onDismiss(t.id)} aria-label="Hatayein">
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}

export function EmptyState({
  icon,
  title,
  text,
  children,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}
