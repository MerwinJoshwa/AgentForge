import { useEffect, useState } from 'react'
import { agentApi, learnApi } from '../api'
import { LoadingState, EmptyState, Card } from '../components/UI'
import toast from 'react-hot-toast'
import { BrainCircuit, Wand2, Database, Download, Search, AlertTriangle } from 'lucide-react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip
} from 'recharts'

export default function Learn() {
  const [agents, setAgents]       = useState([])
  const [selAgent, setSelAgent]   = useState('')
  const [loading, setLoading]     = useState(true)

  const [ragInput, setRagInput]   = useState('')
  const [ragResult, setRagResult] = useState('')
  const [ragLoading, setRagLoading] = useState(false)

  const [prompt, setPrompt]       = useState('')
  const [optimizing, setOptimizing] = useState(false)

  const [weakness, setWeakness]   = useState(null)
  const [weakLoading, setWeakLoading] = useState(false)

  const [datasetStats, setDatasetStats] = useState(null)
  const [building, setBuilding]   = useState(false)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    agentApi.list().then(setAgents).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selAgent) return
    setPrompt(''); setWeakness(null); setRagResult(''); setDatasetStats(null)
    learnApi.getPrompt(selAgent).then(p => typeof p === 'string' ? setPrompt(p) : setPrompt(JSON.stringify(p)))
    learnApi.weakness(selAgent).then(setWeakness).catch(()=>{})
  }, [selAgent])

  const runRag = async () => {
    if (!selAgent || !ragInput.trim()) return toast.error('Select agent and enter input')
    setRagLoading(true); setRagResult('')
    try {
      const res = await learnApi.rag(selAgent, ragInput)
      setRagResult(typeof res === 'string' ? res : JSON.stringify(res, null, 2))
    } catch (e) { toast.error(e) }
    finally { setRagLoading(false) }
  }

  const optimize = async () => {
    if (!selAgent) return toast.error('Select an agent')
    setOptimizing(true)
    try {
      const res = await learnApi.optimize(selAgent)
      const newPrompt = typeof res === 'string' ? res : JSON.stringify(res)
      setPrompt(newPrompt)
      toast.success('Prompt optimized by Gemini!')
    } catch (e) { toast.error(e) }
    finally { setOptimizing(false) }
  }

  const buildDataset = async () => {
    if (!selAgent) return
    setBuilding(true)
    try {
      const res = await learnApi.buildDataset(selAgent)
      setDatasetStats(res)
      toast.success(`Built ${res.newRecords ?? 0} new training records`)
    } catch (e) { toast.error(e) }
    finally { setBuilding(false) }
  }

  const exportDataset = async (openai = false) => {
    if (!selAgent) return
    setExporting(true)
    try {
      const res = openai ? await learnApi.exportOpenAI(selAgent) : await learnApi.export(selAgent)
      toast.success(`Exported! Path: ${typeof res === 'string' ? res : 'Done'}`)
    } catch (e) { toast.error(e) }
    finally { setExporting(false) }
  }

  const radarData = weakness ? Object.entries(weakness.scoreByTaskType ?? {}).map(([k,v]) => ({
    type: k.replace('_',' '), score: +v.toFixed(1), fullMark: 10
  })) : []

  if (loading) return <LoadingState text="Initializing learning engine..."/>

  return (
    <div className="page-container animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Learning Engine</h1>
          <p className="page-subtitle">// RAG memory, prompt optimization & dataset export</p>
        </div>
        <div className="form-group" style={{margin:0}}>
          <select className="form-select" style={{width:220}} value={selAgent} onChange={e=>setSelAgent(e.target.value)}>
            <option value="">Select Agent...</option>
            {agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
      </div>

      {!selAgent ? (
        <EmptyState icon="◎" text="Select an agent to access the learning engine"/>
      ) : (
        <div style={{display:'flex',flexDirection:'column',gap:20}}>

          {/* Row 1: RAG + Prompt Optimizer */}
          <div className="grid-2">

            {/* RAG */}
            <div className="card">
              <div className="card-header">
                <Search size={14} color="var(--cyan)"/>
                <span className="card-title">RAG Enhanced Prompt</span>
              </div>
              <div className="card-body">
                <p style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-muted)',marginBottom:14,lineHeight:1.8}}>
                  Builds a context-enriched prompt using the agent's past failures and mistakes as RAG memory.
                </p>
                <div className="form-group">
                  <label className="form-label">Current Task Input</label>
                  <textarea className="form-textarea" style={{minHeight:80}} placeholder="Enter the new task input..." value={ragInput} onChange={e=>setRagInput(e.target.value)}/>
                </div>
                <button className="btn btn-cyan" style={{width:'100%'}} onClick={runRag} disabled={ragLoading}>
                  {ragLoading ? <><div className="spinner" style={{width:12,height:12}}/> Building RAG prompt...</> : <><Search size={12}/> Build RAG Prompt</>}
                </button>
                {ragResult && (
                  <div style={{marginTop:14}}>
                    <div className="form-label" style={{marginBottom:6}}>Enhanced Prompt</div>
                    <div className="terminal" style={{maxHeight:200,overflowY:'auto',fontSize:'0.68rem'}}>{ragResult}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Prompt Optimizer */}
            <div className="card">
              <div className="card-header">
                <Wand2 size={14} color="var(--purple)"/>
                <span className="card-title">Prompt Optimizer</span>
              </div>
              <div className="card-body">
                <p style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-muted)',marginBottom:14,lineHeight:1.8}}>
                  Analyzes failure patterns and uses Gemini Flash to generate an improved system prompt automatically.
                </p>
                <div className="form-group">
                  <label className="form-label">Current Active System Prompt</label>
                  <textarea className="form-textarea" style={{minHeight:120}} value={prompt} readOnly placeholder="No custom prompt set yet — click Optimize to generate one."/>
                </div>
                <button className="btn btn-purple" style={{width:'100%',background:'rgba(191,95,255,0.1)',borderColor:'var(--purple)',color:'var(--purple)'}} onClick={optimize} disabled={optimizing}>
                  {optimizing ? <><div className="spinner" style={{width:12,height:12}}/> Optimizing via Gemini...</> : <><Wand2 size={12}/> Optimize Prompt</>}
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Weakness radar + Dataset */}
          <div className="grid-2">

            {/* Weakness Analysis */}
            <div className="card">
              <div className="card-header">
                <AlertTriangle size={14} color="var(--amber)"/>
                <span className="card-title">Weakness Analysis</span>
              </div>
              <div className="card-body">
                {weakness ? (
                  <>
                    <div style={{display:'flex',gap:16,flexWrap:'wrap',marginBottom:16}}>
                      {[
                        {label:'Avg Score',   value: weakness.avgScore?.toFixed(2) ?? '—', color:'var(--cyan)'},
                        {label:'Total Evals', value: weakness.totalEvaluations ?? 0,        color:'var(--text-primary)'},
                        {label:'Pass Rate',   value: weakness.passRate ?? '—',              color:'var(--green)'},
                      ].map(s=>(
                        <div key={s.label} style={{fontFamily:'var(--font-mono)',fontSize:'0.7rem'}}>
                          <div style={{color:'var(--text-muted)',fontSize:'0.6rem',marginBottom:2}}>{s.label}</div>
                          <div style={{color:s.color,fontFamily:'var(--font-display)',fontSize:'1.1rem',fontWeight:700}}>{s.value}</div>
                        </div>
                      ))}
                    </div>
                    {radarData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={200}>
                        <RadarChart data={radarData}>
                          <PolarGrid stroke="rgba(255,170,0,0.1)"/>
                          <PolarAngleAxis dataKey="type" tick={{fontFamily:'var(--font-mono)',fontSize:9,fill:'var(--text-muted)'}}/>
                          <Radar dataKey="score" stroke="var(--amber)" fill="var(--amber)" fillOpacity={0.15}/>
                          <Tooltip contentStyle={{background:'var(--bg-panel)',border:'1px solid var(--border)',fontFamily:'var(--font-mono)',fontSize:'0.7rem'}}/>
                        </RadarChart>
                      </ResponsiveContainer>
                    ) : (
                      <EmptyState icon="◈" text="No task type data yet"/>
                    )}
                    {weakness.recentScores?.length > 0 && (
                      <div style={{marginTop:8}}>
                        <div className="form-label" style={{marginBottom:6}}>Recent Scores</div>
                        <div style={{display:'flex',gap:6}}>
                          {weakness.recentScores.map((s,i)=>(
                            <span key={i} style={{
                              fontFamily:'var(--font-display)',fontSize:'0.8rem',fontWeight:700,
                              color: s>=8?'var(--green)':s>=6?'var(--cyan)':s>=4?'var(--amber)':'var(--red)'
                            }}>{s}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <EmptyState icon="◈" text="No evaluation data available yet"/>
                )}
              </div>
            </div>

            {/* Dataset Builder */}
            <div className="card">
              <div className="card-header">
                <Database size={14} color="var(--green)"/>
                <span className="card-title">Dataset Builder</span>
              </div>
              <div className="card-body">
                <p style={{fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--text-muted)',marginBottom:16,lineHeight:1.8}}>
                  Convert evaluation sessions into training data. Export as HuggingFace JSONL or OpenAI messages format.
                </p>
                <button className="btn btn-green" style={{width:'100%',marginBottom:10,background:'rgba(0,255,136,0.08)',borderColor:'var(--green)',color:'var(--green)'}} onClick={buildDataset} disabled={building}>
                  {building ? <><div className="spinner" style={{width:12,height:12}}/> Building...</> : <><Database size={12}/> Build Dataset from Sessions</>}
                </button>
                {datasetStats && (
                  <div style={{background:'var(--green-ghost)',border:'1px solid rgba(0,255,136,0.2)',borderRadius:4,padding:'8px 12px',marginBottom:12,fontFamily:'var(--font-mono)',fontSize:'0.68rem',color:'var(--green)'}}>
                    ✓ {datasetStats.newRecords} new records • {datasetStats.totalUnexported} unexported total
                  </div>
                )}
                <div className="section-divider"><span>Export</span></div>
                <div className="flex gap-8" style={{flexWrap:'wrap'}}>
                  <button className="btn btn-cyan" style={{flex:1}} onClick={()=>exportDataset(false)} disabled={exporting}>
                    <Download size={12}/> HuggingFace JSONL
                  </button>
                  <button className="btn btn-ghost" style={{flex:1}} onClick={()=>exportDataset(true)} disabled={exporting}>
                    <Download size={12}/> OpenAI Format
                  </button>
                </div>
                <div style={{marginTop:16,fontFamily:'var(--font-mono)',fontSize:'0.63rem',color:'var(--text-muted)',lineHeight:1.8}}>
                  <div>• <span style={{color:'var(--cyan)'}}>STANDARD</span> — good answers (score ≥ 7)</div>
                  <div>• <span style={{color:'var(--amber)'}}>FEEDBACK</span> — corrected failures (score &lt; 7)</div>
                  <div>• <span style={{color:'var(--purple)'}}>CONTRASTIVE</span> — wrong vs correct pairs</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
