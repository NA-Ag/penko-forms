import {Fragment,useMemo,useState} from 'react'
import {download} from '../files'
import {t} from '../language'
import {choices,correctAnswer,csv,evaluate,gradedField,numeric,type Answer,type Question} from '../model'
import {importReplies} from '../replies'
import {confirmBox,getState,set,show,useStore} from '../store'
import {Action,Cancel,PrivacyNotice} from './dialogs/Messages'
import {Report,passSummary,percent,type Result} from './Report'
import {Button,Row,Select,TextField} from './ui'

function NumberSummary({values}:{values:Answer[]}){
 const ordered=values.map(Number).sort((a,b)=>a-b),mid=Math.floor(ordered.length/2)
 const median=ordered.length%2?ordered[mid]:ordered[mid-1]/2+ordered[mid]/2
 const average=ordered.reduce((s,v)=>s+v/ordered.length,0)
 return <p>{t('Average ','Promedio ')+Number(average.toFixed(3))+t(' · Median ',' · Mediana ')+median+t(' · Range ',' · Intervalo ')+ordered[0]+' – '+ordered.at(-1)}</p>
}
function QuestionSummary({q,rows}:{q:Question;rows:Result[]}){
 const values=rows.map(e=>e.answers[q.id]).filter(v=>v!==undefined),shown=rows.filter(e=>e.visible.includes(q.id)).length
 return <section className="card">
  <strong>{q.label}</strong>
  <small>{t('Answered ','Respondidas ')+values.length+' / '+shown+t(' shown',' mostradas')}</small>
  {gradedField(q)&&shown>0&&<b>{t('Correct · ','Correctas · ')+Math.round(100*rows.filter(e=>correctAnswer(q,e.answers[q.id])).length/shown)+'%'}</b>}
  {numeric(q)&&!!values.length&&<NumberSummary values={values}/>}
  {(choices(q)||q.type==='rating')&&!!values.length&&(q.type==='rating'?['1','2','3','4','5']:q.options).map(opt=>{
   const count=values.filter(v=>Array.isArray(v)?v.includes(opt):v===opt).length
   return <Row key={opt}><span>{opt}</span><progress aria-label={opt} max={values.length} value={count}/><b>{count+' · '+Math.round(count*100/values.length)+'%'}</b></Row>
  })}
 </section>
}
function Response({result:e,questions}:{result:Result;questions:Question[]}){
 const [open,setOpen]=useState(false)
 return <details onToggle={event=>setOpen(event.currentTarget.open)}>
  <summary>{'#'+(e.index+1)+(e.max?' · '+e.score+' / '+e.max:'')}</summary>
  {open&&<>
   {questions.filter(q=>e.visible.includes(q.id)).map(q=><Fragment key={q.id}><strong>{q.label}</strong><p>{[e.answers[q.id]??'—'].flat().join(', ')}</p></Fragment>)}
   <Button onClick={()=>show(<Report rows={[e]} individual/>)}>{t('Individual report','Informe individual')}</Button>
   <Button onClick={()=>confirmBox(t('Remove this response from the open project?','¿Quitar esta respuesta del proyecto abierto?'),()=>{
    const {form}=getState()
    set({form:{...form,replies:form.replies.filter(r=>r.id!==e.id)},dirty:true})
   })}>{t('Delete response','Eliminar respuesta')}</Button>
  </>}
 </details>
}
export function Results(){
 const {form}=useStore(),[query,setQuery]=useState(''),[filter,setFilter]=useState('all')
 const questions=form.questions.filter(q=>q.type!=='section')
 const all=useMemo(()=>form.replies.map((r,index):Result=>({...evaluate(form,r.answers),index,id:r.id})),[form])
 const needle=query.trim().toLowerCase()
 const rows=all.filter(e=>{
  if(filter==='full'&&(!e.max||e.score!==e.max))return false
  if(filter==='review'&&e.score===e.max)return false
  if(filter==='none'&&e.max)return false
  return !needle||Object.values(e.answers).some(v=>String(v).toLowerCase().includes(needle))
 })
 const graded=rows.filter(e=>e.max)
 const exportCsv=()=>show(<>
  <h2>{t('Export results','Exportar resultados')}</h2>
  <PrivacyNotice/>
  <Action className="primary" onClick={()=>download(form.title+'.csv',csv([[...questions.map(q=>q.label),t('Score','Puntos'),t('Maximum','Máximo')],...rows.map(e=>[...questions.map(q=>e.answers[q.id]),e.score,e.max])]),'text/csv;charset=utf-8')}>{t('Download CSV','Descargar CSV')}</Action>
  <Cancel/>
 </>)
 return <>
  <h1>{t('Responses','Respuestas')+' · '+form.replies.length}</h1>
  <p>{form.title}</p>
  <Row>
   <Button className="primary" onClick={importReplies}>{t('Import responses','Importar respuestas')}</Button>
   {!!all.length&&<><Button onClick={exportCsv}>Penko Calc · CSV</Button>
   <Button disabled={!rows.length} onClick={()=>show(<Report rows={rows}/>)}>{t('Summary report','Informe general')}</Button></>}
  </Row>
  {!all.length?<p>{t('Share an HTML form, then import the returned .preply files here.','Comparte un formulario HTML e importa aquí los archivos .preply recibidos.')}</p>:<>
   <PrivacyNotice/>
   <TextField label={t('Find responses','Buscar respuestas')} value={query} onChange={setQuery}/>
   <Select label={t('Score filter','Filtro de puntuación')} options={[['all',t('All','Todas')],['full',t('Full marks','Puntaje completo')],['review',t('Needs review','Para revisar')],['none',t('Ungraded','Sin calificar')]]} value={filter} onChange={setFilter}/>
   <p className="notice">{t('Selected for CSV · ','Selección para CSV · ')+rows.length+' / '+all.length+t('    Average score · ','    Promedio de notas · ')+(graded.length?percent(graded):'—')}</p>
   {!!graded.length&&<strong>{passSummary(form,graded)}</strong>}
   {questions.map(q=><QuestionSummary key={q.id} q={q} rows={rows}/>)}
   <h2>{t('Individual responses','Respuestas individuales')}</h2>
   {rows.map(e=><Response key={e.id} result={e} questions={questions}/>)}
  </>}
 </>
}
