import {chromium,firefox} from '../../penko-writer/node_modules/playwright/index.mjs'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
for(const engine of [chromium,firefox]){
 const b=await engine.launch()
 try{
  const p=await b.newPage({offline:true,locale:'en-US',viewport:{width:1366,height:820}})
  p.setDefaultTimeout(4500)
  const base='.checks/'+engine.name(),errors=[]
  function monitor(page){
   page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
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
  await p.screenshot({path:base+'.png'})
  await click('Preview');await click('Design')
  await click('Templates');await click('Quick quiz')
  await click('Save');const project=await save('Download project','.pforms')
  await click('File saved')
  await click('Share');const html=await save('Download form','.html')
  assert.ok(!fs.readFileSync(html,'utf8').includes('Mexico City'))
  await p.evaluate(()=>{window.print=()=>{}})
  await click('Print')
  assert.equal(await p.locator('.paper fieldset').count(),3)
  assert.ok(!(await p.locator('.paper').textContent()).includes('Mexico City'))
  if(engine===chromium){
   const pdf=await p.pdf({format:'A4',path:base+'-paper.pdf'})
   assert.ok(pdf.length>3000)
  }
  await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')))
  const r=await b.newPage({offline:true,locale:'en-US'});r.setDefaultTimeout(4000);monitor(r)
  await r.goto(pathToFileURL(html).href)
  await click('Download response',r)
  assert.equal(await r.locator('small.error:visible').count(),3)
  await r.getByLabel('48').check()
  await r.getByLabel('125 − 37').fill('88')
  await r.getByLabel('Capital of Mexico').fill('Mexico City')
  const reply=await save('Download response','.preply',r)
  await load('Import',[reply,project])
  await p.getByText(/Imported 1.*version 1/).waitFor()
  await click('Close');await load('Import',reply)
  await p.getByText(/Duplicates 1/).waitFor();await click('Close')
  await p.getByText('#1 · 3 / 3').waitFor()
  await click('Penko Calc · CSV')
  const csv=await save('Download CSV','.csv')
  assert.match(fs.readFileSync(csv,'utf8'),/"Mexico City","3","3"/)
  await r.goto(pathToFileURL('../penko-calc/dist/Penko-Calc.html').href)
  await r.locator('#file').setInputFiles(csv)
  await click('Open workbook',r)
  await r.fill('#address','C2');await r.press('#address','Enter')
  await r.locator('#scroll[aria-label="C2 Mexico City"]').waitFor()
  await r.close()
  await click('Save');await click('Save in browser')
  await click('New');await click('Library');await click('Quick quiz')
  await p.getByText('#1 · 3 / 3').waitFor()
  await click('Library');await click('Delete');await click('Continue');await click('Close')
  await load('Open',project)
  await p.getByLabel('Form title').waitFor()
  await click('Templates');await click('Cost estimate');await click('CALC');await click('Add calculations');await click('Flow');await click('Close');await click('Preview')
  await p.getByLabel('Quantity').fill('2')
  await p.getByLabel('Unit cost').fill('5')
  assert.equal(await p.locator('output').first().textContent(),'10')
  await click('Templates');await click('Workshop feedback');await click('Continue')
  await click('Preview')
  await p.getByLabel('Yes').check();await p.getByLabel('What should we explore next?').waitFor()
  await p.getByLabel('No',{exact:true}).check()
  assert.equal(await p.getByLabel('What should we explore next?').isVisible(),false)
  await click('Design')
  await click('Add');await click('Email')
  await p.getByLabel('Question',{exact:true}).fill('New email')
  await click('Undo');await click('Undo')
  assert.equal(await p.locator('.card').count(),3)
  await p.setViewportSize({width:375,height:740})
  await click('Español')
  assert.equal(await p.evaluate(()=>document.body.scrollWidth),375)
  assert.deepEqual(errors,[])
  console.log(engine.name(),'passed')
 }finally{await b.close()}
}
