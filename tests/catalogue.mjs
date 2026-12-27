import {chromium,firefox} from '../../penko-writer/node_modules/playwright/index.mjs'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
for(const engine of [chromium,firefox]){
 const b=await engine.launch()
 try{
  const p=await b.newPage({offline:true,serviceWorkers:'block',locale:'en-US',viewport:{width:1366,height:820}})
  p.setDefaultTimeout(4500)
  const base='.checks/'+engine.name(),errors=[]
  function monitor(page){
   page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
   page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:5299/'))errors.push(r.url())})
  }
  monitor(p)
  const click=(text,h=p)=>h.getByRole('button',{name:text,exact:true}).first().click()
  async function save(label,suffix,h=p){
   const d=h.waitForEvent('download')
   await click(label,h)
   const item=await d
   await item.saveAs(base+suffix)
   return base+suffix
  }
  async function load(label,paths){
   const chooser=p.waitForEvent('filechooser')
   await click(label);await (await chooser).setFiles(paths)
  }
  await p.goto(pathToFileURL('dist/Penko-Forms.html').href)
  await click('Templates')
  await p.getByLabel('Find a template').fill('trip')
  await click('Trip budget')
  await click('Question bank');await click('Save questions')
  await p.getByLabel('Trip total').check()
  const bank=await save('Download bank','-trip.pbank')
  const data=JSON.parse(fs.readFileSync(bank))
  assert.equal(data.questions.length,5)
  assert.equal(data.privateKey,undefined)
  assert.equal(data.replies.length,0)
  await click('Templates');await click('Quick quiz')
  await click('Question bank');await load('Open bank or project',bank)
  await click('All');await click('Insert questions')
  const cards=p.locator('.cards .card')
  assert.equal(await cards.count(),8)
  await click('Undo')
  await cards.first().dragTo(cards.nth(1))
  assert.match(await cards.first().innerText(),/125/)
  await click('Assessment')
  await p.getByLabel('Shuffle independent questions').check()
  await p.getByLabel('Shuffle answer choices').check()
  await click('Apply');await click('Share')
  const form=await save('Download form','-shuffled.html')
  const r=await b.newPage({offline:true,locale:'en-US'})
  monitor(r);r.setDefaultTimeout(4500)
  await r.goto(pathToFileURL(form).href)
  await r.getByLabel('48',{exact:true}).check()
  const options=await r.locator('input[type=radio]').evaluateAll(inputs=>inputs.map(n=>n.value))
  await click('Español',r)
  assert.deepEqual(await r.locator('input[type=radio]').evaluateAll(inputs=>inputs.map(n=>n.value)),options)
  await r.getByLabel('125 − 37').fill('88')
  await r.getByLabel('Capital de México').fill('Ciudad de México')
  const reply=await save('Descargar respuesta','-shuffled.preply',r)
  await load('Import',reply)
  await click('Close')
  await p.getByText('#1 · 3 / 3').waitFor()
  await click('Summary report')
  const report=await save('Penko Thought · PTHOUGHT','-report.pthought')
  await click('Cancel')
  await click('Office')
  const worksheet=await save('Penko Writer · HTML','-sheet.html')
  assert.ok(!fs.readFileSync(worksheet,'utf8').includes('Mexico City'))
  await click('Cancel')
  await r.goto(pathToFileURL('../penko-thought/dist/Penko-Thought.html').href)
  await r.locator('#file').setInputFiles(report)
  await r.getByText(/Passed · 1/).first().waitFor()
  await r.close()
  await p.evaluate(()=>window.onbeforeunload=null)
  p.on('dialog',dialog=>dialog.accept())
  await p.route('**/*',async route=>{
   const url=new URL(route.request().url())
   if(url.origin!=='http://127.0.0.1:5299'||!/^\/[a-zA-Z0-9_./-]*$/.test(url.pathname)||url.pathname.includes('..'))return route.abort()
   const file='../penko-writer/dist'+(url.pathname==='/'?'/index.html':url.pathname)
   if(fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file})
   return route.abort()
  })
  // Firefox blocks even intercepted origins in offline mode. All requests are fulfilled from disk or aborted.
  if(engine===firefox)await p.context().setOffline(false)
  await p.goto('http://127.0.0.1:5299/')
  await p.locator('#writer-choice ~ button').first().click()
  await click('Import')
  await p.locator('input[accept*=".html"]').first().setInputFiles(worksheet)
  await p.locator('[contenteditable=true]').filter({hasText:'Capital of Mexico'}).first().waitFor()
  assert.deepEqual(errors,[])
  console.log(engine.name(),'catalogue and Office passed')
 }finally{await b.close()}
}
