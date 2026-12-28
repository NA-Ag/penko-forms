import {useRef,useState} from 'react'
import {flushSync} from 'react-dom'
import {spanish,t} from '../language'
import {choices,displayOrder,evaluate,pageGroups,rules,shuffled,type Answer,type Answers,type Evaluation,type Form,type PublicForm,type Question} from '../model'
import {Button,Row,TextField,symbols} from './ui'

type AnyForm=Form|PublicForm
/** Reads a form's text in the language on screen, falling back to the original. */
export function localText(f:AnyForm){
 const other=!!f.lang&&f.lang!==(spanish()?'es':'en')
 return {
  other,
  title:other&&f.alt?.title||f.title,
  description:other&&f.alt?.description||f.description,
  label:(q:Pick<Question,'label'|'alt'>)=>other&&q.alt?.label||q.label,
  hint:(q:Pick<Question,'hint'|'alt'>)=>other&&q.alt?.hint||q.hint,
  option:(q:Pick<Question,'options'|'alt'>,v:string)=>other&&q.alt?.options?.[q.options.indexOf(v)]||v
 }
}
const ratings=['1','2','3','4','5']

export function FormView({form,paper=false,printable=false,onSubmit}:{form:AnyForm;paper?:boolean;printable?:boolean;onSubmit?:(state:Evaluation)=>void|Promise<void>}){
 const [data,setData]=useState<Answers>({})
 const [page,setPage]=useState(0)
 const [showErrors,setShowErrors]=useState(false)
 const [questions]=useState(()=>!paper&&form.shuffle?.items?displayOrder(form as Form):form.questions as Question[])
 const [orders]=useState(()=>new Map(questions.map(q=>[q.id,!paper&&form.shuffle?.options&&choices(q)?shuffled(q.options):q.options])))
 const cards=useRef(new Map<string,HTMLFieldSetElement>()),meter=useRef<HTMLProgressElement>(null),pageLabel=useRef<HTMLElement>(null)
 const text=localText(form)
 const state=evaluate({questions},data),groups=pageGroups({questions},state.visible)
 const index=Math.min(page,groups.length-1),last=index===groups.length-1
 const counted=questions.filter(q=>q.type!=='section'&&(paper||state.visible.includes(q.id)))

 const answer=(q:Question,v:Answer)=>{setData(d=>({...d,[q.id]:v}));setShowErrors(false)}
 function go(next:number){
  flushSync(()=>{setPage(next);setShowErrors(false)})
  pageLabel.current?.focus();meter.current?.scrollIntoView({block:'start'})
 }
 function invalid(ids:string[]){
  flushSync(()=>{
   setShowErrors(true)
   if(ids.length)setPage(groups.findIndex(group=>group.includes(ids[0])))
  })
  if(!ids.length)return false
  const card=cards.current.get(ids[0])
  card?.scrollIntoView({block:'center'});card?.querySelector<HTMLElement>('input,textarea')?.focus()
  return true
 }
 function control(q:Question){
  if(q.type==='total')return <output>{state.answers[q.id]??'—'}</output>
  if(q.type==='section')return null
  if(choices(q)||q.type==='rating'){
   const multi=q.type==='multiple',value=data[q.id]
   return <>
    <div className={q.type==='rating'?'row':''}>{(q.type==='rating'?ratings:orders.get(q.id)!).map(opt=>
     <label key={opt} className="check">
      <input type={multi?'checkbox':'radio'} name={(paper?'paper-':'')+q.id} value={opt} checked={multi?!!value?.includes(opt):value===opt}
       onChange={e=>answer(q,multi?q.options.filter(o=>o===opt?e.target.checked:value?.includes(o)):opt)}/>{text.option(q,opt)}
     </label>)}</div>
    {!q.required&&!multi&&<Button className="link" onClick={()=>answer(q,'')}>{t('Clear','Limpiar')}</Button>}
   </>
  }
  return <TextField label="" aria-label={text.label(q)} multiline={q.type==='long'} maxLength={q.type==='long'?5000:500}
   type={q.type==='short'?'text':q.type} step={q.type==='number'?'any':undefined} value={(data[q.id] as string)??''} onChange={v=>answer(q,v)}/>
 }
 return <>
  <h1>{text.title}</h1>
  <p>{text.description}</p>
  <progress ref={meter} aria-label={t('Progress','Progreso')} max={counted.length||1} value={counted.filter(q=>state.answers[q.id]!==undefined).length}/>
  <strong ref={pageLabel} className="pageLabel" tabIndex={-1} aria-live="polite" hidden={paper||groups.length===1}>{t('Page ','Página ')+(index+1)+' / '+groups.length}</strong>
  {questions.map((q,i)=>
   <fieldset key={q.id} ref={node=>{if(node)cards.current.set(q.id,node);else cards.current.delete(q.id)}}
    className={(q.type==='section'?'section':'')+(!paper&&!groups[index].includes(q.id)?' otherPage':'')}
    hidden={!paper&&!state.visible.includes(q.id)} data-break={q.page&&i?'yes':undefined}>
    <legend>{text.label(q)+(q.required?' *':'')}</legend>
    {text.hint(q)&&<p>{text.hint(q)}</p>}
    {paper&&q.when&&<small>{t('Only if ','Solo si ')+rules(q).map(rule=>{
     const source=questions.find(a=>a.id===rule.id)!
     return text.label(source)+' '+symbols[rule.op]+' '+text.option(source,rule.value)
    }).join(q.any?t(' OR ',' O '):t(' AND ',' Y '))}</small>}
    {control(q)}
    <small className="error" hidden={!showErrors||!state.errors.includes(q.id)}>{t('Check this answer.','Revisa esta respuesta.')}</small>
   </fieldset>)}
  {!paper&&<Row>
   {index>0&&<Button onClick={()=>go(index-1)}>{t('Back','Atrás')}</Button>}
   {!last&&<Button className="primary" onClick={()=>{if(!invalid(state.errors.filter(k=>groups[index].includes(k))))go(index+1)}}>{t('Next','Siguiente')}</Button>}
   {last&&<Button className="primary" onClick={()=>{if(!invalid(state.errors))void onSubmit?.(state)}}>{t('Download response','Descargar respuesta')}</Button>}
   {printable&&<Button onClick={()=>window.print()}>{t('Print','Imprimir')}</Button>}
  </Row>}
 </>
}
