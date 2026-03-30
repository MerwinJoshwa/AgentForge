import { useEffect, useState } from 'react'
import { agentApi } from '../api'
import { StatusBadge, LoadingState, EmptyState, Modal, StatCard } from '../components/UI'
import toast from 'react-hot-toast'
import { Plus, Trash2, Zap, RefreshCw, ChevronRight } from 'lucide-react'

const BLANK = { name: '', description: '', endpointUrl: '', agentType: 'API', systemPrompt: '' }

export default function Agents() {
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(BLANK)
  const [saving, setSaving] = useState(false)
  const [inferModal, setInferModal] = useState(null)
  const [inferInput, setInferInput] = useState('')
  const [inferResult, setInferResult] = useState('')
  const [inferring, setInferring] = useState(false)
  const [editId, setEditId] = useState(null)

  const load = () => {
    setLoading(true)
    agentApi.list().then(setAgents).finally(() => setLoading(false))
  }
  useEffect(load, [])

  const save = async () => {
    if (!form.name || !form.endpointUrl) return toast.error('Name and endpoint URL required')
    setSaving(true)
    try {
      if (editId) { await agentApi.update(editId, form); toast.success('Agent updated') }
      else        { await agentApi.create(form);          toast.success('Agent registered') }
      setShowModal(false); setForm(BLANK); setEditId(null); load()
    } catch (e) { toast.error(e) }
    finally { setSaving(false) }
  }

  const remove = async (id, name) => {
    if (!confirm(`Delete agent "${name}"?`)) return
    try { await agentApi.delete(id); toast.success('Agent deleted'); load() }
    catch (e) { toast.error(e) }
  }

  const openEdit = a => {
    setForm({ name: a.name, description: a.description ?? '', endpointUrl: a.endpointUrl ?? '', agentType: a.agentType, systemPrompt: '' })
    setEditId(a.id); setShowModal(true)
  }

  const runInfer = async () => {
    if (!inferInput.trim()) return
    setInferring(true); setInferResult('')
    try {
      const res = await agentApi.infer(inferModal.id, inferInput)
      setInferResult(typeof res === 'string' ? res : JSON.stringify(res, null, 2))
    } catch (e) { setInferResult(`ERROR: ${e}`) }
    finally { setInferring(false) }
  }

  return (
    <div className="page-container animate-fade">
      <div className="page-header">
        <div>
          <h1 className="page-title">Registered Agents</h1>
          <p className="page-subtitle">// Deploy and manage small AI agents in the training arena</p>
        </div>
        <button className="btn btn-cyan" onClick={() => { setForm(BLANK); setEditId(null); setShowModal(true) }}>
          <Plus size={13} /> Register Agent
        </button>
      </div>

      {/* Stats row */}
      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <StatCard label="Total Agents"  value={agents.length}                              accent="var(--cyan)" />
        <StatCard label="Active"        value={agents.filter(a=>a.status==='ACTIVE').length} accent="var(--green)" />
        <StatCard label="In Training"   value={agents.filter(a=>a.status==='TRAINING').length} accent="var(--amber)" />
      </div>

      {loading ? <LoadingState text="Scanning agents..." /> : (
        agents.length === 0
          ? <EmptyState icon="◉" text="No agents registered. Click 'Register Agent' to begin." />
          : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th><th>Name</th><th>Type</th><th>Status</th>
                    <th>Version</th><th>Endpoint</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map(a => (
                    <tr key={a.id}>
                      <td className="text-muted">#{a.id}</td>
                      <td style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{a.name}</td>
                      <td><span className="badge badge-purple">{a.agentType}</span></td>
                      <td><StatusBadge status={a.status} /></td>
                      <td><span className="badge badge-cyan">v{a.version}</span></td>
                      <td style={{ color: 'var(--text-muted)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {a.endpointUrl ?? '—'}
                      </td>
                      <td>
                        <div style={{ display:'flex', gap:6 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(a)}>Edit</button>
                          <button className="btn btn-cyan btn-sm" onClick={() => { setInferModal(a); setInferInput(''); setInferResult('') }}>
                            <Zap size={11}/> Test
                          </button>
                          <button className="btn btn-red btn-sm" onClick={() => remove(a.id, a.name)}>
                            <Trash2 size={11}/>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
      )}

      {/* Register / Edit Modal */}
      {showModal && (
        <Modal
          title={editId ? 'Edit Agent' : 'Register New Agent'}
          onClose={() => setShowModal(false)}
          footer={<>
            <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-cyan" onClick={save} disabled={saving}>
              {saving ? 'Saving...' : editId ? 'Update' : 'Register'}
            </button>
          </>}
        >
          <div className="form-group">
            <label className="form-label">Agent Name *</label>
            <input className="form-input" placeholder="MySmallBot" value={form.name} onChange={e => setForm(f=>({...f, name: e.target.value}))} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input className="form-input" placeholder="Fine-tuned GPT-2 for coding tasks" value={form.description} onChange={e => setForm(f=>({...f, description: e.target.value}))} />
          </div>
          <div className="form-group">
            <label className="form-label">Agent Type</label>
            <select className="form-select" value={form.agentType} onChange={e => setForm(f=>({...f, agentType: e.target.value}))}>
              <option>API</option><option>LOCAL</option><option>RULE_BASED</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Endpoint URL *</label>
            <input className="form-input" placeholder="http://localhost:5000/infer" value={form.endpointUrl} onChange={e => setForm(f=>({...f, endpointUrl: e.target.value}))} />
          </div>
          <div className="form-group">
            <label className="form-label">System Prompt (optional)</label>
            <textarea className="form-textarea" placeholder="You are a helpful AI agent..." value={form.systemPrompt} onChange={e => setForm(f=>({...f, systemPrompt: e.target.value}))} />
          </div>
        </Modal>
      )}

      {/* Infer Modal */}
      {inferModal && (
        <Modal
          title={`Test — ${inferModal.name}`}
          onClose={() => setInferModal(null)}
        >
          <div className="form-group">
            <label className="form-label">Input</label>
            <textarea className="form-textarea" value={inferInput} onChange={e => setInferInput(e.target.value)} placeholder="Enter task input..." />
          </div>
          <button className="btn btn-cyan" onClick={runInfer} disabled={inferring}>
            {inferring ? <><div className="spinner" style={{width:12,height:12}} /> Running...</> : <><Zap size={12}/> Run Inference</>}
          </button>
          {inferResult && (
            <div style={{ marginTop: 16 }}>
              <div className="form-label">Output</div>
              <div className="terminal">{inferResult}</div>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
