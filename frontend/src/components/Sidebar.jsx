import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Bot, ListChecks, Target,
  BrainCircuit, Cpu, Trophy, ChevronRight, Zap
} from 'lucide-react'

const NAV = [
  { to: '/',          icon: LayoutDashboard, label: 'Dashboard',   color: 'var(--cyan)' },
  { to: '/agents',    icon: Bot,             label: 'Agents',       color: 'var(--green)' },
  { to: '/tasks',     icon: ListChecks,      label: 'Tasks',        color: 'var(--purple)' },
  { to: '/evaluate',  icon: Target,          label: 'Evaluate',     color: 'var(--amber)' },
  { to: '/learn',     icon: BrainCircuit,    label: 'Learn',        color: 'var(--cyan)' },
  { to: '/finetune',  icon: Cpu,             label: 'Fine-Tune',    color: 'var(--red)' },
  { to: '/leaderboard', icon: Trophy,        label: 'Leaderboard',  color: 'var(--amber)' },
]

export default function Sidebar() {
  const loc = useLocation()

  return (
    <aside style={{
      position: 'fixed', top: 0, left: 0, bottom: 0,
      width: 'var(--sidebar-w)',
      background: 'var(--bg-deep)',
      borderRight: '1px solid var(--border-panel)',
      display: 'flex', flexDirection: 'column',
      zIndex: 100,
      boxShadow: '4px 0 40px rgba(0,0,0,0.5)',
    }}>

      {/* Logo */}
      <div style={{
        padding: '22px 20px 18px',
        borderBottom: '1px solid var(--border-panel)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32,
            background: 'rgba(0,245,255,0.08)',
            border: '1px solid rgba(0,245,255,0.3)',
            borderRadius: 4,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Zap size={16} color="var(--cyan)" />
          </div>
          <div>
            <div style={{
              fontFamily: 'var(--font-display)',
              fontSize: '0.6rem',
              letterSpacing: '0.2em',
              color: 'var(--cyan)',
              textTransform: 'uppercase',
              lineHeight: 1,
            }}>Arena</div>
            <div style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.55rem',
              color: 'var(--text-muted)',
              marginTop: 2,
            }}>AI Training Platform</div>
          </div>
        </div>

        {/* Live indicator */}
        <div style={{
          marginTop: 14,
          display: 'flex', alignItems: 'center', gap: 6,
          fontFamily: 'var(--font-mono)', fontSize: '0.6rem',
          color: 'var(--green)',
        }}>
          <span style={{
            width: 6, height: 6, borderRadius: '50%',
            background: 'var(--green)',
            boxShadow: '0 0 6px var(--green)',
            animation: 'pulse 2s ease-in-out infinite',
          }} />
          SYSTEM ONLINE
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 0', overflowY: 'auto' }}>
        {NAV.map(({ to, icon: Icon, label, color }) => {
          const active = to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to)
          return (
            <NavLink key={to} to={to} style={{ textDecoration: 'none' }}>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '11px 20px',
                margin: '1px 8px',
                borderRadius: 4,
                position: 'relative',
                background: active ? `${color}12` : 'transparent',
                border: `1px solid ${active ? `${color}30` : 'transparent'}`,
                transition: 'all 0.15s',
                cursor: 'pointer',
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.03)' }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent' }}
              >
                {active && (
                  <div style={{
                    position: 'absolute', left: -8, top: '50%', transform: 'translateY(-50%)',
                    width: 3, height: '60%', background: color,
                    boxShadow: `0 0 8px ${color}`,
                    borderRadius: 2,
                  }} />
                )}
                <Icon size={15} color={active ? color : 'var(--text-muted)'} />
                <span style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '0.6rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  color: active ? color : 'var(--text-muted)',
                  fontWeight: active ? 700 : 400,
                }}>{label}</span>
                {active && (
                  <ChevronRight size={10} color={color} style={{ marginLeft: 'auto' }} />
                )}
              </div>
            </NavLink>
          )
        })}
      </nav>

      {/* Footer */}
      <div style={{
        padding: '14px 20px',
        borderTop: '1px solid var(--border-panel)',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.6rem',
        color: 'var(--text-muted)',
      }}>
        <div>v1.0.0 — Gemini Flash</div>
        <div style={{ marginTop: 2, opacity: 0.5 }}>localhost:8080</div>
      </div>
    </aside>
  )
}
