import { useEffect, useState, useMemo } from 'react';
import {
  X,
  Bell,
  BellOff,
  ArrowDownLeft,
  ArrowUpRight,
  MapPin,
  Clock,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import './AlertDrawer.css';

function formatAlertTime(ts) {
  if (!ts) return 'Just now';
  const date = ts instanceof Date ? ts : new Date(ts);
  if (Number.isNaN(date.getTime())) return String(ts);
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function normalizeSeverity(severity) {
  const s = String(severity || 'low').toLowerCase();
  if (s === 'high' || s === 'critical') return 'high';
  if (s === 'medium' || s === 'warn' || s === 'warning') return 'medium';
  return 'low';
}

function normalizeDirection(action) {
  const a = String(action || 'entry').toLowerCase();
  return a === 'exit' ? 'exit' : 'entry';
}

/**
 * Floating toast notification for incoming live Socket.IO alerts.
 */
export function AlertToast({
  alert,
  onDismiss,
  onClick,
  muted = false,
  onUnmute,
  className = '',
}) {
  if (muted) {
    if (!onUnmute) return null;
    return (
      <div className="alert-toast-dock">
        <button
          type="button"
          className={`alert-toast-unmute ${className}`.trim()}
          onClick={onUnmute}
          aria-label="Unmute alert notifications"
          title="Unmute live alert popups"
        >
          <BellOff size={14} aria-hidden="true" />
          <span>Unmute</span>
        </button>
      </div>
    );
  }

  if (!alert) return null;

  const severity = normalizeSeverity(alert.severity);
  const direction = normalizeDirection(alert.action ?? alert.direction);
  const personName = alert.personName || alert.person || 'Unknown Visitor';
  const zoneName = alert.zoneName || alert.zone || 'Main Zone';
  const siteName = alert.siteName || alert.site || '';
  const timestamp = formatAlertTime(alert.timestamp || alert.createdAt || alert.ts);

  return (
    <div className="alert-toast-dock">
      <div
        className={`alert-toast alert-toast--${severity} ${className}`.trim()}
        role="status"
        aria-live="polite"
      >
        <div
          className={`alert-toast__dir alert-toast__dir--${direction}`}
          aria-hidden="true"
        >
          {direction === 'entry' ? (
            <ArrowDownLeft size={14} strokeWidth={2.4} />
          ) : (
            <ArrowUpRight size={14} strokeWidth={2.4} />
          )}
        </div>

        <div
          className="alert-toast__content"
          onClick={onClick}
          role={onClick ? 'button' : undefined}
          tabIndex={onClick ? 0 : undefined}
          onKeyDown={
            onClick
              ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick(alert);
                }
              }
              : undefined
          }
        >
          <span className="alert-toast__person">{personName}</span>
          <span className="alert-toast__dot" aria-hidden="true">·</span>
          <span className="alert-toast__action">
            {direction === 'entry' ? 'Entered' : 'Exited'} {zoneName}
            {siteName ? ` (${siteName})` : ''}
          </span>
          <span className={`alert-badge alert-badge--${severity}`}>{severity}</span>
          <span className="alert-toast__time">{timestamp}</span>
        </div>

        {onDismiss && (
          <button
            type="button"
            className="alert-toast__close"
            onClick={() => onDismiss(alert.id ?? alert.eventId)}
            aria-label="Mute alert notifications"
            title="Mute live alert popups"
          >
            <BellOff size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Slide-over drawer for real-time Socket.IO crowd entry/exit alerts.
 */
export function AlertDrawer({
  isOpen = false,
  onClose,
  alerts = [],
  onClearAll,
  onDismissAlert,
  toastMuted = false,
  onToggleToastMute,
  title = 'Live Alerts',
}) {
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filteredAlerts = useMemo(() => {
    if (!Array.isArray(alerts)) return [];
    if (filter === 'all') return alerts;
    if (filter === 'high') {
      return alerts.filter((a) => normalizeSeverity(a.severity) === 'high');
    }
    return alerts.filter(
      (a) => normalizeDirection(a.action ?? a.direction) === filter
    );
  }, [alerts, filter]);

  if (!isOpen) return null;

  return (
    <div className="alert-drawer-root">
      <div
        className="alert-drawer-backdrop"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="alert-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="alert-drawer__header">
          <div className="alert-drawer__title-group">
            <span className="alert-drawer__icon" aria-hidden="true">
              <Bell size={18} strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="alert-drawer__title">{title}</h2>
              <p className="alert-drawer__subtitle">
                {alerts.length} real-time {alerts.length === 1 ? 'event' : 'events'}
              </p>
            </div>
          </div>

          <div className="alert-drawer__header-actions">
            {onToggleToastMute && (
              <button
                type="button"
                className="alert-drawer__clear"
                onClick={onToggleToastMute}
                aria-label={toastMuted ? 'Enable alert popups' : 'Mute alert popups'}
                title={toastMuted ? 'Enable live toast popups' : 'Mute live toast popups'}
              >
                {toastMuted ? <BellOff size={14} /> : <Bell size={14} />}
                <span>{toastMuted ? 'Muted' : 'Popups'}</span>
              </button>
            )}
            {onClearAll && alerts.length > 0 && (
              <button
                type="button"
                className="alert-drawer__clear"
                onClick={onClearAll}
                aria-label="Clear all alerts"
              >
                <Trash2 size={14} />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              className="alert-drawer__close"
              onClick={onClose}
              aria-label="Close alerts drawer"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <div className="alert-drawer__filters" role="tablist" aria-label="Filter alerts">
          {[
            { id: 'all', label: 'All' },
            { id: 'high', label: 'High Severity' },
            { id: 'entry', label: 'Entry' },
            { id: 'exit', label: 'Exit' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={`alert-drawer__filter-pill ${filter === tab.id ? 'alert-drawer__filter-pill--active' : ''
                }`}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="alert-drawer__list">
          {filteredAlerts.length === 0 ? (
            <div className="alert-drawer__empty">
              <AlertTriangle size={28} strokeWidth={1.75} aria-hidden="true" />
              <p className="alert-drawer__empty-title">No alerts to display</p>
              <p className="alert-drawer__empty-desc">
                Incoming Socket.IO entry and exit alerts will appear here in real time.
              </p>
            </div>
          ) : (
            filteredAlerts.map((alert, idx) => {
              const severity = normalizeSeverity(alert.severity);
              const direction = normalizeDirection(alert.action ?? alert.direction);
              const personName = alert.personName || alert.person || 'Unknown Visitor';
              const zoneName = alert.zoneName || alert.zone || 'Main Zone';
              const siteName = alert.siteName || alert.site || '';
              const timestamp = formatAlertTime(
                alert.timestamp || alert.createdAt || alert.ts
              );
              const key = alert.id || `${personName}-${timestamp}-${idx}`;

              return (
                <article
                  key={key}
                  className={`alert-item alert-item--${severity}`}
                >
                  <div
                    className={`alert-item__dir alert-item__dir--${direction}`}
                    aria-label={direction === 'entry' ? 'Entry' : 'Exit'}
                  >
                    {direction === 'entry' ? (
                      <ArrowDownLeft size={16} strokeWidth={2.3} />
                    ) : (
                      <ArrowUpRight size={16} strokeWidth={2.3} />
                    )}
                  </div>

                  <div className="alert-item__body">
                    <div className="alert-item__top">
                      <span className="alert-item__person">{personName}</span>
                      <span className={`alert-badge alert-badge--${severity}`}>
                        {severity}
                      </span>
                    </div>

                    <div className="alert-item__location">
                      <MapPin size={13} aria-hidden="true" />
                      <span>
                        {zoneName}
                        {siteName ? ` · ${siteName}` : ''}
                      </span>
                    </div>

                    <div className="alert-item__footer">
                      <span className="alert-item__action-label">
                        {direction === 'entry' ? 'Entry' : 'Exit'}
                      </span>
                      <span className="alert-item__time">
                        <Clock size={12} aria-hidden="true" />
                        <span>{timestamp}</span>
                      </span>
                    </div>
                  </div>

                  {onDismissAlert && alert.id !== undefined && (
                    <button
                      type="button"
                      className="alert-item__dismiss"
                      onClick={() => onDismissAlert(alert.id)}
                      aria-label={`Dismiss alert for ${personName}`}
                    >
                      <X size={14} />
                    </button>
                  )}
                </article>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}

export default AlertDrawer;
