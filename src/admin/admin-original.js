import { getOwnerAuth,getDatabase,authMessage } from '../firebase-client.js';
import { ownerEmail } from '../owner-config.js';
import { CATEGORIES,SEED_PROJECTS,SAVED_PROJECTS,mergeProjects,sortProjects,safeURL,canonicalURL,validateProject } from '../project-data.js';
import { node,append } from '../dom.js';
import { animate,closeAnimation,revealRows } from '../motion.js';
const $=s=>document.querySelector(s),state={owner:false,live:false,raw:[],all:mergeProjects(SAVED_PROJECTS),editing:null,pending:new Set(),dirty:false,saving:false};
let authContext,dbContext,unsubscribe,unsubscribeAuth,confirmResolve,confirmActionBusy=false,toastTimer,initialized=false;
function isOwner(user){return !!user&&user.email?.toLowerCase()===ownerEmail.toLowerCase()&&user.emailVerified===true&&user.providerData?.some(p=>p.providerId==='google.com');}
function toast(text,error=false){clearTimeout(toastTimer);const item=node('div','toast'+(error?' error':''),text);$('#admin-toast').replaceChildren(item);animate(item,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:300});toastTimer=setTimeout(()=>item.remove(),4500);}
function authorize(){if(!state.owner||!isOwner(authContext?.auth.currentUser))throw new Error('owner-required');if(!state.live||!dbContext)throw new Error('database-not-ready');}
function message(error){if(error?.message==='owner-required')return 'กรุณาเข้าสู่ระบบด้วยบัญชีเจ้าของอีกครั้ง';if(error?.message==='database-not-ready')return 'รอการเชื่อมต่อข้อมูลสดก่อนทำรายการ';return authMessage(error);}
function setConnection(text,kind='loading'){$('#connection-status').textContent=text;$('#connection-status').dataset.state=kind;}
async function checkDomain(){
 $('#check-domain').disabled=true;try{const r=await fetch('/api/portfolio?action=auth-status&v='+Date.now(),{cache:'no-store'});const data=await r.json();$('#domain-help').hidden=data.primaryAuthorized!==false;if(data.primaryAuthorized===false)$('#login-message').textContent='โดเมนหลักยังไม่ได้รับอนุญาตให้เข้าสู่ระบบ';}catch{}finally{$('#check-domain').disabled=false;}
}
function provider(){const p=new authContext.api.GoogleAuthProvider();p.setCustomParameters({login_hint:ownerEmail,prompt:'select_account'});return p;}
async function signIn(redirect=false){
 if(!authContext)return;$('#google-login-btn').disabled=$('#google-redirect-btn').disabled=true;$('#login-message').textContent=redirect?'กำลังเปิด Google…':'กำลังเปิดหน้าต่าง Google…';
 try{const api=authContext.api,auth=authContext.auth;
  if(redirect){await api.signInWithRedirect(auth,provider());return;}
  try{const result=await api.signInWithPopup(auth,provider());if(!isOwner(result.user)){await api.signOut(auth);$('#login-message').textContent='บัญชีนี้ไม่มีสิทธิ์จัดการ Portfolio';}}
  catch(error){if(error.code==='auth/popup-blocked'||error.code==='auth/operation-not-supported-in-this-environment'){await api.signInWithRedirect(auth,provider());return;}throw error;}
 }catch(error){$('#login-message').textContent=authMessage(error);if(error.code==='auth/unauthorized-domain')checkDomain();}finally{$('#google-login-btn').disabled=$('#google-redirect-btn').disabled=false;}
}
async function initialize(){
 if(initialized)return;initialized=true;$('#auth-retry').hidden=true;
 try{authContext=await getOwnerAuth();$('#google-login-btn').disabled=$('#google-redirect-btn').disabled=false;$('#login-message').textContent='';unsubscribeAuth?.();
  unsubscribeAuth=authContext.api.onAuthStateChanged(authContext.auth,async user=>{
   state.owner=isOwner(user);
   if(user&&!state.owner){await authContext.api.signOut(authContext.auth);$('#login-message').textContent='บัญชีนี้ไม่มีสิทธิ์จัดการ Portfolio';}
   $('#login-view').hidden=state.owner;$('#dashboard').hidden=!state.owner;
   if(state.owner){$('#owner-name').textContent=(user.displayName||'OWNER').split(' ')[0].toUpperCase();animate($('#dashboard'),[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],{duration:450});connectData();}
   else{unsubscribe?.();state.live=false;if($('#project-editor').open)$('#project-editor').close();}
  });
  authContext.api.getRedirectResult(authContext.auth).catch(error=>{$('#login-message').textContent=authMessage(error);});
 }catch(error){$('#login-message').textContent=message(error);$('#auth-retry').hidden=false;initialized=false;}
}
async function connectData(){
 setConnection('กำลังเชื่อมต่อข้อมูลสด…');render();
 try{dbContext=await getDatabase();unsubscribe?.();unsubscribe=dbContext.api.onSnapshot(dbContext.api.collection(dbContext.db,'projects'),snapshot=>{
  state.raw=snapshot.docs.map(d=>({...d.data(),id:d.id,seed:false}));state.all=mergeProjects(state.raw);state.live=true;$('#dashboard-error').hidden=true;setConnection('เชื่อมต่อข้อมูลสดแล้ว','live');$('#new-project').disabled=$('#export-projects').disabled=$('#refresh-previews').disabled=false;render();
 },error=>{state.live=false;setConnection('เชื่อมต่อฐานข้อมูลไม่ได้','error');$('#dashboard-error').hidden=false;$('#dashboard-error').textContent=message(error);$('#new-project').disabled=$('#export-projects').disabled=$('#refresh-previews').disabled=true;render();});}
 catch(error){setConnection('ยังไม่พร้อมใช้งาน','error');$('#dashboard-error').hidden=false;$('#dashboard-error').textContent=message(error);}
}
function render(){
 $('#stat-all').textContent=state.all.length;$('#stat-visible').textContent=state.all.filter(p=>!p.hidden).length;$('#stat-hidden').textContent=state.all.filter(p=>p.hidden).length;
 const category=$('#category-filter').value;$('#category-filter').replaceChildren();const all=node('option','','ทุกหมวดหมู่');all.value='all';$('#category-filter').append(all);[...new Set(state.all.map(p=>p.category).filter(Boolean))].sort().forEach(c=>{const o=node('option','',c);o.value=c;$('#category-filter').append(o);});$('#category-filter').value=[...$('#category-filter').options].some(o=>o.value===category)?category:'all';
 const query=$('#admin-search').value.trim().toLocaleLowerCase('th'),visibility=$('#visibility-filter').value;
 const items=sortProjects(state.all).filter(p=>(visibility==='all'||(visibility==='hidden')===!!p.hidden)&&($('#category-filter').value==='all'||p.category===$('#category-filter').value)&&(!query||`${p.title} ${p.url} ${p.description||''}`.toLocaleLowerCase('th').includes(query)));
 const list=$('#admin-project-list');list.replaceChildren();
 items.forEach((p,i)=>{
  const row=node('article','admin-project-row');row.dataset.id=p.id;const info=node('div','admin-project-info');append(info,node('span','row-index mono',String(i+1).padStart(2,'0')),node('h3','',p.title),node('p','',p.description||new URL(p.url).hostname));const meta=node('div','row-meta');append(meta,node('span','pill',p.category),node('span','pill '+(p.hidden?'is-hidden':'is-visible'),p.hidden?'ซ่อนอยู่':'กำลังแสดง'));if(p.featured)meta.append(node('span','pill pinned','ปักไว้ก่อน'));
  const controls=node('div','row-actions');
  for(const [label,title,action] of [['แก้ไข','แก้ไข '+p.title,()=>openEditor(p)],[p.hidden?'แสดง':'ซ่อน',(p.hidden?'แสดง ':'ซ่อน ')+p.title,()=>toggleHidden(p)],['เปิดลิงก์','เปิด '+p.title,()=>window.open(p.url,'_blank','noopener,noreferrer')],['รีเฟรชภาพ','ถ่ายภาพตัวอย่างใหม่สำหรับ '+p.title,()=>refreshOnePreview(p)],['ลบ','ลบ '+p.title,()=>requestDelete(p)]]){const b=node('button','row-action'+(label==='ลบ'?' delete':label==='รีเฟรชภาพ'?' refresh-preview':''),label);b.type='button';b.setAttribute('aria-label',title);b.disabled=!state.live||state.pending.has(p.id);b.addEventListener('click',action);controls.append(b);}
  append(row,info,meta,controls);list.append(row);
 });
 if(!items.length){const empty=node('div','admin-empty');append(empty,node('span','empty-mark','✳'),node('h3','','ยังไม่พบโปรเจกต์ในมุมมองนี้'),node('p','','ลองเปลี่ยนคำค้นหาหรือเลือกทุกสถานะ'));list.append(empty);}
 $('#admin-results').textContent=`${items.length} OF ${state.all.length} PROJECTS`;revealRows(list);
}
function formData(){const f=$('#editor-form');return {title:f.elements.title.value.trim(),url:f.elements.url.value.trim(),description:f.elements.description.value.trim(),category:f.elements.category.value,featured:f.elements.featured.checked,hidden:f.elements.hidden.checked};}
function editorState(){const p=formData();$('#description-count').textContent=p.description.length;$('#url-preview').textContent=safeURL(p.url)?'↗ '+new URL(p.url).hostname:'ใช้ลิงก์ HTTPS ของโปรเจกต์';}
function openEditor(project=null){
 try{authorize();}catch(error){toast(message(error),true);return;}state.editing=project;state.dirty=false;const f=$('#editor-form');f.reset();$('#editor-fields').disabled=false;$('#save-project').disabled=false;$('#editor-error').hidden=true;$('#editor-title').textContent=project?'Make it better.':'A new idea.';
 f.elements.title.value=project?.title||'';f.elements.url.value=project?.url||'';f.elements.description.value=project?.description||'';f.elements.category.value=project?.category||'Web App';f.elements.featured.checked=!!project?.featured;f.elements.hidden.checked=!!project?.hidden;editorState();$('#project-editor').showModal();animate($('#project-editor'),[{opacity:0,transform:'translateX(30px)'},{opacity:1,transform:'translateX(0)'}],{duration:400});requestAnimationFrame(()=>f.elements.title.focus());
}
function confirm(title,description,label='ยืนยัน'){if(confirmResolve)confirmResolve(false);$('#confirm-title').textContent=title;$('#confirm-description').textContent=description;$('#confirm-action').textContent=label;$('#confirm-dialog').showModal();animate($('#confirm-dialog'),[{opacity:0,transform:'translateY(15px) scale(.97)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:300});return new Promise(resolve=>{confirmResolve=resolve;});}
async function closeEditor(){if(state.saving)return;if(state.dirty&&!await confirm('ยังมีสิ่งที่ยังไม่บันทึก','ต้องการปิดฟอร์มและทิ้งการแก้ไขครั้งนี้หรือไม่?','ทิ้งการแก้ไข'))return;await closeAnimation($('#project-editor'));$('#project-editor').close();state.dirty=false;state.editing=null;}
function documentData(project){return {title:project.title,description:project.description||'',url:safeURL(project.url),category:project.category||'Other',featured:!!project.featured,hidden:!!project.hidden};}
async function writeProject(project,changes){
 authorize();const {api,db}=dbContext,ref=api.doc(db,'projects',project.id),raw=state.raw.find(p=>p.id===project.id);
 if(raw)await api.updateDoc(ref,{...changes,updatedAt:api.serverTimestamp()});else await api.setDoc(ref,{...documentData(project),...changes,createdAt:api.serverTimestamp(),updatedAt:api.serverTimestamp()});
}
async function save(event){
 event.preventDefault();if($('#save-project').disabled)return;
 try{authorize();const data=formData(),error=validateProject(data,state.all,state.editing?.id);if(error){$('#editor-error').textContent=error;$('#editor-error').hidden=false;return;}
  data.url=safeURL(data.url);state.saving=true;$('#close-editor').disabled=$('#cancel-editor').disabled=$('#logout').disabled=true;$('#save-project').disabled=true;$('#editor-fields').disabled=true;$('#save-project').textContent='กำลังบันทึก…';
  if(state.editing)await writeProject(state.editing,data);else await dbContext.api.addDoc(dbContext.api.collection(dbContext.db,'projects'),{...data,createdAt:dbContext.api.serverTimestamp(),updatedAt:dbContext.api.serverTimestamp()});
  state.dirty=false;await closeAnimation($('#project-editor'));$('#project-editor').close();toast('บันทึกโปรเจกต์แล้ว · Portfolio จะอัปเดตอัตโนมัติ');
 }catch(error){$('#editor-error').textContent=message(error);$('#editor-error').hidden=false;}
 finally{state.saving=false;$('#close-editor').disabled=$('#cancel-editor').disabled=$('#logout').disabled=false;$('#save-project').disabled=false;$('#editor-fields').disabled=false;$('#save-project').textContent='บันทึกโปรเจกต์ ↗';}
}
async function toggleHidden(project){
 if(state.pending.has(project.id))return;state.pending.add(project.id);render();try{await writeProject(project,{hidden:!project.hidden});toast(project.hidden?'นำโปรเจกต์กลับมาแสดงแล้ว':'ซ่อนโปรเจกต์แล้ว · สามารถนำกลับมาแสดงได้');}catch(error){toast(message(error),true);}finally{state.pending.delete(project.id);render();}
}
async function requestDelete(project){
 const seed=SEED_PROJECTS.find(p=>p.id===project.id||canonicalURL(p.url)===canonicalURL(project.url));
 const title=seed?'นำรายการออกจาก Portfolio?':'ลบโปรเจกต์นี้?';const description=seed?`“${project.title}” จะถูกนำออกจากหน้ารวม โดยยังเก็บข้อมูลสำหรับนำกลับมาแสดงภายหลัง`:`ต้องการลบ “${project.title}” ใช่หรือไม่? การลบย้อนกลับจากหน้านี้ไม่ได้ หากต้องการเก็บข้อมูลไว้ ให้ใช้ปุ่มซ่อนแทน`;
 if(!await confirm(title,description,seed?'นำออกจากหน้ารวม':'ลบโปรเจกต์'))return;
 state.pending.add(project.id);render();
 try{authorize();if(seed){await writeProject(project,{hidden:true});}else await dbContext.api.deleteDoc(dbContext.api.doc(dbContext.db,'projects',project.id));toast(seed?'นำโปรเจกต์ออกจากหน้ารวมแล้ว':'ลบโปรเจกต์แล้ว');}catch(error){toast(message(error),true);}finally{state.pending.delete(project.id);render();}
}
async function refreshOnePreview(project){if(state.pending.has(project.id))return;state.pending.add(project.id);render();try{await writeProject(project,{previewRefreshAt:Date.now()});toast('ส่งคำขอรีเฟรชภาพแล้ว · ภาพใหม่อาจใช้เวลาสักครู่');}catch(error){toast(message(error),true);}finally{state.pending.delete(project.id);render();}}
async function refreshAllPreviews(){const button=$('#refresh-previews');try{authorize();button.disabled=true;button.textContent='กำลังส่งคำขอ…';const projects=state.all.filter(p=>!p.hidden&&safeURL(p.url));const stamp=Date.now();const results=await Promise.allSettled(projects.map((p,i)=>writeProject(p,{previewRefreshAt:stamp+i})));const failed=results.filter(r=>r.status==='rejected').length;if(failed)toast('รีเฟรชสำเร็จ '+(projects.length-failed)+' โปรเจกต์; ไม่สำเร็จ '+failed,true);else toast('ส่งคำขอรีเฟรช '+projects.length+' โปรเจกต์แล้ว · ภาพใหม่อาจใช้เวลาสักครู่');}catch(error){toast(message(error),true);}finally{button.disabled=!state.live;button.textContent='↻ Refresh previews';}}
function exportBackup(){try{authorize();const backup={format:'manutsawin-projects-v1',projectId:'project-hub-d43bd',exportedAt:new Date().toISOString(),documents:state.raw};const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Manutsawin_Projects_'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('ส่งออกข้อมูลสำรองแล้ว');}catch(error){toast(message(error),true);}}
CATEGORIES.forEach(c=>{const o=node('option','',c);o.value=c;$('#editor-form').elements.category.append(o);});
$('#google-login-btn').addEventListener('click',()=>signIn());$('#google-redirect-btn').addEventListener('click',()=>signIn(true));$('#auth-retry').addEventListener('click',initialize);$('#check-domain').addEventListener('click',checkDomain);$('#new-project').addEventListener('click',()=>openEditor());$('#export-projects').addEventListener('click',exportBackup);$('#refresh-previews').addEventListener('click',refreshAllPreviews);$('#logout').addEventListener('click',async()=>{try{await authContext.api.signOut(authContext.auth);toast('ออกจากระบบแล้ว');}catch(error){toast(message(error),true);}});
$('#admin-search').addEventListener('input',render);$('#visibility-filter').addEventListener('change',render);$('#category-filter').addEventListener('change',render);$('#editor-form').addEventListener('submit',save);$('#editor-form').addEventListener('input',()=>{state.dirty=true;editorState();});$('#editor-form').addEventListener('change',()=>{state.dirty=true;editorState();});$('#close-editor').addEventListener('click',closeEditor);$('#cancel-editor').addEventListener('click',closeEditor);$('#project-editor').addEventListener('cancel',e=>{e.preventDefault();closeEditor();});
function finishConfirm(value){$('#confirm-dialog').close();const resolve=confirmResolve;confirmResolve=null;resolve?.(value);}
$('#confirm-action').addEventListener('click',()=>finishConfirm(true));$('#confirm-cancel').addEventListener('click',()=>finishConfirm(false));$('#confirm-dialog').addEventListener('cancel',e=>{e.preventDefault();finishConfirm(false);});
window.addEventListener('beforeunload',e=>{if(state.dirty&&$('#project-editor').open){e.preventDefault();e.returnValue='';}});window.addEventListener('pagehide',e=>{if(!e.persisted){unsubscribe?.();unsubscribeAuth?.();}});
checkDomain();initialize();

