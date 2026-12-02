// Native disclosures keep navigation usable without this enhancement.
document.querySelectorAll('.studio-overview .language-menu').forEach(menu => {
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) menu.open = false;
  });
});
