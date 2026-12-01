export const SEED_PROJECTS = [
  {id:"thai-career-exam-masterclass-895208", title:"Thai Career Exam Masterclass", description:"เว็บสำหรับฝึกทำข้อสอบและทบทวนความรู้เตรียมสอบ", url:"https://thai-career-exam-masterclass-895208.vercel.app/", category:"Web App", featured:false, createdAt:7, seed:true},
  {id:"comorg-exam-lab", title:"ComOrg Exam Lab", description:"เว็บสำหรับเรียนรู้และฝึกทบทวน ComOrg", url:"https://comorg-exam-lab.vercel.app", category:"Web App", featured:true, createdAt:6, seed:true},
  {id:"psp-88823465-masterclass", title:"PSP Masterclass", description:"แหล่งเรียนรู้และฝึกทบทวน PSP", url:"https://psp-88823465-masterclass.vercel.app", category:"Web App", featured:false, createdAt:5, seed:true},
  {id:"stat-exam-lab-88520365", title:"Statistics Exam Lab", description:"เว็บฝึกทบทวนและเตรียมสอบสถิติ", url:"https://stat-exam-lab-88520365-manutsawin-sarothons-projects.vercel.app", category:"Web App", featured:false, createdAt:4, seed:true},
  {id:"statlab-exam-sprint-6-8", title:"StatLab Exam Sprint 6–8", description:"โปรเจกต์ฝึกทบทวนสถิติ บทที่ 6–8", url:"https://statlab-exam-sprint-6-8.vercel.app/", category:"Web App", featured:false, createdAt:3, seed:true},
  {id:"human-rights-lab", title:"Human Rights Lab", description:"พื้นที่เรียนรู้เกี่ยวกับสิทธิมนุษยชน", url:"https://human-rights-lab-rho.vercel.app/", category:"Website", featured:false, createdAt:2, seed:true},
  {id:"structura-exam-studio", title:"Structura Exam Studio", description:"สตูดิโอสำหรับการเรียนรู้และฝึกทบทวน", url:"https://structura-exam-studio.vercel.app/", category:"Web App", featured:false, createdAt:1, seed:true},
];
export const SAVED_PROJECTS=[{"id": "7KxV9P5hLzsXfVEWhcbf", "seed": false, "featured": false, "url": "https://photodump-seven.vercel.app/", "description": "", "createdAt": 1793541688442, "category": "Website", "updatedAt": 1793541688442, "title": "Photo Dump IG", "hidden": false}, {"id": "JkZDNOs36e9AIDlFzjOj", "seed": false, "featured": false, "createdAt": 1793541633855, "hidden": false, "description": "", "category": "Website", "updatedAt": 1793541633855, "url": "https://project-hail-mary-ecru.vercel.app/", "title": "Project Hail Mary"}, {"id": "RucjTv1twjNulZH0qN86", "seed": false, "createdAt": 1793541376990, "category": "Website", "description": "คำนวณเงินเดือน", "hidden": false, "featured": false, "url": "https://my-salary-omega.vercel.app/", "title": "CorpHR Portal", "updatedAt": 1793541376990}, {"id": "comorg-exam-lab", "seed": false, "featured": true, "description": "เว็บสำหรับเรียนรู้และฝึกทบทวน ComOrg", "hidden": false, "createdAt": 1793535567250, "title": "ComOrg Exam Lab", "updatedAt": 1793535588115, "category": "Web App", "url": "https://comorg-exam-lab.vercel.app/"}, {"id": "hcH1sagxniN5Slzsyf1K", "seed": false, "description": "คำนวณเวลานอนตาม sleep cycle", "updatedAt": 1793541546815, "featured": false, "category": "Website", "url": "https://sleep-gilt.vercel.app/", "createdAt": 1793541546815, "title": "Sleep Time", "hidden": false}, {"id": "qkmGNyfbSGfEisl9I5Z1", "seed": false, "updatedAt": 1793541239565, "description": "บันทึกและคำนวณเกรดของคุณ", "category": "Web App", "hidden": false, "url": "https://uni-grade-six.vercel.app/", "createdAt": 1793535681689, "title": "Unigrade", "featured": false}, {"id": "woTgRlLTmIjVctigqzlO", "seed": false, "createdAt": 1793541753965, "description": "", "category": "Website", "url": "https://clu9ter.vercel.app/", "featured": false, "title": "Clu9ter Team Manager", "hidden": false, "updatedAt": 1793541753965}];

export const CATEGORIES=['Website','Web App','Mobile App','Design','GitHub','Other'];
export function safeURL(value){try{const u=new URL(String(value).trim());return u.protocol==='https:'&&u.hostname&&!u.username&&!u.password?u.href:null;}catch{return null;}}
export function canonicalURL(value){return safeURL(value)?.replace(/\/$/,'')||null;}
export function timeValue(v){return typeof v==='number'?v:v?.toMillis?.()||(v?.seconds? v.seconds*1000:0);}
export function sortProjects(items){return [...items].sort((a,b)=>Number(!!b.featured)-Number(!!a.featured)||timeValue(b.createdAt)-timeValue(a.createdAt)||String(a.id).localeCompare(String(b.id)));}
export function mergeProjects(overrides){const ids=new Set(overrides.map(p=>p.id));const urls=new Set(overrides.map(p=>canonicalURL(p.url)));return [...SEED_PROJECTS.filter(p=>!ids.has(p.id)&&!urls.has(canonicalURL(p.url))),...overrides].filter(p=>safeURL(p.url)&&typeof p.title==='string');}
export function validateProject(p,all=[],currentId=null){
 if(typeof p.title!=='string'||!p.title.trim()||p.title.trim().length>100)return 'ใส่ชื่อโปรเจกต์ไม่เกิน 100 ตัวอักษร';
 if(!safeURL(p.url)||p.url.length>1000)return 'ใส่ลิงก์ HTTPS ที่ถูกต้อง';
 if(typeof p.description!=='string'||p.description.length>500)return 'คำอธิบายต้องไม่เกิน 500 ตัวอักษร';
 if(!CATEGORIES.includes(p.category))return 'เลือกหมวดหมู่ที่รองรับ';
 if(all.some(item=>item.id!==currentId&&canonicalURL(item.url)===canonicalURL(p.url)))return 'ลิงก์นี้มีอยู่แล้ว กรุณาแก้ไขรายการเดิม';
 return null;
}

