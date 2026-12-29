import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import {build,defineConfig,type Plugin,type Rollup} from 'vite'
import {website} from './website'

const local=(name:string)=>path.resolve(import.meta.dirname,name)
const policy="default-src 'none'; img-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'"

/** Lets the page run only the scripts it was built with, each named by its hash. */
function lock(source:string){
 const html=source.replace(/\r\n?/g,'\n')
 const hashes=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([,code])=>"'sha256-"+createHash('sha256').update(code).digest('base64')+"'")
 return html.replace(/(script-src [^;"]*)'unsafe-inline'/,(_,rule:string)=>rule+hashes.join(' '))
}
/** One HTML file with everything inside, so it opens from disk and works offline. */
function page(code:string,css:string,payload=''){
 const icon='data:image/svg+xml;base64,'+fs.readFileSync(local('src/icon.svg')).toString('base64')
 const script=code.replace(/<\/(script)/gi,'<\\/$1').replace(/<!--/g,'<\\!--')
 return lock('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+policy+(payload?'':"; worker-src 'self'")+'"><title>Penko Forms</title><link rel="icon" href="'+icon+'"><style>'+css+'</style></head><body spellcheck="false"><div id="root"></div>'+payload+'<script>'+script+'</script></body></html>')
}
function parts(output:Rollup.OutputBundle|Rollup.RollupOutput['output']){
 const files=Object.values(output)
 const code=files.find((f):f is Rollup.OutputChunk=>f.type==='chunk'&&f.isEntry)!.code
 const css=files.filter((f):f is Rollup.OutputAsset=>f.type==='asset'&&f.fileName.endsWith('.css')).map(f=>f.source).join('')
 return {code,css}
}
/** Builds the page that people receive and answer, then hands it to the editor as text. */
function recipient():Plugin{
 return {
  name:'penko-recipient',
  resolveId:name=>name==='virtual:recipient'?'\0recipient':null,
  async load(name){
   if(name!=='\0recipient')return null
   const result=await build({configFile:false,root:import.meta.dirname,logLevel:'warn',plugins:[react()],
    define:{'process.env.NODE_ENV':'"production"'},
    build:{write:false,rollupOptions:{input:local('src/recipient.tsx'),output:{format:'iife'}}}}) as Rollup.RollupOutput
   const {code,css}=parts(result.output)
   return 'export default '+JSON.stringify(page(code,css,'<script type="text/plain" id="payload">__PAYLOAD__</script>'))
  }
 }
}
function singleFile():Plugin{
 return {
  name:'penko-single-file',apply:'build',enforce:'post',
  generateBundle(_,bundle){
   const {code,css}=parts(bundle),source=page(code,css)
   for(const name of Object.keys(bundle))delete bundle[name]
   for(const fileName of ['index.html','Penko-Forms.html'])this.emitFile({type:'asset',fileName,source:fileName==='index.html'?website(source):source})
  }
 }
}
export default defineConfig({
 plugins:[react(),recipient(),singleFile()],
 build:{rollupOptions:{output:{format:'iife'}}},
 server:{port:3110}
})
