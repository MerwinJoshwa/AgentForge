import { useEffect, useState } from 'react'
import { agentApi, taskApi, evalApi } from '../api'
import { ScoreBar, LoadingState, EmptyState, StatCard, StatusBadge } from '../components/UI'
import toast from 'react-hot-toast'
import { Play, Layers, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react'

export default function Evaluate() {
  const [agents, setAgents]       = useState([])
  const [tasks, setTasks]         = useState([])
  const [sessions, setSessions]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [running, setRunning]     = useState(false)
  const [batchRunning, setBatchRunning] = useState(false)

  const [selAgent, setSelAgent]   = useState('')
  const [selTask, setSelTask]     = useState('')
  const [agentOutput, setAgentOutput] = useState('')
  const [lastResult, setLastResult]   = useState(null)

  const [batchAgent, setBatchAgent]   = useState('')
  const [batchTasks, setBatchTasks]   = useState([])
  const [batchResults, setBatchResults] = useState([])

  const [expandedRow, setExpandedRow] = useState(null)
  const [filterAgent, setFilterAgent] = useState('')

  useEffect(() => {
    Promise.all([agentApi.list(), taskApi.list()])
      .then(([a, t]) => { setAgents(a); setTasks(t) })
      .finally(() => setLoading(false))
  }, [])

  const loadSessions = (agentId) => {
    if (!agentId) return
    evalApi.byAgent(agentId).then(setSessions)
  }

  useEffect(() => { if (filterAgent) loadSessions(filterAgent) }, [filterAgent])

  const runEval = async () => {
    if (!selAgent || !selTask) return toast.error('Select agent and task')
    setRunning(true); setLastResult(null)
    try {
      const payload = { agentId: +selAgent, taskId: +selTask }
      if (agentOutput.trim()) payload.agentOutput = agentOutput
      const res = await evalApi.evaluate(payload)
      setLastResult(res)
      toast.success(`Score: ${res.score}/10`)
      if (filterAgent === selAgent) loadSessions(selAgent)
    } catch (e) { toast.error(String(e)) }
    finally { setRunning(false) }
  }

  const runBatch = async () => {
    if (!batchAgent || batchTasks.length === 0) return toast.error('Select agent and at least one task')
    setBatchRunning(true); setBatchResults([])
    try {
      const res = await evalApi.batch(+batchAgent, batchTasks.map(Number))
      setBatchResults(res)
      toast.success(`Batch complete: ${res.length} evaluations`)
    } catch (e) { toast.error(String(e)) }
    finally { setBatchRunning(false) }
  }

  const toggleBatchTask = id => {
    setBatchTasks(prev => prev.includes(id) ? prev.filter(x=>x!==id) : [...prev, id])
  }

  const scoreColor = s => s >= 8 ? 'var(--green)' : s >= 6 ? 'var(--cyan)' : s >= 4 ? 'var(--amber)' : 'var(--red)'

  if (loading) return <LoadingState text="Loading evaluation suite..." />

  const avgScore = sessions.length ? (sessions.reduce((a,s)=>a+(s.score??0),0)/sessions.length).toFixed(2) : '—'
  const passed   = sessions.filter(s=>(s.score??0)>=7).length

  return (
    <div className="page-container animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Evaluation Suite</h1>
          <p className="page-subtitle">// Run agents against tasks — scored by Gemini Flash teacher model</p>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>

        {/* Single Eval */}
        <div className="card">
          <div className="card-header"><Play size={14} color="var(--cyan)"/><span className="card-title">Single Evaluation</span></div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label">Agent</label>
              <select className="form-select" value={selAgent} onChange={e=>setSelAgent(e.target.value)}>
                <option value="">Select agent...</option>
                {agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Task</label>
              <select className="form-select" value={selTask} onChange={e=>setSelTask(e.target.value)}>
                <option value="">Select task...</option>
                {tasks.map(t=><option key={t.id} value={t.id}>[{t.difficulty}] {t.title}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Agent Output (optional — leave blank to call agent)</label>
              <textarea className="form-textarea" placeholder="Paste agent output here, or leave blank to call the agent endpoint automatically..." value={agentOutput} onChange={e=>setAgentOutput(e.target.value)} style={{minHeight:80}}/>
            </div>
            <button className="btn btn-cyan btn-lg" style={{width:'100%'}} onClick={runEval} disabled={running}>
              {running ? <><div className="spinner" style={{width:14,height:14}}/> Evaluating...</> : <><Play size={13}/> Run Evaluation</>}
            </button>

            {lastResult && (
              <div style={{marginTop:20, animation:'slideUp 0.3s ease'}}>
                <div className="section-divider"><span>Result</span></div>
                <div style={{display:'flex',alignItems:'center',gap:16,marginBottom:12}}>
                  <div style={{fontFamily:'var(--font-display)',fontSize:'2rem',fontWeight:700,color:scoreColor(lastResult.score)}}>
                    {lastResult.score}
                  </div>
                  <div style={{flex:1}}><ScoreBar score={lastResult.score}/></div>
                </div>
                {lastResult.mistakes && <>
                  <div className="form-label" style={{marginBottom:6}}>Mistakes</div>
                  <div className="terminal" style={{color:'var(--amber)',marginBottom:12,fontSize:'0.68rem'}}>{lastResult.mistakes}</div>
                </>}
                {lastResult.suggestions && <>
                  <div className="form-label" style={{marginBottom:6}}>Suggestions</div>
                  <div className="terminal" style={{color:'var(--cyan)',fontSize:'0.68rem'}}>{lastResult.suggestions}</div>
                </>}
              </div>
            )}
          </div>
        </div>

        {/* Batch Eval */}
        <div className="card">
          <div className="card-header"><Layers size={14} color="var(--amber)"/><span className="card-title">Batch Evaluation</span></div>
          <div className="card-body">
            <div className="form-group">
              <label className="form-label">Agent</label>
              <select className="form-select" value={batchAgent} onChange={e=>setBatchAgent(e.target.value)}>
                <option value="">Select agent...</option>
                {agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Select Tasks ({batchTasks.length} selected)</label>
              <div style={{maxHeight:180,overflowY:'auto',border:'1px solid var(--border-panel)',borderRadius:4,background:'var(--bg-deep)'}}>
                {tasks.map(t=>(
                  <label key={t.id} style={{display:'flex',alignItems:'center',gap:10,padding:'8px 12px',cursor:'pointer',borderBottom:'1px solid var(--border-panel)',fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-secondary)'}}>
                    <input type="checkbox" checked={batchTasks.includes(String(t.id))} onChange={()=>toggleBatchTask(String(t.id))}
                      style={{accentColor:'var(--cyan)'}}/>
                    <span style={{color:'var(--text-muted)'}}>[{t.difficulty}]</span> {t.title}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex gap-8">
              <button className="btn btn-ghost btn-sm" onClick={()=>setBatchTasks(tasks.map(t=>String(t.id)))}>All</button>
              <button className="btn btn-ghost btn-sm" onClick={()=>setBatchTasks([])}>None</button>
            </div>
            <button className="btn btn-amber" style={{width:'100%',marginTop:12}} onClick={runBatch} disabled={batchRunning}>
              {batchRunning ? <><div className="spinner" style={{width:14,height:14}}/> Running batch...</> : <><Layers size={13}/> Run Batch</>}
            </button>

            {batchResults.length > 0 && (
              <div style={{marginTop:16}}>
                <div className="section-divider"><span>Batch Results</span></div>
                {batchResults.map((r,i)=>(
                  <div key={i} style={{display:'flex',alignItems:'center',gap:12,marginBottom:8}}>
                    <span style={{fontFamily:'var(--font-mono)',fontSize:'0.65rem',color:'var(--text-muted)',minWidth:80,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.taskTitle ?? `Task #${i+1}`}</span>
                    <div style={{flex:1}}><ScoreBar score={r.score??0}/></div>
                  </div>
                ))}
                <div style={{fontFamily:'var(--font-mono)',fontSize:'0.65rem',color:'var(--cyan)',marginTop:8}}>
                  Avg: {(batchResults.reduce((a,r)=>a+(r.score??0),0)/batchResults.length).toFixed(2)} / 10
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Session history */}
      <div className="card">
        <div className="card-header">
          <RefreshCw size={14} color="var(--purple)"/>
          <span className="card-title">Session History</span>
          <div style={{marginLeft:'auto',display:'flex',gap:10,alignItems:'center'}}>
            <select className="form-select" style={{width:180}} value={filterAgent} onChange={e=>setFilterAgent(e.target.value)}>
              <option value="">Select agent to view...</option>
              {agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            {filterAgent && (
              <div className="flex gap-8">
                <StatCard label="Sessions" value={sessions.length} accent="var(--purple)" style={{padding:'8px 12px'}}/>
                <StatCard label="Avg Score" value={avgScore} accent="var(--cyan)" style={{padding:'8px 12px'}}/>
                <StatCard label="Passed" value={passed} accent="var(--green)" style={{padding:'8px 12px'}}/>
              </div>
            )}
          </div>
        </div>
        <div className="card-body" style={{padding:0}}>
          {!filterAgent ? (
            <EmptyState icon="◉" text="Select an agent above to view evaluation history"/>
          ) : sessions.length === 0 ? (
            <EmptyState icon="◈" text="No sessions yet for this agent"/>
          ) : (
            <table>
              <thead>
                <tr><th>Session</th><th>Task</th><th>Score</th><th>Status</th><th>Date</th><th></th></tr>
              </thead>
              <tbody>
                {sessions.map(s=>(
                  <>
                    <tr key={s.id} style={{cursor:'pointer'}} onClick={()=>setExpandedRow(expandedRow===s.id?null:s.id)}>
                      <td className="text-muted">#{s.id}</td>
                      <td style={{color:'var(--text-primary)'}}>{s.taskTitle ?? '—'}</td>
                      <td style={{minWidth:160}}><ScoreBar score={s.score??0}/></td>
                      <td><StatusBadge status={s.status}/></td>
                      <td className="text-muted">{s.evaluatedAt ? new Date(s.evaluatedAt).toLocaleDateString() : '—'}</td>
                      <td>{expandedRow===s.id ? <ChevronUp size={13} color="var(--text-muted)"/> : <ChevronDown size={13} color="var(--text-muted)"/>}</td>
                    </tr>
                    {expandedRow===s.id && (
                      <tr key={`exp-${s.id}`}>
                        <td colSpan={6} style={{padding:'12px 16px',background:'var(--bg-deep)'}}>
                          {s.agentOutput && <><div className="form-label" style={{marginBottom:4}}>Agent Output</div><div className="terminal" style={{marginBottom:10,fontSize:'0.68rem'}}>{s.agentOutput}</div></>}
                          {s.mistakes && <><div className="form-label" style={{marginBottom:4}}>Mistakes</div><div className="terminal" style={{color:'var(--amber)',marginBottom:10,fontSize:'0.68rem'}}>{s.mistakes}</div></>}
                          {s.suggestions && <><div className="form-label" style={{marginBottom:4}}>Suggestions</div><div className="terminal" style={{color:'var(--cyan)',fontSize:'0.68rem'}}>{s.suggestions}</div></>}
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
