import { useEffect, useLayoutEffect, useState } from 'react';
export function useResource<T>(load:()=>Promise<T>,key:string,reveal=true) {
  const [result,setResult]=useState<{data:T|null;error:boolean;loading:boolean}>({data:null,error:false,loading:true});
  useEffect(()=>{let active=true;setResult({data:null,error:false,loading:true});load().then(data=>{if(active)setResult({data,error:false,loading:false})}).catch(()=>{if(active)setResult({data:null,error:true,loading:false})});return()=>{active=false}},[key]);
  useLayoutEffect(()=>{if(reveal&&!result.loading)document.documentElement.classList.remove('booting')},[result.loading,reveal]);
  return result;
}
