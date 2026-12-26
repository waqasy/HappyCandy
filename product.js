const gallery = document.querySelector('.product-gallery');
const productArt = gallery.querySelector('.product-art');
const productView = gallery.querySelector('#product-view');
const thumbnailGroup = gallery.querySelector('.product-thumbs');
const thumbnails = [...thumbnailGroup.querySelectorAll('button')];

for (const thumbnail of thumbnails) {
  thumbnail.addEventListener('click', () => {
    productView.src = thumbnail.querySelector('img').src;
    productView.alt = thumbnail.dataset.description;
    productArt.dataset.view = thumbnail.dataset.view;
    for (const item of thumbnails) {
      item.setAttribute('aria-pressed', String(item === thumbnail));
    }
  });
}
thumbnailGroup.hidden = false;

const tablist = document.querySelector('.detail-tabs');
const tabs = [...tablist.querySelectorAll('[role="tab"]')];
const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

function showDetail(selectedIndex) {
  tabs.forEach((tab, index) => {
    const selected = index === selectedIndex;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[index].hidden = !selected;
  });
}

for (const [index, tab] of tabs.entries()) {
  panels[index].setAttribute('role', 'tabpanel');
  panels[index].setAttribute('aria-labelledby', tab.id);
  panels[index].tabIndex = 0;
  tab.addEventListener('click', () => showDetail(index));
  tab.addEventListener('keydown', event => {
    let next = index;
    switch (event.key) {
      case 'ArrowLeft': next = (index - 1 + tabs.length) % tabs.length; break;
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    showDetail(next);
    tabs[next].focus();
  });
}
showDetail(0);
tablist.hidden = false;
