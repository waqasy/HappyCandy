(() => {
  const localPreview = location.protocol === 'file:';

  function previewURL(url) {
    if (localPreview && url.protocol === 'file:' && url.pathname.endsWith('/')) {
      url.pathname += 'index.html';
    }
    return url;
  }

  const redirect = document.querySelector('[data-page-redirect]');
  if (redirect) {
    const destination = previewURL(new URL(redirect.getAttribute('href'), location.href));
    destination.search = location.search;
    destination.hash = location.hash;
    location.replace(destination.href);
    return;
  }

  if (!localPreview && location.pathname.endsWith('/index.html')) {
    const clean = new URL('./', location.href);
    clean.search = location.search;
    clean.hash = location.hash;
    history.replaceState(history.state, '', clean.href);
  }

  if (localPreview) {
    for (const element of document.querySelectorAll('a[href], form[action]')) {
      const attribute = element.matches('a') ? 'href' : 'action';
      const url = new URL(element.getAttribute(attribute), document.baseURI);
      const target = previewURL(url);
      if (target.href !== element[attribute]) element[attribute] = target.href;
    }
  }
})();
