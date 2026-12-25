import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';
/** Pyta przed opuszczeniem strony, gdy formularz ma niezapisane zmiany. */
export function useUnsavedGuard(dirty: RefObject<boolean>) {
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    const click = (e: MouseEvent) => {
      if (
        !dirty.current ||
        !(e.target as Element).closest('a:not([target])') ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey
      )
        return;
      if (!window.confirm('Opuścić edytor i odrzucić niezapisane zmiany?'))
        e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('click', click, true);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('click', click, true);
    };
  }, [dirty]);
}
export function useResource<T>(load:()=>Promise<T>,key:string,reveal=true) {
  const [result,setResult]=useState<{data:T|null;error:boolean;loading:boolean}>({data:null,error:false,loading:true});
  useEffect(()=>{let active=true;setResult({data:null,error:false,loading:true});load().then(data=>{if(active)setResult({data,error:false,loading:false})}).catch(()=>{if(active)setResult({data:null,error:true,loading:false})});return()=>{active=false}},[key]);
  useLayoutEffect(()=>{if(reveal&&!result.loading)document.documentElement.classList.remove('booting')},[result.loading,reveal]);
  return result;
}
