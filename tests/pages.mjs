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
  await click('Appearance')
  await p.getByLabel('Header').selectOption('ribbon')
  await p.getByLabel('Typeface').selectOption('serif')
  await p.getByLabel('Layout',{exact:true}).selectOption('large')
  await click('Apply')
  await p.locator('.card').nth(1).click()
  await p.getByLabel('Start a new page').check()
  await p.locator('.card').last().click()
  await p.getByLabel('Start a new page').check()
  await click('Share')
  const html=await save('Download form','-pages.html')
  const r=await b.newPage({offline:true,locale:'en-US',viewport:{width:375,height:760}})
  monitor(r);r.setDefaultTimeout(3500)
  await r.goto(pathToFileURL(html).href)
  await r.locator('article[data-font=serif][data-banner=ribbon][data-spacing=large]').waitFor()
  await click('Next',r)
  await r.locator('.error:visible').waitFor()
  await r.getByLabel('4',{exact:true}).check()
  await click('Next',r)
  await r.getByLabel('Yes').check()
  await click('Next',r)
  await r.locator('textarea').fill('Old answer')
  await click('Español',r)
  assert.equal(await r.locator('textarea').inputValue(),'Old answer')
  await click('Atrás',r)
  await r.getByLabel('No',{exact:true}).check()
  const reply=await save('Descargar respuesta','-pages.preply',r)
  assert.ok(!fs.readFileSync(reply,'utf8').includes('Old answer'))
  assert.equal(await r.evaluate(()=>document.body.scrollWidth),375)
  await click('Templates');await click('Quick quiz');await click('Continue')
  await click('Assessment');await p.getByLabel('Passing score (%)').fill('65');await click('Apply')
  await p.locator('.card').nth(1).click()
  await p.getByLabel('Allowed error ±').fill('1')
  await p.getByLabel('Review note').fill('Review subtraction')
  await click('Share')
  const quiz=await save('Download form','-grade.html')
  assert.ok(!fs.readFileSync(quiz,'utf8').includes('Review%20subtraction'))
  await r.goto(pathToFileURL(quiz).href)
  await r.getByLabel('48',{exact:true}).check()
  await r.getByLabel('125 − 37').fill('87')
  await r.getByLabel('Capital of Mexico').fill('Test')
  const graded=await save('Download response','-grade.preply',r)
  await load('Import',graded)
  await click('Close')
  await p.getByText(/Passed · 1 \/ 1/).waitFor()
  await click('Summary report')
  await p.locator('.report').getByText('Review priorities').waitFor()
  await p.evaluate(()=>{window.print=()=>{}})
  await click('Print report')
  assert.ok(!(await p.locator('.paper').textContent()).includes('Test'))
  if(engine===chromium)assert.ok((await p.pdf({format:'A4',path:base+'-report.pdf'})).length>3000)
  await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')))
  await p.locator('summary').click()
  await click('Individual report')
  await p.locator('.report').getByText('Test',{exact:true}).waitFor()
  assert.deepEqual(errors,[])
  console.log(engine.name(),'pages and assessments passed')
 }finally{await b.close()}
}
