import {useState} from 'react'
import {names} from '../../catalogue'
import {t} from '../../language'
import {choices,grids,numeric,question,scriptFields,types,type Question,type QuestionType} from '../../model'
import {change,close,getState,useStore} from '../../store'
import {Button,TextField} from '../ui'
import {Action,Cancel} from './Messages'

export function AddQuestion(){
 const {form}=useStore(),nums=form.questions.filter(numeric)
 function add(type:QuestionType,name:string){
  const q=question(type,name,choices({type} as Question)||grids({type} as Question)?['A','B']:[])
  if(type==='total')q.math={a:nums[0].id,b:nums[1].id,op:'+'}
  // A calculation goes last, after the numbers it uses. Anything else goes below the selected question.
  change(f=>{const at=type==='total'?f.questions.length:Math.min(getState().at+1,f.questions.length);f.questions.splice(at,0,q);return at},'',{mode:'design',panel:true})
  requestAnimationFrame(()=>document.querySelector('main .selected')?.scrollIntoView({block:'nearest'}))
 }
 return <>
  <h2>{t('Add question','Añadir pregunta')}</h2>
  <div className="typeList">{types.map((type,i)=><Action key={type} disabled={form.questions.length>=200||type==='total'&&nums.length<2} onClick={()=>add(type,names()[i])}>{names()[i]}</Action>)}</div>
  <small>{t('Calculations need two earlier numeric fields.','Los cálculos requieren dos campos numéricos anteriores.')}</small>
  <Cancel/>
 </>
}
export function Calculations(){
 const {form}=useStore(),nums=form.questions.filter(numeric).map(q=>q.label)
 const [source,setSource]=useState(()=>'CALC "'+t('Amount','Importe')+'" = "'+(nums[0]||t('Quantity','Cantidad'))+'" * "'+(nums[1]||t('Unit cost','Costo unitario'))+'"')
 const [failed,setFailed]=useState(false)
 function apply(){
  let added:Question[]
  try{added=scriptFields(form.questions,source)}catch{return setFailed(true)}
  close()
  change(f=>{const at=f.questions.length;f.questions.push(...added);return at},'',{mode:'design',panel:true})
 }
 return <>
  <h2>Penko Script · CALC</h2>
  <p>{t('Add calculated fields using earlier numeric labels. Use one CALC line per result. Labels must be unique.','Añade cálculos con nombres de campos numéricos anteriores. Usa una línea CALC por resultado. Los nombres deben ser únicos.')}</p>
  <TextField label={t('Calculations','Cálculos')} multiline rows={5} value={source} onChange={setSource}/>
  <small>{nums.join(' · ')||t('Add number fields first.','Primero añade campos numéricos.')}</small>
  <small className="error" role="alert">{failed&&t('Check the CALC syntax, field names and the 200-field limit.','Revisa la sintaxis de CALC, los nombres y el límite de 200 campos.')}</small>
  <Button className="primary" onClick={apply}>{t('Add calculations','Añadir cálculos')}</Button>
  <Cancel/>
 </>
}
