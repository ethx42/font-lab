import { createRoot } from 'react-dom/client'
import { openPage } from './open'
import './styles.css'

createRoot(document.getElementById('root')!).render(openPage().page)
