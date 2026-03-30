import { Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard   from './pages/Dashboard'
import Agents      from './pages/Agents'
import Tasks       from './pages/Tasks'
import Evaluate    from './pages/Evaluate'
import Learn       from './pages/Learn'
import FineTune    from './pages/FineTune'
import Leaderboard from './pages/Leaderboard'

export default function App() {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/"            element={<Dashboard />} />
          <Route path="/agents"      element={<Agents />} />
          <Route path="/tasks"       element={<Tasks />} />
          <Route path="/evaluate"    element={<Evaluate />} />
          <Route path="/learn"       element={<Learn />} />
          <Route path="/finetune"    element={<FineTune />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
        </Routes>
      </main>
    </div>
  )
}
