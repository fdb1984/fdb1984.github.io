(() => {
  function showAnswer() {
    const id = location.hash.slice(1);
    if (!id.startsWith('faq-')) return;
    const answer = document.getElementById(id);
    if (answer?.tagName !== 'DETAILS') return;
    answer.open = true;
    answer.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  window.addEventListener('hashchange', showAnswer);
  showAnswer();
})();
