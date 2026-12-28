import {useState} from 'react'
import standalone from 'virtual:recipient'
import {catalogue,categories,localPair,template,titles} from '../../catalogue'
import {download} from '../../files'
import {spanish,t} from '../../language'
import {check,encodeBytes,maxProject,publicForm,rsa} from '../../model'
import {openMenu,warn} from '../../private/workspace'
import {seal} from '../../saving/autosave'
import {SavedFiles} from '../../saving/SavedFiles'
import {alertBox,askDiscard,chooseFiles,close,confirmBox,fail,fresh,getState,parseProject,safe,set,show,useStore} from '../../store'
import {Button,Row,Select,TextField} from '../ui'
import {Action,Cancel,CloseButton,PrivacyNotice} from './Messages'

export function Templates(){
 const [query,setQuery]=useState(''),[category,setCategory]=useState('')
 const items=titles().map((name,i)=>({name,i,group:catalogue[i-5]?.[0]||0,count:i<5?[1,3,3,3,4][i]:catalogue[i-5].length-2}))
  .filter(item=>(category===''||item.group===Number(category))&&item.name.toLowerCase().includes(query.toLowerCase().trim()))
 return <>
  <h2>{t('Choose a starting point','Elige un punto de partida')}</h2>
  <TextField label={t('Find a template','Buscar plantilla')} value={query} onChange={setQuery}/>
  <Select label={t('Category','Categoría')} options={[['',t('All','Todas')],...categories.map((c,i):[string,string]=>[String(i),localPair(c)])]} value={category} onChange={setCategory}/>
  <div className="catalogue">
   {items.map(({name,i,group,count})=><Action key={i} aria-label={name} onClick={()=>fresh(template(i))}>{name}<small>{localPair(categories[group])+' · '+count}</small></Action>)}
   {!items.length&&<p>{t('No matches','Sin resultados')}</p>}
  </div>
  <Cancel/>
 </>
}
export const openProject=()=>chooseFiles('.pforms',false,async([file])=>readProject(file))
export async function readProject(file:File){
 check(file.size<=80000000)
 fresh(await parseProject(await file.text()),'file')
}
export const save=()=>safe(()=>{
 if(JSON.stringify(getState().form).length>=maxProject)fail()
 else show(<Save/>)
})
const LocalNotice=()=><small>{t('Browser copies are visible on this profile. Saving replaces the previous copy. Clearing site data can remove them. Deleting a copy leaves downloads intact.','Las copias son visibles en este perfil. Guardar reemplaza la copia anterior. Borrar datos del sitio puede eliminarlas. Las descargas permanecen aunque borres una copia.')}</small>
/** Shown for a project that holds the key to encrypted replies. */
const KeyNotice=()=><>
 <p>{t('This project holds the key to its replies, so it is not saved in this browser as you edit. Download it, or start a private workspace to keep an encrypted copy here.','Este proyecto contiene la clave de sus respuestas, por eso no se guarda en este navegador mientras editas. Descárgalo o inicia un espacio privado para conservar aquí una copia cifrada.')}</p>
 <Button onClick={openMenu}>{t('Private workspace','Espacio privado')}</Button>
</>
function Save(){
 const {form}=useStore(),raw=JSON.stringify(form)
 return <>
  <h2>{t('Save project','Guardar proyecto')}</h2>
  <PrivacyNotice/>
  <Button className="primary" onClick={()=>warn(()=>{download(form.title+'.pforms',raw);show(<Downloaded/>)})}>{t('Download project','Descargar proyecto')}</Button>
  {form.privateKey?<KeyNotice/>:<>
   <Action onClick={()=>warn(()=>{
    try{localStorage.setItem('forms1:'+form.id,raw);set({dirty:false})}catch{alertBox(t('Browser save failed. Download a project.','No se pudo guardar. Descarga el proyecto.'))}
   })}>{t('Save in browser','Guardar en navegador')}</Action>
   <LocalNotice/>
  </>}
  <Cancel/>
 </>
}
const Downloaded=()=><>
 <h2>{t('Did the download finish?','¿Terminó la descarga?')}</h2>
 <Action onClick={()=>set({dirty:false})}>{t('File saved','Archivo guardado')}</Action>
 <Cancel/>
</>
function savedProjects(){
 return Object.keys(localStorage).filter(k=>k.startsWith('forms1:')).map(key=>{
  let name='—'
  try{name=JSON.parse(localStorage.getItem(key)!).title}catch{/* Listed so it can still be deleted. */}
  return {key,name}
 })
}
export function openLibrary(){
 try{show(<Library items={savedProjects()}/>)}catch{fail()}
}
function Library({items}:{items:{key:string;name:string}[]}){
 return <>
  <h2>{t('Library','Biblioteca')}</h2>
  <SavedFiles locale={spanish()?'es-MX':'en-US'} close={close} ask={askDiscard}/>
  <Button className="primary" onClick={openMenu}>{t('Private workspace','Espacio privado')}</Button>
  <h3>{t('Copies saved by hand','Copias guardadas a mano')}</h3>
  <LocalNotice/>
  {!items.length&&<p>{t('No saved projects.','No hay proyectos guardados.')}</p>}
  {items.map(({key,name})=><Row key={key}>
   <Button onClick={async()=>{try{const next=await parseProject(localStorage.getItem(key)!);close();fresh(next,'file')}catch{fail()}}}>{name}</Button>
   <Button onClick={()=>confirmBox(t('Delete browser copy?','¿Eliminar copia del navegador?'),()=>{localStorage.removeItem(key);openLibrary()})}>{t('Delete','Eliminar')}</Button>
  </Row>)}
  <CloseButton/>
 </>
}

export const share=()=>safe(()=>{
 const {form}=getState()
 if(form.publicKey&&JSON.stringify(form).length>=maxProject)fail()
 else show(<Share/>)
})
function Share(){
 const {form}=useStore(),[ready,setReady]=useState(!form.publicKey)
 return <>
  <h2>{t('Share a form','Compartir formulario')}</h2>
  <PrivacyNotice/>
  <p>{t('Send the HTML file. Each person opens it in a browser and returns a .preply file. Import those files in Responses. Keep the matching project. Changes to questions require a new form file.','Envía el HTML. Cada persona lo abre en un navegador y devuelve un archivo .preply. Importa esos archivos en Respuestas. Conserva el proyecto original. Si cambias preguntas, vuelve a distribuir el formulario.')}</p>
  {!form.publicKey&&!form.replies.length&&<Button onClick={()=>confirmBox(t('This creates a new form version. Earlier response files will no longer match. Keep the original project if already distributed.','Se creará otra versión. Las respuestas anteriores ya no coincidirán. Conserva el proyecto original si ya lo compartiste.'),enableProtection)}>{t('Enable encrypted replies','Activar respuestas cifradas')}</Button>}
  {form.publicKey&&<>
   <p>{t('Only the public key goes into the shared form. Keep the matching project with its private key. Losing it can make replies unreadable. Downloaded projects and CSV files are unencrypted.','El formulario solo incluye la clave pública. Conserva el proyecto con su clave privada. Si lo pierdes, las respuestas pueden quedar inaccesibles. Los proyectos descargados y los CSV no se cifran.')}</p>
   <Button onClick={()=>warn(()=>{download(form.title+'.pforms',JSON.stringify(form));setReady(true)})}>{t('Download author project','Descargar proyecto del autor')}</Button>
   <KeyNotice/>
  </>}
  <Action className="primary" disabled={!ready} onClick={()=>{
   const data=encodeURIComponent(JSON.stringify(publicForm(form)))
   download(form.title+'.html',standalone.replace('__PAYLOAD__',()=>data),'text/html;charset=utf-8')
  }}>{t('Download form','Descargar formulario')}</Action>
  <Cancel/>
 </>
}
async function enableProtection(){
 const target=getState().form,waiting=<><h2>{t('Preparing keys…','Preparando claves…')}</h2><progress/></>
 show(waiting)
 const current=()=>getState().form===target&&getState().dialog===waiting
 try{
  const pair=await crypto.subtle.generateKey({...rsa,modulusLength:3072,publicExponent:new Uint8Array([1,0,1])},true,['wrapKey','unwrapKey'])
  const publicKey=encodeBytes(await crypto.subtle.exportKey('spki',pair.publicKey))
  const privateKey=encodeBytes(await crypto.subtle.exportKey('pkcs8',pair.privateKey))
  if(!current())return
  // The key must not reach the copy that is saved as the form is edited.
  seal(false)
  set({form:{...target,publicKey,privateKey},past:[],future:[],dirty:true})
  share()
 }catch{if(current())fail()}
}
