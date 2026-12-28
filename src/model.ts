export type QuestionType='short'|'long'|'choice'|'multiple'|'dropdown'|'scale'|'grid'|'checkgrid'|'number'|'date'|'time'|'email'|'rating'|'file'|'total'|'section'
export type Operator='is'|'not'|'filled'|'gt'|'lt'
export type Language='en'|'es'
export type Answer=string|string[]
export type Answers=Record<string,Answer>
export interface Rule{id:string;op:Operator;value:string}
export interface Calculation{a:string;b:string;op:'+'|'-'|'*'|'/'}
export interface QuestionTranslation{label:string;hint:string;options:string[];rows?:string[];low?:string;high?:string}
export interface Question{
 id:string;label:string;type:QuestionType;options:string[];required:boolean;hint:string;key:string;points:number
 altKey?:string;page?:boolean;correct?:string[];tolerance?:number;feedback?:string
 /** Grids: the rows, with `options` as columns. */
 rows?:string[]
 /** Single and multiple choice: an answer in the person's own words. */
 other?:boolean
 /** Scales: first and last number, and what they mean. */
 min?:number;max?:number;low?:string;high?:string
 /** A picture kept inside the form as a data address, and its description. */
 image?:string;imageAlt?:string
 alt?:QuestionTranslation;when?:Rule;more?:Rule[];any?:boolean;math?:Calculation
}
export interface Appearance{banner:string;font:string;spacing:string}
export interface Shuffle{items:boolean;options:boolean}
export interface Reply{format:'reply1';id:string;version:string;answers:Answers;sent?:string}
export interface SealedReply{format:'sealed1';iv:string;wrapped:string;cipher:string}
export interface Form{
 format:'forms1';id:string;title:string;description:string;questions:Question[];replies:Reply[]
 lang?:Language;alt?:{title:string;description:string};theme?:string;appearance?:Appearance;shuffle?:Shuffle
 publicKey?:string;privateKey?:string;pass?:number
}
export type PublicQuestion=Omit<Question,'key'|'altKey'|'points'|'correct'|'tolerance'|'feedback'>
export type PublicForm=Omit<Form,'questions'|'replies'|'privateKey'|'pass'>&{questions:PublicQuestion[]}
export interface Evaluation{answers:Answers;visible:string[];errors:string[];score:number;max:number}

export const types:QuestionType[]=['short','long','choice','multiple','dropdown','scale','grid','checkgrid','number','date','time','email','rating','file','total','section']
/** Characters in a project, one picture in a question, and the files attached to one reply. */
export const maxProject=60000000,maxImage=1500000,maxFiles=10000000
export const id=():string=>crypto.randomUUID()
export const numeric=(q:Question)=>['number','total','rating','scale'].includes(q.type)
export const choices=(q:Question)=>['choice','multiple','dropdown'].includes(q.type)
export const grids=(q:Question)=>['grid','checkgrid'].includes(q.type)
/** The answers people can pick, when there is a fixed list. */
export const buckets=(q:Question):string[]=>choices(q)?q.options:q.type==='rating'?['1','2','3','4','5']:q.type==='scale'?Array.from({length:q.max!-q.min!+1},(_,i)=>String(q.min!+i)):[]
export const cell=(row:string,column:string)=>row+': '+column
const cells=(q:Question)=>q.rows!.flatMap(row=>q.options.map(column=>cell(row,column)))
/** An answer as readable lines. An attached file shows its name. */
export const shown=(q:Question,v:Answer|undefined):string[]=>v===undefined?[]:q.type==='file'?[v[0]]:[v].flat()
const validId=(s:unknown)=>typeof s==='string'&&/^[a-f0-9-]{36}$/.test(s)
export function check(v:unknown):asserts v{if(!v)throw Error('invalid')}
export const string=(s:unknown,max=500):s is string=>typeof s==='string'&&s.length<=max
export function question(type:QuestionType,label:string,options:string[]=[]):Question{
 return {id:id(),label,type,options,required:false,hint:'',key:'',points:1,...(type==='scale'?{min:1,max:5}:type==='grid'||type==='checkgrid'?{rows:['1','2']}:{})}
}
export function rules(q:Question):Rule[]{return q.when?[q.when,...(q.more||[])]:[]}
export function publicForm(input:Form|PublicForm):PublicForm{
 const f=input as Form
 return {format:'forms1',id:f.id,title:f.title,description:f.description,lang:f.lang,alt:f.alt,theme:f.theme,appearance:f.appearance,shuffle:f.shuffle,publicKey:f.publicKey,questions:f.questions.map(({key,altKey,points,correct,tolerance,feedback,...q})=>q)}
}
export function validate(input:unknown):Form{
 const f=input as Form
 check(f&&typeof f==='object')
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
 const seen=new Map<string,Question>()
 for(const q of f.questions){
  check(validId(q.id)&&!seen.has(q.id)&&types.includes(q.type)&&string(q.label)&&q.label.trim()&&string(q.hint,1000)&&typeof q.required==='boolean')
  check(Array.isArray(q.options)&&q.options.length<=100&&q.options.every(x=>string(x,200)))
  if(choices(q))check(q.options.length>=2&&q.options.every(x=>x.trim())&&new Set(q.options).size===q.options.length)
  if(grids(q)){
   check(Array.isArray(q.rows)&&q.rows.length>0&&q.rows.length<=50&&q.options.length>0&&q.options.length<=30&&[...q.rows,...q.options].every(x=>string(x,200)&&x.trim()))
   check(new Set(cells(q)).size===q.rows.length*q.options.length)
  }else check(q.rows===undefined)
  if(q.type==='scale')check([0,1].includes(q.min!)&&Number.isInteger(q.max)&&q.max!>=2&&q.max!<=10)
  for(const s of [q.low,q.high])if(s!==undefined)check(q.type==='scale'&&string(s,100))
  if(q.other!==undefined)check(typeof q.other==='boolean'&&['choice','multiple'].includes(q.type))
  if(q.image!==undefined){
   const [head,data]=string(q.image,maxImage)?q.image.split(','):[]
   check(/^data:image\/(png|jpeg|webp);base64$/.test(head)&&data&&!/[^A-Za-z0-9+/=]/.test(data))
  }
  if(q.imageAlt!==undefined)check(string(q.imageAlt))
  check(string(q.key)&&Number.isInteger(q.points)&&q.points>=1&&q.points<=100)
  if(q.page!==undefined)check(typeof q.page==='boolean')
  if(q.correct!==undefined)check(q.type==='multiple'&&answerOK(q,q.correct))
  if(q.tolerance!==undefined)check(q.type==='number'&&Number.isFinite(q.tolerance)&&q.tolerance>=0)
  if(q.feedback!==undefined)check(string(q.feedback,1000))
  if(q.altKey!==undefined)check(string(q.altKey))
  if(q.key)check(['choice','dropdown','short','number','rating','scale'].includes(q.type)&&answerOK(q,q.key))
  if(q.alt){
   check(string(q.alt.label)&&string(q.alt.hint,1000)&&Array.isArray(q.alt.options)&&q.alt.options.every(x=>string(x,200)))
   if(q.alt.options.length)check((choices(q)||grids(q))&&q.alt.options.length===q.options.length&&q.alt.options.every(x=>x.trim())&&new Set(q.alt.options).size===q.options.length)
  }
  if(q.alt?.rows?.length)check(q.rows&&Array.isArray(q.alt.rows)&&q.alt.rows.length===q.rows.length&&q.alt.rows.every(x=>string(x,200)&&x.trim()))
  for(const s of [q.alt?.low,q.alt?.high])if(s!==undefined)check(string(s,100))
  if(q.more!==undefined)check(q.when&&Array.isArray(q.more)&&q.more.length<=7)
  for(const rule of rules(q)){
   const source=seen.get(rule.id)
   check(source&&source.type!=='section'&&['is','not','filled','gt','lt'].includes(rule.op)&&string(rule.value))
   if(rule.op!=='filled')check(rule.value.trim()&&!grids(source)&&source.type!=='file'&&answerOK(source,source.type==='multiple'?[rule.value]:rule.value))
   if(['gt','lt'].includes(rule.op))check(numeric(source))
  }
  if(q.type==='total')check(q.math&&['+','-','*','/'].includes(q.math.op)&&[q.math.a,q.math.b].every(k=>seen.has(k)&&numeric(seen.get(k)!)))
  seen.set(q.id,q)
 }
 return f
}
export function answerOK(q:Question,v:unknown):boolean{
 const own=(x:unknown)=>!!q.other&&string(x,200)&&!!x.trim()
 if(q.type==='multiple')return Array.isArray(v)&&new Set(v).size===v.length&&v.filter(x=>!q.options.includes(x)).length<=(q.other?1:0)&&v.every(x=>q.options.includes(x)||own(x))
 if(grids(q)){
  const all=new Set(cells(q))
  if(!Array.isArray(v)||new Set(v).size!==v.length||!v.every(x=>all.has(x)))return false
  return q.type==='checkgrid'||q.rows!.every(row=>q.options.filter(column=>v.includes(cell(row,column))).length<=1)
 }
 if(q.type==='file')return Array.isArray(v)&&v.length===2&&string(v[0],200)&&!!v[0].trim()&&string(v[1],maxFiles)&&!/[^A-Za-z0-9+/=]/.test(v[1])
 if(!string(v,q.type==='long'?5000:500))return false
 if(q.type==='choice'||q.type==='dropdown')return q.options.includes(v)||own(v)
 if(q.type==='rating'||q.type==='scale')return buckets(q).includes(v)
 if(q.type==='time')return /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
 if(numeric(q))return v.trim()!==''&&Number.isFinite(Number(v))
 if(q.type==='date')return /^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v)
 if(q.type==='email')return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
 return true
}
function matches(rule:Rule,v:Answer|undefined):boolean{
 if(v===undefined)return false
 const equal=Array.isArray(v)?v.includes(rule.value):v===rule.value
 return {is:equal,not:!equal,filled:true,gt:Number(v)>Number(rule.value),lt:Number(v)<Number(rule.value)}[rule.op]
}
export function gradedField(q:Question){return !!(q.key||q.correct?.length)}
export function correctAnswer(q:Question,v:Answer|undefined):boolean{
 if(v===undefined||!gradedField(q))return false
 if(q.type==='multiple')return v.length===q.correct!.length&&q.correct!.every(x=>v.includes(x))
 if(numeric(q)){
  const a=Number(v),b=Number(q.key)
  if(!q.tolerance)return a===b
  return Math.abs(a-b)<=q.tolerance+Number.EPSILON*Math.max(Math.abs(a),Math.abs(b))
 }
 return [q.key,q.altKey].some(k=>k&&(v as string).trim().toLowerCase()===k.trim().toLowerCase())
}
export function pageGroups(f:Pick<Form,'questions'>,visible:string[]):string[][]{
 const ids=new Set(visible),pages:string[][]=[]
 let group:string[]=[]
 for(const q of f.questions){
  if(q.page&&group.length){pages.push(group);group=[]}
  if(ids.has(q.id))group.push(q.id)
 }
 if(group.length)pages.push(group)
 return pages.length?pages:[[]]
}
export function evaluate(f:Pick<Form,'questions'>,data:Answers):Evaluation{
 const answers:Answers={},visible:string[]=[],errors:string[]=[]
 let score=0,max=0
 for(const q of f.questions){
  if(q.when&&!rules(q)[q.any?'some':'every'](rule=>matches(rule,answers[rule.id])))continue
  visible.push(q.id)
  if(q.type==='section')continue
  let v:Answer|undefined=data[q.id]
  if(q.type==='total'){
   const {a,b,op}=q.math!,x=Number(answers[a]),y=Number(answers[b])
   const n={'+':x+y,'-':x-y,'*':x*y,'/':x/y}[op]
   v=Number.isFinite(n)?String(+n.toPrecision(12)):''
   if(!v&&Number.isFinite(x)&&Number.isFinite(y))errors.push(q.id)
  }
  const empty=v===undefined||(typeof v==='string'&&!v.trim())||(Array.isArray(v)&&!v.length)
  const gaps=q.required&&grids(q)&&!q.rows!.every(row=>q.options.some(column=>v?.includes(cell(row,column))))
  if(empty?q.required:gaps||!answerOK(q,v))errors.push(q.id)
  else if(!empty)answers[q.id]=v!
  if(gradedField(q)){
   max+=q.points
   if(correctAnswer(q,answers[q.id]))score+=q.points
  }
 }
 return {answers,visible,errors,score,max}
}
export async function version(f:Form|PublicForm){
 const bytes=new TextEncoder().encode(JSON.stringify(publicForm(f)))
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
}
export function accept(f:Form,revision:string,input:unknown):Reply{
 const r=input as Reply
 check(r.format==='reply1'&&validId(r.id)&&r.version===revision&&r.answers&&typeof r.answers==='object'&&!Array.isArray(r.answers))
 check(r.sent===undefined||string(r.sent,17)&&/^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/.test(r.sent)&&Number.isFinite(Date.parse(r.sent)))
 const result=evaluate(f,r.answers)
 check(!result.errors.length)
 return {format:r.format,id:r.id,version:revision,answers:result.answers,...(r.sent?{sent:r.sent}:{})}
}
/** The moment a reply is made, to the minute. */
export const now=()=>new Date().toISOString().slice(0,16)+'Z'
export function csv(rows:unknown[][]){
 return '\ufeff'+rows.map(row=>row.map(value=>{
  let v=Array.isArray(value)?value.join(' | '):String(value??'')
  if(/^[\s\x00-\x1f]*[=+@-]/.test(v)&&!/^[-+]\d+(\.\d+)?$/.test(v))v="'"+v
  return '"'+v.replaceAll('"','""')+'"'
 }).join(',')).join('\r\n')
}

export function scriptFields(questions:Question[],source:string):Question[]{
 const all=[...questions],added:Question[]=[]
 check(string(source,20000))
 for(const line of source.split('\n')){
  if(!line.trim())continue
  const m=/^\s*CALC\s+"([^"]+)"\s*=\s*"([^"]+)"\s*([-+*/])\s*"([^"]+)"\s*$/i.exec(line)
  check(m&&m[1].trim()&&m[1].length<=500&&all.length<200&&!all.some(q=>q.label===m[1]))
  const find=(name:string)=>{
   const found=all.filter(q=>q.label===name)
   check(found.length===1&&numeric(found[0]))
   return found[0].id
  }
  const q=question('total',m[1])
  q.math={a:find(m[2]),op:m[3] as Calculation['op'],b:find(m[4])}
  all.push(q);added.push(q)
 }
 check(added.length)
 return added
}

// Each reply uses its own AES key. Only the project holds the RSA private key.
export const rsa={name:'RSA-OAEP',hash:'SHA-256'}
export function encodeBytes(data:ArrayBuffer|Uint8Array<ArrayBuffer>){
 const bytes=new Uint8Array(data)
 let s=''
 for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(s)
}
export function decodeBytes(text:string){return Uint8Array.from(atob(text),c=>c.charCodeAt(0))}
export async function packReply(form:Pick<Form,'publicKey'>,reply:Reply){
 if(!form.publicKey)return JSON.stringify(reply)
 const api=crypto.subtle
 const pub=await api.importKey('spki',decodeBytes(form.publicKey),rsa,false,['wrapKey'])
 const key=await api.generateKey({name:'AES-GCM',length:256},true,['encrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await api.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(reply)))
 const wrapped=await api.wrapKey('raw',key,pub,rsa)
 return JSON.stringify({format:'sealed1',iv:encodeBytes(iv),wrapped:encodeBytes(wrapped),cipher:encodeBytes(cipher)})
}

export function shuffled<T>(values:T[]):T[]{
 const a=values.slice()
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
// Only reorder independent neighbours. Keep rule inputs, page breaks and headings fixed.
export function displayOrder(f:Pick<Form,'questions'>):Question[]{
 const pinned=new Set(f.questions.flatMap(q=>[...rules(q).map(r=>r.id),q.math?.a,q.math?.b]))
 const out:Question[]=[]
 let group:Question[]=[]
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
export function bundleQuestions(questions:Question[],selected:Iterable<string>):Question[]{
 const wanted=new Set(selected)
 for(const q of questions.slice().reverse())if(wanted.has(q.id)){
  for(const rule of rules(q))wanted.add(rule.id)
  if(q.math){wanted.add(q.math.a);wanted.add(q.math.b)}
 }
 const copy=structuredClone(questions.filter(q=>wanted.has(q.id)))
 const ids=new Map(copy.map(q=>[q.id,id()]))
 for(const q of copy){
  q.id=ids.get(q.id)!
  for(const r of rules(q))r.id=ids.get(r.id)!
  if(q.math){q.math.a=ids.get(q.math.a)!;q.math.b=ids.get(q.math.b)!}
 }
 return copy
}

// Align a bilingual bank with the target's primary language before inserting.
export function swapBankLanguage(questions:Question[]){
 const sets=new Map<string,Map<string,string>>()
 for(const q of questions){
  if(!q.alt)continue
  for(const prop of ['label','hint'] as const)if(q.alt[prop])[q[prop],q.alt[prop]]=[q.alt[prop],q[prop]]
  if(q.type==='short'&&q.altKey&&q.key)[q.key,q.altKey]=[q.altKey,q.key]
  for(const prop of ['low','high'] as const)if(q.alt[prop]&&q[prop])[q[prop],q.alt[prop]]=[q.alt[prop],q[prop]]
  if(q.alt.rows?.length)[q.rows,q.alt.rows]=[q.alt.rows,q.rows]
  if(grids(q)&&q.alt.options.length)[q.options,q.alt.options]=[q.alt.options,q.options]
  if(!choices(q)||!q.alt.options.length)continue
  const values=new Map(q.options.map((v,i)=>[v,q.alt!.options[i]]))
  sets.set(q.id,values)
  if(q.key)q.key=values.get(q.key)!
  if(q.correct)q.correct=q.correct.map(v=>values.get(v)!)
  const old=q.options
  q.options=q.alt.options;q.alt.options=old
 }
 for(const q of questions)for(const r of rules(q)){
  if(r.op!=='filled'&&sets.has(r.id))r.value=sets.get(r.id)!.get(r.value)??r.value
 }
}

const bullet=/^\s*(?:[-*•○□◦]|\(?[a-zA-Z][.)])\s+/
/** Questions as plain text: one per line, with their options below as a list. */
export const questionText=(list:Question[])=>list.map(q=>[q.label.replace(/\s*\n\s*/g,' '),...(choices(q)?q.options.map(x=>'- '+x):[])].join('\n')).join('\n\n')
/** Reads questions copied from a document. A line followed by a list becomes a choice. */
export function readQuestions(text:string):Question[]{
 const list:Question[]=[]
 for(const line of text.split(/\r?\n/)){
  if(!line.trim())continue
  const last=list.at(-1)
  if(last&&bullet.test(line)){
   const option=line.replace(bullet,'').trim().slice(0,200)
   if(option&&!last.options.includes(option)&&last.options.length<100)last.options.push(option)
  }else list.push(question('short',(line.replace(/^\s*\d+\s*[.)]\s*/,'').trim()||line.trim()).slice(0,500)))
 }
 for(const q of list){if(q.options.length>1)q.type='choice';else q.options=[]}
 return list
}
