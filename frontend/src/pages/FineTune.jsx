import { useEffect, useState } from 'react'
import { agentApi, ftApi } from '../api'
import { StatusBadge, LoadingState, EmptyState, StatCard } from '../components/UI'
import toast from 'react-hot-toast'
import { Cpu, Play, RefreshCw, FileDown } from 'lucide-react'

const METHODS = ['LoRA', 'Full', 'QLoRA', 'Adapter']
const BLANK = { agentId: '', epochs: 3, learningRate: 0.00002, method: 'LoRA', batchSize: 4, exportOnly: false }

export default function FineTune() {
  const [agents, setAgents]   = useState([])
  const [jobs, setJobs]       = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm]       = useState(BLANK)
  const [triggering, setTriggering] = useState(false)
  const [filterAgent, setFilterAgent] = useState('')

  const loadJobs = () => ftApi.all().then(setJobs)

  useEffect(() => {
    Promise.all([agentApi.list(), ftApi.all()])
      .then(([a, j]) => { setAgents(a); setJobs(j) })
      .finally(() => setLoading(false))
  }, [])

  const trigger = async () => {
    if (!form.agentId) return toast.error('Select an agent')
    setTriggering(true)
    try {
      const payload = { ...form, agentId: +form.agentId, learningRate: +form.learningRate, epochs: +form.epochs, batchSize: +form.batchSize }
      await ftApi.trigger(payload)
      toast.success(form.exportOnly ? 'Dataset exported!' : 'Fine-tuning job queued!')
      setForm(BLANK); loadJobs()
    } catch (e) { toast.error(String(e)) }
    finally { setTriggering(false) }
  }

  const statusIcon = s => ({
    QUEUED: '⏳', RUNNING: '🔄', COMPLETED: '✅', FAILED: '❌'
  }[s] ?? '◈')

  const visible = filterAgent ? jobs.filter(j => String(j.agentId) === filterAgent) : jobs
  const running = jobs.filter(j => j.status === 'RUNNING').length
  const completed = jobs.filter(j => j.status === 'COMPLETED').length
  const failed = jobs.filter(j => j.status === 'FAILED').length

  if (loading) return <LoadingState text="Loading fine-tuning pipeline..."/>

  return (
    <div className="page-container animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Fine-Tuning Pipeline</h1>
          <p className="page-subtitle">// LoRA / PEFT training via HuggingFace — auto-triggered at 50+ records</p>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={loadJobs}><RefreshCw size={12}/> Refresh</button>
      </div>

      <div className="stat-grid" style={{gridTemplateColumns:'repeat(4,1fr)'}}>
        <StatCard label="Total Jobs"  value={jobs.length}  accent="var(--cyan)"/>
        <StatCard label="Running"     value={running}       accent="var(--amber)"/>
        <StatCard label="Completed"   value={completed}     accent="var(--green)"/>
        <StatCard label="Failed"      value={failed}        accent="var(--red)"/>
      </div>

      <div className="grid-2" style={{marginBottom:24}}>

        {/* Trigger Form */}
        <div className="card">
          <div className="card-header"><Cpu size={14} color="var(--red)"/><span className="card-title">Trigger Fine-Tuning Job</span></div>
          <div className="card-body">
            <div style={{background:'var(--red-ghost)',border:'1px solid rgba(255,51,102,0.2)',borderRadius:4,padding:'10px 14px',marginBottom:18,fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--red)'}}>
              ⚡ Arena auto-generates a Python LoRA training script and executes it as a subprocess.
              Install: <code>pip install transformers datasets peft torch accelerate</code>
            </div>

            <div className="form-group">
              <label className="form-label">Agent *</label>
              <select className="form-select" value={form.agentId} onChange={e=>setForm(f=>({...f,agentId:e.target.value}))}>
                <option value="">Select agent...</option>
                {agents.map(a=><option key={a.id} value={a.id}>{a.name} (v{a.version})</option>)}
              </select>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Method</label>
                <select className="form-select" value={form.method} onChange={e=>setForm(f=>({...f,method:e.target.value}))}>
                  {METHODS.map(m=><option key={m}>{m}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Epochs</label>
                <input type="number" className="form-input" value={form.epochs} min={1} max={20} onChange={e=>setForm(f=>({...f,epochs:+e.target.value}))}/>
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Learning Rate</label>
                <input type="number" className="form-input" value={form.learningRate} step="0.00001" onChange={e=>setForm(f=>({...f,learningRate:+e.target.value}))}/>
              </div>
              <div className="form-group">
                <label className="form-label">Batch Size</label>
                <input type="number" className="form-input" value={form.batchSize} min={1} max={32} onChange={e=>setForm(f=>({...f,batchSize:+e.target.value}))}/>
              </div>
            </div>

            <label style={{display:'flex',alignItems:'center',gap:10,cursor:'pointer',fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-secondary)',marginBottom:18}}>
              <input type="checkbox" checked={form.exportOnly} onChange={e=>setForm(f=>({...f,exportOnly:e.target.checked}))} style={{accentColor:'var(--cyan)'}}/>
              Export dataset only (skip Python training)
            </label>

            <button className="btn btn-red" style={{width:'100%'}} onClick={trigger} disabled={triggering}>
              {triggering
                ? <><div className="spinner" style={{width:14,height:14}}/> Triggering...</>
                : form.exportOnly
                  ? <><FileDown size={13}/> Export Dataset</>
                  : <><Play size={13}/> Start Fine-Tuning</>}
            </button>
          </div>
        </div>

        {/* Auto-scheduler info */}
        <div className="card">
          <div className="card-header"><RefreshCw size={14} color="var(--green)"/><span className="card-title">Auto Scheduler</span></div>
          <div className="card-body">
            <div style={{fontFamily:'var(--font-mono)',fontSize:'0.7rem',lineHeight:2,color:'var(--text-secondary)'}}>
              <div style={{marginBottom:16}}>
                <span style={{color:'var(--green)'}}>●</span> Auto fine-tune triggers every <span style={{color:'var(--cyan)'}}>1 hour</span>
              </div>
              <div style={{background:'var(--bg-deep)',borderRadius:4,padding:'12px 16px',border:'1px solid var(--border-panel)'}}>
                <div style={{marginBottom:8}}><span style={{color:'var(--text-muted)'}}>Trigger threshold:</span> <span style={{color:'var(--amber)'}}>50 unexported records</span></div>
                <div style={{marginBottom:8}}><span style={{color:'var(--text-muted)'}}>Dataset rebuild:</span> <span style={{color:'var(--cyan)'}}>every 6 hours</span></div>
                <div><span style={{color:'var(--text-muted)'}}>After success:</span> <span style={{color:'var(--green)'}}>agent version bumped</span></div>
              </div>
              <div style={{marginTop:20,color:'var(--text-muted)',fontSize:'0.65rem'}}>
                Training script auto-generated at:<br/>
                <code style={{color:'var(--purple)'}}>./exports/scripts/finetune_*.py</code>
              </div>
              <div style={{marginTop:12,color:'var(--text-muted)',fontSize:'0.65rem'}}>
                Model saved at:<br/>
                <code style={{color:'var(--purple)'}}>./exports/models/agent_[id]_[timestamp]/</code>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Jobs table */}
      <div className="card">
        <div className="card-header">
          <Cpu size={14} color="var(--cyan)"/>
          <span className="card-title">Job History</span>
          <div style={{marginLeft:'auto'}}>
            <select className="form-select" style={{width:180}} value={filterAgent} onChange={e=>setFilterAgent(e.target.value)}>
              <option value="">All Agents</option>
              {agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
        </div>
        <div className="card-body" style={{padding:0}}>
          {visible.length === 0 ? (
            <EmptyState icon="◎" text="No fine-tuning jobs yet"/>
          ) : (
            <table>
              <thead>
                <tr><th>Job</th><th>Agent</th><th>Status</th><th>Dataset</th><th>Args</th><th>Duration</th><th>Model Path</th></tr>
              </thead>
              <tbody>
                {visible.map(j=>{
                  let args = {}
                  try { args = JSON.parse(j.trainingArgs ?? '{}') } catch {}
                  const dur = j.startedAt && j.completedAt
                    ? Math.round((new Date(j.completedAt)-new Date(j.startedAt))/1000) + 's'
                    : '—'
                  return (
                    <tr key={j.id}>
                      <td className="text-muted">#{j.id}</td>
                      <td style={{color:'var(--text-primary)'}}>{j.agentName}</td>
                      <td>{statusIcon(j.status)} <StatusBadge status={j.status}/></td>
                      <td style={{color:'var(--cyan)'}}>{j.datasetSize} records</td>
                      <td style={{fontSize:'0.65rem',color:'var(--text-muted)'}}>
                        {args.method ?? '—'} • {args.epochs ?? '—'} epochs
                      </td>
                      <td className="text-muted">{dur}</td>
                      <td style={{fontSize:'0.6rem',color:'var(--purple)',maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                        {j.modelPath ? j.modelPath.split('/').pop() : j.errorMessage ? <span style={{color:'var(--red)'}}>{j.errorMessage.slice(0,40)}</span> : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
