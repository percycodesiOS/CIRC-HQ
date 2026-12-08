import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classroomLessons, classroomSelection, classroomTiming, classroomStartPath} from '../src/model/classroom-lessons.js';
import {listMeetings} from '../src/model/playbooks.js';

const select = (grade, playbook, meeting, option) => classroomSelection(new URLSearchParams({
  grade, playbook, meeting, ...(option ? {option} : {})
})).lesson;

test('every student lesson and alternate path has its own concrete activity and reason', () => {
  const unique = new Map();
  for (const g of [5, 6]) {
    for (const l of classroomLessons(g)) unique.set(l.ref, l);
    for (const b of ['a', 'b']) for (const m of listMeetings(b)) {
      const l = select(g, b, m.number);
      assert.equal(l.season,m.season);
      unique.set(l.ref,l);
      for (const o of l.choices) {
        const alt = select(g, b, m.number, o.id);
        unique.set(alt.ref,alt);
      }
    }
  }
  assert.ok(unique.size >= 83);
  assert.equal(new Set([...unique.values()].map(l=>l.purpose)).size,unique.size);
  for (const l of unique.values()) {
    assert.ok(l.activity?.split(' ').length >= 6, l.ref);
    assert.ok(l.purpose?.split(' ').length >= 8, l.ref);
    assert.notEqual(l.activity, l.goal, l.ref);
    assert.notEqual(l.purpose, l.activity, l.ref);
  }
  assert.match(select(5,'a',10).purpose, /generator produces electricity/);
  assert.match(select(5,'a',13).activity, /real readings, units/);
  assert.match(select(6,'a',10).purpose, /ideas.*feature worth building/);
  assert.match(unique.get('year:tank-testing').purpose, /regularly/);
  assert.match(unique.get('year:b-ai-check').activity, /trusted source/);
  assert.match(unique.get('classroom:quick-draw').purpose, /clues.*AI recognizes/);
  assert.match(unique.get('catalog:5').purpose, /fold.*paper stronger/);
});

test('curriculum windows and actual local plans are distinct and impossible dates do not display', () => {
  const annual = select(6, 'a', 10);
  assert.deepEqual(classroomTiming(annual),{label:'Approximate date',text:'About December (curriculum window)'});
  assert.deepEqual(classroomTiming(annual,'2026-12-08'),{label:'Planned class date',text:'December 8, 2026'});
  for (const invalid of ['2026-02-30','2026-13-07','12/8/26','unset',{},null])
    assert.deepEqual(classroomTiming(annual,invalid),classroomTiming(annual));
  assert.equal(classroomTiming(classroomLessons(5)[0]),null);
  assert.match(classroomTiming(select(5,'b',11)).text,/around December/);
});

test('change-grade links reset the grade and class, keep the playbook, and stay on the correct view', () => {
  for(const teacher of [true,false]) {
    const page=teacher?'classroom-guide.html':'classroom.html';
    for (const book of ['a','b']) assert.equal(classroomStartPath({...select(5,book,9), homeroom:'private',plannedDate:'2026-12-08'},teacher), page+'?playbook='+book);
    assert.equal(classroomStartPath(null,teacher),page+'?playbook=a');
  }
});

test('standalone Wright and AI activities explain how to do the task and why it matters', () => {
  for (const [page,why] of [['wright-flyer.html', /join shows what keeps your model steady/], ['real-or-fake.html', /Checking where it came from/]]) {
    const html=readFileSync(new URL('../'+page,import.meta.url),'utf8');
    for(const heading of ['Today’s goal','What we’re doing','Why we’re doing it','Change grade or class']) assert.ok(html.includes(heading),page+' '+heading);
    assert.match(html,why);
    assert.ok(html.includes('data-chooser-return'));
  }
});
