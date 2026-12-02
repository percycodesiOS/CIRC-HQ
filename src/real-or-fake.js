const pair = document.querySelector('.pair');
const reveal = document.querySelector('#reveal');
const original = pair.querySelector('[data-photo="original"]');
const edit = pair.querySelector('[data-photo="edit"]');
const replay = document.querySelector('#replay');

function updateFeedback() {
  const guess = document.querySelector('input[name="guess"]:checked')?.value;
  const answer = original.querySelector('.letter').textContent;
  let message = '';
  if (guess === 'unsure') message = 'Unsure is a good reason to check the source.';
  else if (guess === answer) message = 'Your guess matched the archived original.';
  else if (guess) message = 'You picked the edit. Compare the soil to the left of the big bootprint in each image.';
  document.querySelector('#feedback').textContent = message;
}

reveal.addEventListener('toggle', updateFeedback);
document.querySelector('fieldset').addEventListener('change', updateFeedback);
replay.hidden = false;
replay.addEventListener('click', () => {
  pair.append(pair.firstElementChild);
  [...pair.children].forEach((figure, index) => {
    figure.querySelector('.letter').textContent = index === 0 ? 'A' : 'B';
  });
  document.querySelector('#original-letter').textContent = original.querySelector('.letter').textContent;
  document.querySelector('#edited-letter').textContent = edit.querySelector('.letter').textContent;
  const guess = document.querySelector('input[name="guess"]:checked');
  if (guess) guess.checked = false;
  reveal.open = false;
  document.querySelector('input[name="guess"]').focus();
});
