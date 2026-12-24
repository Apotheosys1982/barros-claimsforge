import type {ComponentType} from "react"
declare const Documents: ComponentType<{app:{id:string,ops:string[]},api:(path:string,data:{op:string,body:unknown})=>Promise<unknown>,standalone:boolean}>
export default Documents;
