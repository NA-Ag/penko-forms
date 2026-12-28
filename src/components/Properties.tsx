import {t} from '../language'
import {typeName} from '../catalogue'
import {choices,id,numeric,rules,type Calculation,type Form,type Operator,type Question,type Rule} from '../model'
import {alertBox,change,changeQuestion,endEdit,useStore} from '../store'
import {Button,Check,DraftField,Row,Select,TextField} from './ui'

const dependencies=(q:Question)=>[...rules(q).map(r=>r.id),q.math?.a,q.math?.b].filter(Boolean)
export function move(form:Form,from:number,to:number){
 const copy=[...form.questions]
 copy.splice(to,0,...copy.splice(from,1))
 if(copy.some((q,k)=>dependencies(q).some(dep=>!copy.slice(0,k).some(src=>src.id===dep))))return alertBox(t('Keep linked questions after their inputs.','Mantén las preguntas vinculadas después de sus entradas.'))
 change(f=>{f.questions=copy;return to})
}
const lines={parse:(v:string)=>v.split('\n').map(x=>x.trim()),format:(v:string[])=>v.join('\n')}
const numbers={parse:(v:string):number|undefined=>Number(v),format:(v:number|undefined)=>v===undefined?'':String(v)}

/** Text edits made without leaving the field undo together. */
function Edit({q,k,label,multiline,max=500}:{q:Question;k:'label'|'hint'|'key'|'altKey'|'feedback';label:string;multiline?:boolean;max?:number}){
 return <TextField label={label} value={q[k]??''} multiline={multiline} maxLength={max} onBlur={endEdit} onChange={v=>changeQuestion(target=>{
  target[k]=v
  if(target.alt&&(k==='label'||k==='hint'))target.alt[k]=''
  if(k==='key'&&target.altKey)target.altKey=''
 },q.id+k)}/>
}

function Conditions({q,prior}:{q:Question;prior:Question[]}){
 const available=prior.filter(a=>a.type!=='section')
 if(!available.length)return null
 const list:(Rule|null)[]=q.when?rules(q):[null]
 function setSource(i:number,v:string){
  changeQuestion(target=>{
   const updated=rules(target)
   if(v)updated[i]={id:v,op:'filled',value:''}
   else updated.splice(i,1)
   if(updated.length){target.when=updated.shift();target.more=updated}
   else{delete target.when;delete target.more;delete target.any}
  })
 }
 const editRule=(i:number,fn:(r:Rule)=>void,key='')=>changeQuestion(target=>fn(rules(target)[i]),key)
 return <>
  <h4>{t('Show when','Mostrar cuando')}</h4>
  {!!q.more?.length&&<Select label={t('Match','Cumplir')} options={[['all',t('All conditions','Todas las condiciones')],['any',t('Any condition','Alguna condición')]]} value={q.any?'any':'all'} onChange={v=>changeQuestion(target=>{target.any=v==='any'})}/>}
  {list.map((rule,i)=>{
   const src=rule&&available.find(a=>a.id===rule.id)
   const ops:[string,string][]=[['filled',t('Answered','Respondida')],['is',t('Equals','Igual a')],['not',t('Does not equal','Distinto de')]]
   if(src&&numeric(src))ops.push(['gt','>'],['lt','<'])
   return <section key={i} className="condition">
    <Select label={t('Earlier question','Pregunta anterior')+' '+(i+1)} options={[['',t('None','Ninguna')],...available.map((a):[string,string]=>[a.id,a.label])]} value={rule?.id||''} onChange={v=>setSource(i,v)}/>
    {rule&&src&&<Select label={t('Condition','Condición')} options={ops} value={rule.op} onChange={v=>editRule(i,r=>{r.op=v as Operator;r.value=choices(src)?src.options[0]:''})}/>}
    {rule&&src&&rule.op!=='filled'&&(choices(src)
     ?<Select label={t('Value','Valor')} options={[['','—'],...src.options.map((v):[string,string]=>[v,v])]} value={rule.value} onChange={v=>editRule(i,r=>{r.value=v})}/>
     :<TextField label={t('Value','Valor')} maxLength={500} value={rule.value} onBlur={endEdit} onChange={v=>editRule(i,r=>{r.value=v},q.id+'rule'+i)}/>)}
   </section>
  })}
  {q.when&&list.length<8&&<Button onClick={()=>changeQuestion(target=>{(target.more??=[]).push({id:available[0].id,op:'filled',value:''})})}>{t('Add condition','Añadir condición')}</Button>}
 </>
}

export function Properties(){
 const {form,at}=useStore(),q=form.questions[at],prior=form.questions.slice(0,at),count=form.questions.length
 if(!q)return null
 const inputs=prior.filter(numeric).map((a):[string,string]=>[a.id,a.label])
 const answerLabel=t('Correct answer (optional)','Respuesta correcta (opcional)')
 return <div key={q.id}>
  <h3>{typeName(q)}</h3>
  {at>0&&<Check label={t('Start a new page','Empezar otra página')} checked={!!q.page} onChange={v=>changeQuestion(x=>{x.page=v})}/>}
  <Edit q={q} k="label" label={t('Question','Pregunta')}/>
  <Edit q={q} k="hint" label={t('Instructions','Instrucciones')} multiline max={1000}/>
  {q.type!=='section'&&<Check label={t('Required','Obligatoria')} checked={q.required} onChange={v=>changeQuestion(x=>{x.required=v})}/>}
  {choices(q)&&<div onBlur={()=>{
   if(q.key&&!q.options.includes(q.key))changeQuestion(x=>{x.key=''},q.id+'options')
   endEdit()
  }}><DraftField label={t('One option per line','Una opción por línea')} multiline value={q.options} {...lines} onChange={v=>changeQuestion(x=>{
   if(x.alt)x.alt.options=[]
   if(x.correct)x.correct=[]
   x.options=v
  },q.id+'options')}/></div>}
  {q.math&&(['a','op','b'] as const).map(k=><Select key={k} label={k==='op'?t('Operation','Operación'):k.toUpperCase()}
   options={k==='op'?['+','-','*','/'].map((x):[string,string]=>[x,x]):inputs} value={q.math![k]}
   onChange={v=>changeQuestion(x=>{x.math={...x.math!,[k]:v} as Calculation})}/>)}
  {q.type==='multiple'&&<>
   <h4>{t('Correct set · exact match','Conjunto correcto · coincidencia exacta')}</h4>
   {q.options.map((opt,i)=><Check key={i} label={opt} checked={!!q.correct?.includes(opt)} onChange={on=>changeQuestion(x=>{
    x.correct=on?[...(x.correct||[]),opt]:(x.correct||[]).filter(v=>v!==opt)
   })}/>)}
  </>}
  {['number','rating','short','choice'].includes(q.type)&&<>
   <h4>{t('Auto grading','Calificación automática')}</h4>
   {choices(q)?<Select label={answerLabel} options={[['','—'],...[...new Set(q.options)].filter(Boolean).map((s):[string,string]=>[s,s])]} value={q.key} onChange={v=>changeQuestion(x=>{x.key=v})}/>:<Edit q={q} k="key" label={answerLabel}/>}
   {q.type==='short'&&<Edit q={q} k="altKey" label={t('Also accept','Aceptar también')}/>}
   {q.type==='number'&&<DraftField label={t('Allowed error ±','Error permitido ±')} type="number" min={0} step="any" value={q.tolerance} {...numbers} onBlur={endEdit} onChange={v=>changeQuestion(x=>{x.tolerance=v},q.id+'tolerance')}/>}
  </>}
  {['number','rating','short','choice','multiple'].includes(q.type)&&<>
   <Edit q={q} k="feedback" label={t('Review note','Nota de revisión')} multiline max={1000}/>
   <DraftField label={t('Points','Puntos')} type="number" min={1} max={100} value={q.points as number|undefined} {...numbers} onBlur={endEdit} onChange={v=>changeQuestion(x=>{x.points=v!},q.id+'points')}/>
  </>}
  <Conditions q={q} prior={prior}/>
  <Row>
   <Button aria-label={t('Move up','Subir')} disabled={at===0} onClick={()=>move(form,at,at-1)}>↑</Button>
   <Button aria-label={t('Move down','Bajar')} disabled={at===count-1} onClick={()=>move(form,at,at+1)}>↓</Button>
   <Button disabled={count>=200} onClick={()=>change(f=>{f.questions.splice(at+1,0,{...structuredClone(q),id:id()});return at+1})}>{t('Duplicate','Duplicar')}</Button>
  </Row>
  <Button disabled={count===1||form.questions.some(other=>dependencies(other).includes(q.id))} onClick={()=>change(f=>{f.questions.splice(at,1);return Math.min(at,count-2)})}>{t('Delete question','Eliminar pregunta')}</Button>
 </div>
}
