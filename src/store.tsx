import {useSyncExternalStore,type ReactNode} from 'react'
import {flushSync} from 'react-dom'
import {template} from './catalogue'
import {t} from './language'
import {accept,check,maxProject,validate,version,type Form,type Question} from './model'
import {reset as endPrivate} from './private/workspace'
import {adopt,leave,replaceSafely,touch,type Origin} from './saving/autosave'
import {preference} from './saving/preferences'
import {Alert,Confirm} from './components/dialogs/Messages'

export type Mode='design'|'preview'|'results'
interface Snapshot{form:Form;at:number}
export interface State extends Snapshot{
 mode:Mode;past:Snapshot[];future:Snapshot[];dirty:boolean;panel:boolean;dark:boolean
 dialog:ReactNode;paper:ReactNode
}

export const narrow=()=>matchMedia('(max-width:1050px)').matches
let state:State={form:template(1),at:0,mode:'design',past:[],future:[],dirty:false,panel:!narrow(),dark:preference('dark',false),dialog:null,paper:null}
let mergeKey=''
const listeners=new Set<()=>void>()

export const getState=()=>state
export function set(patch:Partial<State>){
 state={...state,...patch}
 if(patch.dirty)touch()
 listeners.forEach(fn=>fn())
}
export function useStore(){
 return useSyncExternalStore(fn=>{listeners.add(fn);return()=>listeners.delete(fn)},getState)
}

/** Edits a copy of the form and records one undo step. Edits sharing a key count as one step. */
export function change(edit:(form:Form)=>number|void,key='',extra:Partial<State>={}){
 if(state.form.replies.length)return
 const form=structuredClone(state.form)
 const at=edit(form)
 const past=key&&key===mergeKey?state.past:[...state.past,{form:state.form,at:state.at}].slice(-40)
 mergeKey=key
 set({form,at:at??state.at,past,future:[],dirty:true,...extra})
}
export const endEdit=()=>{mergeKey=''}
export const changeQuestion=(edit:(q:Question)=>void,key='')=>change(f=>edit(f.questions[state.at]),key)

export function undo(){
 const last=state.past.at(-1)
 if(!last)return
 endEdit()
 set({...last,past:state.past.slice(0,-1),future:[...state.future,{form:state.form,at:state.at}],dirty:true})
}
export function redo(){
 const next=state.future.at(-1)
 if(!next)return
 endEdit()
 set({...next,future:state.future.slice(0,-1),past:[...state.past,{form:state.form,at:state.at}],dirty:true})
}

export const show=(dialog:ReactNode)=>set({dialog})
export const close=()=>set({dialog:null})
export const alertBox=(text:string)=>show(<Alert text={text}/>)
export const confirmBox=(text:string,action:()=>void)=>show(<Confirm text={text} action={action}/>)
export const fail=()=>alertBox(t('Check questions, options, rules and answer keys. Check the file type and size when opening a file.','Revisa preguntas, opciones, reglas y respuestas correctas. Al abrir un archivo, revisa el tipo y el tamaño.'))
/** Runs an action only when the form is complete and consistent. */
export function safe(action:()=>void){
 try{validate(state.form)}catch{return fail()}
 action()
}

export const askDiscard=(action:()=>void)=>confirmBox(t('Discard unsaved changes?','¿Descartar cambios sin guardar?'),action)
/** Puts a form on screen. A project that holds the key to encrypted replies is not kept readable in this browser. */
export function load(form:Form,origin:Origin){
 endPrivate();leave();endEdit()
 set({form,at:0,past:[],future:[],dirty:false,mode:form.replies.length?'results':'design'})
 adopt(form.privateKey?'protected':origin)
}
export function fresh(form:Form,origin:Origin='template'){
 const apply=()=>load(form,origin)
 if(state.dirty)replaceSafely(apply,()=>askDiscard(apply))
 else apply()
}
export async function parseProject(text:string):Promise<Form>{
 check(text.length<maxProject)
 const next=validate(JSON.parse(text)),v=await version(next),ids=new Set<string>()
 check(Array.isArray(next.replies)&&next.replies.length<=5000)
 next.replies=next.replies.map(r=>{check(!ids.has(r.id));ids.add(r.id);return accept(next,v,r)})
 return next
}

/** Puts a printable page beside the app and removes it after printing. */
export function printPaper(paper:ReactNode){
 flushSync(()=>set({paper,dialog:null}))
 window.addEventListener('afterprint',()=>set({paper:null}),{once:true})
 window.print()
}
export function chooseFiles(accept:string,multiple:boolean,action:(files:File[])=>Promise<void>){
 const input=document.createElement('input')
 input.type='file';input.accept=accept;input.multiple=multiple
 input.onchange=async()=>{if(input.files?.length)try{await action([...input.files])}catch{fail()}}
 input.click()
}
