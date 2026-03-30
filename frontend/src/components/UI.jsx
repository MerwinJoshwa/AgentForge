export function ScoreBar({ score, max = 10, color }) {
  const pct = Math.round((score / max) * 100)
  const c = color ?? (score >= 8 ? 'var(--green)' : score >= 6 ? 'var(--cyan)' : score >= 4 ? 'var(--amber)' : 'var(--red)')
  return (
    <div className="score-bar-wrap">
      <div className="score-bar-track">
        <div className="score-bar-fill" style={{ width: `${pct}%`, background: c, boxShadow: `0 0 6px ${c}` }} />
      </div>
      <span className="score-bar-label" style={{ color: c }}>{score.toFixed(1)}</span>
    </div>
  )
}

export function StatusBadge({ status }) {
  const map = {
    ACTIVE:     'badge-green',
    INACTIVE:   'badge-muted',
    TRAINING:   'badge-amber',
    QUEUED:     'badge-purple',
    RUNNING:    'badge-cyan',
    COMPLETED:  'badge-green',
    FAILED:     'badge-red',
    EASY:       'badge-green',
    MEDIUM:     'badge-amber',
    HARD:       'badge-red',
    EXPERT:     'badge-purple',
    PENDING:    'badge-muted',
    GRADED:     'badge-green',
    ERROR:      'badge-red',
  }
  return <span className={`badge ${map[status] ?? 'badge-muted'}`}>{status}</span>
}

export function LoadingState({ text = 'Loading...' }) {
  return (
    <div className="loading-overlay">
      <div className="spinner" />
      <span>{text}</span>
    </div>
  )
}

export function EmptyState({ icon = '◈', text = 'No data found' }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon}</div>
      <div className="empty-state-text">{text}</div>
    </div>
  )
}

export function Modal({ title, onClose, footer, children }) {
  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose?.()}>
      <div className="modal animate-slide">
        <div className="modal-header">
          <span className="modal-title">{title}</span>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  )
}

export function Card({ title, icon, action, children, style }) {
  return (
    <div className="card" style={style}>
      {title && (
        <div className="card-header">
          {icon && <span style={{ color: 'var(--cyan)' }}>{icon}</span>}
          <span className="card-title">{title}</span>
          {action && <div style={{ marginLeft: 'auto' }}>{action}</div>}
        </div>
      )}
      <div className="card-body">{children}</div>
    </div>
  )
}

export function StatCard({ label, value, sub, accent = 'var(--cyan)', icon }) {
  return (
    <div className="stat-card">
      <div className="accent-line" style={{ background: accent, boxShadow: `0 0 8px ${accent}` }} />
      <div style={{ paddingLeft: 8 }}>
        <div className="stat-label">{label}</div>
        <div className="stat-value" style={{ color: accent }}>{value}</div>
        {sub && <div className="stat-sub">{sub}</div>}
      </div>
    </div>
  )
}
