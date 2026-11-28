import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

// the moonrise is measured from the top of the page, so always start there
history.scrollRestoration = 'manual'
window.scrollTo(0, 0)

createRoot(document.getElementById('root')).render(<App />)
