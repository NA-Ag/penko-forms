import {useState} from 'react'
import {template,titles} from '../../catalogue'
import {download} from '../../files'
import {t} from '../../language'
import {bundleQuestions,check,id,swapBankLanguage,validate,type Form} from '../../model'
import {warn} from '../../private/workspace'
import {change,chooseFiles,close,fail,safe,show,useStore} from '../../store'
import {Button,Check,Row,Select} from '../ui'
import {Action,Cancel} from './Messages'

export function QuestionBank(){
 const {form}=useStore(),[choice,setChoice]=useState('2')
 return <>
  <h2>{t('Question bank','Banco de preguntas')}</h2>
  <p>{t('Reuse questions from a project, a template or a saved bank. Banks are readable files with answer keys, without responses or private keys.','Reutiliza preguntas de proyectos, plantillas o bancos. Los bancos son archivos legibles con respuestas correctas, sin respuestas recibidas ni claves privadas.')}</p>
  <Action onClick={()=>safe(()=>show(<PickQuestions source={form} saving/>))}>{t('Save questions','Guardar preguntas')}</Action>
  <Action onClick={()=>chooseFiles('.pforms,.pbank',false,async([file])=>{
   check(file.size<80000000)
   const source=validate(JSON.parse(await file.text()))
   show(<PickQuestions source={source}/>)
  })}>{t('Open bank or project','Abrir banco o proyecto')}</Action>
  <Select label={t('Template','Plantilla')} options={titles().map((name,i):[string,string]=>[String(i),name])} value={choice} onChange={setChoice}/>
  <Action onClick={()=>show(<PickQuestions source={template(Number(choice))}/>)}>{t('Browse template questions','Ver preguntas de la plantilla')}</Action>
  <Cancel/>
 </>
}
function PickQuestions({source,saving=false}:{source:Form;saving?:boolean}){
 const {form}=useStore(),[selected,setSelected]=useState<ReadonlySet<string>>(new Set())
 const count=bundleQuestions(source.questions,selected).length
 function toggle(key:string,on:boolean){
  const next=new Set(selected)
  if(on)next.add(key);else next.delete(key)
  setSelected(next)
 }
 function submit(){
  const questions=bundleQuestions(source.questions,selected)
  if(!saving&&source.lang&&form.lang&&source.lang!==form.lang)swapBankLanguage(questions)
  const bank:Form={format:'forms1',id:id(),title:source.title,description:'',lang:source.lang,questions,replies:[]}
  try{validate(bank)}catch{return fail()}
  close()
  if(saving)return warn(()=>download(source.title+'.pbank',JSON.stringify(bank)))
  change(f=>{
   if(!f.lang&&source.lang)f.lang=source.lang
   const at=f.questions.length
   f.questions.push(...questions)
   return at
  })
  requestAnimationFrame(()=>document.querySelector('main .selected')?.scrollIntoView({block:'nearest'}))
 }
 return <>
  <h2>{source.title}</h2>
  <Row>
   <Button onClick={()=>setSelected(new Set(source.questions.map(q=>q.id)))}>{t('All','Todas')}</Button>
   <Button onClick={()=>setSelected(new Set())}>{t('None','Ninguna')}</Button>
  </Row>
  <small>{t('Including linked inputs · ','Con entradas vinculadas · ')+count+' / '+(saving?200:200-form.questions.length)}</small>
  <div className="bankList">{source.questions.map(q=><Check key={q.id} label={q.label} checked={selected.has(q.id)} onChange={on=>toggle(q.id,on)}/>)}</div>
  <Button className="primary" disabled={!count||!saving&&count+form.questions.length>200} onClick={submit}>{saving?t('Download bank','Descargar banco'):t('Insert questions','Insertar preguntas')}</Button>
  <Cancel/>
 </>
}
