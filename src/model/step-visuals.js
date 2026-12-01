import { cardboardStepVisuals } from './cardboard-step-visuals.js';
import { annualStepVisuals } from './annual-step-visuals.js';
import { cadStepVisuals } from './cad-step-visuals.js';
import { catalogStepVisuals } from './catalog-step-visuals.js';
import { tankStepVisuals } from './tank-step-visuals.js';
import { annualExtraStepVisuals } from './annual-extra-step-visuals.js';
import { catalogExtraStepVisuals } from './catalog-extra-step-visuals.js';

const visualsByLesson = {
  ...annualStepVisuals,
  ...cadStepVisuals,
  ...catalogStepVisuals,
  ...tankStepVisuals,
  ...cardboardStepVisuals,
  ...annualExtraStepVisuals,
  ...catalogExtraStepVisuals,
};

export function stepVisualsFor(lesson) {
  return visualsByLesson[lesson.ref] ?? [];
}

export function finishedVisualFor(lesson) {
  const last = stepVisualsFor(lesson).at(-1);
  return last?.finished ?? last;
}

// The same image paths are used by the print builders. Only browser requests need the release token.
export function browserPictureUrl(visual) {
  return visual.src + "?v=20261201-illustrated-2";
}
