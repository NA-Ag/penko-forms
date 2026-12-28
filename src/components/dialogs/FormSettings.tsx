import {useRef,useState} from 'react'
import {spanish,t} from '../../language'
import {choices,gradedField,grids,validate,type Appearance as Look,type Form,type Language} from '../../model'
import {change,close,useStore} from '../../store'
import {Button,Check,DraftField,Select,TextField,formStyle} from '../ui'
import {Action,Cancel} from './Messages'

export function Themes(){
 const {form}=useStore()
 return <>
  <h2>{t('Choose a theme','Elige un tema')}</h2>
  {[['iris',t('Iris','Lirio')],['sea',t('Ocean','Océano')],['rose',t('Berry','Frambuesa')],['forest',t('Forest','Bosque')],['ink',t('Ink','Tinta')]].map(([theme,name])=>
   <Action key={theme} className="primary" data-theme={theme} onClick={()=>change(f=>{f.theme=theme})}>{name+(theme===(form.theme||'iris')?' ✓':'')}</Action>)}
  <Cancel/>
 </>
}
const translated={parse:(v:string)=>v.trim()?v.trim().split('\n').map(s=>s.trim()):[],format:(v:string[])=>v.join('\n')}
export function Translations(){
 const {form}=useStore()
 const [copy,setCopy]=useState<Form>(()=>{
  const c=structuredClone(form)
  c.lang??=spanish()?'es':'en'
  c.alt??={title:'',description:''}
  for(const q of c.questions)q.alt??={label:'',hint:'',options:[]}
  return c
 })
 const [failed,setFailed]=useState(false)
 const edit=(fn:(c:Form)=>void)=>setCopy(old=>{const c=structuredClone(old);fn(c);return c})
 function apply(){
  try{validate(copy)}catch{return setFailed(true)}
  close();change(f=>{Object.assign(f,copy)})
 }
 return <>
  <h2>{t('Languages','Idiomas')}</h2>
  <Select label={t('Original language','Idioma original')} options={[['en','English'],['es','Español']]} value={copy.lang!} onChange={v=>edit(c=>{c.lang=v as Language})}/>
  <h3>{copy.lang==='en'?'Español':'English'}</h3>
  <small>{t('Blank fields use the original. Translate choices in order, one per line. Editing original fields clears their translations.','Los campos vacíos usan el original. Traduce las opciones en orden, una por línea. Editar campos originales borra sus traducciones.')}</small>
  <TextField label={copy.title} maxLength={120} value={copy.alt!.title} onChange={v=>edit(c=>{c.alt!.title=v})}/>
  <TextField label={copy.description||t('Description','Descripción')} multiline maxLength={2000} value={copy.alt!.description} onChange={v=>edit(c=>{c.alt!.description=v})}/>
  {copy.questions.map((q,i)=><details key={q.id}>
   <summary>{q.label}</summary>
   <TextField label={t('Question','Pregunta')} maxLength={500} value={q.alt!.label} onChange={v=>edit(c=>{c.questions[i].alt!.label=v})}/>
   <TextField label={q.hint||t('Hint','Pista')} maxLength={1000} value={q.alt!.hint} onChange={v=>edit(c=>{c.questions[i].alt!.hint=v})}/>
   {(['low','high'] as const).map(k=>q[k]&&<TextField key={k} label={q[k]!} maxLength={100} value={q.alt![k]??''} onChange={v=>edit(c=>{c.questions[i].alt![k]=v})}/>)}
   {grids(q)&&<DraftField label={q.rows!.join(' · ')} multiline value={q.alt!.rows??[]} {...translated} onChange={v=>edit(c=>{c.questions[i].alt!.rows=v})}/>}
   {(choices(q)||grids(q))&&<DraftField label={q.options.join(' · ')} multiline value={q.alt!.options} {...translated} onChange={v=>edit(c=>{c.questions[i].alt!.options=v})}/>}
  </details>)}
  <small className="error" role="alert">{failed&&t('Check the original and translated choices.','Revisa el original y las opciones traducidas.')}</small>
  <Button className="primary" onClick={apply}>{t('Apply','Aplicar')}</Button>
  <Cancel/>
 </>
}
export function Appearance(){
 const {form,at}=useStore()
 const [look,setLook]=useState<Look>({banner:'plain',font:'sans',spacing:'normal',...form.appearance})
 const edit=(k:keyof Look)=>(v:string)=>setLook({...look,[k]:v})
 return <>
  <h2>{t('Appearance','Apariencia')}</h2>
  <div className="sample" {...formStyle({theme:form.theme,appearance:look})}><h1>{form.title}</h1><fieldset><legend>{form.questions[at].label}</legend></fieldset></div>
  <Select label={t('Header','Encabezado')} options={[['plain',t('Plain','Sencillo')],['ribbon',t('Banner','Franja')],['stripe',t('Underline','Subrayado')]]} value={look.banner} onChange={edit('banner')}/>
  <Select label={t('Typeface','Tipografía')} options={[['sans','Sans serif'],['serif','Serif'],['mono',t('Monospace','Monoespaciada')]]} value={look.font} onChange={edit('font')}/>
  <Select label={t('Layout','Diseño')} options={[['compact',t('Compact','Compacto')],['normal','Normal'],['large',t('Large text','Texto grande')]]} value={look.spacing} onChange={edit('spacing')}/>
  <Action className="primary" onClick={()=>change(f=>{f.appearance=look})}>{t('Apply','Aplicar')}</Action>
  <Cancel/>
 </>
}
export function Assessment(){
 const {form}=useStore(),graded=form.questions.filter(gradedField),host=useRef<HTMLDivElement>(null)
 const [pass,setPass]=useState(String(form.pass??70)),[items,setItems]=useState(!!form.shuffle?.items),[options,setOptions]=useState(!!form.shuffle?.options)
 function apply(){
  if(!host.current!.querySelector('input')!.reportValidity())return
  close()
  change(f=>{f.pass=Number(pass);if(items||options)f.shuffle={items,options};else delete f.shuffle})
 }
 return <>
  <h2>{t('Assessment','Evaluación')}</h2>
  <div ref={host}><TextField label={t('Passing score (%)','Porcentaje para aprobar')} type="number" min={0} max={100} required value={pass} onChange={setPass}/></div>
  <Check label={t('Shuffle independent questions','Mezclar preguntas independientes')} checked={items} onChange={setItems}/>
  <Check label={t('Shuffle answer choices','Mezclar opciones de respuesta')} checked={options} onChange={setOptions}/>
  <small>{t('New order on each opening. Page starts, sections and linked fields stay fixed.','El orden cambia al abrir. Se mantienen los inicios de página, las secciones y los campos vinculados.')}</small>
  <p>{t('Graded questions · ','Preguntas calificadas · ')+graded.length+' / '+form.questions.length}</p>
  {graded.map(q=><div key={q.id}>{q.label+' · '+q.points+' pts'}</div>)}
  <small>{t('Hidden questions do not count. Select a question to edit its answer key, points and review note.','Las preguntas ocultas no cuentan. Selecciona una pregunta para editar la respuesta, los puntos y la nota de revisión.')}</small>
  <Button className="primary" onClick={apply}>{t('Apply','Aplicar')}</Button>
  <Cancel/>
 </>
}
