import { cardboardStepVisuals } from './cardboard-step-visuals.js';
import { annualStepVisuals } from './annual-step-visuals.js';
import { cadStepVisuals } from './cad-step-visuals.js';
import { catalogStepVisuals } from './catalog-step-visuals.js';
import { tankStepVisuals } from './tank-step-visuals.js';

const visualsByLesson = {
  ...annualStepVisuals,
  ...cadStepVisuals,
  ...catalogStepVisuals,
  ...tankStepVisuals,
  ...cardboardStepVisuals,
};

export function stepVisualsFor(lesson) {
  return visualsByLesson[lesson.ref] ?? [];
}

export function finishedVisualFor(lesson) {
  const last = stepVisualsFor(lesson).at(-1);
  return last?.finished ?? last;
}
