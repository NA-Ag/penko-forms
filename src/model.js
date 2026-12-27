const types=['short','long','choice','multiple','number','date','email','rating','total','section']
const id=()=>crypto.randomUUID()
const numeric=q=>['number','total','rating'].includes(q.type)
const choices=q=>['choice','multiple'].includes(q.type)
const validId=s=>typeof s==='string'&&/^[a-f0-9-]{36}$/.test(s)
const check=v=>{if(!v)throw Error('invalid')}
const string=(s,max=500)=>typeof s==='string'&&s.length<=max
function question(type,label,options=[]){
 return {id:id(),label,type,options,required:false,hint:'',key:'',points:1}
}
function rules(q){return q.when?[q.when,...(q.more||[])]:[]}
function publicForm(f){
 return {format:'forms1',id:f.id,title:f.title,description:f.description,lang:f.lang,alt:f.alt,theme:f.theme,appearance:f.appearance,shuffle:f.shuffle,publicKey:f.publicKey,questions:f.questions.map(({key,altKey,points,correct,tolerance,feedback,...q})=>q)}
}
function validate(f){
 check(f.format==='forms1'&&validId(f.id)&&string(f.title,120)&&f.title.trim()&&string(f.description,2000))
 check(Array.isArray(f.questions)&&f.questions.length>0&&f.questions.length<=200)
 if(f.publicKey!==undefined)check(string(f.publicKey,900)&&!!f.publicKey&&string(f.privateKey,4000)&&!!f.privateKey)
 if(f.lang)check(['en','es'].includes(f.lang))
 if(f.alt)check(string(f.alt.title,120)&&string(f.alt.description,2000))
 if(f.theme)check(['iris','sea','rose','forest','ink'].includes(f.theme))
 if(f.shuffle)check(typeof f.shuffle.items==='boolean'&&typeof f.shuffle.options==='boolean')
 if(f.appearance){
  const a=f.appearance
  check(['plain','ribbon','stripe'].includes(a.banner)&&['sans','serif','mono'].includes(a.font)&&['compact','normal','large'].includes(a.spacing))
 }
 if(f.pass!==undefined)check(Number.isInteger(f.pass)&&f.pass>=0&&f.pass<=100)
 const seen=new Map()
 for(const q of f.questions){
  check(validId(q.id)&&!seen.has(q.id)&&types.includes(q.type)&&string(q.label)&&q.label.trim()&&string(q.hint,1000)&&typeof q.required==='boolean')
  check(Array.isArray(q.options)&&q.options.length<=100&&q.options.every(x=>string(x,200)))
  if(choices(q))check(q.options.length>=2&&q.options.every(x=>x.trim())&&new Set(q.options).size===q.options.length)
  check(string(q.key)&&Number.isInteger(q.points)&&q.points>=1&&q.points<=100)
  if(q.page!==undefined)check(typeof q.page==='boolean')
  if(q.correct!==undefined)check(q.type==='multiple'&&answerOK(q,q.correct))
  if(q.tolerance!==undefined)check(q.type==='number'&&Number.isFinite(q.tolerance)&&q.tolerance>=0)
  if(q.feedback!==undefined)check(string(q.feedback,1000))
  if(q.altKey!==undefined)check(string(q.altKey))
  if(q.key)check(['choice','short','number','rating'].includes(q.type)&&answerOK(q,q.key))
  if(q.alt){
   check(string(q.alt.label)&&string(q.alt.hint,1000)&&Array.isArray(q.alt.options)&&q.alt.options.every(x=>string(x,200)))
   if(q.alt.options.length)check(choices(q)&&q.alt.options.length===q.options.length&&q.alt.options.every(x=>x.trim())&&new Set(q.alt.options).size===q.options.length)
  }
  if(q.more!==undefined)check(q.when&&Array.isArray(q.more)&&q.more.length<=7)
  for(const rule of rules(q)){
   const source=seen.get(rule.id)
   check(source&&source.type!=='section'&&['is','not','filled','gt','lt'].includes(rule.op)&&string(rule.value))
   if(rule.op!=='filled')check(rule.value.trim()&&answerOK(source,source.type==='multiple'?[rule.value]:rule.value))
   if(['gt','lt'].includes(rule.op))check(numeric(source))
  }
  if(q.type==='total')check(q.math&&['+','-','*','/'].includes(q.math.op)&&[q.math.a,q.math.b].every(k=>seen.has(k)&&numeric(seen.get(k))))
  seen.set(q.id,q)
 }
 return f
}
function answerOK(q,v){
 if(q.type==='multiple')return Array.isArray(v)&&v.length<=q.options.length&&new Set(v).size===v.length&&v.every(x=>q.options.includes(x))
 if(!string(v,q.type==='long'?5000:500))return false
 if(q.type==='choice')return q.options.includes(v)
 if(q.type==='rating')return /^[1-5]$/.test(v)
 if(numeric(q))return v.trim()!==''&&Number.isFinite(Number(v))
 if(q.type==='date')return /^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v)
 if(q.type==='email')return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
 return true
}
function matches(rule,v){
 if(v===undefined)return false
 const equal=Array.isArray(v)?v.includes(rule.value):v===rule.value
 return {is:equal,not:!equal,filled:true,gt:Number(v)>Number(rule.value),lt:Number(v)<Number(rule.value)}[rule.op]
}
function gradedField(q){return !!(q.key||q.correct?.length)}
function correctAnswer(q,v){
 if(v===undefined||!gradedField(q))return false
 if(q.type==='multiple')return v.length===q.correct.length&&q.correct.every(x=>v.includes(x))
 if(numeric(q)){
  const a=Number(v),b=Number(q.key)
  if(!q.tolerance)return a===b
  return Math.abs(a-b)<=q.tolerance+Number.EPSILON*Math.max(Math.abs(a),Math.abs(b))
 }
 return [q.key,q.altKey].some(k=>k&&v.trim().toLowerCase()===k.trim().toLowerCase())
}
function pageGroups(f,visible){
 const ids=new Set(visible),pages=[]
 let group=[]
 for(const q of f.questions){
  if(q.page&&group.length){pages.push(group);group=[]}
  if(ids.has(q.id))group.push(q.id)
 }
 if(group.length)pages.push(group)
 return pages.length?pages:[[]]
}
function evaluate(f,data){
 const answers={},visible=[],errors=[]
 let score=0,max=0
 for(const q of f.questions){
  if(q.when&&!rules(q)[q.any?'some':'every'](rule=>matches(rule,answers[rule.id])))continue
  visible.push(q.id)
  if(q.type==='section')continue
  let v=data[q.id]
  if(q.type==='total'){
   const {a,b,op}=q.math,x=Number(answers[a]),y=Number(answers[b])
   const n={'+':x+y,'-':x-y,'*':x*y,'/':x/y}[op]
   v=Number.isFinite(n)?String(+n.toPrecision(12)):''
   if(!v&&Number.isFinite(x)&&Number.isFinite(y))errors.push(q.id)
  }
  const empty=v===undefined||(typeof v==='string'&&!v.trim())||(Array.isArray(v)&&!v.length)
  if(empty?q.required:!answerOK(q,v))errors.push(q.id)
  else if(!empty)answers[q.id]=v
  if(gradedField(q)){
   max+=q.points
   if(correctAnswer(q,answers[q.id]))score+=q.points
  }
 }
 return {answers,visible,errors,score,max}
}
async function version(f){
 const bytes=new TextEncoder().encode(JSON.stringify(publicForm(f)))
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
}
function accept(f,revision,r){
 check(r.format==='reply1'&&validId(r.id)&&r.version===revision&&r.answers&&typeof r.answers==='object'&&!Array.isArray(r.answers))
 const result=evaluate(f,r.answers)
 check(!result.errors.length)
 return {format:r.format,id:r.id,version:revision,answers:result.answers}
}
function csv(rows){
 return '\ufeff'+rows.map(row=>row.map(value=>{
  let v=Array.isArray(value)?value.join(' | '):String(value??'')
  if(/^[\s\x00-\x1f]*[=+@-]/.test(v)&&!/^[-+]\d+(\.\d+)?$/.test(v))v="'"+v
  return '"'+v.replaceAll('"','""')+'"'
 }).join(',')).join('\r\n')
}

function scriptFields(questions,source){
 const all=[...questions],added=[]
 check(string(source,20000))
 for(const line of source.split('\n')){
  if(!line.trim())continue
  const m=/^\s*CALC\s+"([^"]+)"\s*=\s*"([^"]+)"\s*([-+*/])\s*"([^"]+)"\s*$/i.exec(line)
  check(m&&m[1].trim()&&m[1].length<=500&&all.length<200&&!all.some(q=>q.label===m[1]))
  const find=name=>{
   const found=all.filter(q=>q.label===name)
   check(found.length===1&&numeric(found[0]))
   return found[0].id
  }
  const q=question('total',m[1])
  q.math={a:find(m[2]),op:m[3],b:find(m[4])}
  all.push(q);added.push(q)
 }
 check(added.length)
 return added
}

// Each reply uses its own AES key. Only the project holds the RSA private key.
const rsa={name:'RSA-OAEP',hash:'SHA-256'}
function encodeBytes(data){
 const bytes=new Uint8Array(data)
 let s=''
 for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(s)
}
function decodeBytes(text){return Uint8Array.from(atob(text),c=>c.charCodeAt(0))}
async function packReply(form,reply){
 if(!form.publicKey)return JSON.stringify(reply)
 const api=crypto.subtle
 const pub=await api.importKey('spki',decodeBytes(form.publicKey),rsa,false,['wrapKey'])
 const key=await api.generateKey({name:'AES-GCM',length:256},true,['encrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await api.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(reply)))
 const wrapped=await api.wrapKey('raw',key,pub,rsa)
 return JSON.stringify({format:'sealed1',iv:encodeBytes(iv),wrapped:encodeBytes(wrapped),cipher:encodeBytes(cipher)})
}

function shuffled(values){
 const a=values.slice()
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
// Only reorder independent neighbours. Keep rule inputs, page breaks and headings fixed.
function displayOrder(f){
 const pinned=new Set(f.questions.flatMap(q=>[...rules(q).map(r=>r.id),q.math?.a,q.math?.b]))
 const out=[]
 let group=[]
 function flush(){
  out.push(...shuffled(group));group=[]
 }
 for(const q of f.questions){
  if(q.page||q.type==='section'||q.when||q.math||pinned.has(q.id)){flush();out.push(q)}
  else group.push(q)
 }
 flush()
 return out
}
function bundleQuestions(questions,selected){
 const wanted=new Set(selected)
 for(const q of questions.slice().reverse())if(wanted.has(q.id)){
  for(const rule of rules(q))wanted.add(rule.id)
  if(q.math){wanted.add(q.math.a);wanted.add(q.math.b)}
 }
 const copy=structuredClone(questions.filter(q=>wanted.has(q.id)))
 const ids=new Map(copy.map(q=>[q.id,id()]))
 for(const q of copy){
  q.id=ids.get(q.id)
  for(const r of rules(q))r.id=ids.get(r.id)
  if(q.math){q.math.a=ids.get(q.math.a);q.math.b=ids.get(q.math.b)}
 }
 return copy
}

// Align a bilingual bank with the target's primary language before inserting.
function swapBankLanguage(questions){
 const sets=new Map()
 for(const q of questions){
  if(!q.alt)continue
  for(const prop of ['label','hint'])if(q.alt[prop])[q[prop],q.alt[prop]]=[q.alt[prop],q[prop]]
  if(q.type==='short'&&q.altKey&&q.key)[q.key,q.altKey]=[q.altKey,q.key]
  if(!choices(q)||!q.alt.options.length)continue
  const values=new Map(q.options.map((v,i)=>[v,q.alt.options[i]]))
  sets.set(q.id,values)
  if(q.key)q.key=values.get(q.key)
  if(q.correct)q.correct=q.correct.map(v=>values.get(v))
  const old=q.options
  q.options=q.alt.options;q.alt.options=old
 }
 for(const q of questions)for(const r of rules(q)){
  if(r.op!=='filled'&&sets.has(r.id))r.value=sets.get(r.id).get(r.value)
 }
}
