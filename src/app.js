function template(i,bilingual=true){
 const q=(kind,label,opts)=>({...question(kind,label,opts),required:true})
 const yes=t('Yes','Sí'),no='No'
 const f={format:'forms1',id:id(),title:titles()[i],description:'',questions:[],replies:[]}
 if(i===0)f.questions=[question('short',t('Your question','Tu pregunta'))]
 if(i===1){
  f.description=t('Help shape the next workshop.','Ayuda a preparar el próximo taller.')
  const a=q('rating',t('How useful was the workshop?','¿Qué tan útil fue el taller?'))
  a.hint=t('1 · Not useful     5 · Very useful','1 · Nada útil     5 · Muy útil')
  const b=q('choice',t('Would you join another session?','¿Participarías en otra sesión?'),[yes,no])
  const c=question('long',t('What should we explore next?','¿Qué tema te interesa para la próxima sesión?'))
  c.when={id:b.id,op:'is',value:yes}
  f.questions=[a,b,c]
 }
 if(i===2){
  const a=q('choice','12 × 4',['42','48','64']),b=q('number','125 − 37'),c=q('short',t('Capital of Mexico','Capital de México'))
  a.key='48';b.key='88';c.key=t('Mexico City','Ciudad de México')
  f.questions=[a,b,c]
 }
 if(i===3){
  const a=q('number',t('Quantity','Cantidad')),b=q('number',t('Unit cost','Costo unitario'))
  const c=q('total','Total');c.math={a:a.id,b:b.id,op:'*'}
  f.questions=[a,b,c]
 }
 if(i===4)f.questions=[q('short',t('Display name','Nombre para mostrar')),q('date',t('Preferred date','Fecha preferida')),q('multiple',t('Sessions','Sesiones'),[t('Morning','Mañana'),t('Afternoon','Tarde')]),question('email',t('Contact email','Correo de contacto'))]
 if(i>=5)expandTemplate(i,f)
 if(bilingual&&i){
  const original=es
  es=!es
  const alt=template(i,false)
  es=original
  f.lang=es?'es':'en'
  f.alt={title:alt.title,description:alt.description}
  f.questions.forEach((q,j)=>{
   const {label,hint,options}=alt.questions[j]
   q.alt={label,hint,options}
   if(q.type==='short'&&q.key)q.altKey=alt.questions[j].key
  })
 }
 return f
}
const titles=()=>[t('Untitled form','Formulario sin título'),t('Workshop feedback','Opiniones del taller'),t('Quick quiz','Prueba rápida'),t('Cost estimate','Presupuesto'),t('Event sign-up','Registro al evento'),...catalogue.map(entry=>localPair(entry[1]))]
const names=()=>[t('Short text','Texto breve'),t('Paragraph','Párrafo'),t('Single choice','Una opción'),t('Multiple choice','Varias opciones'),t('Number','Número'),t('Date','Fecha'),t('Email','Correo'),t('Rating','Valoración'),t('Calculation','Cálculo'),t('Section','Sección')]
const typeName=q=>names()[types.indexOf(q.type)]
let f=template(1),at=0,mode='design',past=[],future=[],dirty=false,panel=!matchMedia('(max-width:1050px)').matches,dark=false
const left=el(body,'nav'),main=el(body,'main'),right=el(body,'nav'),aside=el(body,'aside'),dialog=el(body,'dialog')
left.id='files';right.id='tools'
function rail(h,path,text,fn,active=false){
 const b=button(h,'',fn,active?'active':'')
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[path]+'"/></svg>'
 b.append(text);return b
}
function popup(title){
 dialog.replaceChildren();el(dialog,'h2',title)
 if(!dialog.open)dialog.showModal()
 return dialog
}
const close=()=>dialog.close()
function action(text,fn,cls){return button(dialog,text,()=>{close();fn()},cls)}
function cancel(){button(dialog,t('Cancel','Cancelar'),close)}
function alertBox(text){popup(text);button(dialog,t('Close','Cerrar'),close)}
function confirmBox(text,fn){popup(text);action(t('Continue','Continuar'),fn,'primary');cancel()}
function fail(){alertBox(t('Check questions, options, rules and answer keys. Check the file type and size when opening a file.','Revisa preguntas, opciones, reglas y respuestas correctas. Al abrir un archivo, revisa el tipo y el tamaño.'))}
function safe(fn){try{validate(f);fn()}catch{fail()}}
function notice(host){
 el(host,'small',t('Projects and CSV are unencrypted. Projects include answer keys, responses and any private key. Share only the HTML form.','Los proyectos y CSV no se cifran. Los proyectos incluyen respuestas correctas, respuestas recibidas y la clave privada si existe. Comparte solo el formulario HTML.'),'notice')
}
function fresh(next){
 const apply=()=>{f=next;at=0;past=[];future=[];dirty=false;mode=f.replies.length?'results':'design';draw()}
 if(dirty)confirmBox(t('Discard unsaved changes?','¿Descartar cambios sin guardar?'),apply)
 else apply()
}
function snapshot(){return JSON.stringify({f,at})}
function change(fn,redraw=true){
 if(f.replies.length)return
 past.push(snapshot());if(past.length>40)past.shift()
 future=[];dirty=true;fn()
 if(redraw)draw()
 else updateStatus()
}
function undo(from,to){
 if(!from.length)return
 to.push(snapshot());({f,at}=JSON.parse(from.pop()));dirty=true;draw()
}
function templates(){
 popup(t('Choose a starting point','Elige un punto de partida'))
 const query=field(dialog,t('Find a template','Buscar plantilla'),'',refresh)
 const category=select(dialog,t('Category','Categoría'),[['',t('All','Todas')],...categories.map((c,i)=>[i,localPair(c)])],'',refresh)
 const list=el(dialog,'div','','catalogue')
 function refresh(){
  list.replaceChildren()
  titles().forEach((v,i)=>{
   const group=catalogue[i-5]?.[0]||0
   if(category.value!==''&&group!==Number(category.value)||!v.toLowerCase().includes(query.value.toLowerCase().trim()))return
   const item=button(list,v,()=>{close();fresh(template(i))})
   item.ariaLabel=v
   el(item,'small',localPair(categories[group])+' · '+(catalogue[i-5]?.length-2||[1,3,3,3,4][i]))
  })
  if(!list.children.length)el(list,'p',t('No matches','Sin resultados'))
 }
 refresh()
 cancel()
}
function choose(ext,many,fn){
 const file=document.createElement('input');file.type='file';file.accept=ext;file.multiple=many
 file.onchange=async()=>{if(file.files.length)try{await fn([...file.files])}catch{fail()}}
 file.click()
}
async function parseProject(text){
 check(text.length<20000000)
 const next=validate(JSON.parse(text)),v=await version(next),ids=new Set()
 check(Array.isArray(next.replies)&&next.replies.length<=5000)
 next.replies=next.replies.map(r=>{check(!ids.has(r.id));ids.add(r.id);return accept(next,v,r)})
 return next
}
function openProject(){
 choose('.pforms',false,async([file])=>{check(file.size<=80000000);fresh(await parseProject(await file.text()))})
}
function save(){
 safe(()=>{
  popup(t('Save project','Guardar proyecto'));notice(dialog)
  const raw=JSON.stringify(f)
  if(raw.length>=20000000)return fail()
  action(t('Download project','Descargar proyecto'),()=>{
   download(f.title+'.pforms',raw)
   popup(t('Did the download finish?','¿Terminó la descarga?'))
   action(t('File saved','Archivo guardado'),()=>{dirty=false;updateStatus()});cancel()
  },'primary')
  action(t('Save in browser','Guardar en navegador'),()=>{
   try{localStorage.setItem('forms1:'+f.id,raw);dirty=false;draw()}catch{alertBox(t('Browser save failed. Download a project.','No se pudo guardar. Descarga el proyecto.'))}
  })
  localNotice();cancel()
 })
}
function localNotice(){
 el(dialog,'small',t('Browser copies are visible on this profile. Saving replaces the previous copy. Clearing site data can remove them. Deleting a copy leaves downloads intact.','Las copias son visibles en este perfil. Guardar reemplaza la copia anterior. Borrar datos del sitio puede eliminarlas. Las descargas permanecen aunque borres una copia.'))
}
function library(){
 popup(t('Library','Biblioteca'));localNotice()
 try{
  const keys=Object.keys(localStorage).filter(k=>k.startsWith('forms1:'))
  if(!keys.length)el(dialog,'p',t('No saved projects.','No hay proyectos guardados.'))
  for(const k of keys){
   const r=row(dialog)
   let name='—'
   try{name=JSON.parse(localStorage.getItem(k)).title}catch{}
   button(r,name,async()=>{try{const next=await parseProject(localStorage.getItem(k));close();fresh(next)}catch{fail()}})
   button(r,t('Delete','Eliminar'),()=>confirmBox(t('Delete browser copy?','¿Eliminar copia del navegador?'),()=>{localStorage.removeItem(k);library()}))
  }
 }catch{return fail()}
 button(dialog,t('Close','Cerrar'),close)
}
function share(){
 safe(()=>{
  popup(t('Share a form','Compartir formulario'));notice(dialog)
  el(dialog,'p',t('Send the HTML file. Each person opens it in a browser and returns a .preply file. Import those files in Responses. Keep the matching project. Changes to questions require a new form file.','Envía el HTML. Cada persona lo abre en un navegador y devuelve un archivo .preply. Importa esos archivos en Respuestas. Conserva el proyecto original. Si cambias preguntas, vuelve a distribuir el formulario.'))
  if(!f.publicKey&&!f.replies.length)button(dialog,t('Enable encrypted replies','Activar respuestas cifradas'),()=>{
   confirmBox(t('This creates a new form version. Earlier response files will no longer match. Keep the original project if already distributed.','Se creará otra versión. Las respuestas anteriores ya no coincidirán. Conserva el proyecto original si ya lo compartiste.'),enableProtection)
  })
  let ready=!f.publicKey
  if(f.publicKey){
   if(JSON.stringify(f).length>=20000000)return fail()
   el(dialog,'p',t('Only the public key goes into the shared form. Keep the matching project with its private key. Losing it can make replies unreadable. The project, imported answers, browser copies and CSV files are unencrypted.','El formulario solo incluye la clave pública. Conserva el proyecto con su clave privada. Si lo pierdes, las respuestas pueden quedar inaccesibles. El proyecto, las respuestas importadas, las copias del navegador y los CSV no se cifran.'))
   button(dialog,t('Download author project','Descargar proyecto del autor'),()=>{
    download(f.title+'.pforms',JSON.stringify(f));ready=true;send.disabled=false
   })
  }
  const send=action(t('Download form','Descargar formulario'),()=>{
   const data=encodeURIComponent(JSON.stringify(publicForm(f)))
   download(f.title+'.html',standalone.replace('__PAYLOAD__',()=>data),'text/html;charset=utf-8')
  },'primary')
  send.disabled=!ready
  cancel()
 })
}
function add(){
 popup(t('Add question','Añadir pregunta'))
 types.forEach((type,i)=>{
  const nums=f.questions.filter(numeric)
  action(names()[i],()=>change(()=>{
   const q=question(type,names()[i],['A','B'])
   if(type==='total')q.math={a:nums[0].id,b:nums[1].id,op:'+'}
   f.questions.push(q);at=f.questions.length-1;mode='design';panel=true
  })).disabled=f.questions.length>=200||type==='total'&&nums.length<2
 })
 el(dialog,'small',t('Calculations need two earlier numeric fields.','Los cálculos requieren dos campos numéricos anteriores.'))
 cancel()
}
function edit(host,label,obj,k,kind='text',limit=500,refresh=false){
 let started=false
 const n=field(host,label,obj[k]??'',v=>{
  const set=()=>{
   obj[k]=kind==='number'?Number(v):v
   if(obj.alt&&['title','description','label','hint'].includes(k))obj.alt[k]=''
   if(k==='key'&&obj.altKey){obj.altKey='';aside.querySelector('[data-altkey]').value=''}
  }
  if(!started){change(set,false);started=true}else set()
  if(refresh)draw()
  else if(obj!==f)refreshCards()
 },kind)
 n.maxLength=limit
 n.onblur=()=>{started=false}
 return n
}
function dependencies(q){return [...rules(q).map(r=>r.id),q.math?.a,q.math?.b].filter(Boolean)}
function move(i,j){
 const copy=[...f.questions]
 copy.splice(j,0,...copy.splice(i,1))
 if(copy.some((q,k)=>dependencies(q).some(dep=>!copy.slice(0,k).some(src=>src.id===dep))))return alertBox(t('Keep linked questions after their inputs.','Mantén las preguntas vinculadas después de sus entradas.'))
 change(()=>{f.questions=copy;at=j})
}
function properties(){
 const q=f.questions[at],prior=f.questions.slice(0,at)
 el(aside,'h3',typeName(q))
 if(at)edit(aside,t('Start a new page','Empezar otra página'),q,'page','checkbox')
 edit(aside,t('Question','Pregunta'),q,'label')
 edit(aside,t('Instructions','Instrucciones'),q,'hint','textarea',1000)
 if(q.type!=='section')edit(aside,t('Required','Obligatoria'),q,'required','checkbox')
 if(choices(q)){
  const n=field(aside,t('One option per line','Una opción por línea'),q.options.join('\n'),v=>{
   if(!n.dataset.edit){change(()=>{},false);n.dataset.edit='1'}
   if(q.alt)q.alt.options=[]
   if(q.correct)q.correct=[]
   q.options=v.split('\n').map(x=>x.trim())
  },'textarea')
  n.onchange=()=>{
   n.dataset.edit=''
   if(q.key&&!q.options.includes(q.key))q.key=''
   const key=aside.querySelector('select')
   if(q.type==='choice'&&key){
    key.replaceChildren()
    for(const opt of ['',...q.options])el(key,'option',opt||'—').value=opt
    key.value=q.key
   }
   if(q.type==='multiple')draw();else refreshCards()
  }
 }
 if(q.math){
  const opts=prior.filter(numeric).map(a=>[a.id,a.label])
  for(const k of ['a','op','b'])select(aside,k==='op'?t('Operation','Operación'):k.toUpperCase(),k==='op'?['+','-','*','/'].map(x=>[x,x]):opts,q.math[k],v=>change(()=>q.math[k]=v))
 }
 if(q.type==='multiple'){
  el(aside,'h4',t('Correct set · exact match','Conjunto correcto · coincidencia exacta'))
  for(const opt of q.options)field(aside,opt,q.correct?.includes(opt)||false,on=>change(()=>{
   q.correct=on?[...(q.correct||[]),opt]:q.correct.filter(x=>x!==opt)
  }),'checkbox')
 }
 if(['number','rating','short','choice'].includes(q.type)){
  el(aside,'h4',t('Auto grading','Calificación automática'))
  const label=t('Correct answer (optional)','Respuesta correcta (opcional)')
  if(choices(q))select(aside,label,[['','—'],...q.options.map(s=>[s,s])],q.key,v=>change(()=>q.key=v))
  else edit(aside,label,q,'key')
  if(q.type==='short')edit(aside,t('Also accept','Aceptar también'),q,'altKey').dataset.altkey=''
  if(q.type==='number'){
   const n=edit(aside,t('Allowed error ±','Error permitido ±'),q,'tolerance','number')
   n.min=0;n.step='any'
  }
 }
 if(['number','rating','short','choice','multiple'].includes(q.type)){
  edit(aside,t('Review note','Nota de revisión'),q,'feedback','textarea',1000)
  const points=edit(aside,t('Points','Puntos'),q,'points','number');points.min=1;points.max=100
 }
 const available=prior.filter(a=>a.type!=='section')
 if(available.length){
  el(aside,'h4',t('Show when','Mostrar cuando'))
  if(q.more?.length)select(aside,t('Match','Cumplir'),[['all',t('All conditions','Todas las condiciones')],['any',t('Any condition','Alguna condición')]],q.any?'any':'all',v=>change(()=>q.any=v==='any'))
  const list=q.when?rules(q):[null]
  list.forEach((rule,i)=>{
   const block=el(aside,'section','','condition')
   select(block,t('Earlier question','Pregunta anterior')+' '+(i+1),[['',t('None','Ninguna')],...available.map(a=>[a.id,a.label])],rule?.id||'',v=>change(()=>{
    const updated=rules(q)
    if(v)updated[i]={id:v,op:'filled',value:''}
    else updated.splice(i,1)
    if(updated.length){q.when=updated.shift();q.more=updated}
    else{delete q.when;delete q.more;delete q.any}
   }))
   if(!rule)return
   const src=available.find(a=>a.id===rule.id)
   const ops=[['filled',t('Answered','Respondida')],['is',t('Equals','Igual a')],['not',t('Does not equal','Distinto de')]]
   if(numeric(src))ops.push(['gt','>'],['lt','<'])
   select(block,t('Condition','Condición'),ops,rule.op,v=>change(()=>{rule.op=v;rule.value=choices(src)?src.options[0]:''}))
   if(rule.op!=='filled'){
    if(choices(src))select(block,t('Value','Valor'),[['','—'],...src.options.map(v=>[v,v])],rule.value,v=>change(()=>rule.value=v))
    else edit(block,t('Value','Valor'),rule,'value')
   }
  })
  if(q.when&&list.length<8)button(aside,t('Add condition','Añadir condición'),()=>change(()=>{(q.more??=[]).push({id:available[0].id,op:'filled',value:''})}))
 }
 const bar=row(aside)
 button(bar,'↑',()=>move(at,at-1)).disabled=at===0
 button(bar,'↓',()=>move(at,at+1)).disabled=at===f.questions.length-1
 button(bar,t('Duplicate','Duplicar'),()=>change(()=>f.questions.splice(++at,0,{...structuredClone(q),id:id()}))).disabled=f.questions.length>=200
 button(aside,t('Delete question','Eliminar pregunta'),()=>change(()=>{f.questions.splice(at,1);at=Math.min(at,f.questions.length-1)})).disabled=f.questions.length===1||f.questions.some(other=>dependencies(other).includes(q.id))
}
function importReplies(){
 safe(()=>choose('.preply',true,async files=>{
  const target=f,v=await version(target),ids=new Set(target.replies.map(r=>r.id))
  let duplicates=0,failed=0,total=JSON.stringify(target).length
  const batch=[]
  for(const file of files){
   try{
    check(file.size<8000000&&ids.size<5000)
    const r=accept(target,v,await unseal(target,JSON.parse(await file.text())))
    if(ids.has(r.id)){duplicates++;continue}
    total+=JSON.stringify(r).length+1;check(total<20000000)
    batch.push(r);ids.add(r.id)
   }catch{failed++}
  }
  if(f!==target||v!==await version(f)||f.replies.length!==ids.size-batch.length)return fail()
  if(batch.length){f.replies.push(...batch);dirty=true;past=[];future=[]}
  mode='results';draw()
  alertBox(t('Imported ','Importadas ')+batch.length+t(' · Duplicates ',' · Duplicadas ')+duplicates+t(' · Invalid or different version ',' · Inválidas o de otra versión ')+failed)
 }))
}
function results(host){
 el(host,'h1',t('Responses','Respuestas')+' · '+f.replies.length)
 el(host,'p',f.title)
 const bar=row(host)
 button(bar,t('Import responses','Importar respuestas'),importReplies,'primary')
 const qs=f.questions.filter(q=>q.type!=='section')
 const all=f.replies.map((r,i)=>({...evaluate(f,r.answers),index:i}))
 let evaluated=all
 if(!evaluated.length){el(host,'p',t('Share an HTML form, then import the returned .preply files here.','Comparte un formulario HTML e importa aquí los archivos .preply recibidos.'));return}
 button(bar,'Penko Calc · CSV',()=>{popup(t('Export results','Exportar resultados'));notice(dialog)
  action(t('Download CSV','Descargar CSV'),()=>download(f.title+'.csv',csv([[...qs.map(q=>q.label),t('Score','Puntos'),t('Maximum','Máximo')],...evaluated.map(e=>[...qs.map(q=>e.answers[q.id]),e.score,e.max])]),'text/csv;charset=utf-8'),'primary');cancel()})
 notice(host)
 const search=field(host,t('Find responses','Buscar respuestas'),'',()=>{})
 const filter=select(host,t('Score filter','Filtro de puntuación'),[['all',t('All','Todas')],['full',t('Full marks','Puntaje completo')],['review',t('Needs review','Para revisar')],['none',t('Ungraded','Sin calificar')]],'all',()=>{})
 const print=button(bar,t('Summary report','Informe general'),()=>report(evaluated))
 const region=el(host,'div')
 search.oninput=filter.onchange=()=>{
  const needle=search.value.trim().toLowerCase()
  evaluated=all.filter(e=>{
   if(filter.value==='full'&&(!e.max||e.score!==e.max))return false
   if(filter.value==='review'&&e.score===e.max)return false
   if(filter.value==='none'&&e.max)return false
   return !needle||Object.values(e.answers).some(v=>String(v).toLowerCase().includes(needle))
  })
  print.disabled=!evaluated.length
  region.replaceChildren()
  summaries(region)
 }
 search.oninput()
 function summaries(host){
  const graded=evaluated.filter(e=>e.max)
  const mean=graded.length?Math.round(graded.reduce((n,e)=>n+e.score/e.max,0)*100/graded.length)+'%':'—'
  el(host,'p',t('Selected for CSV · ','Selección para CSV · ')+evaluated.length+' / '+all.length+t('    Average score · ','    Promedio de notas · ')+mean,'notice')
  if(graded.length)el(host,'strong',passSummary(graded))
 for(const q of qs){
  const values=evaluated.map(e=>e.answers[q.id]).filter(v=>v!==undefined)
  const card=el(host,'section','','card')
  el(card,'strong',q.label);const shown=evaluated.filter(e=>e.visible.includes(q.id)).length
  el(card,'small',t('Answered ','Respondidas ')+values.length+' / '+shown+t(' shown',' mostradas'))
  if(gradedField(q)&&shown){
   const correct=evaluated.filter(e=>correctAnswer(q,e.answers[q.id])).length
   el(card,'b',t('Correct · ','Correctas · ')+Math.round(100*correct/shown)+'%')
  }
  if(!values.length)continue
  if(numeric(q)){
   const ordered=values.map(Number).sort((a,b)=>a-b)
   const mid=Math.floor(ordered.length/2)
   const median=ordered.length%2?ordered[mid]:ordered[mid-1]/2+ordered[mid]/2
   const average=ordered.reduce((s,v)=>s+v/ordered.length,0)
   el(card,'p',t('Average ','Promedio ')+Number(average.toFixed(3))+t(' · Median ',' · Mediana ')+median+t(' · Range ',' · Intervalo ')+ordered[0]+' – '+ordered.at(-1))
  }
  if(choices(q)||q.type==='rating')for(const opt of q.type==='rating'?['1','2','3','4','5']:q.options){
   const count=values.filter(v=>Array.isArray(v)?v.includes(opt):v===opt).length
   const line=row(card);el(line,'span',opt)
   const m=el(line,'progress');m.max=values.length;m.value=count;m.ariaLabel=opt;el(line,'b',count+' · '+Math.round(count*100/values.length)+'%')
  }
 }
 el(host,'h2',t('Individual responses','Respuestas individuales'))
 evaluated.forEach(e=>{
  const i=e.index
  const details=el(host,'details')
  el(details,'summary','#'+(i+1)+(e.max?' · '+e.score+' / '+e.max:''))
  details.ontoggle=()=>{
   if(!details.open||details.children.length>1)return
   for(const q of qs)if(e.visible.includes(q.id)){
    el(details,'strong',q.label);el(details,'p',[e.answers[q.id]??'—'].flat().join(', '))
   }
   button(details,t('Individual report','Informe individual'),()=>report([e],true))
   button(details,t('Delete response','Eliminar respuesta'),()=>confirmBox(t('Remove this response from the open project?','¿Quitar esta respuesta del proyecto abierto?'),()=>{
    f.replies.splice(i,1);dirty=true;draw()
   }))
  }
 })
 }
}
function refreshCards(){
 const list=main.querySelector('.cards')
 if(!list)return
 list.replaceChildren()
 f.questions.forEach((q,i)=>{
  if(i&&q.page)el(list,'strong',t('New page','Nueva página'),'pageLabel')
  const b=button(list,'',()=>{at=i;panel=true;draw()},'card '+(i===at?'selected':''))
  b.draggable=true
  b.ondragstart=e=>{list.dragIndex=i;e.dataTransfer.setData('text/plain',String(i+1));e.dataTransfer.effectAllowed='move'}
  b.ondragover=e=>{if(list.dragIndex!=null){e.preventDefault();b.classList.add('dropHere')}}
  b.ondragleave=()=>b.classList.remove('dropHere')
  b.ondragend=()=>{list.dragIndex=null;list.querySelectorAll('.dropHere').forEach(c=>c.classList.remove('dropHere'))}
  b.ondrop=e=>{
   e.preventDefault()
   const from=list.dragIndex
   b.ondragend()
   if(from!=null&&from!==i)move(from,i)
  }
  el(b,'small',String(i+1).padStart(2,'0')+'   /   '+typeName(q)+(q.required?' *':''))
  el(b,'strong',q.label)
  if(q.hint)el(b,'span',q.hint)
  if(choices(q))el(b,'div',q.options.map(s=>(q.type==='multiple'?'□  ':'○  ')+s).join('      '))
  if(q.type==='rating')el(b,'div','①   ②   ③   ④   ⑤')
  const ref=k=>f.questions.findIndex(s=>s.id===k)+1
  if(q.when)el(b,'small','↳  '+rules(q).map(r=>ref(r.id)+'  '+({is:'=',not:'≠',gt:'>',lt:'<',filled:'✓'})[r.op]+'  '+r.value).join(q.any?t(' OR ',' O '):t(' AND ',' Y ')))
  if(q.math)el(b,'div','#'+ref(q.math.a)+' '+q.math.op+' #'+ref(q.math.b))
 })
}
function updateStatus(){
 const footer=main.querySelector('footer')
 if(footer)footer.textContent=(dirty?t('● Unsaved   ·   ','● Sin guardar   ·   '):'')+f.questions.length+t(' fields    /    ',' campos    /    ')+f.replies.length+t(' responses',' respuestas')
 if(left.querySelector('[data-redo]'))left.querySelector('[data-redo]').disabled=!future.length
 if(left.querySelector('[data-undo]'))left.querySelector('[data-undo]').disabled=!past.length
}
function draw(){
 const scroll=main.querySelector('.work')?.scrollTop||0
 document.documentElement.lang=es?'es':'en'
 body.className=(dark?'dark ':'')+(mode==='design'&&panel&&!f.replies.length?'expanded':'collapsed')
 for(const host of [left,right,main,aside])host.replaceChildren()
 brand(button(left,'',templates,'brand'))
 rail(left,'new',t('New','Nuevo'),()=>fresh(template(0)))
 rail(left,'templates',t('Templates','Plantillas'),templates)
 rail(left,'open',t('Open','Abrir'),openProject)
 rail(left,'desktopSave',t('Save','Guardar'),save)
 rail(left,'library',t('Library','Biblioteca'),library)
 el(left,'hr')
 const undoBtn=rail(left,'undo',t('Undo','Deshacer'),()=>undo(past,future));undoBtn.dataset.undo=''
 rail(left,'redo',t('Redo','Rehacer'),()=>undo(future,past)).dataset.redo=''
 rail(left,'theme',dark?t('Light','Claro'):t('Dark','Oscuro'),()=>{dark=!dark;draw()}).id='theme'
 button(left,es?'English':'Español',()=>{es=!es;draw()})
 const top=el(main,'div','','row');top.id='top'
 el(top,'b','Penko Forms')
 const switchMode=m=>{mode=m;draw();main.querySelector('.work').scrollTop=0}
 for(const [m,label] of [['design',t('Design','Diseño')],['preview',t('Preview','Vista previa')],['results',t('Responses','Respuestas')]]){
  button(top,label,()=>m==='design'?switchMode(m):safe(()=>switchMode(m)),mode===m?'active':'')
 }
 button(top,t('Share','Compartir'),share,'primary')
 const host=el(el(main,'div','','work'),'article')
 if(mode==='design'){
  if(f.replies.length){
   el(host,'h1',f.title)
   el(host,'p',t('This form has responses. Make a new copy to edit the questions.','Este formulario tiene respuestas. Crea una copia para editar las preguntas.'))
   button(host,t('Copy without responses','Copiar sin respuestas'),()=>fresh({...structuredClone(f),id:id(),replies:[],publicKey:undefined,privateKey:undefined}))
  }else{
   edit(host,t('Form title','Título del formulario'),f,'title','text',120).className='title'
   edit(host,t('Description','Descripción'),f,'description','textarea',2000)
   const customize=row(host)
   button(customize,t('Question bank','Banco de preguntas'),bankMenu)
   button(customize,t('Languages','Idiomas'),translations)
   button(customize,t('Theme','Tema'),pickTheme)
   button(customize,t('Appearance','Apariencia'),appearance)
   button(customize,t('Assessment','Evaluación'),assessment)
   styleForm(host,f)
   el(host,'div','','cards');refreshCards()
   button(host,t('Add question','Añadir pregunta'),add,'primary')
   button(aside,'×',()=>{panel=false;draw()},'close').ariaLabel=t('Close properties','Cerrar detalles')
   properties()
  }
 }else if(mode==='results')results(host)
 else{
  el(host,'small',t('Preview · Test responses can be imported.','Vista previa · Se pueden importar respuestas de prueba.'),'notice')
  notice(host)
  fill(host,f,async state=>{
   const r={format:'reply1',version:await version(f),id:id(),answers:state.answers}
   download(f.title+'.preply',await packReply(f,r))
   alertBox(t('Test score · ','Puntuación de prueba · ')+state.score+' / '+state.max)
  })
 }
 rail(right,'insert',t('Add','Añadir'),add).disabled=!!f.replies.length
 rail(right,'settings',t('Properties','Detalles'),()=>{panel=mode!=='design'||!panel;switchMode('design')},mode==='design'&&panel).disabled=!!f.replies.length
 rail(right,'formulas','CALC',scriptEditor).disabled=!!f.replies.length
 rail(right,'layout',t('Flow','Flujo'),flow).disabled=!!f.replies.length
 rail(right,'files','Office',()=>safe(()=>officeMenu()))
 rail(right,'data',t('Import','Importar'),importReplies)
 rail(right,'layout',t('Print','Imprimir'),()=>safe(()=>{
  body.querySelector('.paper')?.remove()
  const paper=el(body,'article','','paper')
  fill(paper,f,()=>{},{},true)
  window.addEventListener('afterprint',()=>paper.remove(),{once:true});window.print()
 }))
 rail(right,'files',t('Help','Ayuda'),()=>{
  popup(t('How to use Forms','Cómo usar Forms'))
  el(dialog,'p',t('Select a question to edit it. Add rules from earlier questions. Set an optional answer key to grade exact answers. Preview and save your project before sharing. Print includes all branches. Choose Save as PDF in the print dialog if available.','Selecciona una pregunta para editarla. Añade reglas con preguntas anteriores. Configura respuestas correctas para calificar coincidencias exactas. Revisa y guarda el proyecto antes de compartir. Imprimir incluye todas las ramas. Elige Guardar como PDF si está disponible.'))
  notice(dialog);button(dialog,t('Close','Cerrar'),close)
 })
 el(main,'footer');updateStatus();main.querySelector('.work').scrollTop=scroll
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
draw()

function scriptEditor(){
 popup('Penko Script · CALC')
 el(dialog,'p',t('Add calculated fields using earlier numeric labels. Use one CALC line per result. Labels must be unique.','Añade cálculos con nombres de campos numéricos anteriores. Usa una línea CALC por resultado. Los nombres deben ser únicos.'))
 const nums=f.questions.filter(numeric).map(q=>q.label)
 const example='CALC "'+t('Amount','Importe')+'" = "'+(nums[0]||t('Quantity','Cantidad'))+'" * "'+(nums[1]||t('Unit cost','Costo unitario'))+'"'
 const editor=field(dialog,t('Calculations','Cálculos'),example,()=>{},'textarea')
 editor.rows=5
 el(dialog,'small',nums.join(' · ')||t('Add number fields first.','Primero añade campos numéricos.'))
 const error=el(dialog,'small','','error')
 button(dialog,t('Add calculations','Añadir cálculos'),()=>{
  let added
  try{added=scriptFields(f.questions,editor.value)}catch{
   error.textContent=t('Check the CALC syntax, field names and the 200-field limit.','Revisa la sintaxis de CALC, los nombres y el límite de 200 campos.');return
  }
  close()
  change(()=>{at=f.questions.length;f.questions.push(...added);mode='design';panel=true})
 },'primary')
 cancel()
}
function flow(){
 popup(t('Question flow','Flujo de preguntas'))
 function node(host,key){
  const i=f.questions.findIndex(q=>q.id===key)
  button(host,(i+1)+' · '+f.questions[i].label,()=>{
   close();mode='design';panel=true;at=i;draw()
   main.querySelector('.selected')?.scrollIntoView({block:'center'})
  })
 }
 for(const q of f.questions){
  const block=el(dialog,'section','','flow')
  if(q.more?.length)el(block,'b',q.any?t('Any','Alguna'):t('All','Todas'))
  for(const r of rules(q)){
   const input=row(block);node(input,r.id)
   el(input,'b',({is:'=',not:'≠',filled:'✓',gt:'>',lt:'<'})[r.op]+' '+r.value)
  }
  if(q.math){
   const input=row(block);node(input,q.math.a);el(input,'b',q.math.op);node(input,q.math.b)
  }
  if(q.math||q.when)el(block,'span',q.math?'↓  =':'↓')
  node(block,q.id)
 }
 button(dialog,t('Close','Cerrar'),close)
}

function pickTheme(){
 popup(t('Choose a theme','Elige un tema'))
 for(const [theme,name] of [['iris',t('Iris','Lirio')],['sea',t('Ocean','Océano')],['rose',t('Berry','Frambuesa')],['forest',t('Forest','Bosque')],['ink',t('Ink','Tinta')]]){
  action(name+(theme===(f.theme||'iris')?' ✓':''),()=>change(()=>f.theme=theme),'primary').dataset.theme=theme
 }
 cancel()
}
function translations(){
 popup(t('Languages','Idiomas'))
 const copy=structuredClone(f)
 copy.lang??=es?'es':'en'
 copy.alt??={title:'',description:''}
 select(dialog,t('Original language','Idioma original'),[['en','English'],['es','Español']],copy.lang,v=>{copy.lang=v;heading()})
 const headingText=el(dialog,'h3')
 function heading(){headingText.textContent=copy.lang==='en'?'Español':'English'}
 heading()
 el(dialog,'small',t('Blank fields use the original. Translate choices in order, one per line. Editing original fields clears their translations.','Los campos vacíos usan el original. Traduce las opciones en orden, una por línea. Editar campos originales borra sus traducciones.'))
 field(dialog,copy.title,copy.alt.title,v=>copy.alt.title=v).maxLength=120
 field(dialog,copy.description||t('Description','Descripción'),copy.alt.description,v=>copy.alt.description=v,'textarea').maxLength=2000
 for(const q of copy.questions){
  const group=el(dialog,'details')
  el(group,'summary',q.label)
  q.alt??={label:'',hint:'',options:[]}
  field(group,t('Question','Pregunta'),q.alt.label,v=>q.alt.label=v).maxLength=500
  field(group,q.hint||t('Hint','Pista'),q.alt.hint,v=>q.alt.hint=v).maxLength=1000
  if(choices(q))field(group,q.options.join(' · '),q.alt.options.join('\n'),v=>q.alt.options=v.trim()?v.trim().split('\n').map(s=>s.trim()):[],'textarea')
 }
 const msg=el(dialog,'small','','error')
 button(dialog,t('Apply','Aplicar'),()=>{
  try{validate(copy)}catch{msg.textContent=t('Check the original and translated choices.','Revisa el original y las opciones traducidas.');return}
  close();change(()=>f=copy)
 },'primary')
 cancel()
}

async function unseal(form,r){
 if(!form.publicKey)return r
 check(r.format==='sealed1'&&string(r.iv,20)&&string(r.wrapped,600)&&string(r.cipher,8000000))
 const api=crypto.subtle
 const privateKey=await api.importKey('pkcs8',decodeBytes(form.privateKey),rsa,false,['unwrapKey'])
 const key=await api.unwrapKey('raw',decodeBytes(r.wrapped),privateKey,rsa,{name:'AES-GCM'},false,['decrypt'])
 const plain=await api.decrypt({name:'AES-GCM',iv:decodeBytes(r.iv)},key,decodeBytes(r.cipher))
 return JSON.parse(new TextDecoder().decode(plain))
}
async function enableProtection(){
 const target=f
 popup(t('Preparing keys…','Preparando claves…'))
 const token=el(dialog,'progress')
 try{
  const api=crypto.subtle
  const pair=await api.generateKey({...rsa,modulusLength:3072,publicExponent:new Uint8Array([1,0,1])},true,['wrapKey','unwrapKey'])
  const pub=encodeBytes(await api.exportKey('spki',pair.publicKey))
  const priv=encodeBytes(await api.exportKey('pkcs8',pair.privateKey))
  if(target!==f||!dialog.open||!token.isConnected)return
  f.publicKey=pub;f.privateKey=priv;past=[];future=[];dirty=true
  draw();share()
 }catch{if(token.isConnected)fail()}
}

function appearance(){
 popup(t('Appearance','Apariencia'))
 const a={banner:'plain',font:'sans',spacing:'normal',...f.appearance}
 const sample=el(dialog,'div','','sample')
 function preview(){
  styleForm(sample,{theme:f.theme,appearance:a})
  sample.replaceChildren()
  el(sample,'h1',f.title)
  el(el(sample,'fieldset'),'legend',f.questions[at].label)
 }
 select(dialog,t('Header','Encabezado'),[['plain',t('Plain','Sencillo')],['ribbon',t('Banner','Franja')],['stripe',t('Underline','Subrayado')]],a.banner,v=>{a.banner=v;preview()})
 select(dialog,t('Typeface','Tipografía'),[['sans','Sans serif'],['serif','Serif'],['mono',t('Monospace','Monoespaciada')]],a.font,v=>{a.font=v;preview()})
 select(dialog,t('Layout','Diseño'),[['compact',t('Compact','Compacto')],['normal','Normal'],['large',t('Large text','Texto grande')]],a.spacing,v=>{a.spacing=v;preview()})
 preview()
 action(t('Apply','Aplicar'),()=>change(()=>f.appearance=a),'primary')
 cancel()
}
function assessment(){
 popup(t('Assessment','Evaluación'))
 const n=field(dialog,t('Passing score (%)','Porcentaje para aprobar'),f.pass??70,()=>{},'number')
 n.min=0;n.max=100;n.required=true
 const items=field(dialog,t('Shuffle independent questions','Mezclar preguntas independientes'),!!f.shuffle?.items,()=>{},'checkbox')
 const options=field(dialog,t('Shuffle answer choices','Mezclar opciones de respuesta'),!!f.shuffle?.options,()=>{},'checkbox')
 el(dialog,'small',t('New order on each opening. Page starts, sections and linked fields stay fixed.','El orden cambia al abrir. Se mantienen los inicios de página, las secciones y los campos vinculados.'))
 const graded=f.questions.filter(gradedField)
 el(dialog,'p',t('Graded questions · ','Preguntas calificadas · ')+graded.length+' / '+f.questions.length)
 for(const q of graded)el(dialog,'div',q.label+' · '+q.points+' pts')
 el(dialog,'small',t('Hidden questions do not count. Select a question to edit its answer key, points and review note.','Las preguntas ocultas no cuentan. Selecciona una pregunta para editar la respuesta, los puntos y la nota de revisión.'))
 button(dialog,t('Apply','Aplicar'),()=>{if(n.reportValidity()){close();change(()=>{f.pass=Number(n.value);if(items.checked||options.checked)f.shuffle={items:items.checked,options:options.checked};else delete f.shuffle})}},'primary')
 cancel()
}
function passed(e){return 100*e.score>=e.max*(f.pass??70)}
function passSummary(rows){
 return t('Passed · ','Aprobaron · ')+rows.filter(passed).length+' / '+rows.length+t('   Threshold · ','   Mínimo · ')+(f.pass??70)+'%'
}
function report(rows,individual=false){
 const title=individual?t('Individual report','Informe individual'):t('Summary report','Informe general')
 popup(title)
 const preview=el(dialog,'div','','report')
 styleForm(preview,f)
 el(preview,'h1',f.title)
 el(preview,'h3',title+' · '+(individual?'#'+(rows[0].index+1):rows.length+' / '+f.replies.length))
 const graded=rows.filter(e=>e.max)
 if(graded.length){
  const grades=graded.map(e=>100*e.score/e.max)
  el(preview,'strong',individual?(rows[0].score+' / '+rows[0].max+' · '+(passed(rows[0])?t('Passed','Aprobado'):t('Needs review','Para revisar'))):passSummary(graded))
  el(preview,'p',t('Score · ','Puntuación · ')+Math.round(grades.reduce((a,b)=>a+b,0)/grades.length)+'%'+(individual?'':t(' average',' promedio')))
 }
 const stats=[]
 for(const q of f.questions){
  if(q.type==='section')continue
  const shown=rows.filter(e=>e.visible.includes(q.id))
  if(!shown.length)continue
  const values=shown.map(e=>e.answers[q.id]).filter(v=>v!==undefined)
  const correct=shown.filter(e=>correctAnswer(q,e.answers[q.id])).length
  stats.push({q,shown:shown.length,values,correct})
 }
 if(!individual){
  const weak=stats.filter(s=>gradedField(s.q)&&s.correct<s.shown).sort((a,b)=>a.correct/a.shown-b.correct/b.shown)
  if(weak.length){
   el(preview,'h3',t('Review priorities','Prioridades de repaso'))
   for(const s of weak.slice(0,3))el(preview,'p',s.q.label+' · '+(s.shown-s.correct)+t(' missed',' sin acierto'))
  }
 }
 for(const {q,shown,values,correct} of stats){
  const block=el(preview,'section')
  el(block,'strong',q.label)
  if(individual)el(block,'p',values.flat().join(', ')||'—')
  else{
   el(block,'p',t('Answered ','Respondidas ')+values.length+' / '+shown)
   if(numeric(q)&&values.length)el(block,'div',t('Average · ','Promedio · ')+Number(values.reduce((a,b)=>a+Number(b)/values.length,0).toFixed(3)))
   if(choices(q))for(const option of q.options){
    const votes=values.filter(v=>Array.isArray(v)?v.includes(option):v===option).length
    el(block,'div',option+' · '+votes)
   }
  }
  if(gradedField(q)){
   el(block,'b',individual?((correct?q.points:0)+' / '+q.points+' pts'):t('Correct · ','Correctas · ')+correct+' / '+shown)
   if(q.feedback&&correct<shown)el(block,'p',q.feedback)
  }
 }
 officeButtons(dialog,()=>reportSections(preview),title)
 button(dialog,t('Print report','Imprimir informe'),()=>{
  body.querySelector('.paper')?.remove()
  const copy=preview.cloneNode(true)
  copy.classList.add('paper');body.append(copy)
  close();window.addEventListener('afterprint',()=>copy.remove(),{once:true});window.print()
 },'primary')
 cancel()
}

function bankMenu(){
 popup(t('Question bank','Banco de preguntas'))
 el(dialog,'p',t('Reuse questions from a project, a template or a saved bank. Banks are readable files with answer keys, without responses or private keys.','Reutiliza preguntas de proyectos, plantillas o bancos. Los bancos son archivos legibles con respuestas correctas, sin respuestas recibidas ni claves privadas.'))
 action(t('Save questions','Guardar preguntas'),()=>safe(()=>pickBank(f,true)))
 action(t('Open bank or project','Abrir banco o proyecto'),()=>choose('.pforms,.pbank',false,async([file])=>{
  check(file.size<80000000)
  const source=validate(JSON.parse(await file.text()))
  pickBank(source,false)
 }))
 const list=select(dialog,t('Template','Plantilla'),titles().map((name,i)=>[i,name]),'2',()=>{})
 action(t('Browse template questions','Ver preguntas de la plantilla'),()=>pickBank(template(+list.value),false))
 cancel()
}
function pickBank(source,saving){
 popup(source.title)
 const selected=new Set()
 const controls=row(dialog),note=el(dialog,'small'),list=el(dialog,'div','','bankList')
 const boxes=source.questions.map(q=>field(list,q.label,false,on=>{if(on)selected.add(q.id);else selected.delete(q.id);refresh()},'checkbox'))
 function mark(all){
  boxes.forEach((b,i)=>{b.checked=all;if(all)selected.add(source.questions[i].id)})
  if(!all)selected.clear()
  refresh()
 }
 button(controls,t('All','Todas'),()=>mark(true))
 button(controls,t('None','Ninguna'),()=>mark(false))
 const submit=button(dialog,saving?t('Download bank','Descargar banco'):t('Insert questions','Insertar preguntas'),()=>{
  const questions=bundleQuestions(source.questions,selected)
  if(!saving&&source.lang&&f.lang&&source.lang!==f.lang)swapBankLanguage(questions)
  const bank={format:'forms1',id:id(),title:source.title,description:'',lang:source.lang,questions,replies:[]}
  try{validate(bank)}catch{return fail()}
  close()
  if(saving)return download(source.title+'.pbank',JSON.stringify(bank))
  change(()=>{
   if(!f.lang&&source.lang)f.lang=source.lang
   at=f.questions.length
   f.questions.push(...questions)
  })
  main.querySelector('.selected')?.scrollIntoView({block:'nearest'})
 },'primary')
 function refresh(){
  const count=bundleQuestions(source.questions,selected).length
  note.textContent=t('Including linked inputs · ','Con entradas vinculadas · ')+count+' / '+(saving?200:200-f.questions.length)
  submit.disabled=!count||(!saving&&count+f.questions.length>200)
 }
 refresh();cancel()
}

function reportSections(preview){
 const sections=[{title:preview.querySelector('h3').textContent,lines:[]}]
 for(const node of preview.children){
  if(node.matches('section'))sections.push({title:node.firstElementChild.textContent,lines:[...node.children].slice(1).map(n=>n.textContent)})
  else if(node!==preview.querySelector('h3')&&!node.matches('h1'))sections[0].lines.push(node.textContent)
 }
 return sections
}
function officeButtons(host,getSections,suffix=t('Worksheet','Hoja de trabajo')){
 const filename=f.title+' - '+suffix
 el(host,'small',t('Writer and Thought exports are readable files. Report exports include the displayed results and review notes.','Las exportaciones a Writer y Thought son archivos legibles. Los informes incluyen los resultados y notas de revisión que se muestran.'))
 const actions=row(host)
 button(actions,'Penko Writer · HTML',()=>{
  const doc=document.implementation.createHTMLDocument(f.title)
  const meta=el(doc.head,'meta');meta.charset='utf-8'
  doc.documentElement.lang=es?'es':'en'
  el(doc.body,'h1',f.title)
  for(const {title,lines} of getSections()){
   el(doc.body,'h2',title)
   for(const line of lines)for(const text of line.split('\n'))el(doc.body,'p',text)
  }
  download(filename+'.html','<!doctype html>'+doc.documentElement.outerHTML,'text/html;charset=utf-8')
 })
 button(actions,'Penko Thought · PTHOUGHT',()=>{
  const book={format:'thought1',id:id(),title:f.title,pages:getSections().map(({title,lines})=>({
   id:id(),title:title.slice(0,120),kind:'note',section:'',body:[...(title.length>120?[title]:[]),...lines].join('\n\n'),
   links:[],items:[],edges:[],ink:[],sources:[f.title]
  }))}
  const raw=JSON.stringify(book)
  if(raw.length>20000000||book.pages.some(p=>p.body.length>1000000))return fail()
  download(filename+'.pthought',raw)
 })
}
function officeMenu(){
 popup('Penko Office')
 el(dialog,'p',t('Editable worksheet without grading keys. For a report, open Responses.','Hoja editable sin respuestas correctas. Para un informe, abre Respuestas.'))
 officeButtons(dialog,()=>{
  const other=f.lang&&f.lang!==(es?'es':'en')
  const local=(obj,k)=>other&&obj.alt?.[k]||obj[k]
  const sections=[{title:local(f,'title'),lines:[local(f,'description')]}]
  const ref=k=>f.questions.findIndex(q=>q.id===k)+1
  f.questions.forEach((q,i)=>{
   const lines=[]
   if(q.when)lines.push(t('Only if ','Solo si ')+rules(q).map(r=>{
    const src=f.questions[ref(r.id)-1]
    const value=(other&&src.alt?.options?.[src.options.indexOf(r.value)])||r.value
    return '#'+ref(r.id)+' '+({is:'=',not:'≠',gt:'>',lt:'<',filled:'✓'})[r.op]+' '+value
   }).join(q.any?t(' OR ',' O '):t(' AND ',' Y ')))
   if(local(q,'hint'))lines.push(local(q,'hint'))
   if(choices(q))for(const [j,opt] of q.options.entries())lines.push((q.type==='choice'?'○ ':'□ ')+((other&&q.alt?.options?.[j])||opt))
   else if(q.type==='rating')lines.push('①   ②   ③   ④   ⑤')
   else if(q.math)lines.push('#'+ref(q.math.a)+' '+q.math.op+' #'+ref(q.math.b)+' = __________')
   else if(q.type!=='section')lines.push('________________________________')
   sections.push({title:(i+1)+'. '+local(q,'label')+(q.required?' *':''),lines})
  })
  return sections
 })
 if(f.replies.length)action(t('View results for Calc','Ver resultados para Calc'),()=>{mode='results';draw()})
 cancel()
}
