import {useLayoutEffect,useRef,useState,type ButtonHTMLAttributes,type InputHTMLAttributes,type ReactNode} from 'react'
import {paths,type IconName} from '../icons'
import type {Form} from '../model'

export function Button({className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>){
 return <button type="button" className={className} {...props}/>
}
export function RailButton({icon,active,children,...props}:{icon:IconName;active?:boolean}&ButtonHTMLAttributes<HTMLButtonElement>){
 return <Button className={active?'active':''} {...props}>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[icon]}/></svg>{children}
 </Button>
}
type InputProps=Omit<InputHTMLAttributes<HTMLInputElement>,'onChange'|'value'>
export function TextField({label,value,onChange,multiline,rows,...props}:{label:string;value:string;onChange:(v:string)=>void;multiline?:boolean;rows?:number}&InputProps){
 const {maxLength,onBlur,className}=props
 return <label>{label}{multiline
  ?<textarea value={value} rows={rows} maxLength={maxLength} aria-label={props['aria-label']} className={className} onBlur={onBlur as never} onChange={e=>onChange(e.target.value)}/>
  :<input type="text" {...props} value={value} onChange={e=>onChange(e.target.value)}/>}</label>
}
/** Keeps what is being typed while the saved value is a parsed form of it. */
export function DraftField<T>({value,parse,format,onChange,...props}:{label:string;value:T;parse:(v:string)=>T;format:(v:T)=>string;onChange:(v:T)=>void;multiline?:boolean}&InputProps){
 const [text,setText]=useState(()=>format(value))
 const shown=format(parse(text))===format(value)||text===''&&format(value)===''?text:format(value)
 return <TextField {...props} value={shown} onChange={v=>{setText(v);onChange(parse(v))}}/>
}
export function Check({label,checked,onChange}:{label:string;checked:boolean;onChange:(v:boolean)=>void}){
 return <label className="check">{label}<input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/></label>
}
export function Select({label,options,value,onChange}:{label:string;options:[string,string][];value:string;onChange:(v:string)=>void}){
 return <label>{label}<select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>
  {options.map(([v,text])=><option key={v} value={v}>{text}</option>)}
 </select></label>
}
export const Row=({children}:{children:ReactNode})=><div className="row">{children}</div>
/** A modal dialog. A blocked one cannot be dismissed. */
export function Modal({className,blocked,onCancel,children}:{className?:string;blocked?:boolean;onCancel:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useLayoutEffect(()=>{ref.current!.showModal()},[])
 return <dialog ref={ref} className={className}
  onCancel={e=>{if(e.target===ref.current){e.preventDefault();if(!blocked)onCancel()}}}
  onClose={e=>{if(e.target!==ref.current)return;if(blocked)ref.current.showModal();else onCancel()}}
  onKeyDown={e=>{if(blocked&&e.key==='Escape')e.preventDefault()}}>{children}</dialog>
}
export const Logo=()=><img src={document.querySelector<HTMLLinkElement>('link[rel=icon]')?.href} alt="Penko Forms"/>
/** Theme and layout attributes read by the stylesheet. */
export function formStyle(f:Pick<Form,'theme'|'appearance'>){
 return {'data-theme':f.theme||'iris','data-banner':f.appearance?.banner||'','data-font':f.appearance?.font||'','data-spacing':f.appearance?.spacing||''}
}
export const symbols={is:'=',not:'≠',filled:'✓',gt:'>',lt:'<'} as const
