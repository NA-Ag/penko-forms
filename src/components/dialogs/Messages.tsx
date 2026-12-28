import type {ReactNode} from 'react'
import {t} from '../../language'
import {close} from '../../store'
import {Button} from '../ui'

/** Closes the open dialog before running its action. */
export function Action({onClick,...props}:{onClick:()=>void;className?:string;disabled?:boolean;children:ReactNode;'data-theme'?:string;'aria-label'?:string}){
 return <Button {...props} onClick={()=>{close();onClick()}}/>
}
export const Cancel=()=><Button onClick={close}>{t('Cancel','Cancelar')}</Button>
export const CloseButton=()=><Button onClick={close}>{t('Close','Cerrar')}</Button>
export const Alert=({text}:{text:string})=><><h2>{text}</h2><CloseButton/></>
export const Confirm=({text,action}:{text:string;action:()=>void})=><>
 <h2>{text}</h2><Action className="primary" onClick={action}>{t('Continue','Continuar')}</Action><Cancel/>
</>
export const PrivacyNotice=()=><small className="notice">{t('Projects and CSV are unencrypted. Projects include answer keys, responses and any private key. Share only the HTML form.','Los proyectos y CSV no se cifran. Los proyectos incluyen respuestas correctas, respuestas recibidas y la clave privada si existe. Comparte solo el formulario HTML.')}</small>
