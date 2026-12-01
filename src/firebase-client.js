export const firebaseConfig = {
  apiKey: "AIzaSyC8S_5lxCRoQ56YcCYqoYjbnP2TcE43R_g",
  authDomain: "project-hub-d43bd.firebaseapp.com",
  projectId: "project-hub-d43bd",
  storageBucket: "project-hub-d43bd.firebasestorage.app",
  messagingSenderId: "150823435218",
  appId: "1:150823435218:web:c37bef787c86a067dde60b",
  measurementId: "G-7ZLSL6T96F"
};
let appPromise,dbPromise,authPromise;
const base='https://www.gstatic.com/firebasejs/10.12.5/';
export function getFirebaseApp(){return appPromise??=(async()=>{const m=await import(base+'firebase-app.js');return m.getApps().length?m.getApp():m.initializeApp(firebaseConfig);})();}
export function getDatabase(){return dbPromise??=(async()=>{const [app,api]=await Promise.all([getFirebaseApp(),import(base+'firebase-firestore.js')]);return {db:api.getFirestore(app),api};})();}
export function getOwnerAuth(){return authPromise??=(async()=>{const [app,api]=await Promise.all([getFirebaseApp(),import(base+'firebase-auth.js')]);const auth=api.getAuth(app);let persistence='local';try{await api.setPersistence(auth,api.browserLocalPersistence);}catch{try{await api.setPersistence(auth,api.browserSessionPersistence);persistence='session';}catch{await api.setPersistence(auth,api.inMemoryPersistence);persistence='memory';}}return{auth,api,persistence};})().catch(error=>{authPromise=null;throw error;});}
export function authMessage(error){
 const messages={'auth/popup-blocked':'เบราว์เซอร์บล็อกหน้าต่างเข้าสู่ระบบ ลองเข้าสู่ระบบแบบเปลี่ยนหน้า','auth/popup-closed-by-user':'คุณปิดหน้าต่างเข้าสู่ระบบแล้ว ลองใหม่ได้เลย','auth/cancelled-popup-request':'มีหน้าต่างเข้าสู่ระบบเปิดอยู่แล้ว','auth/unauthorized-domain':'โดเมนนี้ยังไม่ได้รับอนุญาตจาก Firebase Authentication','auth/operation-not-allowed':'Google Sign-in ยังไม่ได้เปิดสำหรับโปรเจกต์นี้','auth/network-request-failed':'เชื่อมต่อ Google ไม่สำเร็จ ตรวจสอบเครือข่ายแล้วลองใหม่','auth/web-storage-unsupported':'เบราว์เซอร์ไม่อนุญาตให้เก็บข้อมูลเซสชัน ลองใช้หน้าต่างเบราว์เซอร์ปกติ','permission-denied':'บัญชีนี้ไม่มีสิทธิ์ทำรายการ หรือกฎฐานข้อมูลไม่อนุญาต','unavailable':'ฐานข้อมูลยังไม่พร้อมใช้งาน กรุณาลองใหม่'};
 return messages[error?.code]||'ดำเนินการไม่สำเร็จ กรุณาลองใหม่'+(error?.code?' ('+error.code+')':'');
}

