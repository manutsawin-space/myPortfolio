
import {getOwnerAuth,getDatabase} from '../firebase-client.js';
import {ownerEmail} from '../owner-config.js';

const SYSTEM_ID='portfolio-profile-config';
const el=id=>document.getElementById(id);
let authContext=null,dbContext=null,owner=false,saved='',draft='',busy=false,photoExists=false,readFailed=false;

function authorized(user){
 return !!user && user.email?.toLowerCase()===ownerEmail.toLowerCase()
 && user.emailVerified===true && user.providerData?.some(p=>p.providerId==='google.com');
}
function status(message,isError=false){
 const node=el('apple-photo-status');if(!node)return;
 node.textContent=message;node.dataset.error=String(isError);
}
function errorDetail(e){
 const code=String(e?.code||'unknown');
 const detail=String(e?.message||'').replace(/\s+/g,' ').slice(0,220);
 return code+(detail?': '+detail:'');
}
function preview(data){
 const img=el('apple-photo-image'),fallback=el('apple-photo-empty');
 const valid=typeof data==='string'&&/^data:image\/(?:jpeg|png|webp);base64,/.test(data);
 if(valid){img.src=data;img.hidden=false;fallback.hidden=true;}
 else{img.hidden=true;img.removeAttribute('src');fallback.hidden=false;}
}
function updateActions(){
 el('apple-photo-picker').disabled=busy;
 el('apple-photo-save').disabled=busy||!draft;
 el('apple-photo-remove').disabled=busy||!saved;
}
async function database(){
 if(!dbContext)dbContext=await getDatabase();
 return dbContext;
}
function toggle(show){
 const overlay=el('apple-photo-overlay');overlay.hidden=!show;
 document.body.style.overflow=show?'hidden':'';
 if(show){el('apple-photo-x').focus();load();}
 else{draft='';preview(saved);status('');el('apple-photo-picker').value='';}
}
async function load(){
 busy=true;updateActions();status('Loading your photo…');
 try{
  const {api,db}=await database();
  // Use the same Firestore LIST operation as the project editor. Some rules
  // permit collection queries but deny GET for an absent/special document.
  const snapshot=await api.getDocs(api.collection(db,'projects'));
  const profile=snapshot.docs.find(doc=>doc.id===SYSTEM_ID);
  photoExists=Boolean(profile);
  saved=profile?.data()?.photoDataUrl||'';
  readFailed=false;draft='';preview(saved);
  status(saved?'Your photo is ready. Choose a new photo to replace it.':'No photo yet. Choose a photo and save it.');
 }catch(e){
  readFailed=true;
  // Still allow the verified owner to select and attempt to publish a photo.
  saved='';photoExists=false;preview('');draft='';
  status('Could not load the photo ('+errorDetail(e)+'). You can still choose an image and try saving it.',true);
  console.warn('[Portfolio photo] Firebase project-list read failed:',e?.code,e?.message);
 }finally{busy=false;updateActions();}
}
async function compress(file){
 if(!file||(!file.type.startsWith('image/')&&!/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)))throw Error('Please choose a JPG, PNG, WebP, or HEIC photo.');
 if(file.size>20*1024*1024)throw Error('The photo must be smaller than 20 MB.');
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();
  await new Promise((resolve,reject)=>{
   image.onload=resolve;image.onerror=()=>reject(new Error('Cannot decode this photo. Try JPG or PNG.'));image.src=url;
  });
  if(!image.naturalWidth||!image.naturalHeight)throw Error('The image appears empty.');
  let width=1100,quality=.82;
  for(let attempt=0;attempt<11;attempt++){
   const ratio=Math.min(1,width/Math.max(image.naturalWidth,image.naturalHeight));
   const canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));
   canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
   const context=canvas.getContext('2d');if(!context)throw Error('Image processing is not available.');
   context.drawImage(image,0,0,canvas.width,canvas.height);
   let result=canvas.toDataURL('image/webp',quality);
   if(!result.startsWith('data:image/webp,'))result=canvas.toDataURL('image/jpeg',quality);
   if(result.length<=390000)return result;
   width=Math.max(270,Math.round(width*.8));quality=Math.max(.5,quality-.035);
  }
  throw Error('Unable to shrink this photo enough. Try a smaller image.');
 }finally{URL.revokeObjectURL(url);}
}
async function choose(file){
 if(!file)return;
 busy=true;updateActions();status('Optimizing your image…');
 try{draft=await compress(file);preview(draft);status('Photo is ready. Click Save photo to publish it.');}
 catch(e){draft='';preview(saved);status(e?.message||'Unable to process the image.',true);}
 finally{busy=false;updateActions();}
}
async function save(remove=false){
 const user=authContext?.auth.currentUser;
 if(!authorized(user))return status('Sign in with the verified owner account first.',true);
 if(!remove&&!draft)return;
 busy=true;updateActions();status(remove?'Removing photo…':'Saving your photo…');
 try{
  const {api,db}=await database(),ref=api.doc(db,'projects',SYSTEM_ID);
  if(remove){
   await api.setDoc(ref,{photoDataUrl:api.deleteField(),updatedAt:api.serverTimestamp()},{merge:true});
   saved='';photoExists=true;
  }else{
   const data={
    title:'Portfolio profile',description:'Hidden profile image settings.',
    url:'https://manutsawin.vercel.app/about/',category:'Other',
    featured:false,hidden:true,photoDataUrl:draft,
    updatedAt:api.serverTimestamp()
   };
   await api.setDoc(ref,data,{merge:true});
   saved=draft;photoExists=true;
  }
  draft='';preview(saved);el('apple-photo-picker').value='';
  status(remove?'Photo removed.':'Photo saved. It should now appear on About me.');
 }catch(e){
  const detail=errorDetail(e);
  const hint=e?.code==='permission-denied'
   ?' Firestore rules block this write. The owner needs create/update permission on projects/'+SYSTEM_ID+'.'
   :'';
  status('Save failed ('+detail+').'+hint,true);
  console.error('[Portfolio photo] Firebase write failed:',e?.code,e?.message);
 }finally{busy=false;updateActions();}
}
function init(){
 const header=document.querySelector('.workspace-header');if(!header)return;
 const trigger=document.createElement('button');
 trigger.id='apple-profile-trigger';trigger.type='button';trigger.hidden=true;
 trigger.textContent='About photo';
 const back=header.querySelector('.back-link');
 header.insertBefore(trigger,back||null);
 const overlay=document.createElement('div');
 overlay.id='apple-photo-overlay';overlay.className='apple-photo-overlay';overlay.hidden=true;
 overlay.innerHTML='<section class="apple-photo-dialog" role="dialog" aria-modal="true" aria-labelledby="apple-photo-title">'+
 '<div class="apple-photo-heading"><div><p class="apple-photo-eyebrow">PROFILE SETTINGS</p><h2 id="apple-photo-title">About me photo</h2></div><button id="apple-photo-x" class="apple-photo-x" type="button" aria-label="Close">×</button></div>'+
 '<div class="apple-photo-preview"><img id="apple-photo-image" alt="Photo preview" hidden><span id="apple-photo-empty" class="apple-photo-empty">MS.</span></div>'+
 '<p class="apple-photo-description">Add your own portrait to the About me page. Choose an image and save it to your portfolio.</p>'+
 '<div class="apple-photo-controls"><label class="apple-photo-file">Choose image<input id="apple-photo-picker" type="file" accept="image/*"></label>'+
 '<button id="apple-photo-save" type="button" class="apple-photo-save" disabled>Save photo</button>'+
 '<button id="apple-photo-remove" type="button" class="apple-photo-remove" disabled>Remove</button></div>'+
 '<p class="apple-photo-status" id="apple-photo-status" role="status" aria-live="polite"></p></section>';
 document.body.append(overlay);
 trigger.addEventListener('click',()=>{if(owner)toggle(true);});
 el('apple-photo-x').addEventListener('click',()=>toggle(false));
 overlay.addEventListener('click',e=>{if(e.target===overlay)toggle(false);});
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!overlay.hidden)toggle(false);});
 el('apple-photo-picker').addEventListener('change',e=>choose(e.target.files?.[0]));
 el('apple-photo-save').addEventListener('click',()=>save(false));
 el('apple-photo-remove').addEventListener('click',()=>save(true));
 getOwnerAuth().then(ctx=>{
  authContext=ctx;
  ctx.api.onAuthStateChanged(ctx.auth,user=>{
   owner=authorized(user);trigger.hidden=!owner;
   if(!owner&&!overlay.hidden)toggle(false);
  });
 }).catch(e=>console.warn('[Portfolio photo] Firebase auth initialization failed:',e?.code||e?.message));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
else init();

