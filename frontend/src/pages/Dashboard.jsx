import { useEffect, useState } from 'react'
import { dashApi } from '../api'
import { StatCard, LoadingState, ScoreBar } from '../components/UI'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis
} from 'recharts'
import { Bot, ListChecks, Target, Brain, Trophy, TrendingUp } from 'lucide-react'

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'var(--bg-panel)', border: '1px solid var(--border)',
      padding: '10px 14px', borderRadius: 4,
      fontFamily: 'var(--font-mono)', fontSize: '0.7rem',
    }}>
      <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(2) : p.value}
        </div>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashApi.overview().then(setData).finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingState text="Initializing arena systems..." />
  if (!data) return <div className="text-muted" style={{ padding: 40 }}>Failed to load dashboard.</div>

  const trendData = (data.recentScoreTrend ?? []).map((p, i) => ({
    name: `#${i + 1}`,
    score: p.score,
    agent: p.agentName,
  }))

  const radarData = Object.entries(data.scoreByTaskType ?? {}).map(([k, v]) => ({
    type: k.replace('_', ' '),
    score: +v.toFixed(1),
    fullMark: 10,
  }))

  return (
    <div className="page-container animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mission Control</h1>
          <p className="page-subtitle">// Real-time platform overview — AI Agent Training Arena</p>
        </div>
      </div>

      {/* Stats */}
      <div className="stat-grid">
        <StatCard label="Total Agents"       value={data.totalAgents}       accent="var(--cyan)"   icon={<Bot size={14}/>} />
        <StatCard label="Total Tasks"        value={data.totalTasks}        accent="var(--purple)"  />
        <StatCard label="Evaluations Run"    value={data.totalEvaluations}  accent="var(--amber)"   />
        <StatCard label="Training Records"   value={data.totalTrainingRecords} accent="var(--green)" />
        <StatCard label="Platform Avg Score" value={data.platformAvgScore}  accent="var(--cyan)" sub="out of 10.0" />
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* Score Trend */}
        <div className="card">
          <div className="card-header">
            <TrendingUp size={14} color="var(--cyan)" />
            <span className="card-title">Recent Score Trend</span>
          </div>
          <div className="card-body" style={{ padding: '16px 8px 16px 0' }}>
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="2 4" stroke="rgba(0,245,255,0.05)" />
                  <XAxis dataKey="name" tick={{ fontFamily:'var(--font-mono)', fontSize:10, fill:'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 10]} tick={{ fontFamily:'var(--font-mono)', fontSize:10, fill:'var(--text-muted)' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="score" stroke="var(--cyan)" strokeWidth={2}
                    dot={{ r:3, fill:'var(--cyan)', strokeWidth:0 }}
                    activeDot={{ r:5, fill:'var(--cyan)', boxShadow:'0 0 8px var(--cyan)' }} />
                </LineChart>
              </ResponsiveContainer>
            ) : <div className="empty-state"><div className="empty-state-text">No evaluation data yet</div></div>}
          </div>
        </div>

        {/* Radar by task type */}
        <div className="card">
          <div className="card-header">
            <Brain size={14} color="var(--purple)" />
            <span className="card-title">Score by Task Type</span>
          </div>
          <div className="card-body" style={{ padding: '16px 8px 16px 0' }}>
            {radarData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(0,245,255,0.08)" />
                  <PolarAngleAxis dataKey="type" tick={{ fontFamily:'var(--font-mono)', fontSize:9, fill:'var(--text-muted)' }} />
                  <Radar dataKey="score" stroke="var(--purple)" fill="var(--purple)" fillOpacity={0.15} />
                </RadarChart>
              </ResponsiveContainer>
            ) : <div className="empty-state"><div className="empty-state-text">No task type data yet</div></div>}
          </div>
        </div>
      </div>

      {/* Mini Leaderboard */}
      <div className="card">
        <div className="card-header">
          <Trophy size={14} color="var(--amber)" />
          <span className="card-title">Top Agents</span>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {(data.leaderboard ?? []).slice(0, 5).length === 0 ? (
            <div className="empty-state"><div className="empty-state-text">No agents evaluated yet</div></div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>#</th><th>Agent</th><th>Version</th>
                  <th>Evals</th><th>Avg Score</th>
                </tr>
              </thead>
              <tbody>
                {(data.leaderboard ?? []).slice(0, 5).map(a => (
                  <tr key={a.agentId}>
                    <td style={{ color: a.rank <= 3 ? 'var(--amber)' : 'var(--text-muted)' }}>
                      {a.rank === 1 ? '🥇' : a.rank === 2 ? '🥈' : a.rank === 3 ? '🥉' : `#${a.rank}`}
                    </td>
                    <td style={{ color: 'var(--text-primary)' }}>{a.agentName}</td>
                    <td><span className="badge badge-cyan">v{a.version}</span></td>
                    <td>{a.totalEvaluations}</td>
                    <td style={{ minWidth: 180 }}><ScoreBar score={a.avgScore} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
