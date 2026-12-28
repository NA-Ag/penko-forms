import {createRoot} from 'react-dom/client'
import {App} from './App'
import {spanish} from './language'
import './style.css'

document.documentElement.lang=spanish()?'es':'en'
createRoot(document.getElementById('root')!).render(<App/>)
