import {useRef} from 'react'
import {t} from '../language'
import {buckets,cell,choices,correctAnswer,gradedField,grids,numeric,shown as lines,type Evaluation,type Form} from '../model'
import {warn} from '../private/workspace'
import {printPaper,useStore} from '../store'
import {Button,formStyle} from './ui'
import {Cancel} from './dialogs/Messages'
import {OfficeButtons,type Section} from './dialogs/Office'

export type Result=Evaluation&{index:number;id:string;sent?:string}
const passed=(f:Form,e:Evaluation)=>100*e.score>=e.max*(f.pass??70)
export const passSummary=(f:Form,rows:Evaluation[])=>t('Passed · ','Aprobaron · ')+rows.filter(e=>passed(f,e)).length+' / '+rows.length+t('   Threshold · ','   Mínimo · ')+(f.pass??70)+'%'
export const percent=(rows:Evaluation[])=>Math.round(rows.reduce((n,e)=>n+100*e.score/e.max,0)/rows.length)+'%'

function ReportBody({form,rows,individual,title}:{form:Form;rows:Result[];individual:boolean;title:string}){
 const graded=rows.filter(e=>e.max)
 const stats=form.questions.filter(q=>q.type!=='section').map(q=>{
  const shown=rows.filter(e=>e.visible.includes(q.id))
  return {q,shown:shown.length,values:shown.map(e=>e.answers[q.id]).filter(v=>v!==undefined),correct:shown.filter(e=>correctAnswer(q,e.answers[q.id])).length}
 }).filter(s=>s.shown)
 const weak=individual?[]:stats.filter(s=>gradedField(s.q)&&s.correct<s.shown).sort((a,b)=>a.correct/a.shown-b.correct/b.shown).slice(0,3)
 return <>
  <h1>{form.title}</h1>
  <h3>{title+' · '+(individual?'#'+(rows[0].index+1):rows.length+' / '+form.replies.length)}</h3>
  {!!graded.length&&<>
   <strong>{individual?rows[0].score+' / '+rows[0].max+' · '+(passed(form,rows[0])?t('Passed','Aprobado'):t('Needs review','Para revisar')):passSummary(form,graded)}</strong>
   <p>{t('Score · ','Puntuación · ')+percent(graded)+(individual?'':t(' average',' promedio'))}</p>
  </>}
  {!!weak.length&&<h3>{t('Review priorities','Prioridades de repaso')}</h3>}
  {weak.map(s=><p key={s.q.id}>{s.q.label+' · '+(s.shown-s.correct)+t(' missed',' sin acierto')}</p>)}
  {stats.map(({q,shown,values,correct})=><section key={q.id}>
   <strong>{q.label}</strong>
   {individual?<p>{values.flatMap(v=>lines(q,v)).join(', ')||'—'}</p>:<>
    <p>{t('Answered ','Respondidas ')+values.length+' / '+shown}</p>
    {numeric(q)&&!!values.length&&<div>{t('Average · ','Promedio · ')+Number(values.reduce((a,b)=>a+Number(b)/values.length,0).toFixed(3))}</div>}
    {(choices(q)||q.type==='scale')&&buckets(q).map(option=><div key={option}>{option+' · '+values.filter(v=>Array.isArray(v)?v.includes(option):v===option).length}</div>)}
    {grids(q)&&q.rows!.map(row=><div key={row}>{row+' · '+q.options.map(column=>column+' '+values.filter(v=>v.includes(cell(row,column))).length).join(' · ')}</div>)}
   </>}
   {gradedField(q)&&<b>{individual?(correct?q.points:0)+' / '+q.points+' pts':t('Correct · ','Correctas · ')+correct+' / '+shown}</b>}
   {gradedField(q)&&q.feedback&&correct<shown&&<p>{q.feedback}</p>}
  </section>)}
 </>
}
/** Turns the report on screen into headings and lines for the other Penko apps. */
function reportSections(preview:HTMLElement):Section[]{
 const heading=preview.querySelector('h3')!,sections:Section[]=[{title:heading.textContent!,lines:[]}]
 for(const node of preview.children){
  if(node.matches('section'))sections.push({title:node.firstElementChild!.textContent!,lines:[...node.children].slice(1).map(n=>n.textContent!)})
  else if(node!==heading&&!node.matches('h1'))sections[0].lines.push(node.textContent!)
 }
 return sections
}
export function Report({rows,individual=false}:{rows:Result[];individual?:boolean}){
 const {form}=useStore(),preview=useRef<HTMLDivElement>(null)
 const title=individual?t('Individual report','Informe individual'):t('Summary report','Informe general')
 const body=<ReportBody form={form} rows={rows} individual={individual} title={title}/>
 return <>
  <h2>{title}</h2>
  <div ref={preview} className="report" {...formStyle(form)}>{body}</div>
  <OfficeButtons sections={()=>reportSections(preview.current!)} suffix={title}/>
  <Button className="primary" onClick={()=>warn(()=>printPaper(<div className="report paper" {...formStyle(form)}>{body}</div>))}>{t('Print report','Imprimir informe')}</Button>
  <Cancel/>
 </>
}
