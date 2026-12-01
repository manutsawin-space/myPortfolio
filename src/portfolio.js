import {getDatabase} from './firebase-client.js';
import {SAVED_PROJECTS,mergeProjects,sortProjects,safeURL} from './project-data.js';
const list=document.getElementById('projects'),count=document.getElementById('count');
document.getElementById('year').textContent=new Date().getFullYear();
let unsubscribe,currentSignature='',fallbackTimer,latestProjects=null;
const PREVIEW_REFRESH_MS=6*60*60*1000;
function previewBucket(){return Math.floor(Date.now()/PREVIEW_REFRESH_MS);}
function screenshotURL(project,bucket=previewBucket()){
 const target=new URL(project.url);
 target.searchParams.set('__portfolio_preview',`${bucket}-${Number(project.previewRefreshAt)||0}`);
 return 'https://image.thum.io/get/width/1200/crop/750/noanimate/'+target.href;
}
setInterval(()=>{if(latestProjects)render(latestProjects);},60*1000);
function signature(projects){return JSON.stringify([previewBucket(),projects.map(p=>[p.id,p.title,p.url,p.description,p.category,p.hidden,p.featured,p.previewRefreshAt])]);}
const iconPaths={
 web:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/>',
 mobile:'<rect x="7" y="2" width="10" height="20" rx="3"/><path d="M10 5h4M11 19h2"/>',
 tool:'<path d="M14.7 6.3a4 4 0 0 0-5-5L12 3.6 9.6 6 7.3 3.7a4 4 0 0 0 5 5L4 17a2.1 2.1 0 1 0 3 3l8.3-8.3a4 4 0 0 0-.6-5.4Z"/>',
 game:'<path d="M8.5 7h7a5.5 5.5 0 0 1 5.3 4l1 4.2a3.4 3.4 0 0 1-5.8 3.2L14.6 17H9.4L8 18.4a3.4 3.4 0 0 1-5.8-3.2l1-4.2a5.5 5.5 0 0 1 5.3-4Z"/><path d="M6 12v4M4 14h4M16.5 12.5h.01M19 15h.01"/>',
 api:'<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><path d="m8.2 7.3 2.4 8M15.8 7.3l-2.4 8M8.5 6h7"/>',
 design:'<path d="m12 2 4 8-4 12-4-12 4-8Z"/><path d="M8 10h8M12 2v8"/>',
 default:'<path d="M4 5.5h6l2 2h8v11.5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2Z"/><path d="M2 10h20"/>'
};
function projectIcon(category=''){
 const value=category.toLowerCase();let type='default';
 if(/web|site|frontend/.test(value))type='web';else if(/mobile|ios|android|app/.test(value))type='mobile';else if(/tool|utility|ระบบ|software/.test(value))type='tool';else if(/game/.test(value))type='game';else if(/api|backend|server/.test(value))type='api';else if(/design|ui|ux/.test(value))type='design';
 const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.classList.add('project-type-icon');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.setAttribute('fill','none');icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','1.7');icon.setAttribute('stroke-linecap','round');icon.setAttribute('stroke-linejoin','round');icon.innerHTML=iconPaths[type];return icon;
}
function projectFavicon(project){
 const slot=document.createElement('span');slot.className='project-icon-slot';slot.setAttribute('aria-hidden','true');
 const img=document.createElement('img');img.className='project-favicon';img.alt='';img.width=25;img.height=25;img.decoding='async';img.referrerPolicy='no-referrer';
 const url=new URL(project.url),origin=url.origin;
 const known={'monthdrop.vercel.app':'/assets/favicon.svg','uni-grade-six.vercel.app':'/app-icon.svg'};
 const paths=[known[url.hostname],'/favicon.ico','/favicon.svg','/app-icon.svg','/assets/favicon.svg','/favicon-32.png','/assets/favicon-32.png','/apple-touch-icon.png'].filter(Boolean);
 let attempt=0;const loadNext=()=>{if(attempt<paths.length){img.src=new URL(paths[attempt++],origin).href;}else{slot.replaceChildren(projectIcon(project.category));}};
 img.addEventListener('error',loadNext);loadNext();
 slot.append(img);return slot;
}
function projectPreview(project){
 const preview=document.createElement('div');preview.className='project-preview';
 const img=document.createElement('img');img.className='project-preview-image';img.alt='Preview of '+project.title;img.loading='lazy';img.decoding='async';
 const urls=[screenshotURL(project),screenshotURL(project,Math.max(0,previewBucket()-1)),'https://image.thum.io/get/width/1200/crop/750/noanimate/'+project.url];
 let attempt=0;const loadNext=()=>{if(attempt<urls.length){img.src=urls[attempt++];}else{preview.classList.add('is-fallback');preview.replaceChildren(projectFavicon(project));}};
 img.addEventListener('load',()=>img.classList.add('is-ready'));
 img.addEventListener('error',loadNext);loadNext();
 const domain=document.createElement('span');domain.className='project-preview-domain';domain.textContent=new URL(project.url).hostname.replace(/^www\./,'');
 preview.append(img,domain);return preview;
}
function render(data){
 latestProjects=data;
 const all=sortProjects(mergeProjects(data)).filter(p=>!p.hidden&&safeURL(p.url));
 const nextSignature=signature(all);if(nextSignature===currentSignature)return;currentSignature=nextSignature;
 count.textContent=all.length+' '+(all.length===1?'project':'projects');
 const fragment=document.createDocumentFragment();
 if(!all.length){let e=document.createElement('p');e.className='empty';e.textContent='No projects yet.';fragment.append(e);}
 for(const p of all){
  const a=document.createElement('a');a.className='project';a.href=p.url;a.target='_blank';a.rel='noopener noreferrer';
  a.setAttribute('aria-label','Open '+p.title+' in a new tab');
  const body=document.createElement('div');body.className='project-body';
  const head=document.createElement('div');head.className='project-head';
  const titleGroup=document.createElement('span');titleGroup.className='project-title-group';
  const title=document.createElement('span');title.className='project-title';title.textContent=p.title;
  const category=document.createElement('span');category.className='project-category';category.textContent=p.category||'Project';
  const desc=document.createElement('p');desc.className='project-description';desc.textContent=String(p.description||'').trim()||new URL(p.url).hostname;
  const arrow=document.createElement('span');arrow.className='project-arrow';arrow.textContent='↗';arrow.setAttribute('aria-hidden','true');
  titleGroup.append(projectFavicon(p),title);head.append(titleGroup,arrow);body.append(head,desc,category);a.append(projectPreview(p),body);fragment.append(a);
 }
 list.replaceChildren(fragment);list.classList.add('is-loaded');
}
const key='manutsawin.projects.v3';
let hasCache=false;
try{const cached=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(cached)){render(cached);hasCache=true;}}catch{}
if(!hasCache)fallbackTimer=setTimeout(()=>render(SAVED_PROJECTS),700);
getDatabase().then(({db,api})=>{unsubscribe=api.onSnapshot(api.collection(db,'projects'),snapshot=>{
 clearTimeout(fallbackTimer);const data=snapshot.docs.map(doc=>({...doc.data(),id:doc.id,seed:false}));render(data);
 try{localStorage.setItem(key,JSON.stringify(data));}catch{}
},()=>{clearTimeout(fallbackTimer);if(!currentSignature)render(SAVED_PROJECTS);});}).catch(()=>{clearTimeout(fallbackTimer);if(!currentSignature)render(SAVED_PROJECTS);});
window.addEventListener('pagehide',()=>unsubscribe?.());
