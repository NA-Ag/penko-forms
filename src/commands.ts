import {t} from './language'
import {id,questionText,readQuestions,rules,type Form,type Question} from './model'
import {alertBox,change,getState,set} from './store'

const dependencies=(q:Question)=>[...rules(q).map(r=>r.id),q.math?.a,q.math?.b].filter(Boolean)
export function move(form:Form,from:number,to:number){
 const copy=[...form.questions]
 copy.splice(to,0,...copy.splice(from,1))
 if(copy.some((q,k)=>dependencies(q).some(dep=>!copy.slice(0,k).some(src=>src.id===dep))))return alertBox(t('Keep linked questions after their inputs.','Mantén las preguntas vinculadas después de sus entradas.'))
 change(f=>{f.questions=copy;return to})
}
export function moveSelected(by:number){
 const {form,at}=getState()
 if(form.questions[at+by])move(form,at,at+by)
}
export function removable(){
 const {form,at}=getState()
 return form.questions.length>1&&!form.questions.some(q=>dependencies(q).includes(form.questions[at].id))
}
export function removeQuestion(){
 if(!removable())return alertBox(t('A form needs one question, and a question used by others must stay.','Un formulario necesita una pregunta, y una pregunta que otras usan debe quedarse.'))
 change(f=>{const {at}=getState();f.questions.splice(at,1);return Math.min(at,f.questions.length-1)})
}
/** Adds questions after the selected one, leaving out rules that would point forward. */
export function insertQuestions(list:Question[]){
 const {form,at}=getState()
 if(form.replies.length)return
 if(form.questions.length+list.length>200)return alertBox(t('A form can have up to 200 questions.','Un formulario admite hasta 200 preguntas.'))
 const earlier=new Set(form.questions.slice(0,at+1).map(q=>q.id)),copies:Question[]=[]
 for(const q of list){
  const copy={...structuredClone(q),id:id()}
  if(copy.math&&![copy.math.a,copy.math.b].every(k=>earlier.has(k)))return alertBox(t('A calculation needs its number questions above it.','Un cálculo necesita sus preguntas numéricas arriba.'))
  if(!rules(copy).every(r=>earlier.has(r.id))){delete copy.when;delete copy.more;delete copy.any}
  copies.push(copy)
 }
 if(!copies.length)return
 change(f=>{f.questions.splice(at+1,0,...copies);return at+copies.length},'',{mode:'design'})
 reveal()
}
export const duplicateQuestion=()=>insertQuestions([getState().form.questions[getState().at]])
export function select(at:number){
 const {form}=getState()
 set({at:Math.max(0,Math.min(form.questions.length-1,at))});reveal()
}
const reveal=()=>requestAnimationFrame(()=>{
 const card=document.querySelector<HTMLElement>('main .selected')
 card?.scrollIntoView({block:'nearest'});card?.focus({preventScroll:true})
})

// Browsers differ in which clipboard types they keep, so the question itself stays here and its text identifies it.
let copied:{text:string;question:Question}|undefined
export function copyQuestion(data:DataTransfer){
 const {form,at}=getState(),question=form.questions[at],text=questionText([question])
 copied={text,question:structuredClone(question)}
 data.setData('text/plain',text)
}
export function pasteQuestions(text:string){
 const same=copied&&text.replace(/\r\n/g,'\n')===copied.text
 insertQuestions(same?[copied!.question]:readQuestions(text))
}
