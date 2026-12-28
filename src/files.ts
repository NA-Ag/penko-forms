export function download(name:string,data:BlobPart,type='application/json'){
 const a=document.createElement('a')
 a.download=name.replace(/[<>:"/\\|?*]/g,'-')
 a.href=URL.createObjectURL(new Blob([data],{type}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
/** Reads a file as base64 text. */
export const readBase64=(file:Blob)=>new Promise<string>((done,failed)=>{
 const reader=new FileReader()
 reader.onload=()=>done(String(reader.result).split(',')[1]||'')
 reader.onerror=()=>failed(reader.error)
 reader.readAsDataURL(file)
})
/** Makes a large picture smaller. Anything the browser cannot read as a picture is rejected. */
export async function shrinkPicture(file:Blob,side:number):Promise<string>{
 const picture=await createImageBitmap(file),scale=Math.min(1,side/Math.max(picture.width,picture.height))
 const canvas=document.createElement('canvas')
 canvas.width=Math.max(1,Math.round(picture.width*scale));canvas.height=Math.max(1,Math.round(picture.height*scale))
 const pen=canvas.getContext('2d')!
 if(file.type==='image/png'){
  pen.drawImage(picture,0,0,canvas.width,canvas.height)
  const exact=canvas.toDataURL('image/png')
  if(exact.length<400000)return exact
 }
 pen.fillStyle='#fff';pen.fillRect(0,0,canvas.width,canvas.height)
 pen.drawImage(picture,0,0,canvas.width,canvas.height)
 return canvas.toDataURL('image/jpeg',.85)
}
