import { useEffect, useState } from 'react'
import { taskApi } from '../api'
import { StatusBadge, LoadingState, EmptyState, Modal, StatCard } from '../components/UI'
import toast from 'react-hot-toast'
import { Plus, Trash2, Sparkles, RefreshCw } from 'lucide-react'

const TASK_TYPES = ['CODING','REASONING','QA','MATH','LOGICAL','MCQ','SUMMARIZATION','CLASSIFICATION','TRANSLATION','CREATIVE','SCENARIO','GAME']
const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD', 'EXPERT']

const BLANK_MANUAL = { title: '', description: '', inputData: '', expectedOutput: '', taskType: 'CODING', difficulty: 'MEDIUM', maxScore: 10 }
const BLANK_GEN    = { taskType: 'CODING', difficulty: 'MEDIUM', topic: '', count: 3 }

export default function Tasks() {
  const [tasks, setTasks]           = useState([])
  const [loading, setLoading]       = useState(true)
  const [showManual, setShowManual] = useState(false)
  const [showGen, setShowGen]       = useState(false)
  const [form, setForm]             = useState(BLANK_MANUAL)
  const [gen, setGen]               = useState(BLANK_GEN)
  const [saving, setSaving]         = useState(false)
  const [generating, setGenerating] = useState(false)
  const [filterType, setFilterType] = useState('')
  const [filterDiff, setFilterDiff] = useState('')
  const [detail, setDetail]         = useState(null)

  const load = () => {
    setLoading(true)
    taskApi.list().then(d => setTasks(Array.isArray(d) ? d : [])).finally(() => setLoading(false))
  }
  useEffect(load, [])

  const saveManual = async () => {
    if (!form.title || !form.inputData) return toast.error('Title and input data are required')
    setSaving(true)
    try {
      await taskApi.create(form)
      toast.success('Task created')
      setShowManual(false); setForm(BLANK_MANUAL); load()
    } catch (e) { toast.error(String(e)) }
    finally { setSaving(false) }
  }

  const generate = async () => {
    if (!gen.topic.trim()) return toast.error('Topic is required')
    setGenerating(true)
    try {
      const result = await taskApi.generate(gen)
      toast.success(`Generated ${Array.isArray(result) ? result.length : 0} tasks via Gemini!`)
      setShowGen(false); setGen(BLANK_GEN); load()
    } catch (e) { toast.error(String(e)) }
    finally { setGenerating(false) }
  }

  const remove = async (id, title) => {
    if (!confirm(`Delete task "${title}"?`)) return
    try { await taskApi.delete(id); toast.success('Task deleted'); load() }
    catch (e) { toast.error(String(e)) }
  }

  const visible = tasks.filter(t =>
    (!filterType || t.taskType === filterType) &&
    (!filterDiff || t.difficulty === filterDiff)
  )

  const diffColor = d => ({ EASY:'var(--green)', MEDIUM:'var(--amber)', HARD:'var(--red)', EXPERT:'var(--purple)' }[d] ?? 'var(--text-muted)')

  return (
    <div className="page-container animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Task Engine</h1>
          <p className="page-subtitle">// Manage challenge tasks — manual or AI-generated via Gemini Flash</p>
        </div>
        <div className="flex gap-8">
          <button className="btn btn-sm" style={{ background:'rgba(191,95,255,0.1)', borderColor:'var(--purple)', color:'var(--purple)', border:'1px solid' }} onClick={() => setShowGen(true)}>
            <Sparkles size={12}/> AI Generate
          </button>
          <button className="btn btn-cyan" onClick={() => setShowManual(true)}>
            <Plus size={13}/> Add Manual
          </button>
        </div>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <StatCard label="Total Tasks"   value={tasks.length}                                        accent="var(--purple)" />
        <StatCard label="Coding"        value={tasks.filter(t=>t.taskType==='CODING').length}       accent="var(--cyan)" />
        <StatCard label="Hard / Expert" value={tasks.filter(t=>['HARD','EXPERT'].includes(t.difficulty)).length} accent="var(--red)" />
        <StatCard label="Easy / Medium" value={tasks.filter(t=>['EASY','MEDIUM'].includes(t.difficulty)).length} accent="var(--green)" />
      </div>

      {/* Filters */}
      <div className="flex gap-12" style={{ marginBottom: 20, flexWrap:'wrap', alignItems:'center' }}>
        <select className="form-select" style={{ width: 180 }} value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="">All Types</option>
          {TASK_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
        <select className="form-select" style={{ width: 160 }} value={filterDiff} onChange={e => setFilterDiff(e.target.value)}>
          <option value="">All Difficulties</option>
          {DIFFICULTIES.map(d => <option key={d}>{d}</option>)}
        </select>
        <button className="btn btn-ghost btn-sm" onClick={() => { setFilterType(''); setFilterDiff('') }}>Clear</button>
        <button className="btn btn-ghost btn-sm" onClick={load}><RefreshCw size={11}/></button>
        <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.65rem', color:'var(--text-muted)' }}>
          {visible.length} / {tasks.length} tasks
        </span>
      </div>

      {loading ? <LoadingState text="Loading task database..." /> : (
        visible.length === 0
          ? <EmptyState icon="◈" text="No tasks found. Generate some with Gemini or add manually." />
          : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>ID</th><th>Title</th><th>Type</th><th>Difficulty</th><th>Max Score</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {visible.map(t => (
                    <tr key={t.id}>
                      <td className="text-muted">#{t.id}</td>
                      <td>
                        <button onClick={() => setDetail(t)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text-primary)', fontFamily:'var(--font-mono)', fontSize:'0.75rem', textAlign:'left' }}>
                          {t.title}
                        </button>
                      </td>
                      <td><span className="badge badge-purple">{t.taskType}</span></td>
                      <td>
                        <span className="badge" style={{ borderColor: diffColor(t.difficulty)+'60', color: diffColor(t.difficulty), background: diffColor(t.difficulty)+'12' }}>
                          {t.difficulty}
                        </span>
                      </td>
                      <td style={{ color:'var(--cyan)' }}>{t.maxScore ?? 10}</td>
                      <td>
                        <div className="flex gap-8">
                          <button className="btn btn-ghost btn-sm" onClick={() => setDetail(t)}>View</button>
                          <button className="btn btn-red btn-sm" onClick={() => remove(t.id, t.title)}><Trash2 size={11}/></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
      )}

      {/* Manual Create Modal */}
      {showManual && (
        <Modal title="Create Task Manually" onClose={() => setShowManual(false)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setShowManual(false)}>Cancel</button>
            <button className="btn btn-cyan" onClick={saveManual} disabled={saving}>{saving ? 'Saving...' : 'Create Task'}</button>
          </>}
        >
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input className="form-input" placeholder="Binary Search Implementation" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))}/>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input className="form-input" placeholder="Optional description..." value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))}/>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Task Type</label>
              <select className="form-select" value={form.taskType} onChange={e=>setForm(f=>({...f,taskType:e.target.value}))}>
                {TASK_TYPES.map(t=><option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Difficulty</label>
              <select className="form-select" value={form.difficulty} onChange={e=>setForm(f=>({...f,difficulty:e.target.value}))}>
                {DIFFICULTIES.map(d=><option key={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Input / Question *</label>
            <textarea className="form-textarea" placeholder="Implement a function that performs binary search..." value={form.inputData} onChange={e=>setForm(f=>({...f,inputData:e.target.value}))}/>
          </div>
          <div className="form-group">
            <label className="form-label">Correct Answer / Rubric</label>
            <textarea className="form-textarea" placeholder="Expected answer or evaluation rubric..." value={form.expectedOutput} onChange={e=>setForm(f=>({...f,expectedOutput:e.target.value}))} style={{minHeight:80}}/>
          </div>
          <div className="form-group">
            <label className="form-label">Max Score</label>
            <input type="number" className="form-input" value={form.maxScore} min={1} max={10} onChange={e=>setForm(f=>({...f,maxScore:+e.target.value}))}/>
          </div>
        </Modal>
      )}

      {/* AI Generate Modal */}
      {showGen && (
        <Modal title="AI Task Generation — Gemini Flash" onClose={() => setShowGen(false)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setShowGen(false)}>Cancel</button>
            <button className="btn btn-sm" style={{background:'rgba(191,95,255,0.1)',borderColor:'var(--purple)',color:'var(--purple)',border:'1px solid'}} onClick={generate} disabled={generating}>
              {generating ? <><div className="spinner" style={{width:12,height:12}}/> Generating...</> : <><Sparkles size={12}/> Generate</>}
            </button>
          </>}
        >
          <div style={{background:'rgba(191,95,255,0.08)',border:'1px solid rgba(191,95,255,0.2)',borderRadius:4,padding:'10px 14px',marginBottom:20,fontFamily:'var(--font-mono)',fontSize:'0.7rem',color:'var(--purple)'}}>
            ⚡ Gemini Flash will generate structured tasks as JSON and save them automatically.
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Task Type</label>
              <select className="form-select" value={gen.taskType} onChange={e=>setGen(g=>({...g,taskType:e.target.value}))}>
                {TASK_TYPES.map(t=><option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Difficulty</label>
              <select className="form-select" value={gen.difficulty} onChange={e=>setGen(g=>({...g,difficulty:e.target.value}))}>
                {DIFFICULTIES.map(d=><option key={d}>{d}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Topic / Theme *</label>
            <input className="form-input" placeholder="e.g. recursion, sorting algorithms, graph theory" value={gen.topic} onChange={e=>setGen(g=>({...g,topic:e.target.value}))}/>
          </div>
          <div className="form-group">
            <label className="form-label">Count (1–10)</label>
            <input type="number" className="form-input" value={gen.count} min={1} max={10} onChange={e=>setGen(g=>({...g,count:+e.target.value}))}/>
          </div>
        </Modal>
      )}

      {/* Task Detail Modal */}
      {detail && (
        <Modal title={`Task #${detail.id}`} onClose={() => setDetail(null)}>
          <div style={{marginBottom:12}}>
            <span className="badge badge-purple" style={{marginRight:8}}>{detail.taskType}</span>
            <span className="badge" style={{ borderColor: diffColor(detail.difficulty)+'60', color: diffColor(detail.difficulty), background: diffColor(detail.difficulty)+'12' }}>{detail.difficulty}</span>
          </div>
          <div style={{fontFamily:'var(--font-ui)',fontSize:'1rem',color:'var(--text-primary)',marginBottom:16,fontWeight:600}}>{detail.title}</div>
          {detail.description && <div style={{fontFamily:'var(--font-mono)',fontSize:'0.7rem',color:'var(--text-muted)',marginBottom:16}}>{detail.description}</div>}
          <div className="form-label">Question / Input</div>
          <div className="terminal" style={{marginBottom:16,color:'var(--text-secondary)'}}>{detail.inputData}</div>
          {detail.expectedOutput && <>
            <div className="form-label">Expected Answer</div>
            <div className="terminal" style={{color:'var(--green)'}}>{detail.expectedOutput}</div>
          </>}
        </Modal>
      )}
    </div>
  )
}
