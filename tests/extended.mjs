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
  p.setDefaultTimeout(12000)
  await click('Theme');await click('Ocean')
  await click('Templates');await click('Quick quiz')
  await click('Theme');await click('Ocean')
  await click('Share');await click('Enable encrypted replies');await click('Continue')
  const project=await save('Download author project','-protected.pforms')
  const html=await save('Download form','-protected.html')
  const author=JSON.parse(fs.readFileSync(project))
  const source=fs.readFileSync(html,'utf8')
  for(const secret of [author.privateKey,'Mexico City','Ciudad de México'])assert.ok(!source.includes(encodeURIComponent(secret)))
  const r=await b.newPage({offline:true,locale:'es-MX',viewport:{width:375,height:720}})
  r.setDefaultTimeout(4500);monitor(r)
  await r.goto(pathToFileURL(html).href)
  assert.equal(await r.locator('article').getAttribute('data-theme'),'sea')
  await r.getByLabel('48').check()
  await r.getByLabel('125 − 37').fill('88')
  await r.getByLabel('Capital de México').fill('Ciudad de México')
  await click('English',r)
  assert.equal(await r.getByLabel('Capital of Mexico').inputValue(),'Ciudad de México')
  const reply=await save('Download response','-protected.preply',r)
  const payload=JSON.parse(fs.readFileSync(reply))
  assert.equal(payload.format,'sealed1')
  assert.ok(!JSON.stringify(payload).includes('Ciudad'))
  await r.reload()
  await r.getByLabel('42').check()
  await r.getByLabel('125 − 37').fill('90')
  await r.getByLabel('Capital de México').fill('Lima')
  const second=await save('Descargar respuesta','-second.preply',r)
  // A project with a private key is not saved in the browser, so replacing it asks first.
  await load('Open',project);await click('Continue')
  await load('Import',[reply,second])
  await p.getByText(/Imported 2/).waitFor();await click('Close')
  await p.getByText('#1 · 3 / 3').waitFor()
  await p.getByText(/Average score · 50%/).waitFor()
  await p.getByLabel('Score filter').selectOption('review')
  await p.getByText(/Selected for CSV · 1/).waitFor()
  await click('Summary report')
  await p.locator('.report h3').filter({hasText:'1 / 2'}).waitFor()
  assert.ok((await p.locator('.report').innerText()).includes('0%'))
  await click('Cancel')
  await click('Penko Calc · CSV')
  const path=await save('Download CSV','-filtered.csv')
  assert.match(fs.readFileSync(path,'utf8'),/Lima/)
  assert.doesNotMatch(fs.readFileSync(path,'utf8'),/Ciudad/)
  await p.getByLabel('Find responses').fill('missing')
  await p.getByText(/Selected for CSV · 0/).waitFor()
  await click('Templates');await click('Workshop feedback');await click('Continue')
  await p.locator('.card').last().click()
  await click('Add condition')
  await p.locator('aside .condition').last().locator('select').nth(1).selectOption('gt')
  await p.locator('aside .condition').last().locator('select').nth(2).selectOption('3')
  await click('Preview')
  await p.getByLabel('Yes').check()
  await p.getByLabel('2',{exact:true}).check()
  assert.equal(await p.locator('fieldset:visible').count(),2)
  await p.getByLabel('5',{exact:true}).check()
  assert.equal(await p.locator('fieldset:visible').count(),3)
  assert.deepEqual(errors,[])
  console.log(engine.name(),'extended passed')
 }finally{await b.close()}
}
