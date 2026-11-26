import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import PetApp from './PetApp'
import './index.css'

const isPetWindow = window.location.hash === '#pet'
if (isPetWindow) document.documentElement.classList.add('pet-window')

createRoot(document.getElementById('root')).render(
  <React.StrictMode>{isPetWindow ? <PetApp /> : <App />}</React.StrictMode>
)
