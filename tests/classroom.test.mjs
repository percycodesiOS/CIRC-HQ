import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { classroomLessons, classroomSelection, classroomPath, classroomPlaybookPath, classroomLessonPath, classroomPost, classroomClassGallery } from '../src/model/classroom-lessons.js';
import { getLessonForRef, getPlaybook, resolveMeeting } from '../src/model/playbooks.js';
import { countUnsafeRuntimeLinks } from '../scripts/verify-public.mjs';
import { boardChallenge, tableCheckpoints } from '../src/model/table-projects.js';
import { stepVisualsFor } from '../src/model/step-visuals.js';

test('every selectable table project has two illustrated hands-on checkpoints', () => {
  function check(lesson) {
    const steps = tableCheckpoints(lesson, stepVisualsFor(lesson));
    assert.equal(steps.length, 2, lesson.ref);
    for (const step of steps) {
      assert.ok(step.action && step.check && step.picture?.alt, lesson.ref);
      assert.ok(existsSync(new URL('../' + step.picture.src, import.meta.url)), lesson.ref);
    }
  }
  for (const grade of [5, 6]) {
    classroomLessons(grade).forEach(check);
    for (const playbook of ['a', 'b']) {
      const lessons = classroomSelection(new URLSearchParams({grade, playbook})).lessons;
      for (const lesson of lessons) {
        check(lesson);
        for (const choice of lesson.choices) {
          check(classroomSelection(new URLSearchParams({grade, playbook, meeting:lesson.meeting, option:choice.id})).lesson);
        }
      }
    }
  }
  assert.equal(boardChallenge.checkpoints.length, 3);
  for (const step of boardChallenge.checkpoints) {
    assert.ok(step.picture.alt);
    assert.ok(existsSync(new URL('../' + step.picture.src, import.meta.url)));
  }
});

test('every classroom visit has a complete 35-minute route and existing local documents',()=>{
  for(const grade of [5,6]) for(const lesson of classroomLessons(grade)) {
    assert.equal(lesson.minutes,35,lesson.title);
    assert.ok(lesson.goal && lesson.turnIn && lesson.fallback && lesson.intro);
    assert.ok(lesson.prep.length && lesson.steps.length && lesson.resources.length);
    for(const step of lesson.steps)assert.ok(step.directions.length,lesson.title);
    assert.ok(lesson.steps.some(step=>step.teacherDirections.length),lesson.title);
    for(const item of lesson.resources) if(!item.url.startsWith('https://'))assert.ok(existsSync(new URL('../'+item.url,import.meta.url)),item.url);
  }
});
test('kickoff does not fall back to old survey, essay or multi-sketch requirements',()=>{
  const lesson=classroomLessons(6)[0];
  assert.match(lesson.turnIn,/ONE labeled sketch/);
  assert.match(lesson.turnIn,/30-second pitch.*before dismissal/);
  assert.equal(lesson.resources.length,1);
  assert.ok(!JSON.stringify(lesson.steps).match(/complete.*survey|two sketches|write.*essay/i));
  const pitchWindow=lesson.steps.slice(3,5).reduce((sum,x)=>sum+x.minutes,0);
  assert.ok(pitchWindow>=20,'Make time for individual pitches during work');
});
test('future lessons retain their existing safety, prep and fallback content',()=>{
  for(const grade of [5,6])for(const lesson of classroomLessons(grade).filter(item=>!item.ref.startsWith('classroom:'))) {
    const original=getLessonForRef(lesson.ref);
    assert.deepEqual(lesson.steps,original.steps);
    assert.equal(lesson.safety,original.safety);
    assert.equal(lesson.prepRequired,original.prepRequired);
    assert.deepEqual(lesson.paperPath,original.paperPath);
    assert.equal(lesson.fallback,original.fallback);
  }
});
test('all eight KidWind lessons carry the student binder and a teacher-only matching guide', () => {
  const studentPdf = 'assets/guides/KidWind-Power-Company-Student-Binder.pdf';
  const guidePdf = 'assets/guides/KidWind-Power-Company-Teacher-Guide.pdf';
  const observed = new Set();
  for(const [playbook, first] of [['a', 10], ['b', 11]]) {
    for(let meeting = first; meeting < first + 4; meeting++) {
      const lesson = classroomSelection(new URLSearchParams({playbook, grade:5, meeting})).lesson;
      const resources = lesson.resources;
      assert.ok(resources.find(r=>r.url==='assets/guides/KidWind-Power-Company-Presentation.pptx' && r.presentationStarter && !r.teacherOnly));
      assert.ok(resources.find(r=>r.url===studentPdf && !r.teacherOnly), lesson.ref);
      assert.ok(resources.find(r=>r.url===guidePdf && r.teacherOnly), lesson.ref);
      assert.equal(resources.filter(r=>r.url===studentPdf).length,1);
      assert.ok(resources.find(r=>r.url.startsWith('assets/handouts/')), 'preserve original activity sheets');
      observed.add(lesson.ref);
    }
  }
  assert.equal(observed.size,8);
  for (const lesson of classroomLessons(5).slice(3,7)) assert.ok(lesson.resources.some(r=>r.url===studentPdf));
  assert.ok(classroomLessons(6).every(lesson=>!lesson.resources.some(r=>r.url===studentPdf)));
});

test('student link selects exact grade and visit without inventing a completed class',()=>{
  assert.equal(classroomSelection('?grade=5&visit=1').lesson.ref,'classroom:quick-draw');
  assert.equal(classroomSelection('?grade=6&visit=2').lesson.ref,'year:tank-listen');
  for(const value of ['-1','999','1.2','NaN','<script>'])assert.equal(classroomSelection('?visit='+value).visit,1);
  assert.equal(classroomSelection('?grade=4').grade,6);
});

test('two opening rotations and the station hold preserve the numbered Playbook A route', () => {
  const book = getPlaybook('a');
  assert.equal(book.openingRotations.length, 2);
  for (const rotation of book.openingRotations) {
    assert.equal(rotation.blocks.reduce((sum, [minutes]) => sum + minutes, 0), 35);
    assert.ok(rotation.goal && rotation.evidence && rotation.materials);
  }
  assert.match(book.stationHold, /keep each class at its last numbered meeting/i);
  assert.match(classroomSelection('?playbook=a&meeting=1&grade=5').lesson.title, /neuro art/i);
  assert.equal(classroomSelection('?playbook=a&meeting=7&grade=6').lesson.ref, 'classroom:tank-kickoff');
  assert.equal(classroomSelection('?playbook=b&meeting=8&grade=6').lesson.ref, 'year:tank-notice');
});
test('the grade 6 entrance opens the team basket build and keeps existing lesson links stable',()=>{
  const {lesson,visit}=classroomSelection('');
  assert.equal(visit,16);
  assert.equal(lesson.ref,'classroom:basket-build');
  assert.equal(classroomSelection('?grade=6').lesson.ref,lesson.ref);
  assert.equal(classroomSelection('?grade=5').lesson.ref,'classroom:quick-draw');
  assert.equal(classroomSelection('?grade=6&visit=1').lesson.ref,'classroom:tank-kickoff');
  assert.equal(classroomPath(6,undefined,true),'classroom-guide.html?grade=6&visit=16');
  assert.equal(classroomPath(5),'classroom.html?grade=5&visit=1');
  assert.match(lesson.turnIn,/teammate/);
  assert.deepEqual(lesson.steps.map(item=>item.minutes),[5,5,14,7,4]);
});
test('post and guide derive from the same lesson, no independent stale copy',()=>{
  for(const grade of [5,6])for(const lesson of classroomLessons(grade)) {
    const post=classroomPost(lesson);
    assert.ok(post.includes(lesson.turnIn));
    assert.ok(post.includes(lesson.goal));
    assert.ok(post.includes(`classroom.html?grade=${grade}&visit=${lesson.visit}`));
    for(const step of lesson.steps)assert.ok(post.includes(step.directions.join(' ')));
  }
});

test('simple Playbook A opens all 32 contacts for both grades with complete classroom directions',()=>{
  for(const grade of [5,6]) {
    const start=classroomSelection(`?playbook=a&grade=${grade}`);
    assert.equal(start.explicitMeeting,false,'opening the year should not imply a scheduled meeting');
    assert.equal(start.lessons.length,32);
    assert.deepEqual(start.lessons.map(lesson=>lesson.meeting),Array.from({length:32},(_,i)=>i+1));
    for(const candidate of start.lessons) {
      const {lesson,explicitMeeting}=classroomSelection(`?playbook=a&meeting=${candidate.meeting}&grade=${grade}`);
      assert.equal(explicitMeeting,true);
      assert.equal(lesson.title,candidate.title);
      assert.equal(lesson.grade,grade);
      assert.equal(lesson.minutes,35,lesson.title);
      assert.ok(lesson.unit && lesson.goal && lesson.turnIn && lesson.fallback && lesson.safety);
      assert.ok(lesson.materials.length && lesson.prep.length && lesson.steps.length);
      assert.ok(lesson.steps.every(step=>step.directions.length),lesson.title);
      assert.ok(lesson.steps.some(step=>step.teacherDirections.length),lesson.title);
    }
  }
  const {lesson:kickoff}=classroomSelection('?playbook=a&meeting=7&grade=6');
  assert.match(kickoff.turnIn,/ONE labeled sketch/);
  assert.match(kickoff.turnIn,/30-second pitch/);
});

test('Year A flex links keep the chosen path across classroom, teacher guide and copied post',()=>{
  for(const grade of [5,6]) for(const meeting of [9,30]) {
    const option='on-track';
    const uri=`?playbook=a&meeting=${meeting}&grade=${grade}&option=${option}`;
    const catchup=classroomSelection(`?playbook=a&meeting=${meeting}&grade=${grade}`);
    const alternate=classroomSelection(uri);
    assert.equal(catchup.lesson.ref,'year:catch-up');
    assert.equal(catchup.option,null);
    assert.notEqual(alternate.lesson.ref,catchup.lesson.ref);
    assert.equal(alternate.option,option);
    assert.deepEqual(alternate.choices.map(choice=>choice.id),['catch-up','on-track']);
    assert.equal(classroomLessonPath(alternate.lesson),`classroom.html${uri}`);
    assert.equal(classroomLessonPath(alternate.lesson,true),`classroom-guide.html${uri}`);
    assert.ok(classroomPost(alternate.lesson).includes(`classroom.html${uri}`));
  }
  const buffer=classroomSelection('?playbook=a&meeting=32&grade=6&option=on-track');
  assert.equal(buffer.lesson.kind,'buffer');
  assert.equal(buffer.option,null);
  assert.equal(classroomPlaybookPath(6,32,false,'on-track'),'classroom.html?playbook=a&meeting=32&grade=6');
});

test('Playbook B exposes all 36 original contacts per grade with matching student and teacher links',()=>{
  const expectedMeetings=Array.from({length:36},(_,i)=>i+1);
  for(const grade of [5,6]) {
    const start=classroomSelection(`?playbook=b&grade=${grade}`);
    assert.equal(start.playbook,'b');
    assert.equal(start.playbookYear,'2027-28');
    assert.equal(start.explicitMeeting,false);
    assert.deepEqual(start.lessons.map(lesson=>lesson.meeting),expectedMeetings);
    for(const meeting of expectedMeetings) {
      const url=`?playbook=b&meeting=${meeting}&grade=${grade}`;
      const {lesson,explicitMeeting}=classroomSelection(url);
      const original=resolveMeeting('b',meeting,{grade}).lesson;
      assert.ok(explicitMeeting);
      assert.equal(lesson.ref,original.ref);
      assert.equal(lesson.title,original.title);
      assert.deepEqual(lesson.steps,original.steps);
      assert.equal(lesson.minutes,35);
      assert.ok(lesson.fallback && lesson.safety && lesson.prep.length);
      assert.equal(classroomLessonPath(lesson),`classroom.html${url}`);
      assert.equal(classroomLessonPath(lesson,true),`classroom-guide.html${url}`);
    }
  }
  assert.equal(classroomSelection('?playbook=b&meeting=11&grade=5').lesson.ref,'year:kidwind-lift');
  assert.equal(classroomSelection('?playbook=b&meeting=11&grade=6').lesson.ref,'year:tank-options');
});

test('Playbook B preserves flex choices, buffer and its own meeting bounds',()=>{
  for(const grade of [5,6]) for(const meeting of [10,33]) {
    const url=`?playbook=b&meeting=${meeting}&grade=${grade}&option=on-track`;
    const {lesson}=classroomSelection(url);
    assert.equal(lesson.kind,'flex');
    assert.equal(lesson.ref,resolveMeeting('b',meeting,{grade,option:'on-track'}).lesson.ref);
    assert.equal(classroomLessonPath(lesson),`classroom.html${url}`);
    assert.ok(classroomPost(lesson).includes(`classroom.html${url}`));
  }
  const buffer=classroomSelection('?playbook=b&meeting=36&grade=6&option=on-track');
  assert.equal(buffer.lesson.kind,'buffer');
  assert.equal(buffer.option,null);
  assert.equal(classroomLessonPath(buffer.lesson),'classroom.html?playbook=b&meeting=36&grade=6');
  assert.equal(classroomSelection('?playbook=b&meeting=37&grade=5').explicitMeeting,false);
  assert.equal(classroomSelection('?playbook=a&meeting=36&grade=5').explicitMeeting,false);
});

test('invalid Year A meeting links show the neutral chooser and unrelated fields cannot change selection',()=>{
  for(const invalid of ['-1','999','1.2','NaN','<script>']) {
    const selected=classroomSelection(`?playbook=a&grade=5&meeting=${encodeURIComponent(invalid)}`);
    assert.equal(selected.explicitMeeting,false);
    assert.equal(selected.meeting,1);
  }
  const selected=classroomSelection('?playbook=a&meeting=8&grade=6&lesson=catch-up&visit=2');
  assert.equal(selected.meeting,8);
  assert.equal(selected.lesson.ref,'year:tank-listen');
});

test('classroom entrypoints do not import teacher storage or cloud clients',()=>{
  const model=readFileSync(new URL('../src/model/classroom-lessons.js',import.meta.url),'utf8');
  const ui=readFileSync(new URL('../src/classroom.js',import.meta.url),'utf8');
  assert.ok(!/localStorage|sessionStorage|firebase|fetch\(/.test(model+ui));
});
test('only the exact new classroom and Quick Draw destinations are approved',()=>{
  assert.equal(countUnsafeRuntimeLinks('https://quickdraw.withgoogle.com/'),0);
  assert.equal(countUnsafeRuntimeLinks('https://percycodesios.github.io/CIRC-HQ/'),0);
  assert.equal(countUnsafeRuntimeLinks('https://quickdraw.withgoogle.com.evil.example/'),1);
  assert.equal(countUnsafeRuntimeLinks('https://percycodesios.github.io/other-private-app/'),1);
});

test('the cardboard lesson shows seven real class photos with no camera data', () => {
  const gallery = classroomClassGallery('year:circ-cardboard');
  assert.equal(gallery.photos.length, 7);
  assert.equal(new Set(gallery.photos.map(photo => photo.src)).size, 7);
  for (const photo of gallery.photos) {
    assert.match(photo.src, /^assets\/teaching\/class-board-[1-7]\.webp$/);
    for (const field of ['title', 'alt', 'caption']) assert.ok(photo[field]?.trim(), photo.src + ' needs ' + field);
    const bytes = readFileSync(new URL('../' + photo.src, import.meta.url));
    assert.equal(bytes.subarray(0, 4).toString('latin1'), 'RIFF', photo.src);
    assert.equal(bytes.subarray(8, 12).toString('latin1'), 'WEBP', photo.src);
    // A plain lossy WebP has no extended header, so it cannot carry EXIF, GPS or XMP data from the camera.
    assert.equal(bytes.subarray(12, 16).toString('latin1'), 'VP8 ', photo.src + ' must be re-encoded without metadata');
    assert.ok(!bytes.includes(Buffer.from('EXIF')) && !bytes.includes(Buffer.from('XMP ')), photo.src);
    assert.ok(bytes.length < 200000, photo.src + ' should stay small for school devices');
  }
  assert.equal(classroomClassGallery('year:kidwind-lift'), null);
  const ui = readFileSync(new URL('../src/classroom.js', import.meta.url), 'utf8');
  assert.match(ui, /classGallery\(lesson\)/);
  assert.match(ui, /classGallery\(lesson,'card wide'\)/);
});
