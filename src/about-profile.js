
import {getDatabase} from './firebase-client.js';
const image=document.getElementById('about-photo-image');
const fallback=document.getElementById('about-photo-initials');
const SYSTEM_ID='portfolio-profile-config';
function show(data){
 if(typeof data==='string'&&/^data:image\/(?:jpeg|png|webp);base64,/.test(data)){
  image.src=data;image.hidden=false;fallback.hidden=true;
 }else{image.hidden=true;image.removeAttribute('src');fallback.hidden=false;}
}
show('');
getDatabase().then(({db,api})=>{
 // Mirrors the collection LIST query used to show public projects. Avoid a
 // document GET on a special ID, which can be restricted by Firebase rules.
 api.onSnapshot(api.collection(db,'projects'),snapshot=>{
  const document=snapshot.docs.find(doc=>doc.id===SYSTEM_ID);
  show(document?.data()?.photoDataUrl||'');
 },error=>{
  console.warn('[About me] Firebase profile query failed:',error?.code,error?.message);
  show('');
 });
}).catch(error=>{
 console.warn('[About me] Firebase initialization failed:',error?.code,error?.message);
 show('');
});

