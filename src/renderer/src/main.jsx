import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import PetApp from './PetApp'
import BubbleApp from './BubbleApp'
import CheckinApp from './CheckinApp'
import { installWebPreview } from './webMock'
import './index.css'

const hash = window.location.hash
const isPetWindow = hash === '#pet'
const isBubbleWindow = hash === '#bubble'
const isCheckinWindow = hash === '#checkin'

// 浏览器里（网页预览版）没有 preload，用一层 mock 顶上
if (!window.worknest) {
  installWebPreview()
  document.documentElement.classList.add('web-preview')
}

if (isPetWindow) document.documentElement.classList.add('pet-window')
if (isBubbleWindow) document.documentElement.classList.add('bubble-window')
if (isCheckinWindow) document.documentElement.classList.add('checkin-window')

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isCheckinWindow ? (
      <CheckinApp />
    ) : isBubbleWindow ? (
      <BubbleApp />
    ) : isPetWindow ? (
      <PetApp />
    ) : (
      <App />
    )}
  </React.StrictMode>
)
