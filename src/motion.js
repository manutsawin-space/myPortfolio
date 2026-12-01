export const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const active=new WeakMap(),running=new Set();
motionPreference.addEventListener('change',()=>{if(motionPreference.matches)for(const animation of running)animation.cancel();});
export function cancelMotion(element){active.get(element)?.cancel();active.delete(element);}
export function animate(element,keyframes,options={}){
 if(!element)return null;cancelMotion(element);
 if(motionPreference.matches||typeof element.animate!=='function')return null;
 const animation=element.animate(keyframes,{duration:500,easing:'cubic-bezier(.16,1,.3,1)',...options});
 active.set(element,animation);running.add(animation);animation.finished.catch(()=>{}).finally(()=>{running.delete(animation);if(active.get(element)===animation)active.delete(element);});return animation;
}
export function revealRows(root){[...root.children].forEach((el,i)=>animate(el,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:400,delay:Math.min(i,6)*28}));}
export function prepareHeadings(root){
 root.querySelectorAll('.story-panel h1,.story-panel h2').forEach(heading=>{
  if(heading.dataset.motionReady||heading.id==='projects-title')return;const lines=[];let current=[];
  [...heading.childNodes].forEach(child=>{if(child.nodeName==='BR'){lines.push(current);current=[];}else current.push(child.cloneNode(true));});lines.push(current);heading.replaceChildren();
  lines.forEach(children=>{const clip=document.createElement('span'),inner=document.createElement('span');clip.className='heading-line';inner.className='heading-line-inner';inner.append(...children);clip.append(inner);heading.append(clip);});heading.dataset.motionReady='true';
 });
}
export function revealScene(panel,direction=1){
 panel.querySelectorAll('.heading-line-inner').forEach((line,i)=>animate(line,[{transform:`translateY(${direction*112}%)`,opacity:.4},{transform:'translateY(0)',opacity:1}],{duration:780,delay:70+i*70}));
 let order=0;for(const child of panel.children){if(child.matches('h1,h2,.project-scroll'))continue;animate(child,[{opacity:0,transform:`translateY(${direction*15}px)`},{opacity:1,transform:'translateY(0)'}],{duration:600,delay:Math.min(order++,5)*55});}
 if(panel.querySelector('.project-list'))revealRows(panel.querySelector('.project-list'));
}
export async function closeAnimation(element){const a=animate(element,[{opacity:1,transform:'translateY(0) scale(1)'},{opacity:0,transform:'translateY(10px) scale(.99)'}],{duration:200,easing:'cubic-bezier(.4,0,1,1)'});if(a)await a.finished.catch(()=>{});}

