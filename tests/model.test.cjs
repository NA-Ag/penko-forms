const test=require('node:test'),assert=require('node:assert/strict')
const lib=new Function('crypto',require('fs').readFileSync('src/model.js','utf8')+';return {question,id,validate,version,accept,publicForm,evaluate,csv}')(require('node:crypto').webcrypto)
const {question,id,validate,version,accept,publicForm,evaluate,csv}=lib
const a=question('choice','Join?',['Yes','No']),b=question('number','Count'),c=question('number','Price'),d=question('total','Total')
a.required=true;a.key='Yes';a.points=5
b.when={id:a.id,op:'is',value:'Yes'};b.required=true
d.math={a:b.id,b:c.id,op:'*'}
const f={format:'forms1',id:id(),title:'Test',description:'',questions:[a,b,c,d]}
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
 const {scriptFields}=new Function('crypto',require('fs').readFileSync('src/model.js','utf8')+';return {scriptFields}')(require('node:crypto').webcrypto)
 const fields=scriptFields([b,c],'CALC "Amount" = "Count" * "Price"\nCALC "Plus" = "Amount" + "Price"')
 assert.equal(fields[1].math.a,fields[0].id)
 assert.throws(()=>scriptFields([b,c],'CALC "Unknown" = "Price" + "Missing"'))
 assert.throws(()=>scriptFields([],'alert(1)'))
})
test('combined rules discard hidden inputs and reject forward dependencies',()=>{
 const q=question('short','Explain')
 q.when={id:a.id,op:'is',value:'Yes'}
 q.more=[{id:c.id,op:'gt',value:'10'}]
 const form=validate({...f,questions:[a,c,q]})
 const data={[a.id]:'No',[c.id]:'12',[q.id]:'extra'}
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
 const {pageGroups}=new Function(require('fs').readFileSync('src/model.js','utf8')+';return {pageGroups}')()
 const form={questions:[a,{...b,page:true},c,{...d,page:true}]}
 assert.deepEqual(pageGroups(form,[a.id,c.id]),[[a.id],[c.id]])
 assert.deepEqual(pageGroups(form,[a.id,d.id]),[[a.id],[d.id]])
})
test('assessment keys stay private and grade exact sets and numeric tolerance',()=>{
 const multi=question('multiple','Select',['A','B','C'])
 multi.correct=['A','C'];multi.points=3;multi.feedback='Review chapter 4'
 const num={...c,key:'10',tolerance:.25}
 const form=validate({...f,questions:[multi,num],pass:75})
 assert.equal(evaluate(form,{[multi.id]:['C','A'],[c.id]:'9.75'}).score,4)
 assert.equal(evaluate(form,{[multi.id]:['A'],[c.id]:'10.3'}).score,0)
 const shared=JSON.stringify(publicForm(form))
 for(const secret of ['feedback','correct','tolerance','Review chapter 4'])assert.ok(!shared.includes(secret))
})
const read=name=>require('fs').readFileSync('src/'+name+'.js','utf8')
const collection=new Function('crypto',[read('model'),read('shared').split('const body=')[0].replace("navigator.language.startsWith('es')","false"),read('catalogue'),read('app').split('let f=template(1)')[0],'return {template,titles,bundleQuestions,displayOrder,setLang:v=>es=v}'].join('\n'))(require('node:crypto').webcrypto)
test('all starting points validate in both languages',()=>{
 for(const lang of [false,true]){
  collection.setLang(lang)
  assert.equal(collection.titles().length,25)
  for(let i=0;i<25;i++)validate(collection.template(i))
 }
})
test('question banks remap nested dependencies',()=>{
 const form=collection.template(22)
 const questions=collection.bundleQuestions(form.questions,[form.questions.at(-1).id])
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
 const swap=new Function(read('model')+';return swapBankLanguage')()
 collection.setLang(false)
 const workshop=collection.template(1)
 const qs=workshop.questions
 qs[1].key='Yes'
 swap(qs)
 assert.equal(qs[1].key,'Sí')
 assert.equal(qs[2].when.value,'Sí')
 const state=evaluate(validate(workshop),{[qs[1].id]:'Sí'})
 assert.equal(state.score,1)
 assert.ok(state.visible.includes(qs[2].id))
})
