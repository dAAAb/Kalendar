// Only static assets explicitly used by the two calendar editions are deployable.
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

export function manifest(root='dist') {
  const files=[];
  for(const item of readdirSync(root,{recursive:true,withFileTypes:true})){
    if(item.name.startsWith('.')||item.isDirectory()) continue;
    const path=join(item.parentPath,item.name),file=relative(root,path);
    assert(item.isFile()&&/^(?:[a-zA-Z0-9-]+\.(?:js|html|css)|(?:art|stills)\/[\w.-]+\.(?:svg|webp)|fonts\/[\w.-]+\.(?:txt|woff2)|clips\/[\w-]+\.mp4)$/.test(file),'Unexpected file in dist: '+file);
    const bytes=readFileSync(path);
    files.push({file,size:bytes.length,sha:createHash('sha1').update(bytes).digest('hex')});
  }
  return files.sort((a,b)=>a.file.localeCompare(b.file,'en'));
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(JSON.stringify(manifest(process.argv[2])));
