import {esc,uid,get,set,section,makeProject,palettes,assets,imageUrl,fonts,sectionNames,templates} from './model.js';
import {bodyHTML,theme,siteRuntime,exportHTML} from './site.js';
import {openDB,database,lastProject,download,uploadImage,parseBackup} from './storage.js';
import {icon as ic} from './icons.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const rail=$('#rail'),panel=$('#panel'),tools=$('#tools'),topbar=$('#top'),frame=$('#frame'),canvas=$('#canvas'),stage=$('#stage'),dialog=$('#dialog'),menu=$('#menu');
const mobile=()=>innerWidth<=760, compact=()=>innerWidth<=990;
let db,projects=[],p,page,selected,tab='sections',folded=compact(),preview=false,device=mobile()?'phone':'desktop',zoom=1,scale=1;
let undo=[],redo=[],lastKey='',lastTime=0,saveCount=0,saved='Saved',toastTimer,modalAction,insertIndex,editingImage,frameCSS,doc,slidePos={};
const sections=()=>page.sections;
const previewImages=new Map();
const localVisuals=markup=>markup.replace(/(src="|background-image:url\()(media\/[\w.-]+)/g,(_,prefix,path)=>prefix+(previewImages.get(path)||path));
function cacheVisuals(){
 for(const [file] of Object.values(assets)){
  const path='media/'+file;
  fetch(path).then(r=>r.ok?r.blob():null).then(blob=>{if(blob)previewImages.set(path,URL.createObjectURL(blob))}).catch(()=>{});
 }
}
const current=()=>sections().find(x=>x.id===selected);
const byId=id=>sections().find(x=>x.id===id);
const pick=()=>sections().find(x=>!x.hidden&&x.type==='hero')?.id||sections().find(x=>!x.hidden)?.id;
const btn=(a,body,c='',val='',label='')=>`<button type="button" data-do="${a}" data-val="${esc(val)}" class="${c}" ${label?`aria-label="${esc(label)}" title="${esc(label)}"`:''}>${body}</button>`;
const ib=(name,action,title,val='',size=18,c='')=>btn(action,ic(name,size),'ib '+c,val,title);
const closeModal=()=>{if(dialog.open)dialog.close();modalAction=null};
function toast(message){clearTimeout(toastTimer);$('#toast').hidden=false;$('#toast').textContent=message;toastTimer=setTimeout(()=>$('#toast').hidden=true,3300)}
function status(message){
 saved=message;
 const el=$('.save');if(el){el.innerHTML=ic('cloud',18)+'<span>'+saved+'</span>';el.title=saved==='Saved'?'Saved in this browser':saved}
}
async function save(drop){
 const id=++saveCount;
 if(!db){status('Unsaved');return}
 status('Saving…');
 try{await database(db,{project:p,list:projects.map(x=>x.id),drop});if(saveCount===id)status('Saved')}
 catch{status('Unsaved');toast('Storage is full or unavailable. Export a project backup.')}
}
function remember(key=''){
 const now=Date.now();
 if(!key||lastKey!==key||now-lastTime>1100){
  undo.push({project:structuredClone(p),page:page.id,selected});
  if(undo.length>65)undo.shift();
 }
 redo=[];lastKey=key;lastTime=now;historyButtons();
}
function historyButtons(){
 for(const [name,stack] of [['undo',undo],['redo',redo]])$$('[data-do='+name+']').forEach(el=>el.disabled=!stack.length);
}
function history(dir){
 const from=dir==='undo'?undo:redo,to=dir==='undo'?redo:undo;
 if(!from.length)return;
 to.push({project:p,page:page.id,selected});
 const old=from.pop(),before=selected;lastKey='';
 const cur=page.id;
 projects[projects.indexOf(p)]=p=old.project;
 page=p.pages.find(x=>x.id===old.page)||p.pages[0];selected=old.selected;
 if(tab==='edit'&&!current())tab='sections';
 render();save();if(cur!==page.id||before!==selected)scrollToSelection();
}
function openProject(project,first=false){
 p=project;page=p.pages[0];selected=pick();undo=[];redo=[];tab='sections';preview=false;folded=compact();zoom=1;slidePos={};
 if(!projects.includes(p))projects.push(p);
 render();doc.defaultView.scrollTo(0,0);save();
 if(!first)toast('Opened '+p.name);
}
function render(){
 document.body.classList.toggle('closed',folded);
 document.body.classList.toggle('preview',preview);
 renderHeader();renderRail();renderPanel();renderTools();resize();renderCanvas();
}
function renderHeader(){
 const logo=`<img src="ray.svg" alt=""><span>Ray</span>`;
 topbar.innerHTML=`<div class="group">${btn('projects',logo,'brand','','My websites')}<span class="sep"></span>${preview?`<b class="preview-label">Preview</b>`:btn('project-menu',`<span class="cut">${esc(p.name)}</span>${ic('down',15)}`,'project-name','','Website menu')}${preview?'':'<span class="save"></span>'}</div>
 <div class="devices">${[['desktop','Desktop'],['tablet','Tablet'],['phone','Mobile']].map(([i,label])=>ib(i,'device',label+' view',i,19,device===i?'active':'')).join('')}</div>
 <div class="top-actions">${preview?btn('preview',ic('close',18)+'<span>Exit preview</span>','btn','','Exit preview'):`${ib('undo','undo','Undo (Ctrl + Z)')}${ib('redo','redo','Redo (Ctrl + Shift + Z)')}<i class="sep"></i>${btn('preview',ic('eye',18)+'<span>Preview</span>','btn','','Preview')}`}${btn('export',ic('download',18)+'<span>Export</span>','btn primary','','Export website')}</div>`;
 status(saved);historyButtons();document.title=p.name+' — Ray Website Builder';
}
function renderRail(){
 rail.innerHTML=[['sections','layers','Sections'],['styles','styles','Styles'],['pages','pages','Pages'],['media','media','Media'],['templates','templates','Templates'],null,['settings','gear','Settings'],['help','help','Help']].map(r=>r?btn('tab',ic(r[1],22)+'<span>'+r[2]+'</span>',(!folded&&(tab===r[0]||tab==='edit'&&r[0]==='sections'))?'active':'',r[0],r[2]):'<div class="fill"></div>').join('');
}
function renderTools(){
 tools.innerHTML=`<div class="row">${folded&&!compact()?ib('panel','open-panel','Show panel'):''}${btn('pages-menu',ic(page===p.pages[0]?'home':'pages',17)+`<span class="cut">${esc(page.name)}</span>`+ic('down',15),'pageSel','','Switch page')}</div>
 <div class="row">${ib('minus','zoom-out','Zoom out','',16)}${btn('zoom-menu',Math.round(zoom*100)+'%'+ic('down',13),'zoomval','','Zoom options')}${ib('plus','zoom-in','Zoom in','',16)}<i class="sep"></i>${ib('fit','fit','Fit canvas','',17)}</div>`;
 tools.querySelector('[data-do=zoom-out]').disabled=zoom<=.5;
 tools.querySelector('[data-do=zoom-in]').disabled=zoom>=1.5;
}
function resize(){
 const pad=parseFloat(getComputedStyle(stage).paddingLeft);
 const available=stage.clientWidth-pad*2,h=stage.clientHeight;
 if(!h||!available)return;
 const w=device==='phone'?Math.min(390,available):device==='tablet'?768:Math.max(available,preview?1024:795);
 scale=Math.min(1,available/w)*(preview?1:zoom);
 const scaled=Math.floor(w*scale);
 stage.style.justifyContent=scaled>available?'flex-start':'center';
 frame.style.width=scaled+'px';frame.style.height=h+'px';
 canvas.style.width=w+'px';canvas.style.height=Math.ceil(h/scale)+'px';canvas.style.transform='scale('+scale+')';
}
function setupFrame(css,edit){
 doc=canvas.contentDocument;doc.open();doc.write('<!doctype html><html lang="en"><head><style>'+css+'</style><style id="edit">'+edit+'</style></head><body></body></html>');doc.close();
 siteRuntime(doc,true);
 doc.addEventListener('pointerdown',()=>menu.hidden=true);
 doc.addEventListener('click',onCanvasClick);
 doc.addEventListener('dblclick',e=>{if(!preview&&!e.target.closest('[data-key],button,a,img,.e-toolbar')&&e.target.closest('section'))openTab('edit')});
 doc.addEventListener('input',e=>{
  const field=e.target.closest('[data-key]');if(!field||preview)return;
  const s=byId(field.closest('section').id),key=field.dataset.key;
  remember(s.id+key);set(s,key,field.innerText.replace(/\n$/,''));
  const inp=[...panel.querySelectorAll('[data-bind]')].find(x=>x.dataset.bind===key);
  if(inp&&selected===s.id)inp.value=get(s,key);
  if(tab==='sections')renderPanel();save();
 });
 doc.addEventListener('keydown',onKey);
 doc.addEventListener('focusin',e=>{if(!preview&&e.target.hasAttribute('data-key'))selectSection(e.target.closest('section').id,false)});
}
function renderCanvas(){
 const top=doc.documentElement.scrollTop;
 doc.getElementById('edit').disabled=preview;
 doc.body.className=preview?'':'editing';
 doc.body.style.cssText=theme(p);
 doc.body.innerHTML=localVisuals(bodyHTML(p,!preview,page));
 if(!preview){
  if(!doc.querySelector('section'))doc.querySelector('main').innerHTML=`<div class="empty">${ic('layers',38)}<h2>${sections().length?'All sections are hidden':'Start with a section'}</h2>${btn('add',ic('plus')+'Add section','empty-btn')}</div>`;
  for(const id in slidePos){
   const hero=doc.getElementById(id);if(!hero)continue;
   const index=slidePos[id],slides=hero.querySelectorAll('.slides img');if(index>=slides.length){slidePos[id]=0;continue}
   slides.forEach((x,i)=>x.classList.toggle('visible',i===index));
   hero.querySelectorAll('.dots button').forEach((x,i)=>x.classList.toggle('active',i===index));
  }
  selectOutline();
 }
 doc.defaultView.scrollTo(0,top);
}
function selectOutline(){
 doc.querySelectorAll('.e-toolbar,.e-plus').forEach(x=>x.remove());doc.querySelectorAll('.selected').forEach(x=>x.classList.remove('selected'));
 const s=current(),el=doc.getElementById(selected);
 if(!s||!el||preview)return;
 el.classList.add('selected');
 const img=s.type==='hero'||s.image||s.type==='gallery';
 el.insertAdjacentHTML('beforeend',`<div class="e-toolbar">${btn('edit',ic('edit',15)+'Edit section') }<i></i>${img?ib('media','quick-image','Replace image','',17):''}${ib('copy','duplicate','Duplicate section','',16)}${ib('dots','more','Section options',s.id,17)}</div>${btn('insert',ic('plus',20),'e-plus',s.id,'Add section below')}`);
}
function scrollToSelection(){
 if(!selected)return;
 const el=doc.getElementById(selected);if(!el)return;
 const y=el.getBoundingClientRect().top+doc.documentElement.scrollTop;
 doc.defaultView.scrollTo({top:y<130?0:y-12,behavior:'instant'});
}
function selectSection(id,scroll=false){
 if(!byId(id))return;
 if(selected!==id){
  selected=id;selectOutline();
  if(tab==='edit'||tab==='sections')renderPanel();
 }
 if(scroll)scrollToSelection();
}
function onCanvasClick(e){
 const t=e.target;
 if(preview)return;
 const sec=t.closest('section'),action=t.closest('[data-do]');
 if(action){e.preventDefault();return handle(action.dataset.do,action.dataset.val,action)}
 const a=t.closest('a');
 if(a)e.preventDefault();
 if(!sec)return;
 if(t.closest('[data-slide]')){
   slidePos[sec.id]=[...sec.querySelectorAll('.slides img')].findIndex(x=>x.classList.contains('visible'));
   return;
 }
 selectSection(sec.id);
 if(t.closest('[data-photo]')){chooseImage(t.closest('[data-photo]').dataset.photo);return}
 if(a&&!t.closest('[data-key]')){
  const href=a.getAttribute('href');if(href?.startsWith('#'))navigate(href.slice(1));
 }
}
function navigate(id){
 const dest=p.pages.find(x=>x.id===id||x.sections.some(s=>s.id===id));if(!dest)return;
 page=dest;selected=byId(id)?id:pick();if(compact())folded=true;
 render();if(id===page.id)doc.defaultView.scrollTo(0,0);else scrollToSelection();
}
function togglePreview(){
 if(!preview&&!sections().some(s=>!s.hidden))return toast('Add a visible section to preview this page.');
 const at=doc.documentElement.scrollTop;
 if(preview){
  const currentPage=doc.querySelector('.page:not([hidden])')?.id;
  if(currentPage&&currentPage!==page.id){page=p.pages.find(x=>x.id===currentPage);selected=pick()}
  preview=false;
 }else{preview=true}
 render();doc.defaultView.scrollTo(0,at);
}
function openTab(next){
 if(next==='templates')return templatesModal();
 if(next==='help')return help();
 if(next==='edit'&&!current())return;
 folded=false;tab=next;document.body.classList.remove('closed');renderRail();renderPanel(false);renderTools();resize();
}
function closePanel(){
 folded=true;document.body.classList.add('closed');renderRail();renderTools();resize();
}
function onKey(e){
 if(e.key==='Escape'){
  if(dialog.open)return;
  if(!menu.hidden){menu.hidden=true;return}
  if(preview)return togglePreview();
  if(doc.activeElement?.isContentEditable){doc.activeElement.blur();return}
  if(compact())closePanel();else if(tab==='edit')openTab('sections');
 }
 if(!(e.metaKey||e.ctrlKey)||preview||dialog.open)return;
 if(e.key.toLowerCase()==='s'){e.preventDefault();save();return}
 if(/INPUT|TEXTAREA/.test(e.target.tagName))return;
 if(['z','y'].includes(e.key.toLowerCase())){e.preventDefault();history(e.key.toLowerCase()==='y'||e.shiftKey?'redo':'undo')}
}

function thumb(s,project=p){
 const [paper,ink,soft,accent]=project.palette;
 const img=id=>`<img src="${esc(imageUrl(project,id))}" alt="">`;
 const lines='<div class="lines"><b></b><i></i><i></i><u></u></div>';
 const visual={
  header:`<span class="miniMark">${esc(s.title)}</span><i></i><i></i><i></i><b></b>`,
  footer:`<span class="miniMark">${esc(s.title)}</span><i></i><i></i><i></i>`,
  hero:s.images?img(s.images[0])+`<div class="lines"><b>${esc(s.title?.slice(0,11))}<br><em style="display:inline;background:none">${esc(s.accent?.slice(0,11))}</em></b><u></u></div>`:'',
  about:s.image?(s.reverse?lines+img(s.image):img(s.image)+lines):'',
  image:s.image?img(s.image):'',
  gallery:s.items?'<b class="minititle"></b>'+s.items.slice(0,3).map(i=>i.image?img(i.image):'').join(''):'',
  services:'<b class="minititle"></b>'+lines.repeat(3),faq:'<b class="minititle"></b>'+lines.repeat(3),spacer:' '
 }[s.type]||lines;
 return `<span aria-hidden="true" class="thumb t-${s.type}" style="--bg:${s.bg||(s.tone==='soft'?soft:s.tone==='accent'?accent:paper)};--fg:${s.color||(s.tone==='accent'?paper:ink)};--soft:${soft}">${visual}</span>`;
}
function renderPanel(preserve=true){
 const old=preserve?panel.querySelector('.scroll')?.scrollTop||0:0;
 if(tab==='edit'&&!current())tab='sections';
 const label={sections:'Sections',styles:'Site styles',pages:'Pages',media:'Media',settings:'Site settings',edit:'Edit section'}[tab];
 const body={sections:listPanel,edit:editPanel,media:mediaPanel,pages:pagesPanel,styles:stylesPanel,settings:settingsPanel}[tab]();
 panel.innerHTML=`<div class="phead">${tab==='edit'?ib('left','back','All sections'):''}<h2>${label}</h2>${ib(compact()?'close':'panel','close-panel','Close panel','',19)}</div>
 <div class="scroll ${tab==='sections'?'sectionlist':''}">${localVisuals(body)}</div>${tab==='sections'?`<div class="panelend">${btn('new',ic('plus',18)+'New website','btn')}</div>`:tab==='edit'&&compact()?`<div class="panelend">${btn('close-panel','Done','btn primary')}</div>`:''}`;
 panel.querySelector('.scroll').scrollTop=old;
}
function listPanel(){
 return sections().map(s=>`<div class="rowlist ${selected===s.id?'chosen':''} ${s.hidden?'hiddenrow':''}" data-sid="${s.id}" draggable="false">
 <span class="grip" title="Drag to reorder">${ic('grip',15)}</span>
 ${btn('select',thumb(s)+'<span class="cut">'+esc(s.name)+'</span>','rowname',s.id,'Select '+s.name)}
 ${ib(s.hidden?'hide':'dots',s.hidden?'hide':'more',s.hidden?'Show section':'Options for '+s.name,s.id,17)}
 </div>`).join('')+btn('add',ic('plus',18)+'Add section','btn addsection');
}
function field(label,key,value,kind='text',extra=''){
 const props=`data-bind="${key}" ${extra}`;
 return `<label class="field"><span>${esc(label)}</span>${kind==='area'?`<textarea rows="3" ${props}>${esc(value)}</textarea>`:`<input type="${kind}" value="${esc(value)}" ${props}>`}</label>`;
}
function dropdown(label,key,value,options){
 return `<label class="field"><span>${label}</span><div class="select"><select data-bind="${key}">${options.map(([k,n])=>`<option value="${esc(k)}" ${k===value?'selected':''}>${esc(n)}</option>`).join('')}</select>${ic('down',15)}</div></label>`;
}
function check(label,key,value){return `<label class="switch"><span>${label}</span><input type="checkbox" data-bind="${key}" ${value?'checked':''}><i></i></label>`}
function swatch(label,key,value){
 return `<label class="colorfield"><input type="color" data-bind="${key}" value="${value}"><span>${label}</span><small>${value.toUpperCase()}</small></label>`;
}
function range(label,key,v,min,max,unit='%'){
 return `<label class="field"><span class="row spread">${label}<output>${v}${unit}</output></span><input type="range" data-bind="${key}" min="${min}" max="${max}" value="${v}" data-unit="${unit}"></label>`;
}
function photoRow(s,key,label,remove=''){
 return `<div class="imageRow">${btn('image',`<img src="${esc(imageUrl(p,get(s,key)))}" alt=""><span>${label}</span>${ic('edit',15)}`,'photoPick',key)}${remove?ib('close','remove-slide','Remove slide',remove):''}</div>`;
}
function linkFields(s){
 const automatic=[['@next','Next section'],['@top','Top of page'],['@contact','Contact section'],['@gallery','First gallery'],['@services','Services section']];
 const opts=automatic.concat(p.pages.flatMap(pg=>[['#'+pg.id,pg.name],...pg.sections.filter(x=>x!==s&&!x.hidden).map(x=>['#'+x.id,'↳ '+x.name])]),[['custom','Web address, email or phone']]);
 const internal=s.link.startsWith('#')||s.link.startsWith('@');
 const selectedOption=internal?s.link:'custom';
 if(internal&&!opts.some(o=>o[0]===s.link))opts.unshift([s.link,'Choose a new destination']);
 return field('Button text','button',s.button)+dropdown('Button link','_dest',selectedOption,opts)+(internal?'':field('Address','link',s.link,'text','placeholder="https:// or mailto: or tel:"'));
}
function sectionStyle(s){
 const idx=s.tone==='accent'?3:s.tone==='soft'?2:0;
 return `<h3 class="blocktitle">Appearance</h3>${!['footer','header','image','spacer'].includes(s.type)?`<div class="segments">${['left','center','right'].map(a=>btn('align',ic('align'+a,17),a===s.align?'active':'',a,'Align '+a)).join('')}</div>`:''}
 ${s.type==='hero'?range('Title size','size',s.size,55,145)+range('Image shade','shade',s.shade,0,70)+range('Image position','position',s.position,0,100)+range('Height','height',s.height,30,95,'vw'):''}
 ${s.type==='spacer'?range('Height','height',s.height,1,45,'vw'):''}
 ${s.type==='about'?check('Image on right','reverse',s.reverse):''}
 ${s.type==='image'?check('Full width','full',s.full):''}
 ${s.type!=='hero'?dropdown('Background','tone',s.tone,[['plain','Page color'],['soft','Soft color'],['accent','Accent color']])+swatch('Custom fill','bg',s.bg||p.palette[idx]):''}
 ${s.type!=='spacer'?swatch('Text color','color',s.color||(s.type==='hero'||idx===3?'#ffffff':p.palette[1])):''}
 ${s.bg||s.color?btn('reset-colors','Reset colors','textbtn'):''}`;
}
function editPanel(){
 const s=current();
 if(!s)return '';
 const pieces=[field('Section name','name',s.name)];
 if(!['header','footer','spacer'].includes(s.type))pieces.push(check('Show in menu','nav',s.nav));
 pieces.push('<h3 class="blocktitle">Content</h3>');
 if(s.type==='hero'){
  pieces.push(s.images.map((k,i)=>photoRow(s,'images.'+i,'Slide '+(i+1),s.images.length>1?String(i):'')).join(''),btn('image',ic('plus',16)+'Add slide','textbtn','new'));
 }
 if(s.image)pieces.push(photoRow(s,'image','Change image'),field('Image description','alt',s.alt));
 if('kicker' in s)pieces.push(field('Small heading','kicker',s.kicker));
 if('title' in s)pieces.push(field(s.type==='header'?'Brand name':s.type==='footer'?'Footer text':'Heading','title',s.title,['header','footer'].includes(s.type)?'text':'area'));
 if(s.type==='hero')pieces.push(field('Italic line','accent',s.accent));
 if('body' in s)pieces.push(field(s.type==='image'?'Caption':'Text','body',s.body,'area'));
 if(s.type==='header')pieces.push(check('Show logo mark','mark',s.mark),check('Show navigation','links',s.links),check('Show home link','home',s.home),'<p class="hint">Each section’s “Show in menu” setting controls its navigation link. Pages appear automatically.</p>');
 if(s.items){
   pieces.push(s.items.map((item,i)=>`<div class="itemcard"><div class="row spread"><strong>${s.type==='faq'?'Question':'Item'} ${i+1}</strong>${s.items.length>1?ib('trash','remove-item','Remove item',i,16):''}</div>${item.image?photoRow(s,'items.'+i+'.image','Image')+field('Image description','items.'+i+'.alt',item.alt):''}${field(s.type==='faq'?'Question':'Title','items.'+i+'.title',item.title)}${field(s.type==='faq'?'Answer':'Details','items.'+i+'.body',item.body,'area')}</div>`).join(''),btn('add-item',ic('plus',16)+'Add item','textbtn'));
 }
 if('button'in s)pieces.push('<h3 class="blocktitle">Button</h3>',linkFields(s));
 pieces.push(sectionStyle(s),'<hr class="rule">',btn('duplicate',ic('copy',16)+'Duplicate section','textbtn'),btn('delete',ic('trash',16)+'Delete section','textbtn danger-text'));
 return pieces.join('');
}
function pagesPanel(){
 return p.pages.map((x,i)=>`<div class="pageRow ${page===x?'current':''}">${btn('go-page',ic(i?'pages':'home',18)+'<span class="cut">'+esc(x.name)+'</span>','',x.id)}${ib('dots','page-more','Page options',x.id)}</div>`).join('')+btn('add-page',ic('plus',17)+'Add page','btn fullbtn')+'<p class="hint">The first page opens by default. Use a Header section to show page links.</p>';
}
function mediaGrid(){
 const all=[...Object.keys(p.uploads).reverse(),...Object.keys(assets)];
 return `<div class="mediaGrid">${all.map(k=>btn('pick-image',`<img src="${esc(imageUrl(p,k))}" alt="${esc(assets[k]?.[1]||p.uploads[k].name)}">`,'',k,assets[k]?.[1]||p.uploads[k].name)).join('')}</div>`;
}
function mediaPanel(){return btn('upload',ic('upload',17)+'Upload image','btn primary fullbtn')+'<p class="hint">Select an image to use it in the current section or add it to the page.</p>'+mediaGrid()}
function stylesPanel(){
 return `<h3 class="sub">Color palettes</h3>${palettes.map(([name,...colors],i)=>btn('palette',`<span>${name}</span><div>${colors.map(c=>`<i style="background:${c}"></i>`).join('')}</div>`,'palette '+(colors.join()===p.palette.join()?'active':''),i)).join('')}
 <h3 class="blocktitle">Site colors</h3>${['Background','Text','Soft fill','Accent'].map((n,i)=>swatch(n,'palette.'+i,p.palette[i])).join('')}
 <h3 class="blocktitle">Typography</h3>${dropdown('Heading font','font',p.font,Object.entries(fonts))}${range('Heading size','scale',p.scale,70,135)}<h3 class="blocktitle">Buttons</h3>${range('Corner radius','radius',p.radius,0,48,'px')}`;
}
function settingsPanel(){
 return field('Website name','name',p.name,'text','maxlength="90"')+field('Search description','description',p.description,'area')+
 '<p class="hint">This name and description appear in the HTML file you export.</p><h3 class="blocktitle">Project files</h3>'+
 btn('backup',ic('download',17)+'Save project backup','btn fullbtn')+btn('import',ic('upload',17)+'Open backup','btn fullbtn')+
 '<p class="hint">Edits are saved in this browser. Keep a backup to edit your site on another device.</p>'+btn('projects',ic('folder',18)+'My websites','btn fullbtn');
}
panel.addEventListener('input',e=>{
 const input=e.target,key=input.dataset.bind;if(!key)return;
 let v=input.value;
 if(input.type==='checkbox')v=input.checked;
 if(input.type==='range'){v=Number(v);input.previousElementSibling.querySelector('output').textContent=v+input.dataset.unit}
 if(input.type==='color')input.parentNode.querySelector('small').textContent=v.toUpperCase();
 remember((tab==='edit'?selected:'site')+key);
 const obj=tab==='edit'?current():p;
 if(key==='_dest')obj.link=v==='custom'?'':v;
 else set(obj,key,v);
 if(key==='tone')delete obj.bg;
 if(key==='name'&&obj===p)renderHeader();
 if(key==='_dest'||key==='tone')renderPanel();
 renderCanvas();save();
});
panel.addEventListener('change',e=>{
 const el=e.target,key=el.dataset.bind;
 if(key==='name'&&!el.value.trim()){const obj=tab==='edit'?current():p;obj.name=el.value=tab==='edit'?sectionNames[obj.type]:'Untitled website';renderHeader();renderCanvas();save()}
 if(el.type==='color')renderPanel();
});

function modal(title,content,wide=false,submit=null){
 dialog.className=wide?'wide':'';modalAction=submit;
 dialog.innerHTML=`<div class="titlebar"><h2>${esc(title)}</h2>${ib('close','close-modal','Close')}</div><div class="content">${localVisuals(content)}</div>`;
 if(!dialog.open)dialog.showModal();
 const input=dialog.querySelector('input[type=text]');if(input){input.focus();input.select()}
}
function ask(title,label,start,fn,action='Save'){
 modal(title,`<form><label class="field">${esc(label)}<input required maxlength="90" type="text" value="${esc(start)}" placeholder="${esc(label)}"></label><div class="row end">${btn('close-modal','Cancel','btn')}<button type="submit" class="btn primary">${action}</button></div></form>`,false,fn);
}
function confirmAction(title,text,fn){
 modal(title,`<p class="explain">${esc(text)}</p><div class="row end">${btn('close-modal','Cancel','btn')}${btn('confirm','Delete','btn danger')}</div>`,false,fn);
}
function pop(anchor,items){
 menu.innerHTML=items.map(item=>{
  if(!item)return '<hr>';
  const [name,action,label,val='',disabled=false]=item;
  return `<button role="menuitem" data-do="${action}" data-val="${esc(val)}" ${disabled?'disabled':''} class="${name==='trash'?'danger':''}">${ic(name,17)}<span class="cut">${esc(label)}</span></button>`;
 }).join('');
 menu.hidden=false;
 let {left,top,bottom,right}=anchor.getBoundingClientRect();
 if(anchor.ownerDocument===doc){
  const f=canvas.getBoundingClientRect();left=f.left+left*scale;right=f.left+right*scale;top=f.top+top*scale;bottom=f.top+bottom*scale;
 }
 const mw=menu.offsetWidth,mh=menu.offsetHeight;
 menu.style.left=Math.max(7,Math.min(left+mw>innerWidth-8?right-mw:left,innerWidth-mw-8))+'px';
 menu.style.top=Math.max(6,Math.min(bottom+6+mh>innerHeight-6?top-mh-5:bottom+6,innerHeight-mh-6))+'px';
}
function templatesModal(){
 const cards=templates.map(([id,name,kind])=>{
  let mini='<div class="empty-template">'+ic('plus',32)+'</div>';
  if(id!=='blank'){
   const sample=makeProject(id),s=sample.pages[0].sections[1];
   mini=`<div aria-hidden="true" class="mini-site mini-${id}"><div><b>${esc(sample.pages[0].sections[0].title)}</b> <i></i><i></i><i></i><em></em></div><div class="mini-body" style="${s.images?'background-image:url('+imageUrl(sample,s.images[0])+')':''}"><strong>${esc(s.title)}${s.accent?'<br><em>'+esc(s.accent)+'</em>':''}</strong><i></i></div></div>`;
  }
  return btn('create',`${mini}<div class="template-info"><b>${name}</b><small>${kind}</small></div>`,'template-card',id);
 }).join('');
 modal('New website','<p class="explain">Start with a blank page or choose a template. Your current website stays saved.</p><div class="templatesgrid">'+cards+'</div>'+btn('import',ic('upload',17)+'Open a Ray project backup','textbtn'),true);
}
function projectsModal(){
 modal('My websites',`<div class="websiteList">${projects.map(x=>`<div class="pageRow ${p===x?'current':''}">${btn('open',ic('globe',18)+'<span class="cut">'+esc(x.name)+'</span>','',x.id)}${ib('copy','copy-project','Duplicate website',x.id)}${projects.length>1?ib('trash','drop-project','Delete website',x.id):''}</div>`).join('')}</div>${btn('new',ic('plus',17)+'New website','btn primary fullbtn')}${btn('import',ic('upload',16)+'Open backup','btn fullbtn')}<p class="hint">Saved on this browser. Export a project backup before clearing its storage.</p>`);
}
function sectionModal(index){
 insertIndex=index;
 const types=['hero','about','text','gallery','services','image','quote','faq','contact','button','header','footer','spacer'];
 modal('Add section',`<div class="addgrid">${types.map(type=>btn('add-type',thumb(section(type))+'<span>'+sectionNames[type]+'</span>','addcard',type)).join('')}</div>`,true);
}
function chooseImage(key){
 editingImage=key;
 modal('Choose image',btn('upload',ic('upload',17)+'Upload image','btn fullbtn')+mediaGrid());
}
function putImage(key,id){
 const s=current();
 if(!s||!key){addSection(section('image',{image:id}));return}
 remember();
 if(key==='new'){s.images.push(id);slidePos[s.id]=s.images.length-1}
 else {set(s,key,id);if(key.startsWith('images.'))slidePos[s.id]=Number(key.split('.')[1])}
 finish(false);
}
function imageField(s){
 if(!s)return '';
 return s.image?'image':s.type==='hero'?'images.'+Math.min(s.images.length-1,slidePos[s.id]||0):s.type==='gallery'?'items.0.image':'';
}
function exportModal(){
 modal('Export website',`<p class="explain">Download your finished site or keep an editable copy.</p>
 ${btn('html',ic('globe',22)+'<span><b>Download website</b><small>One index.html file with all pages, styles, images and fonts. Open it offline or upload it to a static host.</small></span>'+ic('download',19),'exportcard')}
 ${btn('backup',ic('folder',22)+'<span><b>Save editable project</b><small>Import this Ray backup later to keep editing, including on another device.</small></span>'+ic('download',19),'exportcard')}
 <p class="hint">Exporting keeps your site private until you choose where to share it. Check your links and contact details first.</p>`);
}
function help(){
 modal('Using Ray',`<div class="guide"><h3>Start your website</h3><p>Open New website for a blank page or a starter template. Click the Ray logo to switch between saved projects.</p>
 <h3>Make changes</h3><p>Click text on the canvas to type. Select a section and use Edit section to change its images, button links and layout.</p>
 <h3>Arrange sections</h3><p>Drag the handles beside sections or open their menu to move, hide or duplicate them. The purple plus inserts a section just below the selected one.</p>
 <h3>Preview and export</h3><p>Use the device icons to check screen sizes. Test links in Preview. Export a standalone site for hosting or a project backup to edit on another device.</p></div>${btn('close-modal','Got it','btn primary fullbtn')}`);
}
function finish(scroll=false){
 render();save();if(scroll)scrollToSelection();
}
function addSection(s,index){
 if(index==null)index=s.type==='header'?0:s.type==='footer'?sections().length:Math.max(0,sections().length-(sections().at(-1)?.type==='footer'?1:0));
 remember();sections().splice(index,0,s);selected=s.id;tab='sections';folded=compact();finish(true);revealRow();
}
function revealRow(){panel.querySelector('.chosen')?.scrollIntoView({block:'nearest'})}
function moveSection(from,to){
 if(from===to||to<0||to>=sections().length||from<0)return;
 remember();const [s]=sections().splice(from,1);sections().splice(to,0,s);selected=s.id;finish(true);revealRow();
}
function change(fn,scroll=false){
 remember();fn();finish(scroll);
}
function duplicatePage(pg){
 const x=structuredClone(pg),ids=new Map([[x.id,uid()]]);
 x.sections.forEach(s=>ids.set(s.id,uid()));
 x.id=ids.get(x.id);x.name+=' copy';
 x.sections.forEach(s=>{s.id=ids.get(s.id);if(s.link?.startsWith('#')&&ids.has(s.link.slice(1)))s.link='#'+ids.get(s.link.slice(1))});
 return x;
}
function addPage(name,copy){
 const x=copy?duplicatePage(copy):{id:uid(),name,sections:[]};
 if(!copy){
  const header=p.pages[0].sections.find(s=>s.type==='header'&&!s.hidden),footer=p.pages[0].sections.find(s=>s.type==='footer'&&!s.hidden);
  if(header)x.sections.push({...structuredClone(header),id:uid()});
  x.sections.push(section('text',{title:name,body:'Click here to edit this page.'}));
  if(footer)x.sections.push({...structuredClone(footer),id:uid()});
 }
 remember();p.pages.push(x);tab='pages';navigate(x.id);save();
}
async function handle(action,v='',el){
 const s=current(),pg=p.pages.find(x=>x.id===v),other=projects.find(x=>x.id===v);
 const i=sections().indexOf(s);
 menu.hidden=true;
 switch(action){
  case 'tab':if(tab===v&&!folded)closePanel();else openTab(v);break;
  case 'open-panel':openTab(tab);break;
  case 'close-panel':closePanel();break;
  case 'close-modal':closeModal();break;
  case 'confirm':{const fn=modalAction;closeModal();fn?.();break}
  case 'project-menu':pop(el,[['folder','projects','My websites'],['plus','new','New website'],['edit','rename-site','Rename website'],['copy','copy-project','Duplicate website',p.id],null,['download','backup','Save backup'],['upload','import','Open backup'],['gear','tab','Site settings','settings']]);break;
  case 'rename-site':ask('Rename website','Website name',p.name,name=>change(()=>p.name=name));break;
  case 'projects':projectsModal();break;
  case 'new':templatesModal();break;
  case 'create':closeModal();openProject(makeProject(v));break;
  case 'open':closeModal();openProject(other);break;
  case 'copy-project':closeModal();openProject({...structuredClone(other),id:uid(),name:other.name+' copy'});break;
  case 'drop-project':confirmAction('Delete website?','“'+other.name+'” will be removed from this browser. This cannot be undone.',()=>{projects=projects.filter(x=>x!==other);if(other===p)openProject(projects[0]);save(other.id);projectsModal()});break;
  case 'device':device=v;zoom=1;renderHeader();renderTools();resize();break;
  case 'zoom-menu':pop(el,[50,75,90,100,110,125,150].map(n=>[zoom===n/100?'check':'','zoom',n+'%',n/100]));break;
  case 'zoom-in':case 'zoom-out':case 'zoom':case 'fit':
   zoom=action==='fit'?1:action==='zoom'?Number(v):Math.min(1.5,Math.max(.5,Math.round((zoom+(action==='zoom-in'?.1:-.1))*100)/100));renderTools();resize();break;
  case 'pages-menu':pop(el,[...p.pages.map(x=>[page===x?'check':'pages','go-page',x.name,x.id]),null,['plus','add-page','Add page'],['pages','tab','Manage pages','pages']]);break;
  case 'go-page':navigate(v);break;
  case 'add-page':ask('Add page','Page name','',addPage,'Create page');break;
  case 'page-more':pop(el,[['edit','rename-page','Rename page',v],['copy','copy-page','Duplicate page',v],...(pg!==p.pages[0]?[['home','make-home','Make homepage',v],[pg.hideNav?'eye':'hide','hide-page',pg.hideNav?'Show in menu':'Hide from menu',v]]:[]),null,['trash','remove-page','Delete page',v,p.pages.length<2]]);break;
  case 'rename-page':ask('Rename page','Page name',pg.name,n=>change(()=>pg.name=n));break;
  case 'copy-page':addPage('',pg);break;
  case 'make-home':change(()=>{p.pages.splice(p.pages.indexOf(pg),1);p.pages.unshift(pg);pg.hideNav=false});break;
  case 'hide-page':change(()=>pg.hideNav=!pg.hideNav);break;
  case 'remove-page':confirmAction('Delete page?','Remove “'+pg.name+'” and all of its sections?',()=>change(()=>{p.pages.splice(p.pages.indexOf(pg),1);if(page===pg){page=p.pages[0];selected=pick()}}));break;
  case 'undo':case 'redo':history(action);break;
  case 'preview':togglePreview();break;
  case 'export':exportModal();break;
  case 'html':{
   if(!p.pages[0].sections.some(x=>!x.hidden)){el.querySelector('small').textContent='Add a visible section to the homepage first.';break}
   el.disabled=true;el.querySelector('b').textContent='Preparing website…';
   try{
    const html=await exportHTML(p,frameCSS);
    download(html,'index.html','text/html;charset=utf-8');closeModal();toast('Website file ready for download');
   }catch{el.querySelector('b').textContent='Download again';el.querySelector('small').textContent='A site asset could not load. Check your connection and retry.';el.disabled=false}
   break;
  }
  case 'backup':download(JSON.stringify({format:'ray-project-1',project:p}),((p.name||'website').toLowerCase().replace(/[^a-z0-9]+/g,'-'))+'.ray.json','application/json');closeModal();toast('Backup ready for download');break;
  case 'import':$('#import').click();break;
  case 'select':{
   const x=byId(v);if(x.hidden){remember();x.hidden=false;renderCanvas();save()}
   selectSection(v,true);renderPanel();
   if(compact())closePanel();break
  }
  case 'back':openTab('sections');revealRow();break;
  case 'edit':openTab('edit');break;
  case 'add':sectionModal();break;
  case 'insert':sectionModal(sections().indexOf(byId(v))+1);break;
  case 'add-type':closeModal();addSection(section(v),insertIndex);break;
  case 'more':{
    const n=sections().indexOf(byId(v));

    const list=[['edit','edit','Edit section'],['pages','rename-section','Rename section'],['copy','duplicate','Duplicate'],['hide','hide','Hide section',v],null,['up','move-up','Move up','',n===0],['down','move-down','Move down','',n===sections().length-1],null,['trash','delete','Delete section']];
    pop(el,list);selectSection(v);break
  }
  case 'rename-section':ask('Rename section','Section name',s.name,n=>change(()=>s.name=n));break;
  case 'move-up':case 'move-down':moveSection(i,i+(action==='move-up'?-1:1));break;
  case 'hide':change(()=>{const x=byId(v);x.hidden=!x.hidden;selected=x.hidden?pick():v;tab='sections'});break;
  case 'duplicate':addSection({...structuredClone(s),id:uid(),name:s.name+' copy',nav:false},i+1);break;
  case 'delete':change(()=>{sections().splice(i,1);selected=sections()[Math.min(i,sections().length-1)]?.id||pick();tab='sections'});toast('Section removed. Use Undo to restore it.');break;
  case 'add-item':change(()=>s.items.push(s.type==='gallery'?{title:'New project',image:'living',body:'',alt:''}:{title:'New item',body:'Add a description.'}));break;
  case 'remove-item':change(()=>s.items.splice(Number(v),1));break;
  case 'image':chooseImage(v);break;
  case 'quick-image':chooseImage(imageField(s));break;
  case 'upload':$('#upload').click();break;
  case 'pick-image':{
    const key=dialog.open?editingImage:imageField(s);
    if(!dialog.open&&key){
     const choices=key==='items.0.image'?s.items.map((item,j)=>['items.'+j+'.image',item.title||'Image '+(j+1)]):[[key,s.name]];
     modal('Use image',choices.map(([dest,name])=>btn('apply-media',ic('media',16)+'<span class="cut">Replace in '+esc(name)+'</span>','btn fullbtn',dest+'|'+v)).join('')+btn('apply-media',ic('plus',17)+'Add as a new section','btn primary fullbtn','|'+v));break
    }
    closeModal();putImage(key,v);if(compact())closePanel();break
  }
  case 'apply-media':{
   const [key,id]=v.split('|');closeModal();putImage(key,id);if(compact())closePanel();break;
  }
  case 'remove-slide':change(()=>{s.images.splice(Number(v),1);slidePos[s.id]=0});break;
  case 'palette':change(()=>p.palette=palettes[Number(v)].slice(1));break;
  case 'align':change(()=>s.align=v);break;
  case 'reset-colors':change(()=>{delete s.bg;delete s.color});break;
 }
}

document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');
 if(b&&!b.disabled){handle(b.dataset.do,b.dataset.val,b);return}
 if(!e.target.closest('#menu'))menu.hidden=true;
 if(e.target===dialog){
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
 }
});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#menu'))menu.hidden=true});
document.addEventListener('keydown',onKey);
dialog.addEventListener('submit',e=>{
 e.preventDefault();const value=e.target.querySelector('input').value.trim();
 if(value){const fn=modalAction;closeModal();fn?.(value)}
});
$('#upload').addEventListener('change',async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 const project=p,field=dialog.open?editingImage:null,id=uid();
 try{
  const image=await uploadImage(file);if(project!==p)return;
  if(field&&dialog.open){closeModal();p.uploads[id]=image;putImage(field,id);if(compact())closePanel()}
  else{change(()=>p.uploads[id]=image);toast('Image added to Media')}
 }catch(error){closeModal();toast(error.message||'This image cannot be opened.')}
});
$('#import').addEventListener('change',async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 closeModal();try{const copy=parseBackup(await file.text());openProject(copy)}catch{toast('Choose a valid Ray project backup (.ray.json).')}
});
let dragId,dropIndex,touchId,origin,dragging=false;
function dragOver(clientY){
 const rows=$$('.rowlist');
 const index=rows.findIndex(r=>{const bounds=r.getBoundingClientRect();return clientY<bounds.top+bounds.height/2});
 dropIndex=index===-1?rows.length:index;
 rows.forEach((x,i)=>{x.classList.toggle('above',i===dropIndex);x.classList.toggle('below',index===-1&&i===rows.length-1);x.classList.toggle('dragging',x.dataset.sid===dragId)});
 const scroll=panel.querySelector('.scroll'),box=scroll.getBoundingClientRect();
 if(clientY<box.top+30)scroll.scrollTop-=8;
 if(clientY>box.bottom-30)scroll.scrollTop+=8;
}
function endDrag(drop){
 const from=sections().indexOf(byId(dragId)),to=dropIndex>from?dropIndex-1:dropIndex;
 $$('.rowlist').forEach(el=>el.classList.remove('above','below','dragging'));
 dragId=touchId=null;dropIndex=undefined;dragging=false;
 if(drop&&Number.isInteger(to))moveSection(from,to);
}
panel.addEventListener('pointerdown',e=>{
 const grip=e.target.closest('.grip');if(!grip||e.button!==0)return;
 e.preventDefault();
 touchId=e.pointerId;dragId=grip.closest('.rowlist').dataset.sid;origin=e.clientY;panel.setPointerCapture(touchId);
});
panel.addEventListener('pointermove',e=>{
 if(touchId!==e.pointerId)return;
 if(Math.abs(e.clientY-origin)>5)dragging=true;if(dragging)dragOver(e.clientY);
});
panel.addEventListener('pointerup',e=>{if(e.pointerId===touchId){if(dragging)dragOver(e.clientY);endDrag(dragging)}});
panel.addEventListener('pointercancel',()=>endDrag(false));
let narrow=compact();
addEventListener('resize',()=>{
 if(compact()!==narrow){narrow=compact();folded=narrow;document.body.classList.toggle('closed',folded);renderRail();renderTools();renderPanel()}
 resize();menu.hidden=true;
});
new ResizeObserver(resize).observe(stage);
async function boot(){
 const styles=Promise.all(['site.css','edit.css'].map(k=>fetch(k).then(x=>x.text())));
 let last;
 try{
   db=await openDB();[projects,last]=await Promise.all([database(db),lastProject(db)]);
 }catch{db=null;toast('Browser storage unavailable. Export a backup to save your work.')}
 const [css,edit]=await styles;frameCSS=css;setupFrame(css,edit);
 openProject(projects.find(x=>x.id===last)||projects[0]||makeProject(),true);cacheVisuals();
}
boot().catch(error=>{console.error(error);toast('The editor could not load. Reload this page to try again.')});

