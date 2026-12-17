'use strict';
/* Card stand: the fixed set comes from cards.js (built from the Cabinet entries).
   Curator mode (?curator in the address) adds cards in this browser only, to export and add to the set. */
const $=id=>document.getElementById(id);
/* On a touch screen an up-and-down swipe scrolls the page (touch-action: pan-y in the css); sideways turns the stand. */
const touch=matchMedia('(pointer: coarse)').matches;
const curator=new URLSearchParams(location.search).has('curator');
const faces=5, rows=10, faceAngle=360/faces, perPage=faces*rows;
const base=(window.CABINET_CARDS||[]).map(c=>({...c,fixed:true}));
window.CARD_NEW_FRONTS=base.filter(c=>c.new).map(c=>c.front.replace(/^\.\.\//,''));
let extra=[],cards=base.slice(),page=0,activeId=null,editId=null,upload='',angle=-12,zoom=1.06,tilt=-7,pan=0,timer,lastDraw=null,drawing=false;
const reduceMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
let loupeOn=false,lx=null,ly=null;
/* At the start the stand is a little closer, on the upper rows, so the drawings can be recognised (feedback 16-12-2026). */
const START={zoom:1.06,pan:0};
/* The empty pockets under the cards hold blank cards: the terms that are not drawn yet. Picking one gives the invitation. */
let blankImg='',standCache=null;
function blankFront(){if(blankImg)return blankImg;const c=document.createElement('canvas');c.width=600;c.height=320;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,600,320);g.setLineDash([14,10]);g.lineWidth=5;g.strokeStyle='#E50056';g.strokeRect(30,30,540,260);g.fillStyle='#E50056';g.textAlign='center';const F='"Barlow Condensed","Arial Narrow",sans-serif';g.font='700 104px '+F;g.fillText('?',300,140);g.font='700 60px '+F;g.fillStyle='#1A1A1A';g.fillText('DRAW A CARD',300,207);g.fillText('FOR THE CABINET',300,264);blankImg=c.toDataURL('image/png');return blankImg}
/* The blank card is drawn on a canvas; once Barlow Condensed has loaded, draw it again and refresh the stand. */
document.fonts?.load('700 60px "Barlow Condensed"').then(()=>{blankImg='';standCache=null;if(gl3?.setCards)gl3.setCards(standCards(),page);else renderRack()}).catch(()=>{});
/* The blank cards are spread over the stand between the drawn ones, always in the same places (a fixed seed),
   so a card does not move when the page is opened again. */
function standCards(){const key=cards.map(c=>c.id).join('|');if(standCache&&standCache.key===key)return standCache.list;
 const n=Math.max(1,Math.ceil(cards.length/perPage))*perPage;let seed=20261217;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648;
 const slots=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]]}
 const blankAt=new Set(slots.slice(0,n-cards.length)),out=[];let k=0;
 for(let i=0;i<n;i++)out.push(blankAt.has(i)?{id:'blank-'+i,title:'Draw a card for the Cabinet',front:blankFront(),blank:true}:cards[k++]);
 standCache={key,list:out};return out}
function openBlank(){activeId=null;feedback('pick');$('viewTitle').textContent='Draw a card for the Cabinet';
 $('viewFront').replaceChildren(image(blankFront(),'An empty card: draw a card for the Cabinet'));
 const paper=el('div','back-paper'),a=el('a','back-link back-mail','info@digitale-alertheid.nl');a.href='mailto:info@digitale-alertheid.nl';a.addEventListener('click',e=>e.stopPropagation());paper.append(el('div','back-term','Join the Narrative Typographers'),a);
 $('viewBack').replaceChildren(paper);$('editBtn').hidden=$('deleteBtn').hidden=true;setFlip(false);$('returnBtn').textContent=$('allDialog').open?'Back to all cards':'Back on the stand';$('viewDialog').showModal()}
const KEY='cabinet-cardstand-curator-v1',SOUND='cabinet-cardstand-sound';
/* Sound of paper and metal (from the first prototype): turning the stand, picking a card, flipping it. On unless the viewer turns it off. */
let sound=true,audio=null;try{sound=localStorage.getItem(SOUND)!=='off'}catch{}
function feedback(type){if(!sound)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio||=new AC();if(audio.state==='suspended')audio.resume().catch(()=>{});const c=audio,dur=type==='rotate'?.075:type==='flip'?.14:.18,n=Math.floor(c.sampleRate*dur),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++){const t=i/n;d[i]=(Math.random()*2-1)*Math.pow(1-t,2)*Math.sin(Math.PI*Math.min(1,t*7))}const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();src.buffer=b;f.type='bandpass';f.frequency.value=type==='rotate'?1050:2400;f.Q.value=type==='rotate'?2.8:.65;g.gain.value=.12;src.connect(f);f.connect(g);g.connect(c.destination);src.start()}catch{}}
function showSound(){const b=$('soundBtn');b.setAttribute('aria-pressed',String(sound));b.textContent=sound?'♪':'♪̸';b.title=sound?'Sound on: click to turn it off':'Sound off: click to turn it on'}
try{extra=JSON.parse(localStorage.getItem(KEY)||'[]');if(!Array.isArray(extra))extra=[]}catch{extra=[]}
if(curator)cards=[...base,...extra];
function saveExtra(){try{localStorage.setItem(KEY,JSON.stringify(extra));return true}catch{return false}}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('show'),3200)}
function el(tag,cl,txt){let e=document.createElement(tag);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;return e}
function image(src,alt){let i=new Image();i.src=src;i.alt=alt||'';i.draggable=false;i.decoding='async';return i}
function safeURL(s){if(!s)return '';try{let u=new URL(s);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}}

/* Renderers: WebGL first, then the software 3D, then a flat CSS rack. */
let gl3=null,gpu=null,cpu=null;
const pickCard=id=>{if(id)openCard(id)};
function activate(renderer,kind){gl3=renderer;const s=$('scene');s.classList.remove('webgl-ready','cpu-ready','fallback');s.classList.add(kind);if(renderer)renderer.setCards(standCards(),page);else renderRack();renderList();updateModel()}
try{cpu=window.createSoftwareCarousel?.($('cpuScene'),pickCard)||null}catch(e){console.warn(e)}
if(cpu){gl3=cpu;$('scene').classList.add('cpu-ready')}else $('scene').classList.add('fallback');
try{gpu=window.createCarousel3D?.($('glScene'),pickCard,()=>activate(gpu,'webgl-ready'),err=>{console.warn('3D fallback:',err);cpu?activate(cpu,'cpu-ready'):activate(null,'fallback')})||null}catch(e){console.warn('WebGL unavailable:',e)}
if(gpu){gpu.setCards([],0);gpu.setView(angle,tilt,zoom,pan)}

function renderRack(){
 const cards=standCards();if(gl3){gl3.setCards(cards,page);return}
 $('rack').replaceChildren();const ap=116/(2*Math.tan(Math.PI/faces));
 for(let f=0;f<faces;f++){const face=el('div','face');face.style.transform='rotateY('+f*faceAngle+'deg) translateZ('+ap+'px)';
  for(let row=0;row<rows;row++){const card=cards[page*perPage+row*faces+f];if(!card)continue;const b=el('button','slot');b.style.top=row*48+'px';b.dataset.face=f;b.setAttribute('aria-label','Pick up card: '+card.title);b.append(image(card.front,''));if(card.new)b.append(el('span','new-sticker','NEW!'));b.onclick=()=>{if(!dragMoved)openCard(card.id)};face.append(b)}
  $('rack').append(face)}
}
/* All cards: the drawings in a grid, alphabetical, in a popup (button next to Pick a card).
   Without 3D the same grid stands open on the page. Opening a card stacks it on the popup, so Back returns to the overview. */
function tile(c){const b=el('button','grid-card'),f=el('span','grid-front'),img=image(c.front,'');f.append(img);if(c.new)f.append(el('span','new-sticker','NEW!'));b.append(f,el('span','grid-title',c.title));b.setAttribute('aria-label','Open card: '+c.title);b.onclick=()=>openCard(c.id);return b}
/* Cluster buttons above the grid: All, then each cluster with its number of cards. */
let clusterFilter='';
function renderFilter(){const n=new Map();for(const c of cards){const k=c.cluster||'Added cards';n.set(k,(n.get(k)||0)+1)}
 if(clusterFilter&&!n.has(clusterFilter))clusterFilter='';
 const names=[...n.keys()].sort((a,b)=>n.get(b)-n.get(a)||a.localeCompare(b));
 const chip=(label,count,value)=>{const b=el('button','filter-chip');b.type='button';b.append(el('span','',label),el('span','chip-n',String(count)));b.setAttribute('aria-pressed',String(clusterFilter===value));b.onclick=()=>{clusterFilter=value;renderList();$('list').scrollTop=0;$('clusterFilter').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})};return b};
 $('clusterFilter').replaceChildren(chip('All',cards.length,''),...names.map(k=>chip(k,n.get(k),k)))}
function renderList(){const sorted=[...cards].sort((x,y)=>x.title.localeCompare(y.title));renderFilter();
 $('list').replaceChildren(...sorted.filter(c=>!clusterFilter||(c.cluster||'Added cards')===clusterFilter).map(tile));
 $('fallbackList').replaceChildren(...sorted.map(tile));
 const fb=$('scene').classList.contains('fallback');$('fallbackList').hidden=$('allCards').hidden=!fb;
 $('shown').textContent=base.length;$('clusterCount').textContent=new Set(base.map(c=>c.cluster)).size}
function renderMakers(){const n=new Map();for(const c of base)if(c.maker)n.set(c.maker,(n.get(c.maker)||0)+1);const m=[...n.keys()].sort((a,b)=>n.get(b)-n.get(a));if(m.length)$('makers').textContent=m.length>1?m.slice(0,-1).join(', ')+' and '+m.at(-1):m[0]}
function render(){const pages=Math.max(1,Math.ceil(cards.length/perPage));page=Math.min(page,pages-1);$('count').textContent=cards.length;$('pager').hidden=pages===1;$('pageLabel').textContent='Stand '+(page+1)+' of '+pages;$('previousPage').disabled=page===0;$('nextPage').disabled=page===pages-1;$('randomBtn').disabled=!cards.length||drawing;renderRack();renderList();renderMakers();updateModel()}

function panLimit(){return zoom>1?6.3*(1-1/zoom)+.2:0}
function updateModel(){const limit=panLimit();pan=Math.max(-limit,Math.min(limit,pan));$('panControls').hidden=!(zoom>1.001);$('panRange').value=limit?Math.round(pan/limit*100):0;$('panUp').disabled=pan>=limit-.001;$('panDown').disabled=pan<=-limit+.001;
 $('sceneHint').textContent=loupeOn?'Move the magnifier · click a card':touch?(zoom>1.001?'Swipe sideways to turn · slider to go up and down':'Swipe sideways to turn · tap a card'):zoom>1.001?'Scroll or drag up and down · click a card':'Drag to turn · click a card';
 if(gl3){gl3.setView(angle,tilt,zoom,pan);return}
 const s=Math.min(($('scene').clientHeight-60)/620,$('scene').clientWidth/320)*zoom;$('modelScale').style.setProperty('--scale',s);$('modelScale').style.setProperty('--pan',pan*60+'px');$('model').style.transform='rotateX('+tilt+'deg) rotateY('+angle+'deg)'}
const setPan=v=>{pan=v;updateModel()},setZoom=v=>{zoom=Math.max(.65,Math.min(1.7,v));updateModel()};

/* Turning by dragging, wheel and keys. */
let startX=0,startY=0,startAngle=0,startTilt=0,startPan=0,dragging=false,dragMoved=false,pointer=null;
$('scene').addEventListener('pointerdown',e=>{if(e.target.closest('.controls,.stage-top,.pan-controls,.look-btn'))return;if(loupeOn){dragMoved=false;moveLoupe(e);return}pointer=e.pointerId;startX=e.clientX;startY=e.clientY;startAngle=angle;startTilt=tilt;startPan=pan;dragging=true;dragMoved=false;gl3?.hover?.(null)});
window.addEventListener('pointermove',e=>{if(!dragging||e.pointerId!==pointer)return;const dx=e.clientX-startX,dy=e.clientY-startY;if(Math.abs(dx)+Math.abs(dy)>5)dragMoved=true;if(!dragMoved)return;$('scene').classList.add('grabbing');angle=startAngle+dx*.7;if(zoom>1.001&&!e.shiftKey)pan=startPan+dy*10/($('scene').clientHeight*zoom);else tilt=Math.max(gl3?-80:-20,Math.min(gl3?50:10,startTilt-dy*.22));updateModel()});
function endDrag(e){if(e.pointerId!==pointer)return;if(dragMoved)feedback('rotate');dragging=false;pointer=null;$('scene').classList.remove('grabbing');setTimeout(()=>dragMoved=false,80)}
window.addEventListener('pointerup',endDrag);window.addEventListener('pointercancel',endDrag);
for(const canvas of [$('glScene'),$('cpuScene')]){
 canvas.addEventListener('click',e=>{if(gl3&&!dragMoved){const r=canvas.getBoundingClientRect();gl3.pick(e.clientX-r.left,e.clientY-r.top,true)}});
 canvas.addEventListener('pointermove',e=>{if(!gl3||dragging)return;const r=canvas.getBoundingClientRect(),hit=gl3.pick(e.clientX-r.left,e.clientY-r.top);canvas.classList.toggle('card-hover',!!hit?.card);canvas.title=hit?.card?.title||'';gl3.hover?.(reduceMotion()?null:hit?.card?.id||null)});
 canvas.addEventListener('pointerleave',()=>gl3?.hover?.(null));
 canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')angle+=faceAngle;else if(e.key==='ArrowRight')angle-=faceAngle;else if(e.key==='ArrowUp'){if(zoom>1.001)pan+=.36;else tilt=Math.max(-80,tilt-12)}else if(e.key==='ArrowDown'){if(zoom>1.001)pan-=.36;else tilt=Math.min(50,tilt+12)}else if(e.key==='+'||e.key==='=')zoom=Math.min(1.7,zoom+.15);else if(e.key==='-')zoom=Math.max(.65,zoom-.15);else return;e.preventDefault();updateModel()});
}
$('scene').addEventListener('wheel',e=>{const d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?$('scene').clientHeight:1);if(e.ctrlKey||e.metaKey){e.preventDefault();setZoom(zoom-d*.0015)}else if(zoom>1.001){e.preventDefault();setPan(pan-d*.009/zoom)}},{passive:false});
$('panUp').onclick=()=>setPan(pan+.42);$('panDown').onclick=()=>setPan(pan-.42);$('panRange').oninput=e=>setPan(Number(e.target.value)*panLimit()/100);
$('left').onclick=()=>{angle+=faceAngle;updateModel();feedback('rotate')};$('right').onclick=()=>{angle-=faceAngle;updateModel();feedback('rotate')};
$('zoomIn').onclick=()=>setZoom(zoom+.15);$('zoomOut').onclick=()=>setZoom(zoom-.15);
$('reset').onclick=()=>{angle=-12;tilt=-7;zoom=START.zoom;pan=START.pan;updateModel()};
$('topView').onclick=()=>{tilt=tilt<-60?-7:(gl3?-78:-20);pan=0;updateModel()};
$('previousPage').onclick=()=>{page--;render()};$('nextPage').onclick=()=>{page++;render()};
$('drawBtn').onclick=e=>{e.preventDefault();openBlank()};
$('allBtn').onclick=()=>$('allDialog').showModal();$('closeAll').onclick=()=>$('allDialog').close();
$('soundBtn').onclick=()=>{sound=!sound;try{localStorage.setItem(SOUND,sound?'on':'off')}catch{}showSound();feedback('flip')};showSound();
if(window.ResizeObserver)new ResizeObserver(updateModel).observe($('scene'));else addEventListener('resize',updateModel);

/* Draw a card: the stand turns to it and the card comes off. */
$('randomBtn').onclick=()=>{if(drawing||!cards.length)return;drawing=true;$('randomBtn').disabled=true;
 let pool=cards.filter(c=>c.id!==lastDraw);if(!pool.length)pool=cards;const card=pool[Math.floor(Math.random()*pool.length)];lastDraw=card.id;
 const idx=standCards().findIndex(c=>c.id===card.id),f=idx%faces,from=angle,target=-f*faceAngle,delta=((target-from+540)%360+360)%360-180;
 if(Math.floor(idx/perPage)!==page){page=Math.floor(idx/perPage);render()}tilt=-7;zoom=START.zoom;pan=START.pan;feedback('rotate');
 const done=()=>{drawing=false;$('randomBtn').disabled=false;if($('viewDialog').open||$('editDialog').open)return;if(gl3?.takeCard&&!reduceMotion())gl3.takeCard(card.id);else openCard(card.id)};
 if(reduceMotion()){angle=target;updateModel();done();return}
 const start=performance.now();(function spin(now){const t=Math.min(1,(now-start)/450),k=1-Math.pow(1-t,3);angle=from+delta*k;updateModel();if(t<1)requestAnimationFrame(spin);else done()})(start)};

/* The card in the hand: front is the drawing, back is the word, its meaning and the link to the term. */
/* After turning, the card is laid flat, so the link on the back can be clicked (3D-turned faces do not receive clicks in Chrome). */
function setFlip(back){const f=$('flipCard');if(f.classList.contains('flipped')!==back)feedback('flip');
 if(!back&&f.classList.contains('flat')){f.classList.remove('flat');void f.offsetWidth}
 f.classList.toggle('flipped',back);clearTimeout(f._flat);if(back)f._flat=setTimeout(()=>{if(f.classList.contains('flipped'))f.classList.add('flat')},reduceMotion()?0:650);$('frontBtn').classList.toggle('active',!back);$('backBtn').classList.toggle('active',back)}
function openCard(id){if(String(id).startsWith('blank-')){openBlank();return}const c=cards.find(x=>x.id===id);if(!c)return;activeId=id;feedback('pick');
 $('viewTitle').textContent=c.title;
 const front=$('viewFront');front.replaceChildren(image(c.front,'Drawing: '+c.title),el('small','',c.maker?'By Narrative Typographer '+c.maker:'© Narrative Typographers'));if(c.new)front.append(el('span','new-sticker','NEW!'));
 const paper=el('div','back-paper');paper.append(el('div','back-term',c.title),el('p','back-def',c.definition||''));if(c.cluster)paper.append(el('div','back-cluster',c.cluster));
 const url=safeURL(c.url);if(url){const a=el('a','back-link','Read more in the Cabinet →');a.href=url;a.addEventListener('click',e=>e.stopPropagation());a.addEventListener('keydown',e=>e.stopPropagation());paper.append(a)}
 $('viewBack').replaceChildren(paper);
 $('editBtn').hidden=$('deleteBtn').hidden=!(curator&&!c.fixed);
 setFlip(false);$('returnBtn').textContent=$('allDialog').open?'Back to all cards':'Back on the stand';$('viewDialog').showModal()}
$('frontBtn').onclick=()=>setFlip(false);$('backBtn').onclick=()=>setFlip(true);
$('flipCard').onclick=()=>setFlip(!$('flipCard').classList.contains('flipped'));
$('flipCard').onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();$('flipCard').click()}};
$('closeView').onclick=$('returnBtn').onclick=()=>$('viewDialog').close();
for(const d of [$('allDialog'),$('viewDialog'),$('editDialog')])d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()});

/* Curator mode. */
if(curator){$('addBtn').hidden=false;$('curatorFoot').hidden=false}
function preview(){const p=$('frontPreview');p.replaceChildren();if(upload)p.append(image(upload,''));else p.textContent='Choose an image'}
function openEditor(id=null){editId=id;const c=extra.find(x=>x.id===id);$('cardForm').reset();$('formTitle').textContent=c?'Edit card':'Add card';$('titleInput').value=c?.title||'';$('descriptionInput').value=c?.definition||'';$('urlInput').value=c?.url||'';upload=c?.front||'';preview();$('formError').textContent='';$('editDialog').showModal()}
$('addBtn').onclick=()=>openEditor();$('closeEdit').onclick=$('cancelEdit').onclick=()=>$('editDialog').close();
$('editBtn').onclick=()=>{const id=activeId;$('viewDialog').close();openEditor(id)};
$('deleteBtn').onclick=()=>{const c=extra.find(x=>x.id===activeId);if(!c||!confirm('Remove "'+c.title+'"?'))return;extra=extra.filter(x=>x.id!==activeId);saveExtra();cards=[...base,...extra];$('viewDialog').close();render();toast('Card removed')};
$('frontFile').onchange=e=>{const f=e.target.files[0];if(!f)return;if(!f.type.startsWith('image/')){$('formError').textContent='Choose an image file.';return}
 const url=URL.createObjectURL(f),img=new Image();img.onload=()=>{const s=Math.min(1,800/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*s);c.height=Math.round(img.naturalHeight*s);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);upload=c.toDataURL('image/png');URL.revokeObjectURL(url);preview()};img.onerror=()=>{URL.revokeObjectURL(url);$('formError').textContent='The image could not be opened.'};img.src=url};
$('cardForm').onsubmit=e=>{e.preventDefault();const title=$('titleInput').value.trim(),url=$('urlInput').value.trim();
 if(!title||!upload){$('formError').textContent='A card needs a term and a drawing.';return}
 if(url&&!safeURL(url)){$('formError').textContent='Use a link that starts with https://';return}
 const card={id:editId||'added-'+Date.now(),title,front:upload,definition:$('descriptionInput').value.trim(),url:safeURL(url),cluster:''};
 extra=editId?extra.map(c=>c.id===editId?card:c):[...extra,card];
 if(!saveExtra()){$('formError').textContent='This browser does not allow saving.';return}
 cards=[...base,...extra];$('editDialog').close();render();toast('Card saved in this browser')};
$('exportBtn').onclick=()=>{const blob=new Blob([JSON.stringify({version:1,cards:extra},null,1)],{type:'application/json'}),u=URL.createObjectURL(blob),a=el('a');a.href=u;a.download='added-cards.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};

render();

/* Magnifier: a round glass that follows the pointer, so cards at the back or high on the stand can be read before picking. */
const ZOOM=2.6;
const stageCanvas=()=>gl3&&gl3===gpu?$('glScene'):$('cpuScene');
/* With a finger the glass floats above the touch point, so the finger does not cover what it magnifies. */
function moveLoupe(e){const r=$('scene').getBoundingClientRect();lx=e.clientX-r.left;ly=e.clientY-r.top;const lift=e.pointerType==='touch'?($('loupeCanvas').clientWidth||170)*.75:0;$('loupe').hidden=false;$('loupe').style.left=lx+'px';$('loupe').style.top=(ly-lift)+'px';gl3?.schedule()}
function drawLoupe(){if(!loupeOn||lx==null)return;const src=stageCanvas(),k=src.width/src.clientWidth,L=$('loupeCanvas'),size=L.clientWidth||230,dpr=Math.min(devicePixelRatio||1,2);
 if(L.width!==Math.round(size*dpr)){L.width=L.height=Math.round(size*dpr)}
 const g=L.getContext('2d'),sw=size/ZOOM*k;g.fillStyle='#f3f3f3';g.fillRect(0,0,L.width,L.height);
 g.drawImage(src,lx*k-sw/2,ly*k-sw/2,sw,sw,0,0,L.width,L.height);
 const hit=gl3?.pick(lx,ly);$('loupeLabel').textContent=hit?.card?.title||''}
for(const c of [$('glScene'),$('cpuScene')]){c.addEventListener('frame',()=>{if(c===stageCanvas())drawLoupe()});c.addEventListener('pointermove',e=>{if(loupeOn)moveLoupe(e)})}
$('scene').addEventListener('pointerleave',()=>{if(loupeOn){$('loupe').hidden=true;lx=null}});
function setLoupe(on){loupeOn=on&&!!gl3;$('loupeBtn').setAttribute('aria-pressed',String(loupeOn));$('loupeBtn').textContent=loupeOn?'✕ Close magnifier':'🔍 Look closer';$('scene').classList.toggle('loupe-on',loupeOn);if(!loupeOn){$('loupe').hidden=true;lx=null}gl3?.setDetail?.(loupeOn?2:1);updateModel()}
$('loupeBtn').onclick=()=>{setLoupe(!loupeOn);feedback('pick')};
addEventListener('keydown',e=>{if(e.key==='Escape'&&loupeOn&&!$('viewDialog').open)setLoupe(false)});
if(!gl3)$('loupeBtn').hidden=true;
