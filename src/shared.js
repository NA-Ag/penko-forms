let es=navigator.language.startsWith('es')
const t=(en,sp)=>es?sp:en
const body=document.body
function el(host,tag,text='',cls=''){
 const n=document.createElement(tag)
 n.className=cls;n.textContent=text;host.append(n);return n
}
const row=h=>el(h,'div','','row')
function button(host,text,fn,cls=''){
 const n=el(host,'button',text,cls);n.type='button';n.onclick=fn;return n
}
function field(host,label,value,fn,kind='text'){
 const wrap=el(host,'label',label)
 const input=el(wrap,kind==='textarea'?'textarea':'input')
 if(kind!=='textarea')input.type=kind
 if(kind==='checkbox'){input.checked=value;wrap.className='check'}
 else input.value=value
 input.oninput=()=>fn(kind==='checkbox'?input.checked:input.value)
 return input
}
function select(host,label,options,value,fn){
 const s=el(el(host,'label',label),'select');s.ariaLabel=label
 for(const [v,text] of options)el(s,'option',text).value=v
 s.value=value;s.onchange=()=>fn(s.value);return s
}
function download(name,data,type='application/json'){
 const a=document.createElement('a')
 a.download=name.replace(/[<>:"/\\|?*]/g,'-')
 a.href=URL.createObjectURL(new Blob([data],{type}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function brand(h){
 const img=el(h,'img');img.src=document.querySelector('link[rel=icon]').href;img.alt='Penko Forms'
 return img
}
function styleForm(host,f){
 host.dataset.theme=f.theme||'iris'
 for(const key of ['banner','font','spacing'])host.dataset[key]=f.appearance?.[key]||''
}
function fill(host,f,done,data={},paper=false,nav={index:0}){
 styleForm(host,f)
 if(!paper&&f.shuffle?.items){
  nav.order??=displayOrder(f)
  f={...f,questions:nav.order}
 }
 nav.choices??=new Map()
 const other=f.lang&&f.lang!==(es?'es':'en')
 const local=(obj,k)=>other&&obj.alt?.[k]||obj[k]
 const optionText=(q,opt)=>other&&q.alt?.options?.[q.options.indexOf(opt)]||opt
 el(host,'h1',local(f,'title'))
 el(host,'p',local(f,'description'))
 const meter=el(host,'progress');meter.setAttribute('aria-label',t('Progress','Progreso'))
 const pageLabel=el(host,'strong','','pageLabel')
 pageLabel.tabIndex=-1;pageLabel.setAttribute('aria-live','polite')
 let back,next,submit,groups
 const nodes=new Map()
 function update(show=false){
  const state=evaluate(f,data)
  groups=pageGroups(f,state.visible)
  nav.index=Math.min(nav.index,groups.length-1)
  pageLabel.hidden=paper||groups.length===1
  pageLabel.textContent=t('Page ','Página ')+(nav.index+1)+' / '+groups.length
  if(back){
   back.hidden=!nav.index
   next.hidden=nav.index===groups.length-1
   submit.hidden=!next.hidden
  }
  let count=0,filled=0
  for(const q of f.questions){
   const {card,output,msg}=nodes.get(q.id)
   card.hidden=!paper&&!state.visible.includes(q.id)
   card.classList.toggle('otherPage',!paper&&!groups[nav.index].includes(q.id))
   if(!card.hidden&&q.type!=='section'){
    count++;if(state.answers[q.id]!==undefined)filled++
   }
   if(output)output.textContent=state.answers[q.id]??'—'
   msg.hidden=!show||!state.errors.includes(q.id)
  }
  meter.max=count||1;meter.value=filled
  return state
 }
 for(const q of f.questions){
  const card=el(host,'fieldset')
  if(q.page&&nodes.size)card.dataset.break='yes'
  el(card,'legend',local(q,'label')+(q.required?' *':''))
  if(local(q,'hint'))el(card,'p',local(q,'hint'))
  if(paper&&q.when){
   el(card,'small',t('Only if ','Solo si ')+rules(q).map(rule=>{
    const source=f.questions.find(a=>a.id===rule.id)
    return local(source,'label')+' '+({is:'=',not:'≠',filled:'✓',gt:'>',lt:'<'})[rule.op]+' '+optionText(source,rule.value)
   }).join(q.any?t(' OR ',' O '):t(' AND ',' Y ')))
  }
  let output
  const set=v=>{data[q.id]=v;update()}
  if(q.type==='total')output=el(card,'output')
  else if(q.type==='section')card.className='section'
  else if(choices(q)||q.type==='rating'){
   let opts=q.type==='rating'?['1','2','3','4','5']:q.options
   if(!paper&&f.shuffle?.options&&choices(q)){
    if(!nav.choices.has(q.id))nav.choices.set(q.id,shuffled(opts))
    opts=nav.choices.get(q.id)
   }
   const group=el(card,'div','',q.type==='rating'?'row':'')
   for(const opt of opts){
    const label=el(group,'label','','check'),control=el(label,'input')
    const multi=q.type==='multiple'
    control.type=multi?'checkbox':'radio';control.name=q.id;control.value=opt
    control.checked=multi?!!data[q.id]?.includes(opt):data[q.id]===opt
    control.onchange=()=>set(multi?[...group.querySelectorAll(':checked')].map(c=>c.value):opt)
    label.append(optionText(q,opt))
   }
   if(!q.required&&q.type!=='multiple')button(card,t('Clear','Limpiar'),()=>{for(const c of group.querySelectorAll('input'))c.checked=false;set('')},'link')
  }else{
   const control=field(card,'',data[q.id]??'',set,({short:'text',long:'textarea'})[q.type]||q.type)
   control.ariaLabel=local(q,'label');control.maxLength=q.type==='long'?5000:500
   if(q.type==='number')control.step='any'
  }
  const msg=el(card,'small',t('Check this answer.','Revisa esta respuesta.'),'error')
  nodes.set(q.id,{card,msg,output})
 }
 if(paper){update();return}
 const actions=row(host)
 function go(index){
  nav.index=index;update()
  pageLabel.focus();meter.scrollIntoView({block:'start'})
 }
 function invalid(ids){
  if(!ids.length)return false
  nav.index=groups.findIndex(page=>page.includes(ids[0]))
  update(true)
  const card=nodes.get(ids[0]).card
  card.scrollIntoView({block:'center'});card.querySelector('input,textarea')?.focus()
  return true
 }
 back=button(actions,t('Back','Atrás'),()=>go(nav.index-1))
 next=button(actions,t('Next','Siguiente'),()=>{
  const state=update(true)
  if(!invalid(state.errors.filter(k=>groups[nav.index].includes(k))))go(nav.index+1)
 },'primary')
 submit=button(actions,t('Download response','Descargar respuesta'),async()=>{
  const state=update(true)
  if(!invalid(state.errors))await done(state)
 },'primary')
 if(host.closest('.recipient'))button(actions,t('Print','Imprimir'),()=>window.print())
 update()
}
function respond(f){
 const data={},reply=id(),nav={index:0}
 function draw(){
  document.documentElement.lang=es?'es':'en'
  body.className='recipient';body.replaceChildren()
  const host=el(body,'article'),bar=row(host)
  brand(bar);el(bar,'b','Penko Forms')
  button(bar,es?'English':'Español',()=>{es=!es;draw()})
  const status=el(host,'p','','notice')
  status.setAttribute('role','status')
  status.textContent=f.publicKey?t('Replies are encrypted for the author. Return the downloaded file yourself. The author can read and export your answers.','Las respuestas se cifran para el autor. Entrega el archivo descargado. El autor puede leer y exportar tus respuestas.'):t('Nothing is submitted automatically. The response file is unencrypted. Return it to the author yourself.','No se envía nada automáticamente. El archivo de respuestas no se cifra. Entrégalo al autor.')
  fill(host,f,async state=>{
   const r={format:'reply1',version:await version(f),id:reply,answers:state.answers}
   try{download(f.title+'.preply',await packReply(f,r))}catch{status.textContent=t('Could not create the response file.','No se pudo crear el archivo de respuesta.');status.scrollIntoView();return}
   status.textContent=t('Return the .preply file to the author.','Entrega el archivo .preply al autor.')
   status.scrollIntoView()
  },data,false,nav)
 }
 draw()
}
