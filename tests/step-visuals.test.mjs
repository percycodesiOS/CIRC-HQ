import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classroomSelection } from '../src/model/classroom-lessons.js';
import { stepVisualsFor, finishedVisualFor } from '../src/model/step-visuals.js';
import { STEP_IMAGE_FILES } from '../scripts/step-image-manifest.mjs';

function assertImage(image) {
  assert.ok(image.title && image.alt && image.caption, image.src);
  assert.ok(STEP_IMAGE_FILES.includes(image.src), image.src);
  const webp = readFileSync(new URL('../' + image.src, import.meta.url));
  assert.equal(webp.toString('ascii', 8, 12), 'WEBP');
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
