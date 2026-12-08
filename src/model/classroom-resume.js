import { getMeeting, getPlaybook } from './playbooks.js';

const roomsKey = 'circHQ.classroom.rooms.v1';
const markerKey = 'circHQ.classroom.place.v1:';
const contextKey = 'circHQ.classroom.open.v1';
const validGrade = n => [5,6].includes(Number(n));
const local = () => globalThis.localStorage;
const tab = () => globalThis.sessionStorage;
const uid = () => globalThis.crypto.randomUUID();
function raw(storage,key,fallback) {
  const value = storage.getItem(key);
  if (value == null) return fallback;
  try { return JSON.parse(value); } catch { throw new Error('The saved class record is unreadable. It was left untouched.'); }
}
function write(storage,key,value) {
  const json=JSON.stringify(value); storage.setItem(key,json);
  if (storage.getItem(key)!==json) throw new Error('This browser did not save the class record.');
}
function validRoom(r) {return r && typeof r.id==='string' && /^(room|plan)-[a-z0-9-]{1,72}$/.test(r.id) && validGrade(r.grade) && typeof r.label==='string' && r.label.trim().length>0 && r.label.length<=160; }
function userRooms() {
  const rooms=raw(local(),roomsKey,[]);
  if (!Array.isArray(rooms)||!rooms.every(validRoom)) throw new Error('Saved class names could not be read. They were left untouched.');
  return rooms;
}
export function listRooms(grade,{teacher=false}={}) {
  if (!validGrade(grade)) return [];
  const rooms=userRooms().filter(r=>r.grade===Number(grade));
  const scheduled=teacher ? globalThis.CircPrivateClassAdapter?.list(Number(grade))??[] : [];
  return [...scheduled,...rooms].sort((a,b)=>a.label.localeCompare(b.label));
}
export function addRoom(grade,label) {
  if (!validGrade(grade)) throw new Error('Choose grade 5 or 6 first.');
  const name=String(label??'').trim().replace(/\s+/g,' ');
  if (!name || name.length>64 || /[<>\u0000-\u001f]/.test(name)) throw new Error('Use a short class label, up to 64 characters.');
  const all=userRooms(),existing=all.find(r=>r.grade===Number(grade)&&r.label.toLowerCase()===name.toLowerCase());
  if(existing) return existing;
  const room={id:'room-'+uid(),grade:Number(grade),label:name};
  write(local(),roomsKey,[...all,room]);return room;
}
export function selectRoom(room) {
  if(!validRoom(room)) throw new Error('Select a class again.');
  const token=uid();write(tab(),contextKey,{room:{id:room.id,label:room.label,grade:Number(room.grade)},token});return token;
}
function context(){try{const c=raw(tab(),contextKey,null);return c&&validRoom(c.room)&&/^[a-z0-9-]{30,40}$/.test(c.token)?c:null;}catch{return null;}}
export function activeRoom(){return context()?.room??null;}
export function clearActiveRoom(){tab().removeItem(contextKey);}
export function withRoomContext(href){
  const c=context(); if(!c) return href;
  const url=new URL(href,globalThis.location.href);
  if(globalThis.location?.origin && url.origin!==globalThis.location.origin) return href;
  url.searchParams.set('ctx',c.token);return url.pathname+url.search+url.hash;
}
function suggestedMeeting(now=new Date()){
  // The December 2026 classroom launch opens the two active units for first-time classes.
  // This suggestion is never applied to an existing bookmark.
  return now.getFullYear()===2026 && now.getMonth()===11 ? 10 : getPlaybook('a').nextMeeting;
}
function normal(place,grade){
  const playbook=place?.playbook??'a',meeting=Number(place?.meeting??suggestedMeeting()),step=Number(place?.step??1);
  const option=place?.option&&place.option!=='catch-up'?place.option:null,plannedDate=place?.plannedDate??'';
  if(!getPlaybook(playbook)||!getMeeting(playbook,meeting)||!Number.isInteger(step)||step<1||step>100||![null,'on-track'].includes(option)) throw new Error('Choose an available lesson and step.');
  if(plannedDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(plannedDate)||!Number.isFinite(Date.parse(plannedDate+'T12:00:00Z'))||new Date(plannedDate+'T12:00:00Z').toISOString().slice(0,10)!==plannedDate)) throw new Error('Choose a valid approximate date.');
  return {playbook,meeting,grade:Number(grade),option,step,plannedDate,saved:Boolean(place?.saved)};
}
function sameLesson(a,b){return a.playbook===b.playbook && a.meeting===Number(b.meeting) && Number(a.grade)===Number(b.grade) && (a.option||null)===(b.option==='catch-up'?null:b.option||null);}
export function readRoomPlace(room){
  if(!validRoom(room)) throw new Error('Select a class again.');
  const value=raw(local(),markerKey+room.id,null);
  if(value!==null && (typeof value!=='object'||!value.playbook||!value.meeting||!value.step||Number(value.grade)!==Number(room.grade))) throw new Error('The saved lesson place is unreadable. It was left untouched.');
  const extra=normal(value,room.grade);
  const old=room.id.startsWith('plan-')?globalThis.CircPrivateClassAdapter?.read(room):null;
  if(old?.saved && (!value||!sameLesson(extra,old))) return normal({...old,step:1,plannedDate:''},room.grade);
  return extra;
}
export function saveRoomPlace(room,place){
  if(!validRoom(room)) throw new Error('Select a class again.');
  const before=readRoomPlace(room),next=normal({...place,saved:true},room.grade);
  if(room.id.startsWith('plan-') && (!before.saved||!sameLesson(before,next))) globalThis.CircPrivateClassAdapter?.save(room,next);
  write(local(),markerKey+room.id,next);return next;
}
export function boundRoomForLesson(lesson,search=globalThis.location?.search??''){
  const c=context();if(!c || new URLSearchParams(search).get('ctx')!==c.token || !lesson?.playbook) return null;
  return sameLesson(readRoomPlace(c.room),lesson)?c.room:null;
}
