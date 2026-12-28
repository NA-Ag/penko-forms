import assert from 'node:assert/strict'
import {test} from 'vitest'
import {template,titles} from '../src/catalogue'
import {setSpanish} from '../src/language'
import {accept,bundleQuestions,csv,displayOrder,evaluate,id,pageGroups,publicForm,question,questionText,readQuestions,scriptFields,swapBankLanguage,validate,version,type Answers,type Form,type Question} from '../src/model'

const a=question('choice','Join?',['Yes','No']),b=question('number','Count'),c=question('number','Price'),d=question('total','Total')
a.required=true;a.key='Yes';a.points=5
b.when={id:a.id,op:'is',value:'Yes'};b.required=true
d.math={a:b.id,b:c.id,op:'*'}
const f:Form={format:'forms1',id:id(),title:'Test',description:'',questions:[a,b,c,d],replies:[]}
test('hidden answers are discarded and required conditions enforced',()=>{
 validate(f)
 assert.equal(evaluate(f,{[a.id]:'No',[b.id]:'4'}).answers[b.id],undefined)
 assert.deepEqual(evaluate(f,{[a.id]:'Yes'}).errors,[b.id])
 assert.throws(()=>validate({...f,questions:[d,a,b,c]}))
})
test('respondent file has no key, versions round trip, totals and scores are recalculated',async()=>{
 const form=publicForm(f)
 assert.ok(!('key' in form.questions[0]))
 const v=await version(form)
 assert.equal(v,await version(f))
 const r={format:'reply1',id:id(),version:v,answers:{[a.id]:'Yes',[b.id]:'2',[c.id]:'3',[d.id]:'999'}}
 const result=accept(f,v,r)
 assert.equal(result.answers[d.id],'6')
 assert.equal(evaluate(f,result.answers).score,5)
 assert.throws(()=>accept(f,'wrong',r))
})
test('CSV quotes and formula safety',()=>assert.equal(csv([['=4','a"b','-2']]),'\ufeff"\'=4","a""b","-2"'))
test('CALC references earlier numeric labels without executing scripts',()=>{
 const fields=scriptFields([b,c],'CALC "Amount" = "Count" * "Price"\nCALC "Plus" = "Amount" + "Price"')
 assert.equal(fields[1].math!.a,fields[0].id)
 assert.throws(()=>scriptFields([b,c],'CALC "Unknown" = "Price" + "Missing"'))
 assert.throws(()=>scriptFields([],'alert(1)'))
})
test('combined rules discard hidden inputs and reject forward dependencies',()=>{
 const q=question('short','Explain')
 q.when={id:a.id,op:'is',value:'Yes'}
 q.more=[{id:c.id,op:'gt',value:'10'}]
 const form=validate({...f,questions:[a,c,q]})
 const data:Answers={[a.id]:'No',[c.id]:'12',[q.id]:'extra'}
 assert.equal(evaluate(form,data).answers[q.id],undefined)
 q.any=true
 assert.equal(evaluate(form,data).answers[q.id],'extra')
 assert.throws(()=>validate({...f,questions:[a,q,c]}))
})
test('legacy public form serialization remains compatible and excludes alternative keys',()=>{
 const q={...a,altKey:'private answer'}
 const v=publicForm({...f,questions:[q],privateKey:'private material'})
 assert.equal(JSON.stringify(v),JSON.stringify({format:f.format,id:f.id,title:f.title,description:'',questions:[{id:a.id,label:a.label,type:a.type,options:a.options,required:true,hint:''}]}))
})
test('page breaks survive hidden anchors and empty pages disappear',()=>{
 const form={questions:[a,{...b,page:true},c,{...d,page:true}]}
 assert.deepEqual(pageGroups(form,[a.id,c.id]),[[a.id],[c.id]])
 assert.deepEqual(pageGroups(form,[a.id,d.id]),[[a.id],[d.id]])
})
test('assessment keys stay private and grade exact sets and numeric tolerance',()=>{
 const multi=question('multiple','Select',['A','B','C'])
 multi.correct=['A','C'];multi.points=3;multi.feedback='Review chapter 4'
 const num:Question={...c,key:'10',tolerance:.25}
 const form=validate({...f,questions:[multi,num],pass:75})
 assert.equal(evaluate(form,{[multi.id]:['C','A'],[c.id]:'9.75'}).score,4)
 assert.equal(evaluate(form,{[multi.id]:['A'],[c.id]:'10.3'}).score,0)
 const shared=JSON.stringify(publicForm(form))
 for(const secret of ['feedback','correct','tolerance','Review chapter 4'])assert.ok(!shared.includes(secret))
})
const collection={template,titles,bundleQuestions,displayOrder,setLang:setSpanish}
test('all starting points validate in both languages',()=>{
 for(const lang of [false,true]){
  collection.setLang(lang)
  assert.equal(collection.titles().length,25)
  for(let i=0;i<25;i++)validate(collection.template(i))
 }
})
test('question banks remap nested dependencies',()=>{
 const form=collection.template(22)
 const questions=collection.bundleQuestions(form.questions,[form.questions.at(-1)!.id])
 assert.equal(questions.length,5)
 assert.ok(questions.every(q=>!form.questions.some(a=>a.id===q.id)))
 validate({...form,questions})
})
test('shuffle preserves page anchors and dependencies',()=>{
 const form=collection.template(22)
 for(let i=0;i<20;i++){
  const questions=collection.displayOrder(form)
  validate({...form,questions})
  assert.equal(questions[3],form.questions[3])
 }
})
test('cross-language bank keeps translated dependencies and scoring',()=>{
 const swap=swapBankLanguage
 collection.setLang(false)
 const workshop=collection.template(1)
 const qs=workshop.questions
 qs[1].key='Yes'
 swap(qs)
 assert.equal(qs[1].key,'Sí')
 assert.equal(qs[2].when!.value,'Sí')
 const state=evaluate(validate(workshop),{[qs[1].id]:'Sí'})
 assert.equal(state.score,1)
 assert.ok(state.visible.includes(qs[2].id))
})
test('scales, grids, times, files and own answers accept only what they offer',()=>{
 const scale=question('scale','How likely?'),grid=question('grid','Rate',['Good','Bad']),boxes=question('checkgrid','Days',['Mon','Tue'])
 grid.rows=['Food','Place'];boxes.rows=['Ana','Leo'];grid.required=true;scale.max=10;scale.min=0
 const own:Question={...question('multiple','Pick',['A','B']),other:true},time=question('time','When'),file=question('file','Photo')
 const form=validate({...f,questions:[scale,grid,boxes,own,time,file]})
 const good:Answers={[scale.id]:'10',[grid.id]:['Food: Good','Place: Bad'],[boxes.id]:['Ana: Mon','Ana: Tue'],[own.id]:['A','Mine'],[time.id]:'23:59',[file.id]:['a.png','AAAA']}
 assert.deepEqual(evaluate(form,good).errors,[])
 const bad:Answers={[scale.id]:'11',[grid.id]:['Food: Good','Food: Bad'],[boxes.id]:['Zoe: Mon'],[own.id]:['Mine','Another'],[time.id]:'24:00',[file.id]:['a.png','<b>']}
 assert.equal(evaluate(form,bad).errors.length,6)
 assert.deepEqual(evaluate(form,{...good,[grid.id]:['Food: Good']}).errors,[grid.id])
 assert.throws(()=>validate({...form,questions:[{...scale,max:99}]}))
 assert.throws(()=>validate({...form,questions:[{...grid,rows:[]}]}))
 assert.throws(()=>validate({...form,questions:[{...time,image:'https://example.org/a.png'}]}))
 assert.throws(()=>validate({...form,questions:[{...time,image:'data:image/svg+xml;base64,AAAA'}]}))
 validate({...form,questions:[{...time,image:'data:image/png;base64,AAAA'}]})
})
test('questions are read from pasted text',()=>{
 const list=readQuestions('1. Your name\n\n2) Favourite colour?\n- Red\n- Blue\n• Green\nWhy?')
 assert.deepEqual(list.map(q=>[q.type,q.label,q.options]),[['short','Your name',[]],['choice','Favourite colour?',['Red','Blue','Green']],['short','Why?',[]]])
 assert.deepEqual(readQuestions(questionText(list)).map(q=>q.label),list.map(q=>q.label))
})
