import {esc,href,imageUrl,get} from './model.js';
import {icon} from './icons.js';

export const fontSet={classic:'"Times New Roman",Times,serif',editorial:'Cormorant,Georgia,serif',modern:'DMSans,Arial,sans-serif',system:'Arial,sans-serif',mono:'"Courier New",monospace'};
export function theme(p){
 const [paper,ink,soft,accent]=p.palette;
 return `--paper:${paper};--ink:${ink};--soft:${soft};--accent:${accent};--onaccent:${contrast(accent)};--headline:${fontSet[p.font].replaceAll('"',"'")};--weight:${['modern','system'].includes(p.font)?700:400};--scale:${p.scale/100};--round:${p.radius}px`;
}
function contrast(hex){
 const linear=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
 return (linear[0]*.2126+linear[1]*.7152+linear[2]*.0722)>.179?'#141414':'#ffffff';
}
const mark='<svg viewBox="0 0 35 36" width="33" height="34" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 34V16a15.5 15.5 0 0 1 31 0v18M7.2 34V16a10.3 10.3 0 0 1 20.6 0v18M12.3 34V16a5.2 5.2 0 0 1 10.4 0v18M17.5 16v18"/></svg>';
export function sectionHTML(p,page,s,editing){
 const txt=(key,tag='span',cls='')=>`<${tag} class="${cls}"${editing?` data-key="${key}" contenteditable="plaintext-only" spellcheck="false"`:''}>${esc(get(s,key))}</${tag}>`;
 const photo=(key,alt='',cls='')=>`<img class="${cls}" ${editing?`data-photo="${key}"`:''} src="${esc(imageUrl(p,get(s,key)))}" alt="${esc(alt)}">`;
 const btn=s.button?`<a class="cta" href="${esc(href(p,page,s))}">${txt('button')}</a>`:'';
 const headline=s.title?txt('title','h2'):'';
 const kicker=s.kicker?`<div class="eyebrow">${txt('kicker')}</div>`:'';
 const copy=s.body?txt('body','p'):'';
 const main=kicker+headline+copy+btn;
 const out=[];
 switch(s.type){
  case 'header':{
   const links=[...(s.home||p.pages.length>1?[page]:[]),...page.sections.filter(x=>x.nav&&!x.hidden&&x!==s),...p.pages.filter(x=>x!==page&&!x.hideNav)];
   const nav=links.map(x=>`<a href="#${x.id}">${esc(x.name)}</a>`).join('');
   out.push(`<a class="logotype" href="#${p.pages[0].id}">${s.mark?mark:''}${txt('title')}</a>${s.links&&links.length?`<nav>${nav}</nav>`:''}<div class="navend">${btn}${s.links&&links.length?`<button aria-label="Menu" class="mobile-menu" aria-expanded="false">${icon('menu',22)}</button>`:''}</div>`);break;
  }
  case 'hero':{
   out.push(`<div class="slides">${s.images.map((id,i)=>photo('images.'+i,'',i===0?'visible':'')).join('')}</div><div class="shade" style="--opacity:${s.shade/100}"></div><div class="hero-copy" style="--size:${s.size/100}">${kicker}<h1>${txt('title')}${s.accent?txt('accent','em'):''}</h1>${copy}${btn}</div>`);
   if(s.images.length>1)out.push(`<div class="carousel"><div class="dots">${s.images.map((x,i)=>`<button data-slide="${i}" aria-label="Slide ${i+1}" class="${i===0?'active':''}"></button>`).join('')}</div><div class="carrows"><button data-slide="prev" aria-label="Previous image">${icon('left')}</button><button data-slide="next" aria-label="Next image">${icon('right')}</button></div></div>`);
   break;
  }
  case 'about':out.push(photo('image',s.alt),`<div class="about-copy">${main}</div>`);break;
  case 'gallery':case 'services':
   out.push(`${headline}<div class="grid" style="--cols:${Math.min(3,s.items.length)}">${s.items.map((o,i)=>`<article>${s.type==='gallery'?photo('items.'+i+'.image',o.alt):''}${txt('items.'+i+'.title','h3')}${o.body?txt('items.'+i+'.body','p'):''}</article>`).join('')}</div>`);break;
  case 'faq':out.push(headline,s.items.map((o,i)=>`<details><summary>${txt('items.'+i+'.title')}${icon('plus')}</summary>${txt('items.'+i+'.body','p')}</details>`).join(''));break;
  case 'footer':out.push(`${txt('title')}${btn}`);break;
  case 'image':out.push(photo('image',s.alt),copy);break;
  case 'spacer':break;
  default:out.push(main);
 }
 const style=`${s.bg?'--bg:'+s.bg+';':''}${s.color?'--fg:'+s.color+';':''}${s.height?'--h:'+s.height+'vw;':''}--pos:${s.position??50}%;`;
 return `<section id="${s.id}" class="block ${s.type} tone-${s.tone} ${s.align} ${s.reverse?'reverse':''} ${s.full?'full':''}" style="${esc(style)}">${out.join('')}</section>`;
}
export function bodyHTML(p,editing=false,active=p.pages[0]){
 return (editing?[active]:p.pages).map(page=>`<main class="page" id="${page.id}" ${page!==active?'hidden':''}>${page.sections.filter(x=>!x.hidden).map(s=>sectionHTML(p,page,s,editing)).join('')}</main>`).join('');
}
// This same navigation and slideshow code runs in the preview and the portable file.
export function siteRuntime(doc,preview){
 function route(id,behavior='instant'){
   const target=doc.getElementById(id)||doc.querySelector('.page');
   const page=target.closest('.page'); if(!page)return;
   if(page.hidden)behavior='instant';
   doc.querySelectorAll('.page').forEach(x=>x.hidden=x!==page);
   target.scrollIntoView({behavior,block:'start'});
 }
 function menu(header,open){
   header?.classList.toggle('open',open);
   header?.querySelector('.mobile-menu')?.setAttribute('aria-expanded',String(open));
 }
 function click(e){
   const t=e.target,slide=t.closest('[data-slide]'),toggle=t.closest('.mobile-menu'),a=t.closest('a');
   if(toggle){const header=toggle.closest('section');menu(header,!header.classList.contains('open'));return}
   doc.querySelectorAll('.header.open').forEach(x=>menu(x,false));
   if(slide){
     const area=slide.closest('section'),imgs=Array.from(area.querySelectorAll('.slides img'));
     const i=imgs.findIndex(x=>x.classList.contains('visible')),s=slide.dataset.slide;
     const j=s==='prev'?(i-1+imgs.length)%imgs.length:s==='next'?(i+1)%imgs.length:Number(s);
     imgs.forEach((x,k)=>x.classList.toggle('visible',k===j));
     area.querySelectorAll('.dots button').forEach((x,k)=>x.classList.toggle('active',k===j));return;
   }
   if(a&&!doc.body.classList.contains('editing')){
     const href=a.getAttribute('href');
     if(href.startsWith('#')){
       e.preventDefault();
       if(!preview)try{doc.defaultView.history.pushState(null,'',href)}catch{}
       route(href.slice(1),doc.defaultView.matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth');
     }else if(preview){a.target='_blank';a.rel='noopener noreferrer'}
   }
 }
 doc.addEventListener('click',click);
 if(!preview){
   const read=()=>route(doc.defaultView.location.hash.slice(1));
   doc.defaultView.addEventListener('hashchange',read);read();
 }
}
async function fetchAsset(url){
 const res=await fetch(url);if(!res.ok)throw Error('Asset missing');
 const blob=await res.blob();
 return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=reject;reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob)});
}
export async function exportHTML(p,css){
 const work=structuredClone(p),cache=new Map();
 const html=bodyHTML(work);
 const present=new Set([...html.matchAll(/src="(media\/[^"]+)"/g)].map(m=>m[1]));
 for(const match of css.matchAll(/url\((fonts\/[^)]+)\)/g))present.add(match[1]);
 await Promise.all([...present].map(async k=>cache.set(k,await fetchAsset(k))));
 const contents=html.replace(/src="(media\/[^"]+)"/g,(_,k)=>`src="${cache.get(k)}"`);
 const styles=css.replace(/url\((fonts\/[^)]+)\)/g,(_,k)=>`url(${cache.get(k)})`);
 const licenses=await Promise.all(['dm-sans','cormorant-garamond'].map(k=>fetch('fonts/'+k+'-LICENSE.txt').then(r=>r.text())));
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(p.name)}</title><meta name="description" content="${esc(p.description)}"><style>/* ${licenses.join('\n')} */\n${styles}</style></head><body style="${esc(theme(work))}">${contents}<script>(${siteRuntime.toString()})(document,false)</script></body></html>`;
}

