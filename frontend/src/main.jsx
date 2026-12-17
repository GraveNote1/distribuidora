import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import './admin.css'
import './readability.css'
import './orders.css'
import './checkout.css'
import './checkout-layout.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>,
)
import './catalog.css'
