import test from 'node:test';
import assert from 'node:assert/strict';
import { listRooms,addRoom,selectRoom,clearActiveRoom,readRoomPlace,saveRoomPlace,withRoomContext,boundRoomForLesson } from '../src/model/classroom-resume.js';
import { LocalStore } from '../src/storage/local-store.js';
import { createInitialState,ownerKeyForTeacher } from '../src/model/state.js';
import { saveClassPlace,loadClassProgress } from '../src/model/class-progress.js';

class Memory { values=new Map(); getItem(k){return this.values.get(k)??null;} setItem(k,v){this.values.set(k,String(v));} removeItem(k){this.values.delete(k);} }
function setup(){Object.defineProperty(globalThis,"location",{value:new URL("https://class.invalid/"),configurable:true});for(const name of ['localStorage','sessionStorage'])Object.defineProperty(globalThis,name,{value:new Memory(),configurable:true});delete globalThis.CircPrivateClassAdapter;}
test('one class resumes across tabs and weeks, with a separate place for each grade and class',()=>{
  setup();const a=addRoom(5,'North'),b=addRoom(6,'North'),c=addRoom(5,'South');
  assert.equal(addRoom(5,' north ').id,a.id);assert.notEqual(a.id,b.id);
  const p={playbook:'a',meeting:10,plannedDate:'2026-12-15',step:3};
  saveRoomPlace(a,p);selectRoom(a);
  const url=new URL(withRoomContext('classroom.html?playbook=a&meeting=10&grade=5#step=3'),'https://class.invalid');
  assert.doesNotMatch(url.href,/North|2026-12-15/);assert.equal(boundRoomForLesson({...p,grade:5},url.search).id,a.id);
  assert.equal(boundRoomForLesson({...p,grade:5},''),null);assert.equal(boundRoomForLesson({...p,grade:6},url.search),null);
  selectRoom(c);assert.equal(boundRoomForLesson({...p,grade:5},url.search),null);
  clearActiveRoom();
  assert.deepEqual(readRoomPlace(a),{...p,grade:5,option:null,saved:true});assert.equal(readRoomPlace(c).saved,false);assert.equal(readRoomPlace(b).saved,false);
  assert.deepEqual(listRooms(6).map(r=>r.label),['North']);assert.throws(()=>saveRoomPlace(a,{...p,plannedDate:'2026-02-30'}));assert.equal(readRoomPlace(a).step,3);
});
test('private scheduled classes respect the selected teacher and changes from the existing dashboard',async()=>{
  setup();const state=createInitialState('2026-12-08T10:00:00.000Z');
  const makeTeacher=(id,n)=>({id,name:'Sample '+n,days:{1:[{id:'event-h'+String(n).padStart(32,'0'),type:'teach',label:'Practice '+n,homeroomLevel:5,start:'09:05',end:'09:40'}]}});
  state.plan={format:'playbook.teacherPlan.v2',version:1,calendar:{anchorDate:'2026-08-20',anchorDay:1,lastDate:'2027-06-04',noSchool:[],conditionalMakeup:[],overrides:{}},teachers:[makeTeacher('teacher-1',1),makeTeacher('teacher-2',2)],specialEvents:[],resources:[]};
  state.preferences.teacherId='teacher-2';new LocalStore(globalThis.localStorage).save(state);
  const owner=ownerKeyForTeacher('teacher-2');
  saveClassPlace(globalThis.localStorage,owner,'Practice 2',{grade:5,playbook:'b',meeting:7,option:null});
  await import('../src/classroom-schedule-adapter.js');
  assert.equal(listRooms(5).length,0);const [room]=listRooms(5,{teacher:true});assert.equal(room.label,'Practice 2');
  assert.equal(readRoomPlace(room).meeting,7);
  saveRoomPlace(room,{...readRoomPlace(room),step:2,plannedDate:'2027-01-05'});
  assert.equal(readRoomPlace(room).step,2);
  saveClassPlace(globalThis.localStorage,owner,'Practice 2',{grade:5,playbook:'b',meeting:8});
  assert.deepEqual([readRoomPlace(room).meeting,readRoomPlace(room).step,readRoomPlace(room).plannedDate],[8,1,'']);
  saveRoomPlace(room,{...readRoomPlace(room),meeting:9});assert.equal(loadClassProgress(globalThis.localStorage,owner).book.classes['Practice 2'].meeting,9);
});
test('invalid local data is preserved',()=>{setup();globalThis.localStorage.setItem('circHQ.classroom.rooms.v1','broken');assert.throws(()=>addRoom(5,'Blue'));assert.equal(globalThis.localStorage.getItem('circHQ.classroom.rooms.v1'),'broken');});
