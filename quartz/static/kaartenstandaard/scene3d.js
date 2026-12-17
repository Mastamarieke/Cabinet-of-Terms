/* The 3D card stand: a WebGL scene, with a software renderer for browsers without WebGL.
   Taken over from the Kaartencarrousel prototype; geometry and picking unchanged. */
(function(){
'use strict';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1));
const rad=d=>d*Math.PI/180;
function multiply(a,b){let o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o}
function persp(fov,aspect,n,f){let s=1/Math.tan(fov/2);return new Float32Array([s/aspect,0,0,0,0,s,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])}
function look(eye,target){let z=unit(sub(eye,target)),x=unit(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
function project(m,p,w,h){let v=[...p,1],q=[0,0,0,0];for(let r=0;r<4;r++)for(let k=0;k<4;k++)q[r]+=m[k*4+r]*v[k];if(q[3]<=0)return null;return[(q[0]/q[3]+1)*w/2,(1-q[1]/q[3])*h/2,q[2]/q[3]]}
const vertex=(p,n,c,uv=[0,0])=>[...p,...n,...c,...uv];
function tri(mesh,a,b,c,n,col){mesh.push(...vertex(a,n,col),...vertex(b,n,col),...vertex(c,n,col))}
function quad(mesh,a,b,c,d,n,col){tri(mesh,a,b,c,n,col);tri(mesh,a,c,d,n,col)}
function box(mesh,center,extent,color,angle=0){let s=Math.sin(angle),c=Math.cos(angle);let tr=p=>add(center,[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c]);let a=extent.map(v=>v/2);let p=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(p=>tr(p.map((v,i)=>v*a[i])));for(let f of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]]){let [a,b,c,d]=f.map(i=>p[i]);quad(mesh,a,b,c,d,unit(cross(sub(b,a),sub(c,a))),color)}}
function cylinder(mesh,a,b,r,color,sides=10){let axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);for(let i=0;i<sides;i++){let t=i*2*Math.PI/sides,s=(i+1)*2*Math.PI/sides;let n=add(mul(u,Math.cos(t)),mul(v,Math.sin(t))),m=add(mul(u,Math.cos(s)),mul(v,Math.sin(s)));let p=add(a,mul(n,r)),q=add(a,mul(m,r)),P=add(b,mul(n,r)),Q=add(b,mul(m,r));mesh.push(...vertex(p,n,color),...vertex(q,m,color),...vertex(Q,m,color),...vertex(p,n,color),...vertex(Q,m,color),...vertex(P,n,color));tri(mesh,a,q,p,mul(axis,-1),color);tri(mesh,b,P,Q,axis,color)}}
const wireColor=[.90,.90,.90],dark=[.10,.10,.10],metal=[.66,.66,.66],paper=[1,1,1];
const FACES=5, ROWS=10, WIDTH=1.42, APOTHEM=WIDTH/(2*Math.tan(Math.PI/FACES)), TOP=8.63, STEP=.66;
function local(face,x,y,z){let a=face*2*Math.PI/FACES,c=Math.cos(a),s=Math.sin(a);return [x*c+z*s,y,-x*s+z*c]}
function outward(face){return local(face,0,0,1)}
function generateRack(){let m=[];const rod=(face,a,b,r=.016,c=wireColor)=>cylinder(m,local(face,...a),local(face,...b),r,c,8);
 cylinder(m,[0,.36,0],[0,8.73,0],.083,wireColor,18);
 cylinder(m,[0,.31,0],[0,.49,0],.18,metal,18);
 cylinder(m,[0,1.96,0],[0,2.13,0],.16,metal,18);
 for(let f=0;f<FACES;f++){
  let a=f*2*Math.PI/FACES;let direction=[Math.sin(a),0,Math.cos(a)];
  let center=mul(direction,.70);center[1]=.41;box(m,center,[.14,.11,1.39],wireColor,a);
  let wheel=mul(direction,1.38);wheel[1]=.15;let axle=[Math.cos(a),0,-Math.sin(a)];cylinder(m,add(wheel,mul(axle,-.064)),add(wheel,mul(axle,.064)),.148,dark,18);cylinder(m,add(wheel,mul(axle,-.072)),add(wheel,mul(axle,.072)),.057,metal,12);box(m,[wheel[0],.31,wheel[2]],[.17,.15,.13],metal,a);
  for(let x of [-WIDTH/2,WIDTH/2])rod(f,[x,1.96,APOTHEM],[x,8.86,APOTHEM],.023);
  for(let y of [2.01,8.81]){rod(f,[-WIDTH/2,y,APOTHEM],[WIDTH/2,y,APOTHEM],.026);rod(f,[0,y,0],[0,y,APOTHEM],.022)}
  for(let x of [-.51,.51])rod(f,[x,2.01,APOTHEM-.035],[x,8.78,APOTHEM-.035],.016);
  for(let row=0;row<ROWS;row++){
   let y=TOP-row*STEP,bottom=y-.57,z=APOTHEM;
   rod(f,[-.65,bottom,z],[.65,bottom,z],.017);
   for(let x of [-.62,.62]){rod(f,[x,bottom+.40,z],[x,bottom+.04,z+.24]);rod(f,[x,bottom+.04,z+.24],[x,bottom-.015,z+.24]);rod(f,[x,bottom-.015,z+.24],[x,bottom-.015,z+.05]);}
   rod(f,[-.62,bottom+.11,z+.245],[.62,bottom+.11,z+.245],.015);
   rod(f,[-.62,bottom-.01,z+.245],[.62,bottom-.01,z+.245],.017);
   for(let x of [-.48,.48])rod(f,[x,bottom-.01,z+.245],[x,bottom+.31,z+.245],.014);
  }
 }
 return m
}
function cardCorners(face,row){let top=TOP-row*STEP+.025,bt=top-.60;return[local(face,-.57,bt,APOTHEM+.12),local(face,.57,bt,APOTHEM+.12),local(face,.57,top,APOTHEM+.025),local(face,-.57,top,APOTHEM+.025)]}
function cardMesh(corners,color){let [a,b,c,d]=corners,n=unit(cross(sub(b,a),sub(d,a)));return [...vertex(a,n,color,[0,1]),...vertex(b,n,color,[1,1]),...vertex(c,n,color,[1,0]),...vertex(a,n,color,[0,1]),...vertex(c,n,color,[1,0]),...vertex(d,n,color,[0,0])]}
function pointIn(poly,x,y){let s=0;for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],k=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(k)<1e-6)continue;if(!s)s=Math.sign(k);else if(s!==Math.sign(k))return false}return true}
// The drawing sits on a white card with a margin, like the printed card.
function paintCard(ctx,img,w,h){ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);let pad=.1,k=Math.min(w*(1-2*pad)/img.width,h*(1-2*pad)/img.height),iw=img.width*k,ih=img.height*k;ctx.drawImage(img,(w-iw)/2,(h-ih)/2,iw,ih);if((window.CARD_NEW_FRONTS||[]).some(f=>img.src.endsWith(f)))newSticker(ctx,w,h)}
// A round red NEW! sticker, slightly tilted, on the top right corner.
function newSticker(ctx,w,h){let r=h*.17,x=w-r*1.2,y=r*1.2;ctx.save();ctx.translate(x,y);ctx.rotate(-.21);ctx.fillStyle='#E50056';ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffffff';ctx.font='700 '+Math.round(r*.78)+'px "Barlow Condensed","Arial Narrow",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('NEW!',0,r*.05);ctx.restore()}

window.createCarousel3D=function(canvas,onPick,onReady=()=>{},onError=()=>{}){
 let gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false});if(!gl)return null;
 const vs='attribute vec3 aPos;attribute vec3 aNormal;attribute vec3 aColor;attribute vec2 aUV;uniform mat4 uMatrix;uniform vec3 uOffset;varying vec3 vNormal;varying vec3 vColor;varying vec2 vUV;void main(){gl_Position=uMatrix*vec4(aPos+uOffset,1.0);vNormal=aNormal;vColor=aColor;vUV=aUV;}';
 const fs='precision mediump float;varying vec3 vNormal;varying vec3 vColor;varying vec2 vUV;uniform sampler2D uTexture;uniform float uTextured;void main(){vec3 normal=normalize(vNormal);if(!gl_FrontFacing)normal=-normal;float light=.68+.32*max(0.0,dot(normal,normalize(vec3(-.6,.9,.7))));vec4 t=texture2D(uTexture,vUV);vec3 color=mix(vColor,t.rgb,uTextured*(gl_FrontFacing?1.0:0.0));gl_FragColor=vec4(color*light,1.0);}';
 function shader(kind,src){let s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 let program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 let attrs=['aPos','aNormal','aColor','aUV'].map(n=>gl.getAttribLocation(program,n));let U={};for(let n of ['uMatrix','uOffset','uTexture','uTextured'])U[n]=gl.getUniformLocation(program,n);
 function makeBuffer(data){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return{b,count:data.length/11}}
 function draw(buf,texture=null,offset=[0,0,0]){gl.bindBuffer(gl.ARRAY_BUFFER,buf.b);let i=0;for(let j of [3,3,3,2]){let attr=attrs[i===0?0:i===3?1:i===6?2:3];gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,j,gl.FLOAT,false,44,i*4);i+=j}gl.uniform3fv(U.uOffset,offset);gl.uniform1f(U.uTextured,texture?1:0);gl.bindTexture(gl.TEXTURE_2D,texture||white);gl.drawArrays(gl.TRIANGLES,0,buf.count)}
 function texPixel(){let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
 const white=texPixel(),rack=makeBuffer(generateRack());let detail=1,slots=[],cache=new Map(),angle=-12,tilt=-7,zoom=1,pan=0,eye=[0,0,0],matrix=null,anim=null,hoverId=null,request=0,ready=false,failed=false;
 function texture(src){if(!src)return null;if(cache.has(src))return cache.get(src);let t=texPixel();cache.set(src,t);let img=new Image();img.onload=()=>{if(!cache.has(src))return;let c=document.createElement('canvas');c.width=512;c.height=272;paintCard(c.getContext('2d'),img,c.width,c.height);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);schedule()};img.src=src;return t}
 function setCards(cards,page){for(let s of slots)if(s.buf)gl.deleteBuffer(s.buf.b);slots=[];let used=new Set();for(let f=0;f<FACES;f++)for(let row=0;row<ROWS;row++){let card=cards[page*FACES*ROWS+row*FACES+f],corners=cardCorners(f,row);if(card)used.add(card.front);slots.push({card,face:f,corners,buf:card?makeBuffer(cardMesh(corners,paper)):null,tex:card?texture(card.front):null})}for(let [src,t] of cache)if(!used.has(src)){gl.deleteTexture(t);cache.delete(src)}schedule()}
 function setView(a,t,z,p=0){angle=a;tilt=t;zoom=z;pan=p;schedule()}
 function schedule(){if(!request&&!failed)request=requestAnimationFrame(now=>{try{render(now)}catch(e){failed=true;request=0;onError(e)}})}
 function render(now){request=0;let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;let dpr=Math.min((devicePixelRatio||1)*detail,4,4096/Math.max(w,h));if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.useProgram(program);
  let yaw=rad(-angle),pitch=rad(-tilt),target=[0,4.4+pan,0],distance=16.7/zoom*Math.max(1,.48/(w/h));eye=add(target,[distance*Math.cos(pitch)*Math.sin(yaw),distance*Math.sin(pitch),distance*Math.cos(pitch)*Math.cos(yaw)]);matrix=multiply(persp(rad(37),w/h,.1,100),look(eye,target));gl.uniformMatrix4fv(U.uMatrix,false,matrix);
  draw(rack);
  let progress=anim?Math.min(1,(now-anim.start)/380):0;
  for(let s of slots){if(!s.card)continue;let off=s.card.id===hoverId&&!anim?add(mul(outward(s.face),.07),[0,.09,0]):[0,0,0];if(anim?.slot===s){let q=1-Math.pow(1-progress,3);off=add(mul(outward(s.face),.72*q),[0,.62*q,0])}draw(s.buf,s.tex,off)}
  if(!ready){if(gl.getError()!==gl.NO_ERROR)throw new Error('WebGL render error');let pixel=new Uint8Array(4),visible=false;
   for(let p of [[0,1.1,0],[0,4.0,0],[0,7.0,0],[0,9.0,0]]){let q=project(matrix,p,canvas.width,canvas.height);if(!q)continue;let x=Math.round(q[0]),y=canvas.height-1-Math.round(q[1]);if(x<0||y<0||x>=canvas.width||y>=canvas.height)continue;gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);if(pixel[3]>0){visible=true;break}}
   if(!visible)throw new Error('Empty WebGL frame');ready=true;onReady();}
  canvas.dispatchEvent(new Event('frame'));
 if(anim){if(progress>=1){let id=anim.slot.card.id;anim=null;onPick(id);schedule()}else schedule()}
 }
 function pick(x,y,activate=false){if(!matrix||anim)return null;let hits=[];for(let slot of slots){let n=outward(slot.face),center=slot.corners.reduce((a,b)=>add(a,mul(b,.25)),[0,0,0]);if(dot(n,sub(eye,center))<=0)continue;let poly=slot.corners.map(p=>project(matrix,p,canvas.clientWidth,canvas.clientHeight));if(poly.some(p=>!p)||!pointIn(poly,x,y))continue;hits.push({slot,z:poly.reduce((s,p)=>s+p[2],0)/4})}hits.sort((a,b)=>a.z-b.z);let hit=hits[0]?.slot;if(activate&&hit?.card){anim={slot:hit,start:performance.now()};schedule()}return hit}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;onError(new Error('WebGL context lost'))});
 function hover(id){if(id===hoverId)return;hoverId=id;schedule()}
 function takeCard(id){let slot=slots.find(s=>s.card?.id===id);if(!slot||anim)return;hoverId=null;anim={slot,start:performance.now()};schedule()}
 return{setCards,setView,pick,schedule,hover,takeCard,setDetail(d){detail=d;schedule()}};
};

window.createSoftwareCarousel=function(canvas,onPick){
 const ctx=canvas.getContext('2d');if(!ctx)return null;
 let detail=1,rods=[],slots=[],cache=new Map(),angle=-12,tilt=-7,zoom=1,pan=0,matrix,eye,req=0,anim=null,hoverId=null;
 const rod=(a,b,r=.016,c='#eeeeee')=>rods.push({a,b,r,c});
 rod([0,.36,0],[0,8.73,0],.083,'#e2e2e2');
 for(let f=0;f<FACES;f++){
  let a=f*2*Math.PI/FACES,d=[Math.sin(a),0,Math.cos(a)],end=mul(d,1.4);end[1]=.42;
  rod([0,.42,0],end,.07,'#e2e2e2');rod([end[0],.30,end[2]],[end[0],.10,end[2]],.115,'#333333');
  const r=(a,b,w=.016,c)=>rod(local(f,...a),local(f,...b),w,c);
  for(let x of [-WIDTH/2,WIDTH/2,-.51,.51])r([x,1.96,APOTHEM],[x,8.86,APOTHEM],.021);
  for(let y of [2.01,8.81]){r([-WIDTH/2,y,APOTHEM],[WIDTH/2,y,APOTHEM],.026);r([0,y,0],[0,y,APOTHEM],.022)}
  for(let row=0;row<ROWS;row++){let b=TOP-row*STEP-.57,z=APOTHEM;r([-.65,b,z],[.65,b,z]);for(let x of [-.62,.62]){r([x,b+.40,z],[x,b+.04,z+.24]);r([x,b+.04,z+.24],[x,b-.015,z+.24]);r([x,b-.015,z+.24],[x,b-.015,z+.05])}r([-.62,b+.11,z+.245],[.62,b+.11,z+.245]);r([-.62,b-.01,z+.245],[.62,b-.01,z+.245]);for(let x of [-.48,.48])r([x,b-.01,z+.245],[x,b+.31,z+.245],.014)}
 }
 rods=rods.flatMap(r=>{let count=Math.max(1,Math.ceil(Math.hypot(...sub(r.b,r.a))/.35));return Array.from({length:count},(_,i)=>({...r,a:add(r.a,mul(sub(r.b,r.a),i/count)),b:add(r.a,mul(sub(r.b,r.a),(i+1)/count))}))});
 function schedule(){if(!req)req=requestAnimationFrame(render)}
 function setView(a,t,z,p=0){angle=a;tilt=t;zoom=z;pan=p;schedule()}
 function setCards(cards,page){slots=[];for(let f=0;f<FACES;f++)for(let row=0;row<ROWS;row++){let card=cards[page*FACES*ROWS+row*FACES+f],corners=cardCorners(f,row),img;if(card){if(!cache.has(card.front)){img=new Image();img.onload=()=>{let c=document.createElement('canvas');c.width=512;c.height=272;paintCard(c.getContext('2d'),img,512,272);img.card=c;schedule()};img.src=card.front;cache.set(card.front,img)}else img=cache.get(card.front)}slots.push({card,face:f,corners,img})}schedule()}
 function polygon(p){ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);ctx.closePath()}
 function render(now){req=0;let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;let dpr=Math.min((devicePixelRatio||1)*detail,4,4096/Math.max(w,h));if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 let yaw=rad(-angle),pitch=rad(-tilt),target=[0,4.4+pan,0],dist=16.7/zoom*Math.max(1,.48/(w/h));eye=add(target,[dist*Math.cos(pitch)*Math.sin(yaw),dist*Math.sin(pitch),dist*Math.cos(pitch)*Math.cos(yaw)]);matrix=multiply(persp(rad(37),w/h,.1,100),look(eye,target));
 let objects=[];for(let r of rods){let a=project(matrix,r.a,w,h),b=project(matrix,r.b,w,h);if(!a||!b)continue;let mid=mul(add(r.a,r.b),.5);let distance=Math.hypot(...sub(eye,mid));let width=Math.max(1,r.r*h/(Math.tan(rad(37)/2)*distance));objects.push({z:(a[2]+b[2])/2,kind:'rod',a,b,width,c:r.c})}
 let progress=anim?Math.min(1,(now-anim.start)/380):0;for(let slot of slots){if(!slot.card)continue;let off=slot.card.id===hoverId&&!anim?add(mul(outward(slot.face),.07),[0,.09,0]):[0,0,0];if(anim?.slot===slot){let q=1-Math.pow(1-progress,3);off=add(mul(outward(slot.face),.72*q),[0,.62*q,0])}let corners=slot.corners.map(p=>add(p,off)),p=corners.map(v=>project(matrix,v,w,h));if(p.some(v=>!v))continue;let center=corners.reduce((a,b)=>add(a,mul(b,.25)),[0,0,0]);objects.push({z:p.reduce((s,v)=>s+v[2],0)/4,kind:'card',p,img:slot.img,front:dot(outward(slot.face),sub(eye,center))>0})}
 objects.sort((a,b)=>b.z-a.z);for(let o of objects){if(o.kind==='rod'){ctx.lineCap='round';ctx.beginPath();ctx.moveTo(o.a[0],o.a[1]);ctx.lineTo(o.b[0],o.b[1]);ctx.strokeStyle='#88888866';ctx.lineWidth=o.width+1;ctx.stroke();ctx.strokeStyle=o.c;ctx.lineWidth=o.width;ctx.stroke()}else{polygon(o.p);ctx.fillStyle='#ffffff';ctx.fill();ctx.strokeStyle='#c8c8c8';ctx.lineWidth=.6;ctx.stroke();let src=o.img?.card;if(o.front&&src){let [bl,br,tr,tl]=o.p;let wi=Math.hypot(br[0]-bl[0],br[1]-bl[1]),hi=Math.hypot(tl[0]-bl[0],tl[1]-bl[1]);if(wi>1&&hi>1){ctx.save();polygon(o.p);ctx.clip();ctx.transform((tr[0]-tl[0])/wi,(tr[1]-tl[1])/wi,(bl[0]-tl[0])/hi,(bl[1]-tl[1])/hi,tl[0],tl[1]);ctx.drawImage(src,0,0,wi,hi);ctx.restore()}}}}
 canvas.dispatchEvent(new Event('frame'));
 if(anim){if(progress>=1){let id=anim.slot.card.id;anim=null;onPick(id);schedule()}else schedule()}
 }
 function pick(x,y,activate=false){if(!matrix||anim)return null;let hits=[];for(let slot of slots){let center=slot.corners.reduce((a,b)=>add(a,mul(b,.25)),[0,0,0]);if(dot(outward(slot.face),sub(eye,center))<=0)continue;let p=slot.corners.map(v=>project(matrix,v,canvas.clientWidth,canvas.clientHeight));if(p.some(v=>!v)||!pointIn(p,x,y))continue;hits.push({slot,z:p.reduce((s,v)=>s+v[2],0)/4})}hits.sort((a,b)=>a.z-b.z);let hit=hits[0]?.slot;if(activate&&hit?.card){anim={slot:hit,start:performance.now()};schedule()}return hit}
 function hover(id){if(id===hoverId)return;hoverId=id;schedule()}
 function takeCard(id){let slot=slots.find(s=>s.card?.id===id);if(!slot||anim)return;hoverId=null;anim={slot,start:performance.now()};schedule()}
 return{setView,setCards,pick,schedule,hover,takeCard,setDetail(d){detail=d;schedule()}};
};
})();
