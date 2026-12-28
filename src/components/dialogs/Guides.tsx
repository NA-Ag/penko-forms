import {t} from '../../language'
import {rules} from '../../model'
import {close,set,useStore} from '../../store'
import {Button,Row,symbols} from '../ui'
import {showShortcuts} from '../Keyboard'
import {CloseButton,PrivacyNotice} from './Messages'

export function Flow(){
 const {form}=useStore()
 const node=(key:string)=>{
  const i=form.questions.findIndex(q=>q.id===key)
  return <Button onClick={()=>{
   close();set({mode:'design',panel:true,at:i})
   requestAnimationFrame(()=>document.querySelector('main .selected')?.scrollIntoView({block:'center'}))
  }}>{(i+1)+' · '+form.questions[i].label}</Button>
 }
 return <>
  <h2>{t('Question flow','Flujo de preguntas')}</h2>
  {form.questions.map(q=><section key={q.id} className="flow">
   {!!q.more?.length&&<b>{q.any?t('Any','Alguna'):t('All','Todas')}</b>}
   {rules(q).map((r,i)=><Row key={i}>{node(r.id)}<b>{symbols[r.op]+' '+r.value}</b></Row>)}
   {q.math&&<Row>{node(q.math.a)}<b>{q.math.op}</b>{node(q.math.b)}</Row>}
   {(q.math||q.when)&&<span>{q.math?'↓  =':'↓'}</span>}
   {node(q.id)}
  </section>)}
  <CloseButton/>
 </>
}
export const Help=()=><>
 <h2>{t('How to use Forms','Cómo usar Forms')}</h2>
 <p>{t('Select a question to edit it. Add rules from earlier questions. Set an optional answer key to grade exact answers. Preview and save your project before sharing. Print includes all branches. Choose Save as PDF in the print dialog if available.','Selecciona una pregunta para editarla. Añade reglas con preguntas anteriores. Configura respuestas correctas para calificar coincidencias exactas. Revisa y guarda el proyecto antes de compartir. Imprimir incluye todas las ramas. Elige Guardar como PDF si está disponible.')}</p>
 <PrivacyNotice/><Button onClick={showShortcuts}>{t('Keyboard shortcuts','Atajos de teclado')}</Button><CloseButton/>
</>
