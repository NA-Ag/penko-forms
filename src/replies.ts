import {t} from './language'
import {accept,check,decodeBytes,maxProject,rsa,string,version,type Form,type Reply,type SealedReply} from './model'
import {alertBox,chooseFiles,fail,getState,safe,set} from './store'

async function unseal(form:Form,input:unknown):Promise<unknown>{
 if(!form.publicKey)return input
 const r=input as SealedReply
 check(r.format==='sealed1'&&string(r.iv,20)&&string(r.wrapped,600)&&string(r.cipher,16000000))
 const privateKey=await crypto.subtle.importKey('pkcs8',decodeBytes(form.privateKey!),rsa,false,['unwrapKey'])
 const key=await crypto.subtle.unwrapKey('raw',decodeBytes(r.wrapped),privateKey,rsa,{name:'AES-GCM'},false,['decrypt'])
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:decodeBytes(r.iv)},key,decodeBytes(r.cipher))
 return JSON.parse(new TextDecoder().decode(plain))
}
export const importReplies=()=>safe(()=>chooseFiles('.preply',true,receive))
export async function receive(files:File[]){
 const target=getState().form,v=await version(target),ids=new Set(target.replies.map(r=>r.id))
 let duplicates=0,failed=0,total=JSON.stringify(target).length
 const batch:Reply[]=[]
 for(const file of files){
  try{
   check(file.size<16000000&&ids.size<5000)
   const r=accept(target,v,await unseal(target,JSON.parse(await file.text())))
   if(ids.has(r.id)){duplicates++;continue}
   total+=JSON.stringify(r).length+1;check(total<maxProject)
   batch.push(r);ids.add(r.id)
  }catch{failed++}
 }
 // The form may have been edited or replaced while the files were being read.
 if(getState().form!==target)return fail()
 set({mode:'results',...(batch.length?{form:{...target,replies:[...target.replies,...batch]},dirty:true,past:[],future:[]}:{})})
 alertBox(t('Imported ','Importadas ')+batch.length+t(' · Duplicates ',' · Duplicadas ')+duplicates+t(' · Invalid or different version ',' · Inválidas o de otra versión ')+failed)
}
