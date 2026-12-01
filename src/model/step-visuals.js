import { cardboardStepVisuals } from './cardboard-step-visuals.js';

const visualsByLesson = { ...cardboardStepVisuals };

export function stepVisualsFor(lesson) {
  return visualsByLesson[lesson.ref] ?? [];
}

export function finishedVisualFor(lesson) {
  const last = stepVisualsFor(lesson).at(-1);
  return last?.finished ?? last;
}
