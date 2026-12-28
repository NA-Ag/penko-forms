import {useRef,useState} from 'react'
import {flushSync} from 'react-dom'
import {spanish,t} from '../language'
import {readBase64,shrinkPicture} from '../files'
import {buckets,cell,choices,displayOrder,evaluate,grids,maxFiles,pageGroups,rules,shuffled,type Answer,type Answers,type Evaluation,type Form,type PublicForm,type Question} from '../model'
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
  option:(q:Pick<Question,'options'|'alt'>,v:string)=>other&&q.alt?.options?.[q.options.indexOf(v)]||v,
  row:(q:Pick<Question,'rows'|'alt'>,v:string)=>other&&q.alt?.rows?.[q.rows!.indexOf(v)]||v,
  end:(q:Question,k:'low'|'high')=>other&&q.alt?.[k]||q[k]||''
 }
}

export function FormView({form,paper=false,printable=false,onEdit,onSubmit}:{form:AnyForm;paper?:boolean;printable?:boolean;onEdit?:()=>void;onSubmit?:(state:Evaluation)=>void|Promise<void>}){
 const [data,setData]=useState<Answers>({})
 const [own,setOwn]=useState<Record<string,{on:boolean;text:string}>>({}),[tooLarge,setTooLarge]=useState('')
 const [page,setPage]=useState(0)
 const [showErrors,setShowErrors]=useState(false)
 const [questions]=useState(()=>!paper&&form.shuffle?.items?displayOrder(form as Form):form.questions as Question[])
 const [orders]=useState(()=>new Map(questions.map(q=>[q.id,!paper&&form.shuffle?.options&&choices(q)?shuffled(q.options):q.options])))
 const cards=useRef(new Map<string,HTMLFieldSetElement>()),meter=useRef<HTMLProgressElement>(null),pageLabel=useRef<HTMLElement>(null)
 const text=localText(form)
 const state=evaluate({questions},data),groups=pageGroups({questions},state.visible)
 const index=Math.min(page,groups.length-1),last=index===groups.length-1
 const counted=questions.filter(q=>q.type!=='section'&&(paper||state.visible.includes(q.id)))

 const answer=(q:Question,v:Answer)=>{setData(d=>({...d,[q.id]:v}));setShowErrors(false);onEdit?.()}
 /** Keeps the options that are picked in their order, then the person's own words. */
 function pick(q:Question,picked:string[],mine=own[q.id]){
  const words=mine?.on?mine.text.trim():''
  answer(q,q.type==='multiple'?[...new Set([...q.options.filter(o=>picked.includes(o)),...(words?[words]:[])])]:mine?.on?words:picked[0]??'')
 }
 function setMine(q:Question,on:boolean,text:string){
  const mine={on,text}
  setOwn(o=>({...o,[q.id]:mine}));pick(q,on&&q.type==='choice'?[]:[data[q.id]??[]].flat().filter(v=>q.options.includes(v)),mine)
 }
 async function attach(q:Question,file?:File){
  if(!file)return
  setTooLarge('')
  try{
   // Large photographs are made smaller, so that replies stay light.
   const photo=/^image\/(jpeg|webp)$/.test(file.type)&&file.size>1000000
   const text=photo?(await shrinkPicture(file,2000)).split(',')[1]:file.size>maxFiles*.75?'':await readBase64(file)
   const others=questions.filter(o=>o.type==='file'&&o.id!==q.id).reduce((n,o)=>n+(data[o.id]?.[1]?.length||0),0)
   if(!text||text.length+others>maxFiles)return setTooLarge(q.id)
   answer(q,[(photo?file.name.replace(/\.\w+$/,'')+'.jpg':file.name).slice(-200),text])
  }catch{setTooLarge(q.id)}
 }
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
  card?.scrollIntoView({block:'center'});card?.querySelector<HTMLElement>('input,textarea,select')?.focus()
  return true
 }
 function control(q:Question){
  if(q.type==='total')return <output>{state.answers[q.id]??'—'}</output>
  if(q.type==='section')return null
  const clear=!paper&&!q.required&&<Button className="link" onClick={()=>{setOwn(o=>({...o,[q.id]:{on:false,text:''}}));answer(q,grids(q)?[]:'')}}>{t('Clear','Limpiar')}</Button>
  if(q.type==='dropdown'&&!paper)return <select aria-label={text.label(q)} value={(data[q.id] as string)??''} onChange={e=>answer(q,e.target.value)}>
   <option value="">{t('Choose…','Elige…')}</option>{orders.get(q.id)!.map(opt=><option key={opt} value={opt}>{text.option(q,opt)}</option>)}
  </select>
  if(grids(q)){
   const value=(data[q.id] as string[])??[],multi=q.type==='checkgrid'
   const all=q.rows!.flatMap(row=>q.options.map(column=>cell(row,column)))
   return <>
    <div className="gridBox"><table>
     <thead><tr><td/>{q.options.map(column=><th key={column} scope="col">{text.option(q,column)}</th>)}</tr></thead>
     <tbody>{q.rows!.map(row=><tr key={row}><th scope="row">{text.row(q,row)}</th>{q.options.map(column=>{
      const v=cell(row,column)
      return <td key={column}><label><input type={multi?'checkbox':'radio'} name={(paper?'paper-':'')+q.id+row} aria-label={cell(text.row(q,row),text.option(q,column))} checked={value.includes(v)}
       onChange={e=>{const kept=value.filter(x=>x!==v&&(multi||!q.options.some(o=>x===cell(row,o))));answer(q,all.filter(x=>kept.includes(x)||x===v&&e.target.checked))}}/></label></td>
     })}</tr>)}</tbody>
    </table></div>
    {!multi&&clear}
   </>
  }
  if(q.type==='file')return paper?<p>□ {t('Attach the file','Adjunta el archivo')}</p>:<>
   {data[q.id]?.length?<Row><strong>{data[q.id]![0]}</strong><Button onClick={()=>answer(q,'')}>{t('Remove','Quitar')}</Button></Row>
    :<input type="file" aria-label={text.label(q)} onChange={e=>void attach(q,e.target.files?.[0])}/>}
   <small className={tooLarge===q.id?'error':''} role="status">{t('Up to 7 MB. The file goes inside your response.','Hasta 7 MB. El archivo va dentro de tu respuesta.')}</small>
  </>
  if(choices(q)||q.type==='rating'||q.type==='scale'){
   const multi=q.type==='multiple',value=data[q.id],mine=own[q.id],line=!choices(q)
   return <>
    <div className={line?'row scale':''}>{line&&q.low&&<span>{text.end(q,'low')}</span>}{(line?buckets(q):orders.get(q.id)!).map(opt=>
     <label key={opt} className="check">
      <input type={multi?'checkbox':'radio'} name={(paper?'paper-':'')+q.id} value={opt} checked={multi?!!value?.includes(opt):!mine?.on&&value===opt}
       onChange={e=>{
        if(multi)return pick(q,e.target.checked?[...(value??[]),opt]:[...(value??[])].filter(v=>v!==opt))
        const none={on:false,text:mine?.text||''}
        setOwn(o=>({...o,[q.id]:none}));pick(q,[opt],none)
       }}/>{text.option(q,opt)}
     </label>)}{line&&q.high&&<span>{text.end(q,'high')}</span>}
     {q.other&&<div className="check"><label className="check"><input type={multi?'checkbox':'radio'} name={(paper?'paper-':'')+q.id} checked={!!mine?.on} onChange={e=>setMine(q,e.target.checked,mine?.text||'')}/>{t('Other:','Otra:')}</label>
      <input type="text" aria-label={text.label(q)+' · '+t('Other','Otra')} maxLength={200} value={mine?.text||''} onChange={e=>setMine(q,true,e.target.value)}/></div>}
    </div>
    {!multi&&clear}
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
    {q.image&&<img className="picture" src={q.image} alt={q.imageAlt||''}/>}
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
