import {useState} from 'react'
import {typeName} from '../catalogue'
import {t} from '../language'
import {buckets,choices,grids,id,rules} from '../model'
import {change,endEdit,fresh,set,show,useStore} from '../store'
import {AddQuestion} from './dialogs/AddQuestion'
import {Appearance,Assessment,Themes,Translations} from './dialogs/FormSettings'
import {QuestionBank} from './dialogs/QuestionBank'
import {move} from '../commands'
import {Button,Row,TextField,symbols} from './ui'

function Cards(){
 const {form,at}=useStore()
 const [drag,setDrag]=useState<number|null>(null),[over,setOver]=useState<number|null>(null)
 const ref=(key:string)=>form.questions.findIndex(s=>s.id===key)+1
 const stop=()=>{setDrag(null);setOver(null)}
 return <div className="cards">{form.questions.map((q,i)=><div key={q.id} className="cardSlot">
  {i>0&&q.page&&<strong className="pageLabel">{t('New page','Nueva página')}</strong>}
  <Button className={'card'+(i===at?' selected':'')+(i===over?' dropHere':'')} draggable
   onClick={()=>set({at:i,panel:true})}
   onDragStart={e=>{setDrag(i);e.dataTransfer.setData('text/plain',String(i+1));e.dataTransfer.effectAllowed='move'}}
   onDragOver={e=>{if(drag!==null){e.preventDefault();setOver(i)}}}
   onDragLeave={()=>setOver(null)} onDragEnd={stop}
   onDrop={e=>{e.preventDefault();stop();if(drag!==null&&drag!==i)move(form,drag,i)}}>
   <small>{String(i+1).padStart(2,'0')+'   /   '+typeName(q)+(q.required?' *':'')}</small>
   <strong>{q.label}</strong>
   {q.hint&&<span>{q.hint}</span>}
   {choices(q)&&<div>{q.options.map(s=>(q.type==='multiple'?'□  ':'○  ')+s).join('      ')+(q.other?'      '+t('Other…','Otra…'):'')}</div>}
   {['rating','scale'].includes(q.type)&&<div>{[q.low,...buckets(q),q.high].filter(Boolean).join('   ')}</div>}
   {grids(q)&&<div>{q.rows!.join('  /  ')+'\n'+q.options.join('  ·  ')}</div>}
   {q.image&&<img className="picture" src={q.image} alt={q.imageAlt||''}/>}
   {q.when&&<small>{'↳  '+rules(q).map(r=>ref(r.id)+'  '+symbols[r.op]+'  '+r.value).join(q.any?t(' OR ',' O '):t(' AND ',' Y '))}</small>}
   {q.math&&<div>{'#'+ref(q.math.a)+' '+q.math.op+' #'+ref(q.math.b)}</div>}
  </Button>
 </div>)}</div>
}

export function Design(){
 const {form}=useStore()
 if(form.replies.length)return <>
  <h1>{form.title}</h1>
  <p>{t('This form has responses. Make a new copy to edit the questions.','Este formulario tiene respuestas. Crea una copia para editar las preguntas.')}</p>
  <Button onClick={()=>fresh({...structuredClone(form),id:id(),replies:[],publicKey:undefined,privateKey:undefined})}>{t('Copy without responses','Copiar sin respuestas')}</Button>
 </>
 const heading=(k:'title'|'description')=>(v:string)=>change(f=>{f[k]=v;if(f.alt)f.alt[k]=''},'form'+k)
 return <>
  <TextField label={t('Form title','Título del formulario')} className="title" maxLength={120} value={form.title} onBlur={endEdit} onChange={heading('title')}/>
  <TextField label={t('Description','Descripción')} multiline maxLength={2000} value={form.description} onBlur={endEdit} onChange={heading('description')}/>
  <Row>
   <Button onClick={()=>show(<QuestionBank/>)}>{t('Question bank','Banco de preguntas')}</Button>
   <Button onClick={()=>show(<Translations/>)}>{t('Languages','Idiomas')}</Button>
   <Button onClick={()=>show(<Themes/>)}>{t('Theme','Tema')}</Button>
   <Button onClick={()=>show(<Appearance/>)}>{t('Appearance','Apariencia')}</Button>
   <Button onClick={()=>show(<Assessment/>)}>{t('Assessment','Evaluación')}</Button>
  </Row>
  <Cards/>
  <Button className="primary" onClick={()=>show(<AddQuestion/>)}>{t('Add question','Añadir pregunta')}</Button>
 </>
}
