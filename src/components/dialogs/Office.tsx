import {download} from '../../files'
import {spanish,t} from '../../language'
import {buckets,choices,grids,id,maxProject,rules,type Form} from '../../model'
import {warn} from '../../private/workspace'
import {fail,set,useStore} from '../../store'
import {localText} from '../FormView'
import {Button,Row,symbols} from '../ui'
import {Action,Cancel} from './Messages'

export interface Section{title:string;lines:string[]}
export function OfficeButtons({sections,suffix=t('Worksheet','Hoja de trabajo')}:{sections:()=>Section[];suffix?:string}){
 const {form}=useStore(),filename=form.title+' - '+suffix
 function writer(){
  const doc=document.implementation.createHTMLDocument(form.title)
  const add=(tag:string,text:string)=>{const n=doc.createElement(tag);n.textContent=text;doc.body.append(n)}
  const meta=doc.createElement('meta')
  meta.setAttribute('charset','utf-8');doc.head.append(meta)
  doc.documentElement.lang=spanish()?'es':'en'
  add('h1',form.title)
  for(const {title,lines} of sections()){
   add('h2',title)
   for(const line of lines)for(const text of line.split('\n'))add('p',text)
  }
  warn(()=>download(filename+'.html','<!doctype html>'+doc.documentElement.outerHTML,'text/html;charset=utf-8'))
 }
 function thought(){
  const pages=sections().map(({title,lines})=>({
   id:id(),title:title.slice(0,120),kind:'note',section:'',body:[...(title.length>120?[title]:[]),...lines].join('\n\n'),
   links:[],items:[],edges:[],ink:[],sources:[form.title]
  }))
  const raw=JSON.stringify({format:'thought1',id:id(),title:form.title,pages})
  if(raw.length>maxProject||pages.some(p=>p.body.length>1000000))return fail()
  warn(()=>download(filename+'.pthought',raw))
 }
 return <>
  <small>{t('Writer and Thought exports are readable files. Report exports include the displayed results and review notes.','Las exportaciones a Writer y Thought son archivos legibles. Los informes incluyen los resultados y notas de revisión que se muestran.')}</small>
  <Row><Button onClick={writer}>Penko Writer · HTML</Button><Button onClick={thought}>Penko Thought · PTHOUGHT</Button></Row>
 </>
}
function worksheet(form:Form):Section[]{
 const text=localText(form),ref=(k:string)=>form.questions.findIndex(q=>q.id===k)+1
 return [{title:text.title,lines:[text.description]},...form.questions.map((q,i)=>{
  const lines:string[]=[]
  if(q.when)lines.push(t('Only if ','Solo si ')+rules(q).map(r=>'#'+ref(r.id)+' '+symbols[r.op]+' '+text.option(form.questions[ref(r.id)-1],r.value)).join(q.any?t(' OR ',' O '):t(' AND ',' Y ')))
  if(text.hint(q))lines.push(text.hint(q))
  if(choices(q))lines.push(...q.options.map(opt=>(q.type==='multiple'?'□ ':'○ ')+text.option(q,opt)),...(q.other?[t('Other: ','Otra: ')+'________________']:[]))
  else if(q.type==='scale')lines.push([text.end(q,'low'),...buckets(q).map(n=>'○ '+n),text.end(q,'high')].filter(Boolean).join('   '))
  else if(grids(q))lines.push(...q.rows!.map(row=>text.row(q,row)+':   '+q.options.map(o=>(q.type==='grid'?'○ ':'□ ')+text.option(q,o)).join('   ')))
  else if(q.type==='file')lines.push('□ '+t('Attach the file','Adjunta el archivo'))
  else if(q.type==='rating')lines.push('①   ②   ③   ④   ⑤')
  else if(q.math)lines.push('#'+ref(q.math.a)+' '+q.math.op+' #'+ref(q.math.b)+' = __________')
  else if(q.type!=='section')lines.push('________________________________')
  return {title:(i+1)+'. '+text.label(q)+(q.required?' *':''),lines}
 })]
}
export function Office(){
 const {form}=useStore()
 return <>
  <h2>Penko Office</h2>
  <p>{t('Editable worksheet without grading keys. For a report, open Responses.','Hoja editable sin respuestas correctas. Para un informe, abre Respuestas.')}</p>
  <OfficeButtons sections={()=>worksheet(form)}/>
  {!!form.replies.length&&<Action onClick={()=>set({mode:'results'})}>{t('View results for Calc','Ver resultados para Calc')}</Action>}
  <Cancel/>
 </>
}
