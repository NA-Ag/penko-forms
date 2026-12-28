import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {FormView} from './components/FormView'
import {Button,Logo,Row,formStyle} from './components/ui'
import {download} from './files'
import {spanish,t,toggleLanguage,useLanguage} from './language'
import {id,now,packReply,version,type Evaluation,type PublicForm} from './model'
import './style.css'

function Recipient({form}:{form:PublicForm}){
 useLanguage()
 const [reply]=useState(id),[result,setResult]=useState<''|'done'|'failed'>(''),status=useRef<HTMLParagraphElement>(null)
 const [edited,setEdited]=useState(false)
 // Answers live only on this page until they are downloaded.
 useEffect(()=>{
  if(!edited)return
  const warn=(e:BeforeUnloadEvent)=>e.preventDefault()
  window.addEventListener('beforeunload',warn)
  return()=>window.removeEventListener('beforeunload',warn)
 },[edited])
 async function send(state:Evaluation){
  try{
   download(form.title+'.preply',await packReply(form,{format:'reply1',version:await version(form),id:reply,answers:state.answers,sent:now()}))
   setResult('done');setEdited(false)
  }catch{setResult('failed')}
  status.current?.scrollIntoView()
 }
 const message=result==='done'?t('Return the .preply file to the author.','Entrega el archivo .preply al autor.')
  :result==='failed'?t('Could not create the response file.','No se pudo crear el archivo de respuesta.')
  :form.publicKey?t('Replies are encrypted for the author. Return the downloaded file yourself. The author can read and export your answers.','Las respuestas se cifran para el autor. Entrega el archivo descargado. El autor puede leer y exportar tus respuestas.')
  :t('Nothing is submitted automatically. The response file is unencrypted. Return it to the author yourself.','No se envía nada automáticamente. El archivo de respuestas no se cifra. Entrégalo al autor.')
 return <article {...formStyle(form)}>
  <Row><Logo/><b>Penko Forms</b><Button onClick={toggleLanguage}>{spanish()?'English':'Español'}</Button></Row>
  <p ref={status} className="notice" role="status">{message}</p>
  <FormView form={form} printable onEdit={()=>{setEdited(true);setResult('')}} onSubmit={send}/>
 </article>
}
document.documentElement.lang=spanish()?'es':'en'
document.body.className='recipient'
const payload=document.getElementById('payload')!.textContent!
createRoot(document.getElementById('root')!).render(<Recipient form={JSON.parse(decodeURIComponent(payload))}/>)
