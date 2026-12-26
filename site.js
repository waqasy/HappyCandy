const find = selector => document.querySelector(selector);
const menu = find('#menu');
const nav = find('#nav');
menu.onclick = () => menu.setAttribute('aria-expanded', nav.classList.toggle('open'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    nav.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    menu.focus();
  }
});
