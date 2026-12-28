export const uid=()=> 'r'+crypto.randomUUID().replaceAll('-','').slice(0,14);
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const get=(s,key)=>key.split('.').reduce((v,k)=>v?.[k],s);
export const set=(s,key,v)=>{const a=key.split('.'),k=a.pop();(a.length?get(s,a.join('.')):s)[k]=v};
export const assets={
 living:['living.webp','Sunlit living room'], arch:['room-0.webp','Plaster archway'], dining:['room-1.webp','Oak dining room'], kitchen:['room-2.webp','Stone kitchen'], suite:['room-3.webp','Linen bedroom'],
 orbit:['orbit.svg','Blue waves'], flower:['flower.svg','Lime bloom'], fold:['fold.svg','Folded paper'], sunset:['sunset.svg','Sunset stripes']
};
export const imageUrl=(p,key)=>assets[key]?'media/'+assets[key][0]:p.uploads[key]?.data||'';
export const palettes=[
 ['Ivory','#ffffff','#24231f','#f7f5ef','#262521'],['Lavender','#faf8ff','#20183d','#eae4ff','#6446dd'],['Forest','#faf9f5','#182823','#e1e9dd','#264c40'],
 ['Ocean','#f9fbff','#112245','#e6eefc','#1351c7'],['Dusk','#19191d','#fafaf9','#27272e','#d4baff'],['Poppy','#fff8ed','#2f1b15','#ffe7cf','#b12411']
];
export const fonts={classic:'Classic serif',editorial:'Cormorant',modern:'DM Sans',system:'Clean sans',mono:'Monospace'};
export const sectionNames={header:'Header',hero:'Hero',about:'About',gallery:'Gallery',services:'Services',contact:'Contact',footer:'Footer',text:'Text',image:'Image',quote:'Testimonial',button:'Button',faq:'FAQ',spacer:'Spacer'};
export function section(type, options={}){
 const presets={
 header:{title:'Your brand',button:'Get in touch',link:'@contact',mark:false,links:true,home:false},
 hero:{kicker:'WELCOME',title:'Make it yours.',accent:'',body:'',button:'Learn more',link:'@next',images:['living'],shade:25,size:100,position:50,align:'left',height:52},
 about:{kicker:'ABOUT US',title:'Our story',body:'Share what inspired you to start, what you do today, and why it matters to the people you serve.',image:'arch',alt:'',reverse:false,button:'',link:'@next',nav:true},
 gallery:{title:'Selected work',nav:true,tone:'soft',items:['dining','kitchen','suite'].map((image,i)=>({image,title:'Project '+(i+1),body:'',alt:''}))},
 services:{title:'Our services',nav:true,items:[{title:'Consultation',body:'We listen to your ideas and build a clear plan around your priorities.'},{title:'Design',body:'We develop a concept, refine the details and share options with you.'},{title:'Delivery',body:'We coordinate each step and stay with you through the final handover.'}]},
 contact:{title:'Let’s talk.',body:'Have a project in mind? Get in touch.',button:'hello@example.com',link:'mailto:hello@example.com',tone:'accent',align:'center'},
 footer:{title:'© Your brand',button:'Back to top',link:'@top'},
 text:{kicker:'',title:'A new chapter',body:'Click this text to write your own story.',align:'left',button:'',link:'@next'},
 image:{image:'dining',alt:'',body:'',full:false},
 quote:{title:'“They listened carefully and turned a rough idea into something that felt entirely our own.”',body:'Alex, client',tone:'soft',align:'center'},
 button:{button:'Get in touch',link:'@contact',align:'center'},
 faq:{title:'Common questions',items:[{title:'How do I get started?',body:'Send us a short note about your idea and we’ll arrange a call.'},{title:'How long does a project take?',body:'Timing depends on the scope. We share a schedule before work begins.'}]},
 spacer:{height:8}
 };
 return {id:uid(),type,name:sectionNames[type],tone:'plain',align:'left',...presets[type],...options};
}
export const templates=[
 ['blank','Blank site','Start from scratch'],['forma','Forma Studio','Interior design'],['wave','Orbit','Startup'],['fresh','Bloom Studio','Creative portfolio'],['paper','Ari Lane','Personal site']
];
export function makeProject(template='forma'){
 const p={id:uid(),name:templates.find(t=>t[0]===template)[1],description:'',palette:palettes[0].slice(1),font:'classic',radius:48,scale:100,uploads:{},pages:[{id:uid(),name:'Home',sections:[]}]};
 const add=(key,values)=>p.pages[0].sections.push(section(key,values));
 if(template==='blank'){p.name='Untitled website';return p;}
 if(template==='forma'){
   add('header',{title:'Forma',mark:true,home:true});
   add('hero',{kicker:'INTERIOR DESIGN STUDIO',title:'Spaces with',accent:'intention.',button:'View projects',link:'@gallery',images:['living','dining','kitchen'],shade:14});
   add('about',{kicker:'ABOUT US',title:'Design that feels like home.',body:'Forma is an interior design studio drawn to natural materials, soft light and spaces that age beautifully. We design each home around the people who live there.',button:'Our services',link:'@services'});
   add('gallery',{name:'Projects',title:'Selected projects',items:[{image:'dining',title:'Oak House',body:'Dining room',alt:'Oak dining table and pendant light'},{image:'kitchen',title:'Ridge Residence',body:'Kitchen',alt:'Warm oak and stone kitchen'},{image:'suite',title:'Hill House',body:'Bedroom',alt:'Light-filled bedroom with linen bedding'}]});
   add('services',{title:'Our services',items:[{title:'Interior design',body:'Floor plans, lighting and materials chosen for your daily routine.'},{title:'Furniture selection',body:'A mix of bespoke pieces, vintage finds and objects you already love.'},{title:'Styling',body:'Art, textiles and the finishing touches that make a room your own.'}]});
   add('contact',{title:'Let’s shape your space.',body:'Tell us about your project.',button:'hello@forma.example',link:'mailto:hello@forma.example'});
 }else if(template==='wave'){
   p.palette=palettes[3].slice(1);p.radius=10;p.font='modern';
   add('header',{title:'Orbit',button:'Request access'});
   add('hero',{kicker:'ORBIT FOR TEAMS',title:'Make space for\nfocused work.',button:'Explore features',images:['orbit'],shade:5});
   add('services',{title:'One shared workspace',name:'Features',items:[{title:'Plan your week',body:'Organize priorities and see who owns each step.'},{title:'Track progress',body:'Follow updates across all your projects in one view.'},{title:'Stay in sync',body:'Leave feedback right where the work happens.'}]});
   add('faq',{tone:'soft'});add('contact',{title:'Try Orbit with your team.'});
 }else if(template==='fresh'){
   p.palette=['#fffcf6','#191822','#eee9ff','#212022'];p.font='modern';p.radius=4;
   add('header',{title:'Bloom®'});
   add('hero',{kicker:'INDEPENDENT CREATIVE STUDIO',title:'Identities\nin bloom.',images:['flower'],shade:0,button:'Explore work',link:'@gallery'});
   add('gallery',{name:'Work',items:['fold','flower','sunset'].map((image,i)=>({image,title:['Paper trail','Botanical','Daybreak'][i],body:['Brand strategy','Art direction','Packaging'][i],alt:''}))});
   add('about',{image:'orbit',title:'Small team, big ideas.',body:'We work with founders to give their brands a visual voice, from the first sketch to launch.'});add('contact');
 }else{
   p.palette=palettes[5].slice(1);p.font='editorial';p.radius=0;
   add('header',{title:'Ari Lane'});
   add('text',{kicker:'WRITER & EDITOR',title:'Hello, I’m Ari.',body:'I write about cities, the people who build them and the places we call home.',align:'center',button:'Work with me',link:'@contact',tone:'soft'});
   add('about',{kicker:'BACKGROUND',title:'Stories from the city',body:'I’m an independent journalist working across print and digital publications. My work brings architecture and everyday life together.',image:'sunset',reverse:true});
   add('contact',{title:'Send me a note.'});
 }
 add('footer',{title:'© '+p.name});
 return p;
}
export function href(p,page,s){
 const link=s.link?.trim()||'';
 const others=page.sections.filter(x=>!x.hidden);
 const dest=link==='@next'?others[others.indexOf(s)+1]:link.startsWith('@')?others.find(x=>x.type===link.slice(1)):null;
 if(dest)return '#'+dest.id;
 if(link==='@contact')return '#'+(p.pages.flatMap(x=>x.sections).find(x=>x.type==='contact'&&!x.hidden)?.id||page.id);
 if(link.startsWith('@'))return '#'+page.id;
 if(link.startsWith('#'))return p.pages.some(x=>x.id===link.slice(1)||x.sections.some(y=>y.id===link.slice(1)&&!y.hidden))?link:'#'+page.id;
 if(/^(https?:\/\/|mailto:|tel:)/i.test(link))return link;
 if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(link))return 'mailto:'+link;
 if(/^[\w-]+(?:\.[\w-]+)+(?:[/?#]|$)/.test(link))return 'https://'+link;
 return '#'+page.id;
}

