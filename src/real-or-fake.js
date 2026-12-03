const rounds = [...document.querySelectorAll('.round')];

function showRound(target, moveFocus) {
  for (const round of rounds) {
    round.hidden = round !== target;
    round.querySelector('.answer').open = false;
  }
  if (moveFocus) target.querySelector('h2').focus();
}

for (const button of document.querySelectorAll('.switch-round')) {
  button.hidden = false;
  button.addEventListener('click', () => {
    showRound(document.getElementById(button.dataset.next).closest('.round'), true);
  });
}

showRound(rounds[0], false);
