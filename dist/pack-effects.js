const tau=Math.PI*2;
const {sin,cos,abs}=Math;
export const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>1-(1-clamp(n))**3;
function glow(g,x,y,r,color) {
  if(r<=0)return;
  const gradient=g.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00');
  g.fillStyle=gradient;g.fillRect(x-r,y-r,r*2,r*2);
}
function star(g,x,y,r,fill,line,width=1.6,points=4) {
  g.beginPath();
  for(let i=0;i<points*2;i++) {
    const a=i*Math.PI/points-Math.PI/2;
    const radius=i%2?r*(points===4?.31:.53):r;
    g.lineTo(x+cos(a)*radius,y+sin(a)*radius);
  }
  g.closePath();g.fillStyle=fill;
  if(line){g.lineJoin='round';g.lineWidth=width;g.strokeStyle=line;g.stroke()}
  g.fill();
}
function rays(g,count,r,length,color,angle,fraction){
  g.save();
  g.rotate(angle);
  g.fillStyle=color;
  for(let i=0;i<count;i++){
    const d=r*(.8+.2*sin(i*75.2)),s=length*(.85+.15*cos(i*32.6));
    g.rotate(tau/count);
    g.beginPath();g.moveTo(d,0);
    g.lineTo(s,-s*fraction);g.lineTo(s,s*fraction);g.closePath();g.fill();
  }
  g.restore();
}
function orbit(g,r,t){
  g.save();g.rotate(t*.085);
  for(const [offset,stroke,color] of [[0,1.2,'#ffce776b'],[5,.7,'#ffb65087'],[-12,1,'#ffd58842']]){
    g.strokeStyle=color;g.lineWidth=stroke;
    g.beginPath();g.arc(0,0,r+offset,0,tau);g.stroke();
  }
  g.strokeStyle='#fccc8199';g.lineWidth=1;
  g.beginPath();
  for(let i=0;i<120;i++) {
    const a=tau*i/120;
    const len=i%10?i%5?4:7:12;
    g.moveTo(cos(a)*r,sin(a)*r);g.lineTo(cos(a)*(r-len),sin(a)*(r-len));
  }
  g.stroke();
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    star(g,cos(a)*r,sin(a)*r,i%3?3.3:6,'#ffe0a2','#864f19',1);
  }
  g.restore();
}
function ring(g,r,color,width,sy=1) {
  g.save();
  g.scale(1,sy);g.strokeStyle=color;g.lineWidth=width;
  g.beginPath();g.arc(0,0,r,0,tau);g.stroke();
  g.restore();
}
export function background(g,s) {
  const {film,w,h,ph,pw,t,cut,e,bob}=s;
  g.clearRect(0,0,w,h);
  g.save();
  g.translate(w/2,h/2);
  // Avoid a hard seam between the light field and the page.
  const mask=g.createLinearGradient(0,-h/2,0,h/2);
  for(const at of [0,.15,.84,1])mask.addColorStop(at,at===0||at===1?'#0000':'#000');
  if(film){
    glow(g,0,0,ph*.74,'#f5963561');
    orbit(g,ph*(.523+.25*ease(e*1.4)),t);
    for(let i=0;i<62;i++){
      const life=(i*.791+t*(.1+.015*(i%13)))%1;
      const x=sin(i*172.018)*Math.min(ph*.89,w*.54)+12*sin(t*1.6+i),y=(.5-life)*h;
      const r=sin(life*Math.PI)*(1+i%5*.43);
      glow(g,x,y,r*3.1,'#fe951769');
      g.fillStyle=i%3?'#ffd696bd':'#ffefcccc';g.fillRect(x,y,r,r*1.23);
    }
  }else{
    rays(g,27,ph*.25,ph*1.73,'#ffffff80',t*.025,.045);
    g.fillStyle='#239ae237';
    for(let i=-14;i<=14;i++)for(let j=-19;j<=19;j++){
      const x=(j+.5*(i%2))*12,y=i*12;
      const r=clamp(1-abs(Math.hypot(x,y)/ph-.45)*8);
      if(r>0){g.beginPath();g.arc(x,y,r*2,0,tau);g.fill()}
    }
    for(let i=0;i<10;i++){
      const x=(i%2?1:-1)*pw*(.68+.2*abs(sin(i*24))),
        y=(i%5-2)*ph*.166+sin(t*2+i)*6;
      star(g,x,y,(i%3?8:14)*(1+.28*sin(t*3.2+i)),i%3===2?'#fff':'#ffcb15',i%3===2?'#4cadee':'#fff',3,i%3===0?5:4);
    }
  }
  if(cut || (e>=0&&e<1.6)){
    const progress=ease(e*1.46);
    const brightness=cut*(1-clamp((e-.65)*1.1));
    g.globalAlpha=brightness;
    glow(g,0,(-.38+.34*progress)*ph,ph*(.2+.71*cut),film?'#ffc04cdb':'#fff5a6ff');
    if(e>=0){
      g.save();
      g.translate(0,-ph*.24*(1-progress));
      rays(g,film?50:28,ph*.09,ph*(.44+progress),film?'#ffe2955e':'#ffcb208e',progress*.35,.022);
      rays(g,36,ph*.22,ph*1.33,film?'#ffe08452':'#fff',-progress*.23,.012);
      ring(g,ph*progress*.81,film?'#ffdf9d':'white',6*(1-progress)+1,film?.64:1);
      ring(g,ph*progress*.74,'#fff5cef2',2,film?.64:1);
      if(!film)star(g,0,0,ph*(.29+.35*progress),'#fffbe2','#ff9029',5,17);
      g.restore();
    }
    g.globalAlpha=1;
  }
  if(e<.85){
    g.globalAlpha=1-clamp(e*1.4);
    g.save();g.translate(0,ph*.516+bob*.28);g.scale(1,.1);
    glow(g,0,0,pw*.76,film?'#040409cd':'#2863b873');g.restore();
  }
  g.globalCompositeOperation='destination-in';
  g.fillStyle=mask;g.fillRect(-w/2,-h/2,w,h);
  if(w>h){
    const horizontal=g.createLinearGradient(-w/2,0,w/2,0);
    for(const at of [0,.28,.72,1])horizontal.addColorStop(at,at===0||at===1?'#0000':'#000');
    g.fillStyle=horizontal;g.fillRect(-w/2,-h/2,w,h);
  }
  g.restore();
}
function guide(g,{pw,t,film,cut,dir,e,ph}) {
  const left=-pw*.5,source=-dir*pw*.5;
  const step=cut?cut:(t*.61)%1;
  const head=source+dir*pw*step;
  if(e<0) {
    // Dashed line with two grab points, readable over both wrappers.
    g.save();
    g.lineWidth=13;g.strokeStyle=film?'#1c130c8c':'#0236827f';
    g.beginPath();g.moveTo(left,0);g.lineTo(-left,0);g.stroke();
    g.setLineDash([6,5]);g.lineWidth=2.2;g.strokeStyle='#fffcda';g.stroke();
    g.restore();
    for(const sign of [-1,1]) {
      const x=sign*(pw*.5+14);
      g.save();g.translate(x,0);g.scale(sign,1);
      g.fillStyle=film?'#1c2530':'#136dee';g.strokeStyle=film?'#ffdc95':'white';g.lineWidth=2;
      g.beginPath();g.arc(0,0,14,0,tau);g.fill();g.stroke();
      g.lineJoin='round';g.lineCap='round';g.lineWidth=2.4;
      g.beginPath();g.moveTo(2,-5);g.lineTo(-3,0);g.lineTo(2,5);g.stroke();g.restore();
    }
  }
  const shine=1-clamp(e*2.4);
  if(shine<=0)return;
  g.save();
  g.globalAlpha=shine;
  const tip=e<0?head:head+dir*ph*ease(e*3)*.85;
  const tail=cut?source:head-dir*pw*.26;
  const grad=g.createLinearGradient(tail,0,tip,0);
  grad.addColorStop(0,cut?'#ffe995cd':'#ffffff00');grad.addColorStop(1,'#fff');
  g.shadowBlur=14;g.shadowColor=film?'#ff9f2e':'#0fffff';
  g.fillStyle=grad;
  g.beginPath();g.moveTo(tail,0);g.lineTo(tip,cut?-3:-1.5);g.lineTo(tip,cut?4:1.5);g.fill();
  g.shadowBlur=0;
  glow(g,tip,0,cut?52:23,film?'#ffc460ee':'#65fcffee');
  star(g,tip,0,cut?20:10,'white',film?'#ffe1a6':'#6cefff',1.4);
  if(cut>0){
    for(let i=0;i<14;i++){
      const age=(i*.176+t*3.6)%1;
      const x=tip-dir*age*48*(1+sin(i)*.75);
      const y=age*44*cos(i*64);
      g.fillStyle=film?'#ffce70':'#e9ffff';g.fillRect(x,y,5-4*age,2);
    }
  }
  g.restore();
}
function comic(g,ph,e,dir){
  if(e<.02 ||e>.83)return;
  const size=clamp(e*6)*(1-clamp((e-.56)*4));
  g.save();
  g.translate(-dir*ph*.28,-ph*(.18+.08*ease(e*6)));
  g.scale(size,size);g.rotate(-.21);
  g.font=`900 ${Math.round(ph*.19)}px Hei,sans-serif`;
  g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';
  g.lineWidth=15;g.strokeStyle='white';g.strokeText('颯！',6,4);
  g.lineWidth=10;g.strokeStyle='#09285a';g.strokeText('颯！',6,4);g.strokeText('颯！',6,0);
  g.fillStyle='#ffdf12';g.fillText('颯！',6,0);g.restore();
}
export function foreground(g,s) {
  const {w,h,ph,pw,bob,film,e,t,dir}=s;
  g.clearRect(0,0,w,h);
  g.save();g.translate(w/2,h/2);
  g.save();g.translate(0,bob-.395*ph);
  guide(g,s);g.restore();
  if(e>=0){
    const a=clamp(e/.4);
    g.globalAlpha=sin(a*Math.PI);
    glow(g,0,-ph*(.39-.28*a),ph*.71,film?'#ffe7b9ed':'#fffdebfa');
    g.globalAlpha=1;
    for(let i=0;i<(film?88:51);i++) {
      const age=clamp((e-(i%9)*.04)/(.65+i%13*.091));
      if(age>=1||age<=0)continue;
      const dirA=i*2.399;
      const d=ph*(.14+(1-(1-age)**2)*(.34+i%8*.05));
      const x=cos(dirA)*d,y=sin(dirA)*d+ph*(age*age*.47-.22);
      const r=(1-age)*(film?2+i%7:5+i%10);
      if(film){
        g.save();g.translate(x,y);g.rotate(dirA+age*4);
        g.fillStyle=i%3?'#ffda88':'#fff5af';
        g.fillRect(-r,0,2*r,Math.max(1,r*sin(i+e*8)*.72));g.restore();
        if(i%4===0)glow(g,x,y,r*3.3,'#ffa22494');
      }else{
        if(i%3===0)star(g,x,y,r,'#ffdd14','#07337b',2,5);
        else {
          g.save();g.translate(x,y);g.rotate(i+t*5);
          g.fillStyle=['#ff4745','#28c5fc','#ffd820','#7247f1'][i%4];g.fillRect(0,0,r,r*.56);g.restore();
        }
      }
    }
    if(!film)comic(g,ph,e,dir);
    if(e>.89) {
      g.globalAlpha=clamp((e-.89)*3)*clamp((2-e)*3);
      for(let i=0;i<7;i++){
        const x=(i%2?-1:1)*pw*(.28+.46*cos(i*13.08));
        const y=ph*.28*sin(i*44.25+1.6);
        star(g,x,y,(1+sin(t*8+i))*5.9,'#fff',film?'#efc364':'#efb324');
      }
    }
  }
  g.restore();
}
