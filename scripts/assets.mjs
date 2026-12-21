import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

export const fontSheets=['style.css','film.css'];
export const pages=['index.html','film.html'];
export const readAsset=file=>readFileSync('dist/'+file,'utf8');
export const withoutVersion=s=>s.replace(/\?v=[a-f0-9]{12}(?=["')])/g,'');
// Stamp each asset independently. A preload and its @font-face must share one URL.
export function stamp(content){
  const pattern=/(?:href="|url\()((?:fonts\/[a-z]+\.woff2|[a-z-]+\.css))(?=["\)])/g;
  return withoutVersion(content).replace(pattern,(match,path)=>{
    const hash=createHash('sha256').update(readFileSync('dist/'+path)).digest('hex');
    return match+'?v='+hash.slice(0,12);
  });
}
