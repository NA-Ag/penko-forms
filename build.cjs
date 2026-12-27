const fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync('src/'+name,'utf8')
const icon='data:image/svg+xml;base64,'+Buffer.from(read('icon.svg')).toString('base64')
const shared=read('model.js')+'\n'+read('shared.js')
function html(code){
 new vm.Script(code)
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src '+ "'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'"+'"><title>Penko Forms</title><link rel="icon" href="'+icon+'"><style>'+read('style.css')+'</style><body spellcheck="false"><script>(()=>{"use strict";\n'+code.replace(/<\/script/gi,'<\\/script')+'\n})()</script></body></html>'
}
const recipient=html(shared+'\nrespond(JSON.parse(decodeURIComponent("__PAYLOAD__")))')
const app=html(shared+'\nconst standalone='+JSON.stringify(recipient)+';\n'+read('icons.js')+'\n'+read('catalogue.js')+'\n'+read('app.js'))
fs.mkdirSync('dist',{recursive:true})
for(const name of ['index','Penko-Forms'])fs.writeFileSync('dist/'+name+'.html',app)
