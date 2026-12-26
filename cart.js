(() => {
  const products = {
    gummy: 'Gummy Mix',
    happy: 'Happy Mix',
    sour: 'Sour Mix',
    mango: 'Mango Masti',
    trio: 'Pick & Mix Trio',
    party: 'Mini Party Packs',
  };
  const maxQuantity = 999999999;
  const storageKey = 'happy-candy-cart-v1';
  const storageError = 'The cart couldn’t be saved. Allow local storage in this browser and try again.';
  const find = selector => document.querySelector(selector);
  const params = new URLSearchParams(location.search);
  const isPlan = value => value === 'once' || value === 'subscription';
  const sameLine = (left, right) => left.mix === right.mix && left.box === right.box;
  const productImage = mix => 'assets/' + mix + '.webp';
  const boxText = item => item.box ? item.box + ' mini bags per box' : '';
  const itemName = item => products[item.mix] + (item.box ? ' (' + boxText(item) + ')' : '');
  const orderLine = item => item.quantity + ' × ' + itemName(item);

  function normaliseItem({ mix, quantity, box }) {
    quantity = Number(quantity);
    if (!Object.hasOwn(products, mix) || !Number.isInteger(quantity) || quantity < 1 || quantity > maxQuantity) return null;
    const boxSize = Number(box);
    return {
      mix,
      quantity,
      box: mix === 'party' ? ([10, 20, 30].includes(boxSize) ? boxSize : 10) : null,
    };
  }

  function addItem(items, item) {
    const existing = items.find(entry => sameLine(entry, item));
    if (!existing) return [...items, item];
    const quantity = Math.min(maxQuantity, existing.quantity + item.quantity);
    return items.map(entry => entry === existing ? { ...entry, quantity } : entry);
  }

  function readCart() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey));
      if (stored && Array.isArray(stored.items)) {
        const items = stored.items.reduce((list, raw) => {
          const item = raw && normaliseItem(raw);
          return item ? addItem(list, item) : list;
        }, []);
        return { items, plan: isPlan(stored.plan) ? stored.plan : 'once' };
      }
    } catch {}
    return { items: [], plan: 'once' };
  }

  let cart = readCart();
  function saveCart(next) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      cart = next;
      return true;
    } catch {
      return false;
    }
  }

  function itemCount() {
    return cart.items.reduce((total, item) => total + item.quantity, 0);
  }

  function updateBadges() {
    const total = itemCount();
    for (const badge of document.querySelectorAll('[data-cart-count]')) {
      badge.textContent = total > 99 ? '99+' : total;
      badge.setAttribute('aria-hidden', 'true');
      badge.closest('a').setAttribute('aria-label', 'Cart, ' + total + (total === 1 ? ' item' : ' items'));
    }
  }

  if (find('#legacy-order')) {
    const destination = new URL('cart.html', location.href);
    for (const name of ['mix', 'qty', 'box', 'plan']) {
      if (params.has(name)) destination.searchParams.set(name, params.get(name));
    }
    location.replace(destination.href);
    return;
  }

  function wireAddForm(form) {
    const feedback = form.parentElement.querySelector('.add-to-cart-feedback');
    const announcement = feedback.querySelector('[role="status"]');
    const view = feedback.querySelector('a');
    form.addEventListener('submit', event => {
      event.preventDefault();
      const data = new FormData(form);
      const item = normaliseItem({ mix: data.get('mix'), quantity: data.get('qty'), box: data.get('box') });
      if (!item) return;
      const latest = readCart();
      const saved = saveCart({ ...latest, items: addItem(latest.items, item) });
      feedback.hidden = false;
      view.hidden = !saved;
      announcement.textContent = saved ? 'Added ' + orderLine(item) + ' to your cart.' : storageError;
      updateBadges();
    });
  }

  function updateHeaderFromStorage() {
    cart = readCart();
    updateBadges();
  }

  updateBadges();
  document.querySelectorAll('[data-add-to-cart]').forEach(wireAddForm);

  const layout = find('#cart-layout');
  if (!layout) {
    window.addEventListener('pageshow', updateHeaderFromStorage);
    window.addEventListener('storage', event => {
      if (event.key === storageKey || event.key === null) updateHeaderFromStorage();
    });
    return;
  }

  const empty = find('#cart-empty');
  const list = find('#cart-items');
  const template = find('#cart-line-template');
  const feedback = find('#cart-feedback');
  const total = find('#cart-total');
  const orderButton = find('#cart-order');
  const dialog = find('#order-dialog');
  const checkoutList = find('#checkout-items');
  const form = find('#cart-order-form');
  const fields = form.elements;
  const frequency = find('#cart-frequency');
  const review = find('#review');
  const preview = find('#cart-message');
  const status = find('#checkout-status');
  const send = find('#send');
  const copy = find('#copy');
  const edit = find('#edit');

  if (['mix', 'plan', 'qty', 'box'].some(name => params.has(name))) {
    const incoming = normaliseItem({ mix: params.get('mix'), quantity: params.get('qty') || 1, box: params.get('box') });
    const next = {
      items: incoming ? addItem(cart.items, incoming) : cart.items,
      plan: isPlan(params.get('plan')) ? params.get('plan') : cart.plan,
    };
    if (saveCart(next)) {
      const cleanURL = new URL(location.href);
      for (const name of ['mix', 'plan', 'qty', 'box']) cleanURL.searchParams.delete(name);
      try {
        history.replaceState(null, '', cleanURL.href);
      } catch {
        location.replace(cleanURL.href);
        return;
      }
    } else {
      feedback.textContent = storageError;
    }
  }

  function updateTotals() {
    updateBadges();
    total.textContent = itemCount();
  }

  function makeCartRow(item) {
    const row = template.content.firstElementChild.cloneNode(true);
    const art = row.querySelector('.cart-line-art');
    const name = row.querySelector('.cart-line-name');
    const detail = row.querySelector('.cart-line-detail');
    const quantity = row.querySelector('input');
    const remove = row.querySelector('button');
    row.classList.add('theme-' + item.mix);
    art.href = name.href = item.mix + '.html';
    art.querySelector('img').src = productImage(item.mix);
    name.textContent = products[item.mix];
    if (item.box) {
      detail.hidden = false;
      detail.textContent = boxText(item);
    }
    quantity.value = item.quantity;
    quantity.setAttribute('aria-label', 'Quantity for ' + itemName(item));
    quantity.addEventListener('change', () => {
      const latest = readCart();
      if (!quantity.checkValidity()) {
        feedback.textContent = 'Enter a whole quantity of at least 1, or remove the item.';
        quantity.value = latest.items.find(entry => sameLine(entry, item))?.quantity || item.quantity;
        return;
      }
      const updatedQuantity = Number(quantity.value);
      const saved = saveCart({
        ...latest,
        items: latest.items.map(entry => sameLine(entry, item) ? { ...entry, quantity: updatedQuantity } : entry),
      });
      feedback.textContent = saved ? 'Updated quantity for ' + itemName(item) + '.' : storageError;
      quantity.value = cart.items.find(entry => sameLine(entry, item))?.quantity || item.quantity;
      updateTotals();
    });
    remove.setAttribute('aria-label', 'Remove ' + itemName(item));
    remove.addEventListener('click', () => {
      const nextFocus = row.nextElementSibling?.querySelector('.cart-remove') || row.previousElementSibling?.querySelector('.cart-remove');
      const latest = readCart();
      const saved = saveCart({ ...latest, items: latest.items.filter(entry => !sameLine(entry, item)) });
      feedback.textContent = saved ? 'Removed ' + itemName(item) + '.' : storageError;
      if (saved) {
        row.remove();
        updateCartVisibility();
        (nextFocus || empty.querySelector('a')).focus();
      }
    });
    return row;
  }

  function updateCartVisibility() {
    empty.hidden = cart.items.length > 0;
    layout.hidden = !empty.hidden;
    updateTotals();
  }

  function renderCart() {
    list.replaceChildren(...cart.items.map(makeCartRow));
    updateCartVisibility();
  }

  function renderCheckoutItems() {
    checkoutList.replaceChildren(...cart.items.map(item => {
      const row = document.createElement('li');
      row.className = 'theme-' + item.mix;
      const image = document.createElement('img');
      image.src = productImage(item.mix);
      image.alt = '';
      image.width = 46;
      image.height = 56;
      const text = document.createElement('span');
      text.textContent = orderLine(item);
      row.append(image, text);
      return row;
    }));
  }

  function updateFrequency() {
    const frequent = fields.plan.value === 'subscription';
    frequency.hidden = !frequent;
    fields.frequency.disabled = !frequent;
  }

  function showReview(visible) {
    form.hidden = visible;
    review.hidden = !visible;
    dialog.scrollTop = 0;
  }

  orderButton.addEventListener('click', () => {
    if (!cart.items.length) return;
    fields.plan.value = cart.plan;
    updateFrequency();
    renderCheckoutItems();
    showReview(false);
    dialog.showModal();
    fields.plan.focus();
  });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (cart.items.length) orderButton.focus();
  });
  fields.plan.addEventListener('change', () => {
    updateFrequency();
    saveCart({ ...readCart(), plan: fields.plan.value });
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!cart.items.length) return;
    const customer = [fields.customer.value, fields.company.value].map(value => value.trim()).filter(Boolean).join(' · ');
    const delivery = fields.plan.value === 'subscription'
      ? 'Office subscription — ' + fields.frequency.value
      : 'One-time delivery';
    const destination = [fields.area.value.trim(), fields.city.value.trim(), 'Pakistan'].join(', ');
    const message = [
      'Hello Happy Candy! Please quote for',
      ...cart.items.map(orderLine),
      '', delivery, '',
      customer, fields.contact.value.trim(), 'Deliver to ' + destination, fields.notes.value.trim(),
    ].join('\n').trim();
    preview.textContent = message;

    const number = business.whatsapp.replace(/\D/g, '');
    const email = business.email.trim();
    send.hidden = !(number || email);
    send.textContent = number ? 'Continue to WhatsApp' : 'Open email draft';
    send.href = (number ? 'https://wa.me/' + number + '?text=' : 'mailto:' + email + '?subject=Happy%20Candy%20quote&body=') + encodeURIComponent(message);
    status.textContent = send.hidden
      ? 'Online sending is not set up yet. You can copy the request to share it. Nothing has been sent.'
      : 'Send the draft in your app to request a quote. Your order is still unconfirmed.';
    copy.textContent = 'Copy request';
    showReview(true);
    preview.focus();
  });

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(preview.textContent);
      copy.textContent = 'Copied!';
    } catch {
      window.getSelection().selectAllChildren(preview);
      copy.textContent = 'Text selected — copy manually';
    }
  });
  edit.addEventListener('click', () => {
    showReview(false);
    fields.plan.focus();
  });

  function syncCart() {
    cart = readCart();
    renderCart();
    if (!dialog.open) return;
    if (!cart.items.length) {
      dialog.close();
      return;
    }
    renderCheckoutItems();
    if (!review.hidden) {
      showReview(false);
      fields.plan.focus();
    }
  }

  renderCart();
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncCart();
  });
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) syncCart();
  });
})();
