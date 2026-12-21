// The printed wrapper is a single texture. Lighting, edge folds and the two
// independent pieces on either side of the torn seam are rendered at run time.
export async function printWrapper(film) {
  const canvas=document.createElement('canvas');
  canvas.width=640;
  canvas.height=1000;
  const g=canvas.getContext('2d');
  async function picture(src) {
    const i=new Image();
    i.src=src;
    try { await i.decode(); return i; } catch { return null; }
  }
  if(!film) {
    const pack=await picture('art/pack.webp');
    if(pack) {
      g.translate(320,500);
      g.scale(1.69,1.62);
      g.rotate(-.141);
      g.drawImage(pack,-247,-329);
      return canvas;
    }
  }
  const [portrait,mountains,seal]=await Promise.all([
    picture('stills/actor0.webp'),picture('stills/hero2.webp'),picture('stills/seal.svg'),
    document.fonts.load('500 128px Song','國民派').catch(()=>{})
  ]);
  function gradient(x0,y0,x1,y1,colors) {
    const l=g.createLinearGradient(x0,y0,x1,y1);
    colors.forEach((c,i)=>l.addColorStop(i/(colors.length-1),c));
    return l;
  }
  const gold=gradient(0,0,640,55,['#9e652c','#ffedab','#f8bb56','#ffe8aa','#b47c35','#fff7ca','#a66d2f']);
  g.fillStyle='#0d2133';
  g.fillRect(0,0,640,1000);
  if(portrait)g.drawImage(portrait,12,82,616,616);
  g.fillStyle=gradient(0,441,0,692,['#0a1b2a00','#0a1b2a44','#0a1b2a']);
  g.fillRect(0,441,640,252);
  if(mountains) {
    const layer=document.createElement('canvas');
    layer.width=640;layer.height=1000;
    const wash=layer.getContext('2d');
    wash.drawImage(mountains,-120,432,880,495);
    wash.globalCompositeOperation='destination-in';
    wash.fillStyle=gradient(0,454,0,616,['#0000','#0002','#0009','#000']);
    wash.fillRect(0,0,640,1000);
    g.save();
    g.globalCompositeOperation='screen';
    g.globalAlpha=.72;
    g.drawImage(layer,0,0);
    g.restore();
  }
  g.fillStyle=gradient(0,460,0,906,['#132c4100','#08203844','#09192dd9','#061526']);
  g.fillRect(0,460,640,460);
  g.fillStyle=gradient(0,375,640,375,['#020919ee','#121c2999','#0000','#0000','#0000','#121c2988','#010b1de6']);
  g.fillRect(0,0,640,1000);
  // Fluted foil end seals, rolled side edges and paired ornamental frames.
  for(const i of [0,1]) {
    g.save();
    if(i){g.translate(640,1000);g.rotate(Math.PI)}
    g.fillStyle=gradient(0,0,33,0,['#875221','#ffea9c','#79532e','#242732','#ceb379','#152334','#13212b00']);
    g.fillRect(0,0,34,1000);
    g.fillStyle=gold;
    g.fillRect(0,0,640,13);
    g.fillRect(0,70,640,6);
    for(let x=0;x<640;x+=11){
      g.fillStyle=gradient(x,0,x+11,0,['#070a17bb','#f4f0db88','#0001','#030509aa']);
      g.fillRect(x,0,11,69);
    }
    g.fillStyle=gradient(0,0,0,77,['#0002','#c0c9db2b','#101d2b16','#0007']);
    g.fillRect(0,0,640,74);
    g.restore();
  }
  g.strokeStyle=gold;
  g.lineWidth=3;
  g.strokeRect(33,124,574,769);
  g.lineWidth=1.5;
  g.strokeRect(42,133,556,751);
  for(const a of [-1,1]) for(const b of [-1,1]){
    g.save();
    g.translate(a<0?607:33,b<0?893:124);
    g.scale(a,b);
    g.fillStyle=gold;
    g.fill(new Path2D('M0 0 H90 L44 7 L31 22 H21 V33 L7 45 L0 90 Z'));
    g.lineWidth=3;
    g.stroke(new Path2D('M0 56 H19 V36 H36 V19 H56 V0'));
    g.restore();
  }
  g.textAlign='center';
  g.font='500 143px Song,serif';
  g.shadowColor='#02020c';g.shadowBlur=16;g.shadowOffsetY=9;
  g.lineWidth=5;g.strokeStyle='#70431a';
  g.strokeText('國民派',320,748);
  g.shadowBlur=0;g.shadowOffsetY=0;
  g.fillStyle=gradient(0,620,0,768,['#ffe2a0','#fff4ce','#ffc369','#ffdfa1']);
  g.fillText('國民派',320,748);
  g.lineWidth=2;g.strokeStyle=g.fillStyle;g.strokeText('國民派',320,748);
  if(seal)g.drawImage(seal,499,748,54,54);
  g.font='500 44px Song,serif';
  g.fillText('群 俠 錄',320,834);
  g.fillStyle=gold;g.fillRect(116,811,99,2);g.fillRect(425,811,99,2);
  for(const x of [221,419]){
    g.save();g.translate(x,812);g.rotate(Math.PI/4);g.fillRect(-6,-6,12,12);g.restore();
  }
  return canvas;
}

const vertex=`
precision highp float;
attribute vec3 aGrid;
uniform vec2 uSize;
uniform vec4 uPose;   // yaw, pitch, vertical float, clock
uniform vec4 uAction; // cut length, direction, time after cut, pull
varying vec2 uv;
varying vec3 viewPos;
varying float rim;
mat2 spin(float a) { float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
void main() {
  float u=aGrid.x;
  float v=aGrid.y;
  bool lid=aGrid.z>0.5;
  float cut=uAction.x;
  float direction=uAction.y;
  float elapsed=max(0.,uAction.z);
  float fly=clamp(elapsed/.84,0.,1.);
  float drop=clamp((elapsed-.22)/.78,0.,1.);
  float seam=.105+.0048*sin(u*201.)+.0025*cos(u*62.)+.0023*sin(u*99.);
  float y=lid?v*seam:mix(seam,1.,v);
  uv=vec2(u,y);
  float side=min(u,1.-u);
  float press=smoothstep(.00,.073,side);
  float fill=smoothstep(.072,.20,y)*(1.-smoothstep(.79,.93,y));
  float d=.5+direction*(u-.5);
  float ripped=smoothstep(0.,.075,cut)*smoothstep(-.065,.075,cut-d);
  float loose=max(0.,cut-d);
  float edges=(1.-press*.995)*(sin(u*93.+y*3.1)+.72*sin(u*189.-y*12.));
  float folds=(1.-fill)*(sin(42.*u+3.*y)+.45*cos(83.*u-14.*y));
  float z=press*(.035+.035*sin(u*3.14159))*fill+.0035*edges+.0026*folds;
  vec3 p=vec3((u-.5)*(.64-.012*fill),y-.5,z);
  rim=0.;
  if(lid) {
    // The free corner bends off the top before the whole strip rolls away.
    float lift=(.066+.094*uAction.w)*pow(loose,1.27);
    p.y-=lift+.014*ripped;
    p.z+=ripped*(.016+.16*loose);
    p.y+=.45;
    p.yz=spin(-loose*1.1-fly*6.7)*p.yz;
    p.xy=spin(direction*fly*1.15)*p.xy;
    p.y-=.45+fly*.26-fly*fly*.21;
    p.x+=direction*fly*fly*.88;
    p.z+=fly*.34;
    rim=ripped*smoothstep(.88,1.,v);
  } else {
    float mouth=exp(-v*18.);
    p.y+=ripped*.012*mouth+drop*drop*.08;
    p.z+=ripped*mouth*(.028+.06*sin(u*3.14));
    p.x+=direction*mouth*.016*sin(cut*3.14);
    p.xy=spin(-direction*drop*.44)*p.xy;
    p.yz=spin(-drop*.72)*p.yz;
    p.y+=drop*drop*1.37;
    p.z+=.2*drop;
    rim=ripped*(1.-smoothstep(0.,.009,v));
  }
  p.xz=spin(uPose.x)*p.xz;
  p.yz=spin(uPose.y)*p.yz;
  p.y+=uPose.z;
  viewPos=p;
  gl_Position=vec4(p.x*uSize.x,-p.y*uSize.y,-p.z*.68,1.-p.z*.66);
}`;
const fragment=`
#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform sampler2D uPrint;
uniform vec4 uPose;
varying vec2 uv;
varying vec3 viewPos;
varying float rim;
void main() {
  vec3 n=normalize(cross(dFdx(viewPos),dFdy(viewPos)));
  n*=sign(n.z);
  vec3 base=texture2D(uPrint,uv).rgb;
  if(!gl_FrontFacing)base=vec3(.54,.48,.4);
  float clock=uPose.w;
  float edge=1.-smoothstep(.011,.085,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
  float metallic=clamp(edge+smoothstep(.55,.93,base.r)*.55,.1,1.);
  vec3 eye=normalize(vec3(0.,0.,1.5)-viewPos);
  vec3 light=normalize(vec3(-.46+.55*sin(.93*clock),-.49,1.));
  vec3 bounce=normalize(vec3(.8,.1,1.));
  float a=pow(max(0.,dot(n,normalize(eye+light))),36.);
  float b=pow(max(0.,dot(n,normalize(eye+bounce))),56.);
  float sweep=fract(clock*.24)*2.8-.65;
  float wave=uv.x*.84+uv.y*.49+n.x*.19-sweep;
  float sheen=exp(-wave*wave*86.)+.5*exp(-pow(abs(wave+.14),2.)*1400.);
  vec3 col=base*(.85+.24*max(0.,dot(n,light)));
  col+=(a*vec3(1.,.86,.62)+b*vec3(.57,.79,1.))*(.065+metallic*.46);
  col+=sheen*(.105+.185*metallic)*vec3(1.,.94,.76);
  col+=rim*rim*vec3(.98,.71,.28);
  gl_FragColor=vec4(col,1.);
}`;

function surface(canvas,print) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl || !gl.getExtension('OES_standard_derivatives'))return null;
  function compile(type,text){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,text);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const program=gl.createProgram();
  for(const shader of [compile(gl.VERTEX_SHADER,vertex),compile(gl.FRAGMENT_SHADER,fragment)]){
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const mesh=[],indices=[];
  const columns=100;
  for (let lid=0;lid<2;lid++){
    const rows=lid?9:48;
    for(let y=0;y<=rows;y++)for(let x=0;x<=columns;x++) {
      const i=mesh.length/3,j=i+columns+1;
      mesh.push(x/columns,y/rows,lid);
      if(x<columns && y<rows)indices.push(i,j,i+1,i+1,j,j+1);
    }
  }
  const vertices=gl.createBuffer(),index=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  const pos=gl.getAttribLocation(program,'aGrid');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,print);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.enable(gl.DEPTH_TEST);
  const uniform=name=>gl.getUniformLocation(program,name);
  const pose=uniform('uPose'),action=uniform('uAction'),size=uniform('uSize');
  return {
    draw({w,h,ph,bob,t,yaw,pitch,cut,dir,e,pull}){
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(size,ph*2/w,ph*2/h);
      gl.uniform4f(pose,yaw,pitch,bob/ph,t);
      gl.uniform4f(action,cut,dir,e,pull);
      if(e<1.04)gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    },
    destroy(){
      gl.deleteTexture(texture);gl.deleteProgram(program);
      gl.deleteBuffer(index);gl.deleteBuffer(vertices);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}

// A hand-drawn rip for the 2D edition. The same two pieces also act as a
// lightweight fallback if an embedded browser has disabled WebGL.
function flat(canvas,print,film) {
  const g=canvas.getContext('2d');
  const piece=document.createElement('canvas');
  piece.width=print.width; piece.height=print.height;
  const ink=piece.getContext('2d');
  const seam=new Path2D();
  seam.moveTo(0,105);
  for(let x=0;x<=640;x+=8)seam.lineTo(x,105+8*Math.sin(x*.33)+4*Math.cos(x*.14));
  function part(top) {
    const path=new Path2D(seam);
    path.lineTo(640,top?0:1000);path.lineTo(0,top?0:1000);path.closePath();
    return path;
  }
  const bottom=part(false),top=part(true);
  return {
    draw({ratio,w,h,ph,pw,t,cut,dir,e,pull,bob,yaw,pitch}){
      g.setTransform(ratio,0,0,ratio,0,0);
      g.clearRect(0,0,w,h);
      if(e>1.03)return;
      if(film)canvas.style.transform=`perspective(750px) rotateY(${-yaw}rad) rotateX(${pitch}rad)`;
      ink.clearRect(0,0,640,1000);ink.drawImage(print,0,0);
      const sweep=(t*.34%1)*1660-910;
      const shine=ink.createLinearGradient(sweep,0,sweep+150,61);
      shine.addColorStop(0,'#ffffff00');shine.addColorStop(.5,'#fcffd078');shine.addColorStop(.74,'#ffffff22');shine.addColorStop(1,'#ffffff00');
      ink.globalCompositeOperation='source-atop';ink.fillStyle=shine;ink.fillRect(0,0,640,1000);ink.globalCompositeOperation='source-over';
      g.translate(w/2,h/2+bob);
      g.scale(pw/640,ph/1000);
      g.translate(-320,-500);
      if(cut<=0){g.drawImage(piece,0,0);return}
      const fly=Math.min(1,Math.max(0,e)/.65),drop=Math.min(1,Math.max(0,e-.18)/.66);
      g.save();
      g.translate(-dir*drop*88,drop*drop*1480);
      g.rotate(-dir*drop*.21);
      g.clip(bottom);g.drawImage(piece,0,0);g.restore();
      g.save();
      const anchor=dir>0?640:0;
      g.translate(anchor+dir*fly*760,105-fly*390);
      g.rotate(dir*(cut*cut*(.19+pull*.15)+fly*2.48));
      g.translate(-anchor,-105);
      g.clip(top);g.drawImage(piece,0,0);g.restore();
    },
    destroy(){}
  };
}
export function renderer(canvas,texture,film) {
  if(film) {
    try {
      const model=surface(canvas,texture);
      if(model) {
        canvas.dataset.renderer='webgl';
        return model;
      }
    } catch(error){console.warn('3D foil unavailable',error)}
    // A canvas bound to WebGL cannot be reused with a 2D context.
    const replacement=canvas.cloneNode();
    canvas.replaceWith(replacement);
    canvas=replacement;
  }
  canvas.dataset.renderer=film?'perspective':'2d';
  return flat(canvas,texture,film);
}
