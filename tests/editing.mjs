import {chromium,firefox} from '../../penko-writer/node_modules/playwright/index.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
fs.mkdirSync('.checks',{recursive:true})
// Shortcuts, the clipboard, pictures and every kind of answer, from the design to the results.
const only=process.argv[2],png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')
for(const engine of [chromium,firefox]){
 if(only&&engine.name()!==only)continue
 const b=await engine.launch(),p=await b.newPage({offline:true,locale:'en-US',viewport:{width:1366,height:820}}),errors=[]
 try{
  const base='.checks/edit-'+engine.name(),watch=page=>{page.setDefaultTimeout(5000);page.on('pageerror',e=>errors.push(e.message))}
  watch(p);await p.goto(pathToFileURL('dist/Penko-Forms.html').href)
  const press=(k,h=p)=>h.keyboard.press(k),click=(name,h=p)=>h.getByRole('button',{name,exact:true}).first().click()
  const lines=(name,text)=>p.getByLabel(name).fill(text)
  const cards=p.locator('.cards .card'),is=async(f,v,name)=>{let got;for(let i=0;i<40;i++){got=await f();if(JSON.stringify(got)===JSON.stringify(v))return;await p.waitForTimeout(50)}assert.deepEqual(got,v,name)}
  const labels=()=>cards.locator('strong').allTextContents(),field=(name,h=p)=>h.getByLabel(name,{exact:true})
  const down=async(action,name,h=p)=>{const d=h.waitForEvent('download');await action();const f=await d;await f.saveAs(base+name);return base+name}
  const blur=()=>p.evaluate(()=>document.activeElement.blur())

  // Keys work on the selected question and leave text fields alone.
  await click('New');await click('Continue').catch(()=>{});await is(()=>cards.count(),1)
  await cards.first().click();await press('Control+d');await is(()=>cards.count(),2,'duplicate')
  await field('Question').fill('Second');await press('Control+z');assert.equal(await cards.count(),2,'text undo');await field('Question').fill('Second');await blur()
  await press('Alt+ArrowUp');await is(labels,['Second','Your question'],'moved');await press('ArrowDown');await is(()=>cards.nth(1).evaluate(n=>n.classList.contains('selected')),true)
  await press('Delete');await is(labels,['Second']);await press('Control+z');await is(()=>cards.count(),2,'undo');await press('Control+y');await is(()=>cards.count(),1,'redo')
  await press('Control+/');await p.getByText('Keyboard shortcuts').waitFor();await click('Close')
  await press('Control+s');await p.getByText('Save project').waitFor();await click('Cancel')
  // Questions are copied, and pasted text becomes questions.
  await cards.first().click();await press('Control+c');await press('Control+v');await is(labels,['Second','Second'],'paste');await press('Control+z')
  await p.evaluate(()=>{const n=document.createElement('textarea');n.id='from';n.value='1. Colour?\n- Red\n- Blue\n2. Why?';document.body.append(n);n.select()})
  await p.focus('#from');await press('Control+c');await p.evaluate(()=>document.getElementById('from').remove());await cards.first().click();await press('Control+v')
  await is(labels,['Second','Colour?','Why?'],'read');assert.match(await cards.nth(1).innerText(),/Red.*Blue/)

  // Each kind of question is added below the selected one.
  const add=async(kind,name)=>{await cards.last().click();await press('Control+Enter');await click(kind);await field('Question').fill(name)}
  await cards.nth(1).click();await p.getByLabel('Add “Other”').check()
  await add('Dropdown','Size');await lines('One option per line','Small\nLarge')
  await add('Scale','Likely');await field('First label').fill('Never');await field('Last label').fill('Always');await p.getByLabel('To',{exact:true}).selectOption('7')
  await add('Grid','Rate');await lines('One row per line','Food\nPlace');await lines('One column per line','Good\nBad');await field('Required').check()
  await add('Checkbox grid','Days');await lines('One row per line','Ana\nLeo');await lines('One column per line','Mon\nTue')
  await add('Time','Hour');await add('File','Photo');await add('Multiple choice','Several');await p.getByLabel('Add “Other”').check()
  await cards.first().click();const chooser=p.waitForEvent('filechooser');await click('Add picture');await (await chooser).setFiles({name:'dot.png',mimeType:'image/png',buffer:png})
  await field('Picture description').fill('A dot');await is(()=>cards.first().locator('img').getAttribute('alt'),'A dot','picture')

  // The form someone receives.
  await click('Share');const html=await down(()=>click('Download form'),'.html')
  const r=await b.newPage({offline:true,locale:'en-US',viewport:{width:375,height:740}});watch(r);await r.goto(pathToFileURL(html).href)
  await is(()=>r.locator('img.picture').evaluate(n=>n.naturalWidth),1,'picture shown')
  await field('Second',r).fill('Hi');await r.getByLabel('Other:').first().check();await r.getByLabel('Colour? · Other').fill('Teal')
  await field('Size',r).selectOption('Large');await r.locator('.scale').getByLabel('6',{exact:true}).check()
  await click('Download response',r);await r.locator('.error:visible').first().waitFor()
  await r.getByLabel('Food: Good').check();await r.getByLabel('Food: Bad').check();await r.getByLabel('Place: Good').check()
  assert.equal(await r.getByLabel('Food: Good').isChecked(),false)
  await r.getByLabel('Ana: Mon').check();await r.getByLabel('Ana: Tue').check()
  await field('Hour',r).fill('14:30');await field('Photo',r).setInputFiles({name:'note.txt',mimeType:'text/plain',buffer:Buffer.from('hello')});await r.getByText('note.txt').waitFor()
  await r.getByLabel('A',{exact:true}).check();await r.getByLabel('Several · Other').fill('More')
  assert.ok(await r.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'fits a phone')
  const reply=await down(()=>click('Download response',r),'.preply',r),answers=Object.values(JSON.parse(fs.readFileSync(reply)).answers)
  assert.deepEqual(answers,['Hi','Teal','Large','6',['Food: Bad','Place: Good'],['Ana: Mon','Ana: Tue'],'14:30',['note.txt','aGVsbG8='],['A','More']])

  // Replies arrive by dropping them on the window.
  await p.evaluate(text=>{const d=new DataTransfer();d.items.add(new File([text],'one.preply'));document.dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}))},fs.readFileSync(reply,'utf8'))
  await p.getByText(/Imported 1/).waitFor();await click('Close')
  await p.locator('summary',{hasText:'#1'}).click()
  const file=await down(()=>click('Download file'),'.txt');assert.equal(fs.readFileSync(file,'utf8'),'hello')
  await click('Penko Calc · CSV');const csv=fs.readFileSync(await down(()=>click('Download CSV'),'.csv'),'utf8')
  assert.match(csv,/"Rate \[Food\]","Rate \[Place\]"/);assert.match(csv,/"Bad","Good","Mon \| Tue"/);assert.match(csv,/"note.txt"/);assert.match(csv,/"\d{4}-\d\d-\d\d \d\d:\d\d"/)
  await click('Summary report');await p.locator('.report').getByText('Food · Good 0 · Bad 1').waitFor();await click('Cancel')
  assert.deepEqual(errors,[]);console.log('ok',engine.name())
 }finally{await b.close()}
}
