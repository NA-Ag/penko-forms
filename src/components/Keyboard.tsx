import {useEffect} from 'react'
import {copyQuestion,duplicateQuestion,moveSelected,pasteQuestions,removeQuestion,select} from '../commands'
import {t} from '../language'
import {receive} from '../replies'
import {fail,getState,redo,safe,show,undo} from '../store'
import {AddQuestion} from './dialogs/AddQuestion'
import {CloseButton} from './dialogs/Messages'
import {openProject,readProject,save} from './dialogs/Projects'
import {placePicture} from './Properties'

const list=():[string,string][]=>[
 ['Ctrl+Enter',t('Add a question','Añadir una pregunta')],['↑ · ↓',t('Previous or next question','Pregunta anterior o siguiente')],['Alt+↑ · Alt+↓',t('Move the question','Mover la pregunta')],
 ['Ctrl+D',t('Duplicate the question','Duplicar la pregunta')],[t('Delete','Supr'),t('Delete the question','Eliminar la pregunta')],
 ['Ctrl+C · X · V',t('Copy, cut and paste questions','Copiar, cortar y pegar preguntas')],
 ['Ctrl+Z · Ctrl+Y',t('Undo, redo','Deshacer, rehacer')],['Ctrl+S · Ctrl+O',t('Save, open','Guardar, abrir')],['Ctrl+P',t('Print the form','Imprimir el formulario')],['Ctrl+/',t('This list','Esta lista')]
]
export const showShortcuts=()=>show(<>
 <h2>{t('Keyboard shortcuts','Atajos de teclado')}</h2>
 <dl className="shortcutList">{list().map(([keys,what])=><div key={keys}><dt><kbd>{keys}</kbd></dt><dd>{what}</dd></div>)}</dl><CloseButton/>
</>)
const typing=(node:EventTarget|null)=>node instanceof HTMLElement&&node.matches('input:not([type=checkbox],[type=radio],[type=file]),textarea,select')
const covered=()=>!!document.querySelector('dialog[open]')
/** Cards are the only buttons that share their keys with the question. */
const designing=(node:EventTarget|null)=>getState().mode==='design'&&!getState().form.replies.length&&!typing(node)&&!covered()

export function useKeyboard(print:()=>void){
 useEffect(()=>{
  function keydown(e:KeyboardEvent){
   if(e.defaultPrevented||e.isComposing||covered())return
   const key=e.key.toLowerCase(),own=(action:()=>void)=>{e.preventDefault();action()}
   if((e.ctrlKey||e.metaKey)&&!e.altKey){
    if(key==='s')return own(save)
    if(key==='o')return own(openProject)
    if(key==='p')return own(print)
    if(e.key==='/')return own(showShortcuts)
    if(key==='enter'&&getState().mode==='design'&&!getState().form.replies.length)return own(()=>show(<AddQuestion/>))
    // A text field undoes its own typing.
    if(typing(e.target))return
    if(key==='z')return own(e.shiftKey?redo:undo)
    if(key==='y')return own(redo)
    if(key==='d'&&designing(e.target))return own(duplicateQuestion)
    return
   }
   if(!designing(e.target)||e.ctrlKey||e.metaKey||e.shiftKey)return
   const step=key==='arrowdown'?1:key==='arrowup'?-1:0
   if(step)return own(()=>e.altKey?moveSelected(step):select(getState().at+step))
   if(key==='delete'&&!e.altKey)own(removeQuestion)
  }
  // Firefox sends these events to the page, not to the focused card.
  function copy(e:ClipboardEvent){
   if(!e.clipboardData||!designing(document.activeElement)||!getSelection()?.isCollapsed)return
   e.preventDefault();copyQuestion(e.clipboardData)
   if(e.type==='cut')removeQuestion()
  }
  function paste(e:ClipboardEvent){
   if(!e.clipboardData||!designing(document.activeElement))return
   const picture=[...e.clipboardData.files].find(f=>f.type.startsWith('image/')),text=e.clipboardData.getData('text/plain')
   if(!picture&&!text.trim())return
   e.preventDefault()
   if(picture)placePicture(picture).catch(fail)
   else pasteQuestions(text)
  }
  const over=(e:DragEvent)=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault()}
  function drop(e:DragEvent){
   const files=[...e.dataTransfer?.files??[]]
   if(!files.length)return
   e.preventDefault()
   if(covered())return
   const replies=files.filter(f=>/\.preply$/i.test(f.name)),picture=files.find(f=>f.type.startsWith('image/'))
   if(replies.length)return safe(()=>void receive(replies).catch(fail))
   if(picture&&designing(document.body))return void placePicture(picture).catch(fail)
   readProject(files[0]).catch(fail)
  }
  const page=document
  page.addEventListener('keydown',keydown);page.addEventListener('copy',copy);page.addEventListener('cut',copy);page.addEventListener('paste',paste)
  page.addEventListener('dragover',over);page.addEventListener('drop',drop)
  return()=>{
   page.removeEventListener('keydown',keydown);page.removeEventListener('copy',copy);page.removeEventListener('cut',copy);page.removeEventListener('paste',paste)
   page.removeEventListener('dragover',over);page.removeEventListener('drop',drop)
  }
 },[print])
}
