import {assets,section,sectionNames,fonts,uid} from './model.js';
export function openDB(){
 return new Promise((resolve,reject)=>{
   const r=indexedDB.open('ray-builder',1);
   r.onupgradeneeded=()=>r.result.createObjectStore('studio');
   r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result);
 });
}
export function database(db,state){
 return new Promise((resolve,reject)=>{
  const t=db.transaction('studio',state?'readwrite':'readonly'),store=t.objectStore('studio');
  if(state) {store.put(state.project,state.project.id);store.put(state.list,'list');store.put(state.project.id,'last');if(state.drop)store.delete(state.drop)}
  const read=!state&&store.getAll();
  t.oncomplete=()=>resolve(state?true:read.result.filter(x=>x?.pages));
  t.onerror=t.onabort=()=>reject(t.error);
 });
}
export function lastProject(db){
 return new Promise(resolve=>{const r=db.transaction('studio').objectStore('studio').get('last');r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve()});
}
export function download(data,file,type){
 const url=URL.createObjectURL(new Blob([data],{type})),link=document.createElement('a'); link.href=url;link.download=file;
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export async function uploadImage(file){
 if(!/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type))throw Error('Choose a JPG, PNG, WebP, GIF or AVIF image.');
 const img=await createImageBitmap(file);
 const canvas=document.createElement('canvas'),ratio=Math.min(1,2200/Math.max(img.width,img.height));
 canvas.width=Math.max(1,Math.round(img.width*ratio));canvas.height=Math.max(1,Math.round(img.height*ratio));
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close();
 return {name:file.name,data:canvas.toDataURL('image/webp',.9)};
}
// A backup can only contain known blocks and data, never active page code.
export function parseBackup(input){
 const source=JSON.parse(input);
 const fail=()=>{throw Error('Choose a valid Ray project backup.')};
 const color=x=>/^#[0-9a-f]{6}$/i.test(x);
 const key=x=>typeof x==='string'&&/^r[a-f0-9]{14}$/.test(x);
 const ids=new Set();
 const check=id=>{if(!key(id)||ids.has(id))fail();ids.add(id)};
 if(source?.format!=='ray-project-1')fail();
 const p=source.project;check(p.id);
 if(!Array.isArray(p.pages)||!p.pages.length||typeof p.name!=='string'||typeof p.description!=='string'||!Array.isArray(p.palette)||p.palette.length!==4||!p.palette.every(color)||!Object.hasOwn(fonts,p.font)||!Number.isFinite(p.radius)||!Number.isFinite(p.scale))fail();
 for(const [id,img] of Object.entries(p.uploads)){
  check(id);if(typeof img.data!=='string'||!/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(img.data)||typeof img.name!=='string')fail();
 }
 function imgValid(k){if(!Object.hasOwn(assets,k)&&!Object.hasOwn(p.uploads,k))fail()}
 for(const page of p.pages){
   check(page.id);if(!Array.isArray(page.sections)||typeof page.name!=='string')fail();
   for(const s of page.sections){
     check(s.id);
     if(!Object.hasOwn(sectionNames,s.type)||!['plain','accent','soft'].includes(s.tone)||!['left','center','right'].includes(s.align))fail();
     if(s.bg&&!color(s.bg)||s.color&&!color(s.color))fail();
     const def=section(s.type);
     for(const k of Object.keys(def))if(typeof s[k]!==typeof def[k])fail();
     for(const k of ['position','size','height','shade'])if(k in s&&!Number.isFinite(s[k]))fail();
     if(s.image)imgValid(s.image);
     if(s.type==='hero'){if(!Array.isArray(s.images)||!s.images.length)fail();s.images.forEach(imgValid)}
     if(def.items){
       if(!Array.isArray(s.items)||!s.items.length)fail();
       for(const item of s.items){if(typeof item.title!=='string'||typeof item.body!=='string')fail();if(s.type==='gallery')imgValid(item.image)}
     }
   }
 }
 p.id=uid();return p;
}
