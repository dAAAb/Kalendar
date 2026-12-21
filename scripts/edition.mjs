import {writeFileSync} from 'node:fs';
import {fontSheets,readAsset,withoutVersion,stamp} from './assets.mjs';

for(const file of fontSheets)writeFileSync('dist/'+file,stamp(readAsset(file)));
const template=withoutVersion(readAsset('index.html'));
const film=template
  .replace('<html ','<html class="film" ')
  .replace('href="film.html">寫實版','href="./">Q 版')
  .replace('href="style.css">','href="style.css">\n  <link rel="stylesheet" href="film.css">')
  .replace('  <link rel="stylesheet" href="style.css">','  <link rel="preload" as="font" type="font/woff2" href="fonts/song.woff2" crossorigin>\n  <link rel="stylesheet" href="style.css">')
  .replaceAll('art/mark.svg','stills/seal.svg')
  .replace('國民派 Calendar</title>','國民派 Calendar｜寫實版</title>')
  .replace('和老六、大師姐','和老六、韓長老')
  .replace('content="#ffffff"','content="#111f2c"');
writeFileSync('dist/index.html',stamp(template));
writeFileSync('dist/film.html',stamp(film));
