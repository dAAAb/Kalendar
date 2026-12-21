import {execFileSync} from 'node:child_process';
const x=[0,314,626,942],y=[0,316,628,942],w=[312,310,314,312],h=[312,309,310,308];
for(let i=0;i<16;i++){
  const col=i%4,row=Math.floor(i/4);
  execFileSync('cwebp',['-quiet','-q','92','-crop',x[col],y[row],w[col],h[row],'materials/portraits-10-16.png','-o',`dist/art/c${i+16}.webp`].map(String));
}
