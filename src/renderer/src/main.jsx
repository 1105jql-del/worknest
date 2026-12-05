import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import PetApp from './PetApp'
import BubbleApp from './BubbleApp'
import './index.css'

const hash = window.location.hash
const isPetWindow = hash === '#pet'
const isBubbleWindow = hash === '#bubble'

if (isPetWindow) document.documentElement.classList.add('pet-window')
if (isBubbleWindow) document.documentElement.classList.add('bubble-window')

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isBubbleWindow ? <BubbleApp /> : isPetWindow ? <PetApp /> : <App />}
  </React.StrictMode>
)
