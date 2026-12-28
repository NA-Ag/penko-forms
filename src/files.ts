export function download(name:string,data:string,type='application/json'){
 const a=document.createElement('a')
 a.download=name.replace(/[<>:"/\\|?*]/g,'-')
 a.href=URL.createObjectURL(new Blob([data],{type}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
