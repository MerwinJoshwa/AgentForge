import { useEffect, useState } from 'react'
import { dashApi, agentApi } from '../api'
import { LoadingState, EmptyState, ScoreBar, StatCard } from '../components/UI'
import { Trophy, TrendingUp } from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'

const COLORS = ['var(--cyan)','var(--green)','var(--amber)','var(--purple)','var(--red)']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{background:'var(--bg-panel)',border:'1px solid var(--border)',padding:'10px 14px',borderRadius:4,fontFamily:'var(--font-mono)',fontSize:'0.7rem'}}>
      <div style={{color:'var(--text-muted)',marginBottom:4}}>{label}</div>
      {payload.map(p=><div key={p.name} style={{color:p.color}}>{p.name}: {p.value?.toFixed(2)}</div>)}
    </div>
  )
}

export default function Leaderboard() {
  const [board, setBoard]     = useState([])
  const [agents, setAgents]   = useState([])
  const [curves, setCurves]   = useState({})
  const [loading, setLoading] = useState(true)
  const [selAgents, setSelAgents] = useState([])

  useEffect(() => {
    Promise.all([dashApi.leaderboard(), agentApi.list()])
      .then(([b, a]) => { setBoard(b); setAgents(a) })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    selAgents.forEach(id => {
      if (!curves[id]) {
        dashApi.learningCurve(id).then(data => {
          setCurves(c => ({ ...c, [id]: data }))
        })
      }
    })
  }, [selAgents])

  const toggleAgent = id => setSelAgents(prev => prev.includes(id) ? prev.filter(x=>x!==id) : [...prev, id])

  // Build chart data — align by index
  const buildChartData = () => {
    if (selAgents.length === 0) return []
    const maxLen = Math.max(...selAgents.map(id => (curves[id]?.length ?? 0)))
    return Array.from({ length: maxLen }, (_, i) => {
      const point = { index: `#${i+1}` }
      selAgents.forEach(id => {
        const a = agents.find(a=>String(a.id)===String(id))
        const name = a?.name ?? `Agent ${id}`
        point[name] = curves[id]?.[i]?.score ?? null
      })
      return point
    })
  }

  const chartData = buildChartData()
  const topAgent = board[0]

  if (loading) return <LoadingState text="Computing rankings..."/>

  return (
    <div className="page-container animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Leaderboard</h1>
          <p className="page-subtitle">// Agent rankings by average evaluation score</p>
        </div>
      </div>

      {board.length === 0 ? (
        <EmptyState icon="🏆" text="No agents have been evaluated yet. Run some evaluations first."/>
      ) : (
        <>
          {/* Top 3 podium */}
          <div style={{display:'flex',gap:16,marginBottom:28,justifyContent:'center',flexWrap:'wrap'}}>
            {board.slice(0,3).map((a,i) => {
              const medals = ['🥇','🥈','🥉']
              const sizes  = ['1.4rem','1.1rem','1rem']
              const colors = ['var(--amber)','var(--text-secondary)','var(--amber-dim)']
              return (
                <div key={a.agentId} style={{
                  background:'var(--bg-card)',
                  border:`1px solid ${i===0?'rgba(255,170,0,0.4)':'var(--border-panel)'}`,
                  borderRadius:8,padding:'20px 28px',
                  textAlign:'center',
                  boxShadow: i===0?'0 0 30px rgba(255,170,0,0.15)':'none',
                  minWidth:180,
                }}>
                  <div style={{fontSize:'1.5rem',marginBottom:6}}>{medals[i]}</div>
                  <div style={{fontFamily:'var(--font-display)',fontSize:sizes[i],color:colors[i],marginBottom:4}}>{a.agentName}</div>
                  <div style={{fontFamily:'var(--font-mono)',fontSize:'0.65rem',color:'var(--text-muted)',marginBottom:10}}>v{a.version} • {a.totalEvaluations} evals</div>
                  <div style={{fontFamily:'var(--font-display)',fontSize:'1.8rem',fontWeight:700,color: i===0?'var(--amber)':'var(--cyan)'}}>{a.avgScore}</div>
                  <div style={{fontFamily:'var(--font-mono)',fontSize:'0.6rem',color:'var(--text-muted)'}}>avg score / 10</div>
                </div>
              )
            })}
          </div>

          {/* Full ranking table */}
          <div className="card" style={{marginBottom:24}}>
            <div className="card-header">
              <Trophy size={14} color="var(--amber)"/>
              <span className="card-title">Full Rankings</span>
              <div style={{marginLeft:'auto',fontFamily:'var(--font-mono)',fontSize:'0.63rem',color:'var(--text-muted)'}}>
                Select agents to compare learning curves →
              </div>
            </div>
            <div className="card-body" style={{padding:0}}>
              <table>
                <thead>
                  <tr><th>Compare</th><th>Rank</th><th>Agent</th><th>Version</th><th>Evals</th><th>Best</th><th>Worst</th><th>Avg Score</th></tr>
                </thead>
                <tbody>
                  {board.map((a, idx) => {
                    const selected = selAgents.includes(String(a.agentId))
                    const color = COLORS[idx % COLORS.length]
                    return (
                      <tr key={a.agentId} style={{background: selected ? `${color}08` : undefined}}>
                        <td>
                          <input type="checkbox" checked={selected}
                            onChange={() => toggleAgent(String(a.agentId))}
                            style={{accentColor: color, width:14, height:14}}/>
                        </td>
                        <td style={{color: a.rank<=3?'var(--amber)':'var(--text-muted)',fontFamily:'var(--font-display)',fontWeight:700}}>
                          {a.rank === 1?'🥇':a.rank===2?'🥈':a.rank===3?'🥉':`#${a.rank}`}
                        </td>
                        <td style={{color:'var(--text-primary)',fontWeight:600}}>{a.agentName}</td>
                        <td><span className="badge badge-cyan">v{a.version}</span></td>
                        <td style={{color:'var(--text-muted)'}}>{a.totalEvaluations}</td>
                        <td style={{color:'var(--green)',fontFamily:'var(--font-display)',fontSize:'0.8rem'}}>{a.bestScore?.toFixed(1)}</td>
                        <td style={{color:'var(--red)',fontFamily:'var(--font-display)',fontSize:'0.8rem'}}>{a.worstScore?.toFixed(1)}</td>
                        <td style={{minWidth:200}}><ScoreBar score={a.avgScore}/></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Learning curve comparison */}
          <div className="card">
            <div className="card-header">
              <TrendingUp size={14} color="var(--cyan)"/>
              <span className="card-title">Learning Curve Comparison</span>
            </div>
            <div className="card-body" style={{padding:'16px 8px 16px 0'}}>
              {selAgents.length === 0 ? (
                <EmptyState icon="◎" text="Check agents in the table above to compare their learning curves"/>
              ) : chartData.length === 0 ? (
                <LoadingState text="Loading curves..."/>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="2 4" stroke="rgba(0,245,255,0.05)"/>
                    <XAxis dataKey="index" tick={{fontFamily:'var(--font-mono)',fontSize:10,fill:'var(--text-muted)'}} axisLine={false} tickLine={false}/>
                    <YAxis domain={[0,10]} tick={{fontFamily:'var(--font-mono)',fontSize:10,fill:'var(--text-muted)'}} axisLine={false} tickLine={false}/>
                    <Tooltip content={<CustomTooltip/>}/>
                    <Legend wrapperStyle={{fontFamily:'var(--font-mono)',fontSize:'0.65rem',paddingTop:12}}/>
                    {selAgents.map((id, i) => {
                      const a = agents.find(a=>String(a.id)===String(id))
                      return (
                        <Line key={id} type="monotone" dataKey={a?.name ?? `Agent ${id}`}
                          stroke={COLORS[i % COLORS.length]} strokeWidth={2}
                          dot={{r:3,strokeWidth:0}} connectNulls/>
                      )
                    })}
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
