import './settings'
import {createRoot} from 'react-dom/client'
import {App} from './App'
import {template} from './catalogue'
import {spanish,t} from './language'
import type {Form} from './model'
import {startWorkspace} from './private/workspace'
import {keepOffline} from './offline'
import {start} from './saving/autosave'
import {Recovery} from './saving/Recovery'
import {close,fresh,getState,load,set} from './store'
import './style.css'

document.documentElement.lang=spanish()?'es':'en'
startWorkspace({
 close,started:()=>{},
 capture:()=>JSON.stringify(getState().form),
 restore:text=>load(JSON.parse(text) as Form,'protected')
})
async function open(){
 const openLast=await start({
  t,name:()=>getState().form.title,blank:()=>fresh(template(0)),
  steps:{read:()=>{const {past,future}=getState();return [past,future]},write:(past,future)=>set({past,future})},
  pack:()=>({body:JSON.stringify(getState().form)}),
  // Drafts may still have empty questions, so they are not checked like a finished form.
  open:body=>fresh(JSON.parse(body) as Form,'file')
 })
 await openLast()
 createRoot(document.getElementById('root')!).render(<Recovery><App/></Recovery>)
}
void open()
keepOffline()
