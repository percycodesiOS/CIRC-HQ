import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { classroomSelection, classroomLessons } from '../src/model/classroom-lessons.js';
import { getPlaybook, listMeetings } from '../src/model/playbooks.js';
import { stepVisualsFor, finishedVisualFor } from '../src/model/step-visuals.js';
import { openingStepVisuals } from '../src/model/opening-step-visuals.js';
import { paperStepVisuals } from '../src/model/paper-step-visuals.js';
import { annualExtraStepVisuals } from '../src/model/annual-extra-step-visuals.js';
import { catalogExtraStepVisuals } from '../src/model/catalog-extra-step-visuals.js';
import { STEP_IMAGE_FILES } from '../scripts/step-image-manifest.mjs';

function assertImage(image) {
  assert.ok(image.title && image.alt && image.caption, image.src);
  assert.ok(STEP_IMAGE_FILES.includes(image.src), image.src);
  const webp = readFileSync(new URL('../' + image.src, import.meta.url));
  assert.equal(webp.toString('ascii', 8, 12), 'WEBP');
  return webp;
}

test('both grades can see every cardboard action and the finished example', () => {
  for (const grade of [5, 6]) {
    const { lesson } = classroomSelection('playbook=a&meeting=4&grade=' + grade);
    assert.equal(lesson.ref, 'year:circ-cardboard');
    const pictures = stepVisualsFor(lesson);
    assert.equal(pictures.length, lesson.steps.length);
    assert.equal(new Set(pictures.map(picture => picture.src)).size, pictures.length);
    pictures.forEach(assertImage);
    assertImage(finishedVisualFor(lesson));
    assert.match(finishedVisualFor(lesson).alt, /tab/i);
  }
});

test('every reachable class, flex choice and winter visit has a distinct picture for each step', () => {
  const refs = new Map();
  for (const grade of [5, 6]) {
    for (const lesson of classroomLessons(grade)) refs.set(lesson.ref, lesson);
    for (const playbook of ['a', 'b']) {
      for (const {number, kind} of listMeetings(playbook)) {
        const choices = kind === 'flex' ? ['catch-up', 'on-track'] : [''];
        for (const option of choices) {
          const query = new URLSearchParams({playbook, grade, meeting:number, option});
          const {lesson} = classroomSelection(query);
          refs.set(lesson.ref, lesson);
        }
      }
    }
  }
  const paths = new Set();
  const stepImageHashes = new Map();
  for (const lesson of refs.values()) {
    const pictures = stepVisualsFor(lesson);
    assert.equal(pictures.length, lesson.steps.length, lesson.ref);
    for (const picture of pictures) {
      const bytes = assertImage(picture);
      const hash = createHash('sha256').update(bytes).digest('hex');
      assert.ok(!stepImageHashes.has(hash), `${picture.src} duplicates ${stepImageHashes.get(hash)}`);
      stepImageHashes.set(hash, picture.src);
      assert.ok(!paths.has(picture.src), lesson.ref + ' repeated step asset ' + picture.src);
      paths.add(picture.src);
    }
    const finish = finishedVisualFor(lesson);
    assertImage(finish);
    paths.add(finish.src);
    const paper=paperStepVisuals[lesson.ref];
    if(lesson.paperPath){
      assert.equal(paper?.length, lesson.paperPath.directions.length, lesson.ref + ' paper alternative');
      for(const image of paper){assertImage(image);paths.add(image.src);}
    }
  }
  for(const [i,rotation] of getPlaybook('a').openingRotations.entries()){
    assert.equal(openingStepVisuals[i].length, rotation.blocks.length);
    for(const image of openingStepVisuals[i]){assertImage(image);paths.add(image.src);}
  }
  for(const [ref,pictures] of Object.entries({...annualExtraStepVisuals,...catalogExtraStepVisuals})){
    for (const picture of pictures){assertImage(picture);paths.add(picture.src);}
    const finish=finishedVisualFor({ref});assertImage(finish);paths.add(finish.src);
  }
  const compatibilityFigures=stepVisualsFor({ref:'year:circ-cardboard'}).map(image=>image.src.replace('-photo.webp','.webp'));
  for(const lesson of refs.values()){
    const end=stepVisualsFor(lesson).at(-1);
    if(!end?.src.endsWith('-7-share.webp'))continue;
    const prior=end.src.replace('-7-share.webp','-7.webp');
    assert.deepEqual(readFileSync(new URL('../'+prior,import.meta.url)),readFileSync(new URL('../'+end.finished.src,import.meta.url)),prior);
    compatibilityFigures.push(prior);
  }
  for(const path of compatibilityFigures) assert.ok(STEP_IMAGE_FILES.includes(path),path);
  const classroomFiles=STEP_IMAGE_FILES.filter(path=>!path.startsWith('assets/steps/field-guide/')&&!compatibilityFigures.includes(path));
  assert.equal(paths.size, classroomFiles.length, 'every current classroom figure belongs to a displayed step or finished example');
});
