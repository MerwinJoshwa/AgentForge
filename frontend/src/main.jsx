import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#0d1520',
            border: '1px solid rgba(0,245,255,0.25)',
            color: '#e8f4f8',
            fontFamily: "'Share Tech Mono', monospace",
            fontSize: '0.75rem',
            borderRadius: '4px',
          },
          success: { iconTheme: { primary: '#00ff88', secondary: '#0d1520' } },
          error:   { iconTheme: { primary: '#ff3366', secondary: '#0d1520' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
)
