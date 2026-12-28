import {Mascot} from './components/Mascot'
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {createPortal} from 'react-dom'
import {template} from './catalogue'
import {Design} from './components/Design'
import {FormView} from './components/FormView'
import {useKeyboard} from './components/Keyboard'
import {Properties} from './components/Properties'
import {Results} from './components/Results'
import {AddQuestion,Calculations} from './components/dialogs/AddQuestion'
import {Flow,Help} from './components/dialogs/Guides'
import {PrivacyNotice} from './components/dialogs/Messages'
import {Office} from './components/dialogs/Office'
import {Templates,openLibrary,openProject,save,share} from './components/dialogs/Projects'
import {Button,Logo,RailButton,formStyle} from './components/ui'
import {download} from './files'
import {spanish,t,toggleLanguage,useLanguage} from './language'
import {id,now,packReply,version,type Evaluation} from './model'
import {PrivatePanel} from './private/PrivatePanel'
import {warn as allowOutput} from './private/workspace'
import {importReplies} from './replies'
import {safeToClose} from './saving/autosave'
import {keepPreferences} from './saving/preferences'
import {SaveNotice,SaveStatus} from './saving/SavedFiles'
import {alertBox,close,fresh,getState,printPaper,redo,safe,set,show,undo,useStore,type Mode} from './store'

const slideTime=300
/** Slides open and shut. The contents stay until the panel has finished closing. */
function SidePanel({open,children}:{open:boolean;children:ReactNode}){
 const [present,setPresent]=useState(open)
 useEffect(()=>{
  if(open){setPresent(true);return}
  const timer=setTimeout(()=>setPresent(false),matchMedia('(prefers-reduced-motion:reduce)').matches?0:slideTime)
  return()=>clearTimeout(timer)
 },[open])
 return <aside inert={!open}><div className="panelBody">{(open||present)&&children}</div></aside>
}
function Dialog({children}:{children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useLayoutEffect(()=>{ref.current?.showModal()},[])
 return <dialog ref={ref} onCancel={e=>{if(e.target===ref.current){e.preventDefault();close()}}}>{children}</dialog>
}
function Preview(){
 const {form}=useStore()
 async function test(state:Evaluation){
  download(form.title+'.preply',await packReply(form,{format:'reply1',version:await version(form),id:id(),answers:state.answers,sent:now()}))
  alertBox(t('Test score · ','Puntuación de prueba · ')+state.score+' / '+state.max)
 }
 return <>
  <small className="notice">{t('Preview · Test responses can be imported.','Vista previa · Se pueden importar respuestas de prueba.')}</small>
  <PrivacyNotice/>
  <FormView key={form.id} form={form} onSubmit={test}/>
 </>
}

const printForm=()=>safe(()=>allowOutput(()=>{const {form}=getState();printPaper(<article className="paper" {...formStyle(form)}><FormView form={form} paper/></article>)}))

export function App(){
 useLanguage();useKeyboard(printForm)
 const s=useStore(),{form,mode,dirty,dark}=s,locked=!!form.replies.length
 const open=mode==='design'&&s.panel&&!locked,work=useRef<HTMLDivElement>(null)
 useEffect(()=>keepPreferences({dark,spanish:spanish()}))
 useEffect(()=>{document.documentElement.classList.toggle('dark',dark)},[dark])
 useLayoutEffect(()=>{work.current!.scrollTop=0},[mode])
 useEffect(()=>{
  const warn=(e:BeforeUnloadEvent)=>{if(getState().dirty&&!safeToClose())e.preventDefault()}
  window.addEventListener('beforeunload',warn)
  return()=>window.removeEventListener('beforeunload',warn)
 },[])
 const tab=(m:Mode,label:string)=><Button className={mode===m?'active':''} onClick={()=>m==='design'?set({mode:m}):safe(()=>set({mode:m}))}>{label}</Button>
 const templates=()=>show(<Templates/>)
 return <>
  <div className={'app '+(open?'expanded':'collapsed')}>
   <nav id="files">
    <Button className="brand" onClick={templates}><Mascot><Logo/></Mascot></Button>
    <RailButton icon="new" onClick={()=>fresh(template(0))}>{t('New','Nuevo')}</RailButton>
    <RailButton icon="templates" onClick={templates}>{t('Templates','Plantillas')}</RailButton>
    <RailButton icon="open" onClick={openProject}>{t('Open','Abrir')}</RailButton>
    <RailButton icon="desktopSave" onClick={save}>{t('Save','Guardar')}</RailButton>
    <RailButton icon="library" onClick={openLibrary}>{t('Library','Biblioteca')}</RailButton>
    <hr/>
    <RailButton icon="undo" disabled={!s.past.length} onClick={undo}>{t('Undo','Deshacer')}</RailButton>
    <RailButton icon="redo" disabled={!s.future.length} onClick={redo}>{t('Redo','Rehacer')}</RailButton>
    <RailButton icon="theme" id="theme" onClick={()=>set({dark:!dark})}>{dark?t('Light','Claro'):t('Dark','Oscuro')}</RailButton>
    <Button onClick={toggleLanguage}>{spanish()?'English':'Español'}</Button>
   </nav>
   <main>
    <div className="row" id="top">
     <b>Penko Forms</b>
     {tab('design',t('Design','Diseño'))}{tab('preview',t('Preview','Vista previa'))}{tab('results',t('Responses','Respuestas'))}
     <Button className="primary" onClick={share}>{t('Share','Compartir')}</Button>
    </div>
    <div className="work" ref={work}>
     <article key={mode} className="appear" {...(mode==='results'||locked&&mode==='design'?{}:formStyle(form))}>
      {mode==='design'?<Design/>:mode==='results'?<Results/>:<Preview/>}
     </article>
    </div>
    <footer><SaveStatus dirty={dirty}/>{form.questions.length+t(' fields    /    ',' campos    /    ')+form.replies.length+t(' responses',' respuestas')}</footer>
   </main>
   <nav id="tools">
    <RailButton icon="insert" disabled={locked} onClick={()=>show(<AddQuestion/>)}>{t('Add','Añadir')}</RailButton>
    <RailButton icon="settings" active={open} aria-expanded={open} disabled={locked} onClick={()=>set({panel:mode!=='design'||!s.panel,mode:'design'})}>{t('Properties','Detalles')}</RailButton>
    <RailButton icon="formulas" disabled={locked} onClick={()=>show(<Calculations/>)}>CALC</RailButton>
    <RailButton icon="layout" disabled={locked} onClick={()=>show(<Flow/>)}>{t('Flow','Flujo')}</RailButton>
    <RailButton icon="files" onClick={()=>safe(()=>show(<Office/>))}>Office</RailButton>
    <RailButton icon="data" onClick={importReplies}>{t('Import','Importar')}</RailButton>
    <RailButton icon="layout" onClick={printForm}>{t('Print','Imprimir')}</RailButton>
    <RailButton icon="files" onClick={()=>show(<Help/>)}>{t('Help','Ayuda')}</RailButton>
   </nav>
   <SidePanel open={open}>
    <Button className="close" aria-label={t('Close properties','Cerrar detalles')} onClick={()=>set({panel:false})}>×</Button>
    <Properties/>
   </SidePanel>
  </div>
  <SaveNotice/>
  <PrivatePanel/>
  {s.dialog&&<Dialog>{s.dialog}</Dialog>}
  {s.paper&&createPortal(s.paper,document.body)}
 </>
}
