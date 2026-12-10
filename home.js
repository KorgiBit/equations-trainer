const homePanel = document.getElementById('home-panel');
const algebraPanel = document.getElementById('algebra-panel');
const algebraNav = document.getElementById('algebra-nav');

function showSection() {
  const hash = window.location.hash;
  const level = /^#level(?:10|[1-9])$/.test(hash) ? document.getElementById(hash.slice(1)) : null;
  const algebra = hash === '#algebra' || Boolean(level);
  homePanel.hidden = algebra;
  algebraPanel.hidden = !algebra;
  document.title = algebra ? 'Уравнения — от простого к сложному' : 'Математика · 7 класс — Корги-бит';
  if (algebra) algebraNav.setAttribute('aria-current', 'page');
  else algebraNav.removeAttribute('aria-current');

  if (level) level.scrollIntoView();
  else if (algebra) window.scrollTo(0, 0);
}

window.addEventListener('hashchange', showSection);
showSection();
