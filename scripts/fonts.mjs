import {readFileSync,readdirSync,writeFileSync,mkdtempSync,unlinkSync,rmdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir,homedir} from 'node:os';
import {execFileSync} from 'node:child_process';

const folder=mkdtempSync(join(tmpdir(),'guomin-font-')),path=join(folder,'text.txt');
const content=readdirSync('dist').filter(name=>/\.(html|js|css)$/.test(name)).sort().map(name=>readFileSync('dist/'+name,'utf8')).join('\n');
writeFileSync(path,content);
try {
  for (const [name,src] of Object.entries({hei:'NotoSansTC-Black.ttf',bold:'NotoSansTC-Bold.ttf',song:'NotoSerifTC-Medium.otf'}))
    execFileSync('pyftsubset',[join(homedir(),'Library/Fonts',src),'--text-file='+path,'--flavor=woff2','--output-file=dist/fonts/'+name+'.woff2']);
}finally{unlinkSync(path);rmdirSync(folder)}
// Only stamp the CSS and preload URLs after all new font files have been written.
await import('./edition.mjs');
await import('./check-fonts.mjs');
