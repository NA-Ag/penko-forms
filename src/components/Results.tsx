import {Fragment,useMemo,useState} from 'react'
import {download} from '../files'
import {t} from '../language'
import {buckets,cell,correctAnswer,csv,decodeBytes,evaluate,gradedField,grids,numeric,shown as lines,type Answer,type Question} from '../model'
import {warn} from '../private/workspace'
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
const other=()=>t('Other','Otra')
export function GridCounts({q,values}:{q:Question;values:Answer[]}){
 return <div className="gridBox"><table>
  <thead><tr><td/>{q.options.map(column=><th key={column} scope="col">{column}</th>)}</tr></thead>
  <tbody>{q.rows!.map(row=><tr key={row}><th scope="row">{row}</th>{q.options.map(column=><td key={column}>{values.filter(v=>v.includes(cell(row,column))).length}</td>)}</tr>)}</tbody>
 </table></div>
}
const local=(sent?:string)=>{
 if(!sent)return ''
 const d=new Date(sent),two=(n:number)=>String(n).padStart(2,'0')
 return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())+' '+two(d.getHours())+':'+two(d.getMinutes())
}
/** One column per question, or per row of a grid. */
const columns=(questions:Question[])=>questions.flatMap(q=>grids(q)
 ?q.rows!.map(row=>({name:q.label+' ['+row+']',read:(e:Result)=>q.options.filter(column=>e.answers[q.id]?.includes(cell(row,column)))}))
 :[{name:q.label,read:(e:Result)=>lines(q,e.answers[q.id])}])
function QuestionSummary({q,rows}:{q:Question;rows:Result[]}){
 const values=rows.map(e=>e.answers[q.id]).filter(v=>v!==undefined),shown=rows.filter(e=>e.visible.includes(q.id)).length
 const written=q.other?values.flat().filter(v=>!q.options.includes(v)):[]
 const listed=q.other?written:buckets(q).length||grids(q)||q.type==='total'?[]:values.flatMap(v=>lines(q,v))
 return <section className="card">
  <strong>{q.label}</strong>
  <small>{t('Answered ','Respondidas ')+values.length+' / '+shown+t(' shown',' mostradas')}</small>
  {gradedField(q)&&shown>0&&<b>{t('Correct · ','Correctas · ')+Math.round(100*rows.filter(e=>correctAnswer(q,e.answers[q.id])).length/shown)+'%'}</b>}
  {numeric(q)&&!!values.length&&<NumberSummary values={values}/>}
  {!!values.length&&[...buckets(q),...(q.other?[other()]:[])].map((opt,i)=>{
   const count=i===buckets(q).length?written.length:values.filter(v=>Array.isArray(v)?v.includes(opt):v===opt).length
   return <Row key={i}><span>{opt}</span><progress aria-label={opt} max={values.length} value={count}/><b>{count+' · '+Math.round(count*100/values.length)+'%'}</b></Row>
  })}
  {grids(q)&&!!values.length&&<GridCounts q={q} values={values}/>}
  {!!listed.length&&<details><summary>{t('Read the answers','Leer las respuestas')}</summary><ul>{listed.map((v,i)=><li key={i}>{v}</li>)}</ul></details>}
 </section>
}
function Response({result:e,questions}:{result:Result;questions:Question[]}){
 const [open,setOpen]=useState(false)
 return <details onToggle={event=>setOpen(event.currentTarget.open)}>
  <summary>{'#'+(e.index+1)+(e.max?' · '+e.score+' / '+e.max:'')+(e.sent?' · '+local(e.sent):'')}</summary>
  {open&&<>
   {questions.filter(q=>e.visible.includes(q.id)).map(q=><Fragment key={q.id}><strong>{q.label}</strong><p>{lines(q,e.answers[q.id]).join(', ')||'—'}</p>
    {q.type==='file'&&e.answers[q.id]&&<Button onClick={()=>{const [name,data]=e.answers[q.id];download(name,decodeBytes(data),'application/octet-stream')}}>{t('Download file','Descargar archivo')}</Button>}</Fragment>)}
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
 const all=useMemo(()=>form.replies.map((r,index):Result=>({...evaluate(form,r.answers),index,id:r.id,sent:r.sent})),[form])
 const needle=query.trim().toLowerCase()
 const rows=all.filter(e=>{
  if(filter==='full'&&(!e.max||e.score!==e.max))return false
  if(filter==='review'&&e.score===e.max)return false
  if(filter==='none'&&e.max)return false
  return !needle||questions.some(q=>lines(q,e.answers[q.id]).some(v=>v.toLowerCase().includes(needle)))
 })
 const graded=rows.filter(e=>e.max)
 const exportCsv=()=>show(<>
  <h2>{t('Export results','Exportar resultados')}</h2>
  <PrivacyNotice/>
  <Action className="primary" onClick={()=>warn(()=>download(form.title+'.csv',csv([[...columns(questions).map(c=>c.name),t('Score','Puntos'),t('Maximum','Máximo'),t('Sent','Enviada')],...rows.map(e=>[...columns(questions).map(c=>c.read(e)),e.score,e.max,local(e.sent)])]),'text/csv;charset=utf-8'))}>{t('Download CSV','Descargar CSV')}</Action>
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
