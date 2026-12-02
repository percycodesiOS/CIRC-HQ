// Replay pages use the same board from either chooser. Their return links retain the grade.
if (new URLSearchParams(location.search).get('from') === 'guide') {
  for (const link of document.querySelectorAll('a[data-chooser-return]')) {
    const gradeParams = new URL(link.href).search;
    link.href = 'classroom-guide.html' + gradeParams;
  }
}
