// Loaded only by the teacher doorway. Course pages and the public picker do not read the teacher plan.
import { LocalStore } from './storage/local-store.js';
import { ownerKeyForTeacher } from './model/state.js';
import { classPlace,loadClassProgress,saveClassPlace } from './model/class-progress.js';
import { guessGrade } from './model/class-progress.js';
function id(owner,key){
  let a=2166136261,b=5381;
  for(const c of JSON.stringify([owner,key])){a=Math.imul(a^c.charCodeAt(0),16777619);b=Math.imul(b,33)^c.charCodeAt(0);}
  return 'plan-'+(a>>>0).toString(36)+'-'+(b>>>0).toString(36);
}
function records(){
  const store=new LocalStore(globalThis.localStorage), state=store.load().state;
  const teacher=state?.plan?.teachers?.find(t=>t.id===state.preferences?.teacherId)??state?.plan?.teachers?.[0];
  if(!teacher)return [];
  const owner=ownerKeyForTeacher(teacher.id), loaded=loadClassProgress(globalThis.localStorage,owner);
  if(loaded.status==='invalid'||loaded.status==='unavailable')throw new Error('Saved teacher class places could not be read. They were left untouched.');
  const rooms=new Map();
  for(const item of Object.values(teacher.days??{}).flat()){
    if(item.type!=='teach')continue;
    const key=String(item.classId||item.label||item.title||'').trim().slice(0,80),label=String(item.label||item.title||key).slice(0,160);
    const place=classPlace(loaded.book,key,label,item.homeroomLevel),grade=Number(place.grade??guessGrade(label));
    if(key&&[5,6].includes(grade))rooms.set(key,{id:id(owner,key),label,grade,key,owner,place});
  }
  return [...rooms.values()];
}
globalThis.CircPrivateClassAdapter={
  list:grade=>records().filter(r=>r.grade===grade).map(({id,label,grade})=>({id,label,grade})),
  read:room=>records().find(r=>r.id===room.id)?.place,
  save(room,place){const r=records().find(r=>r.id===room.id);if(!r)throw new Error('The scheduled class is unavailable on this device.');saveClassPlace(globalThis.localStorage,r.owner,r.key,place);}
};
