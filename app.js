/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = n => '$' + n.toFixed(2);
const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/* ---------- Datos de ejemplo ---------- */
const RESTS = [
  { id: 1, name: 'Pizza Napoli',    cat: 'Pizza',        icon: 'pizza',  time: 25, rate: 4.8, ship: 1.5, dish: 'Pizza Margarita',    price: 8.5 },
  { id: 2, name: 'La Trattoria',    cat: 'Pizza',        icon: 'pizza',  time: 30, rate: 4.5, ship: 0,   dish: 'Pizza Pepperoni',    price: 9.9 },
  { id: 3, name: 'Burger House',    cat: 'Hamburguesas', icon: 'burger', time: 20, rate: 4.6, ship: 1.5, dish: 'Doble queso',        price: 7.5 },
  { id: 4, name: 'Mar y Sol',       cat: 'Mariscos',     icon: 'fish',   time: 35, rate: 4.7, ship: 2,   dish: 'Ceviche mixto',      price: 10 },
  { id: 5, name: 'Verde Vivo',      cat: 'Saludable',    icon: 'salad',  time: 15, rate: 4.4, ship: 0,   dish: 'Ensalada César',     price: 6.5 },
  { id: 6, name: 'Dulce Tentación', cat: 'Postres',      icon: 'cake',   time: 20, rate: 4.9, ship: 1,   dish: 'Tarta de chocolate', price: 4.5 },
  { id: 7, name: 'Café Andino',     cat: 'Bebidas',      icon: 'coffee', time: 10, rate: 4.3, ship: 0,   dish: 'Latte grande',       price: 3 }
];
const CATS = [...new Set(RESTS.map(r => r.cat))].map(c => ({ name: c, icon: RESTS.find(r => r.cat === c).icon }));
const NOTIS = [
  { icon: 'motorbike',   t: 'Tu pedido va en camino', when: 'Hace 2 min', unread: true },
  { icon: 'discount-2',  t: 'Cupón de 20% disponible', when: 'Hace 1 h',   unread: true },
  { icon: 'star',        t: 'Califica tu último pedido', when: 'Ayer',      unread: false },
  { icon: 'gift',        t: 'Nuevos restaurantes cerca', when: 'Hace 2 días', unread: false }
];
const INTRO = [
  { icon: 'map-pin',     t: 'Elige dónde comer',  d: 'Restaurantes cerca de ti con entrega rápida.' },
  { icon: 'basket',      t: 'Arma tu pedido',     d: 'Personaliza el tamaño y la cantidad de cada plato.' },
  { icon: 'motorbike',   t: 'Sigue tu entrega',   d: 'Recibe avisos desde que sale hasta que llega.' }
];

/* ---------- Estado ---------- */
const state = { cart: [], dish: null, size: 1, qty: 1, cat: null, sort: 'pop', free: false, minRate: 4, pay: 'card', intro: 0, history: ['welcome'] };

/* ---------- Navegación entre pantallas ---------- */
const current = () => $('.screen.active');

function go(id, { back = false } = {}) {
  const from = current(), to = $('#' + id);
  if (!to || from === to) return;
  from.querySelectorAll('video, audio').forEach(media => media.pause());
  from.classList.remove('active');
  if (!back) from.classList.add('out');
  to.classList.remove('out');
  to.classList.add('active');
  if (!back) state.history.push(id);
  const nav = $('#nav'), key = to.dataset.nav;
  nav.hidden = !to.classList.contains('has-nav');
  $$('button', nav).forEach(b => b.classList.toggle('on', b.dataset.go === key));
  to.scrollTop = 0;
  if (id === 'cart') renderCart();
  if (id === 'checkout') renderPayTotals();
  if (id === 'search') renderSearch();
  if (id === 'notifications') renderNotis();
}
function back() {
  if (state.history.length < 2) return;
  state.history.pop();
  go(state.history[state.history.length - 1], { back: true });
}

/* ---------- Aviso temporal ---------- */
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------- Barra inferior ---------- */
function renderNav() {
  const items = [['home', 'home'], ['categories', 'category'], ['cart', 'shopping-cart'], ['profile', 'user']];
  const count = state.cart.reduce((s, i) => s + i.qty, 0);
  $('#nav').innerHTML = items.map(([id, ic]) =>
    `<button data-go="${id}" aria-label="${id}"><i class="ti ti-${ic}"></i>${id === 'cart' && count ? `<span class="badge">${count}</span>` : ''}</button>`
  ).join('');
  const key = current().dataset.nav;
  $$('#nav button').forEach(b => b.classList.toggle('on', b.dataset.go === key));
}

/* ---------- Introducción (3 pasos) ---------- */
function renderIntro() {
  const s = INTRO[state.intro];
  $('#introBody').innerHTML = `
    <div class="logo round"><i class="ti ti-${s.icon}"></i></div>
    <h2>${s.t}</h2><p class="muted">${s.d}</p>
    <div class="chips">${INTRO.map((_, i) => `<span class="chip ${i === state.intro ? 'on' : ''}">&nbsp;</span>`).join('')}</div>`;
  $('#introNext').textContent = state.intro === INTRO.length - 1 ? 'Empezar' : 'Siguiente';
}
$('#introNext').onclick = () => {
  if (state.intro < INTRO.length - 1) { state.intro++; renderIntro(); }
  else { state.intro = 0; renderIntro(); go('login'); }
};

/* ---------- Listas de restaurantes ---------- */
const rowHTML = r => `
  <button class="card" data-dish="${r.id}">
    <span class="ico"><i class="ti ti-${r.icon}"></i></span>
    <span class="grow"><b>${r.name}</b><small>${r.time} min · <span class="star">★</span> ${r.rate} · envío ${r.ship ? money(r.ship) : 'gratis'}</small></span>
    <i class="ti ti-chevron-right"></i>
  </button>`;

function renderHome() { $('#homeList').innerHTML = RESTS.filter(r => r.rate >= 4.6).map(rowHTML).join(''); }
function renderCats() {
  $('#catGrid').innerHTML = CATS.map(c => `<button class="cat" data-cat="${c.name}"><span class="ico"><i class="ti ti-${c.icon}"></i></span>${c.name}</button>`).join('');
}
function renderList() {
  const rows = RESTS.filter(r => r.cat === state.cat);
  $('#listTitle').textContent = state.cat;
  $('#listItems').innerHTML = rows.map(rowHTML).join('') || '<p class="muted">Aún no hay restaurantes aquí.</p>';
}

/* ---------- Búsqueda y filtros ---------- */
function renderSearch() {
  const q = $('#q').value.trim().toLowerCase();
  let rows = RESTS.filter(r => (r.name + r.cat + r.dish).toLowerCase().includes(q) && r.rate >= state.minRate && (!state.free || r.ship === 0));
  if (state.sort === 'time') rows.sort((a, b) => a.time - b.time);
  else if (state.sort === 'price') rows.sort((a, b) => a.price - b.price);
  else rows.sort((a, b) => b.rate - a.rate);
  $('#searchItems').innerHTML = rows.map(rowHTML).join('') || '<p class="muted">Sin resultados. Prueba con otro filtro.</p>';
}
$('#q').oninput = renderSearch;
$('#rate').oninput = e => { state.minRate = +e.target.value; $('#rateVal').textContent = state.minRate.toFixed(1); renderSearch(); };
$('#sortChips').onclick = e => {
  const b = e.target.closest('[data-sort]'); if (!b) return;
  state.sort = b.dataset.sort;
  $$('#sortChips .chip').forEach(c => c.classList.toggle('on', c === b));
  renderSearch();
};
$('#freeSw').onclick = e => { state.free = !state.free; setSwitch(e.currentTarget, state.free); renderSearch(); };

function setSwitch(el, on) { el.classList.toggle('on', on); el.setAttribute('aria-checked', on); }

/* ---------- Detalle del plato ---------- */
function openDish(id) {
  state.dish = RESTS.find(r => r.id === id); state.size = 1; state.qty = 1;
  $('#dIcon').innerHTML = `<i class="ti ti-${state.dish.icon}"></i>`;
  $('#dName').textContent = state.dish.dish;
  $('#dRest').textContent = state.dish.name;
  $$('#sizeChips .chip').forEach(c => c.classList.toggle('on', c.dataset.size === '1'));
  updateDish();
  go('detail');
}
function updateDish() {
  $('#dPrice').textContent = money(state.dish.price * state.size);
  $('#qtyVal').textContent = state.qty;
  $('#addBtn').textContent = `Agregar · ${money(state.dish.price * state.size * state.qty)}`;
}
$('#sizeChips').onclick = e => {
  const b = e.target.closest('[data-size]'); if (!b) return;
  state.size = +b.dataset.size;
  $$('#sizeChips .chip').forEach(c => c.classList.toggle('on', c === b));
  updateDish();
};
$('#addBtn').onclick = () => {
  const d = state.dish, unit = +(d.price * state.size).toFixed(2), size = $('#sizeChips .on').textContent;
  const found = state.cart.find(i => i.id === d.id && i.size === size);
  if (found) found.qty += state.qty;
  else state.cart.push({ id: d.id, name: d.dish, icon: d.icon, size, unit, qty: state.qty });
  renderNav(); toast('Agregado al carrito'); back();
};

/* ---------- Carrito y pago ---------- */
const subtotal = () => state.cart.reduce((s, i) => s + i.unit * i.qty, 0);
const shipping = () => (state.cart.length ? 1.5 : 0);
const totalsHTML = () => `
  <div><span class="muted">Subtotal</span><span>${money(subtotal())}</span></div>
  <div><span class="muted">Envío</span><span>${money(shipping())}</span></div>
  <div class="total"><span>Total</span><span>${money(subtotal() + shipping())}</span></div>`;

function renderCart() {
  $('#cartItems').innerHTML = state.cart.length ? state.cart.map((i, n) => `
    <div class="card">
      <span class="ico"><i class="ti ti-${i.icon}"></i></span>
      <span class="grow"><b>${i.name}</b><small>${i.size} · x${i.qty} · ${money(i.unit * i.qty)}</small></span>
      <button class="icon-btn small" data-del="${n}" aria-label="Quitar"><i class="ti ti-trash"></i></button>
    </div>`).join('') : '<p class="muted">Tu carrito está vacío. Elige un plato en Inicio.</p>';
  $('#cartTotals').innerHTML = totalsHTML();
}
function renderPayTotals() { $('#payTotals').innerHTML = totalsHTML(); }

$('#toCheckout').onclick = () => state.cart.length ? go('checkout') : toast('Agrega un plato primero');
$('#payList').onclick = e => {
  const b = e.target.closest('[data-pay]'); if (!b) return;
  state.pay = b.dataset.pay;
  $$('#payList .card').forEach(c => c.classList.toggle('on', c === b));
};
$('#payBtn').onclick = () => {
  const err = $('#payErr');
  if (!$('#addr').value.trim()) { err.textContent = 'Escribe una dirección de entrega.'; return; }
  err.textContent = '';
  $('#orderInfo').textContent = `Pedido #${Math.floor(1000 + Math.random() * 9000)} · llega en 25 min`;
  state.cart = []; renderNav(); go('confirm');
};

/* ---------- Formularios: acceso, registro, recuperación ---------- */
$('#loginBtn').onclick = () => {
  const e = $('#loginEmail').value.trim(), p = $('#loginPass').value, err = $('#loginErr');
  if (!emailOk(e)) err.textContent = 'Escribe un correo válido.';
  else if (p.length < 6) err.textContent = 'La contraseña debe tener al menos 6 caracteres.';
  else { err.textContent = ''; $('#pMail').textContent = e; go('home'); }
};
$('#regBtn').onclick = () => {
  const n = $('#regName').value.trim(), e = $('#regEmail').value.trim(), p = $('#regPass').value, err = $('#regErr');
  if (!n) err.textContent = 'Escribe tu nombre.';
  else if (!emailOk(e)) err.textContent = 'Escribe un correo válido.';
  else if (p.length < 6) err.textContent = 'La contraseña debe tener al menos 6 caracteres.';
  else if (p !== $('#regPass2').value) err.textContent = 'Las contraseñas no coinciden.';
  else if (!$('#regTerms').checked) err.textContent = 'Acepta los términos para continuar.';
  else {
    err.textContent = '';
    $('#pName').textContent = n; $('#pMail').textContent = e;
    $('#avatar').textContent = n.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    toast('Cuenta creada'); go('home');
  }
};
$('#recBtn').onclick = () => {
  const err = $('#recErr');
  if (!emailOk($('#recEmail').value.trim())) { err.textContent = 'Escribe un correo válido.'; return; }
  err.textContent = ''; toast('Enlace enviado a tu correo'); go('login');
};

/* ---------- Notificaciones ---------- */
function renderNotis() {
  $('#notiList').innerHTML = NOTIS.map((n, i) => `
    <button class="card noti ${n.unread ? 'unread' : ''}" data-noti="${i}">
      <span class="ico"><i class="ti ti-${n.icon}"></i></span>
      <span class="grow"><b>${n.t}</b><small>${n.when}</small></span>
    </button>`).join('');
  $('#bellDot').classList.toggle('hide', !NOTIS.some(n => n.unread) || !$('#notiSw').classList.contains('on'));
}
$('#readAll').onclick = () => { NOTIS.forEach(n => n.unread = false); renderNotis(); };

/* ---------- Perfil ---------- */
$('#notiSw').onclick = e => { const on = !e.currentTarget.classList.contains('on'); setSwitch(e.currentTarget, on); renderNotis(); toast(on ? 'Notificaciones activadas' : 'Notificaciones desactivadas'); };
$('#darkSw').onclick = e => { const on = !document.body.classList.contains('dark'); document.body.classList.toggle('dark', on); setSwitch(e.currentTarget, on); };

/* ---------- Eventos globales (delegación) ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  let el;
  if ((el = t.closest('[data-go]'))) go(el.dataset.go);
  else if (t.closest('[data-back]')) back();
  else if ((el = t.closest('[data-dish]'))) openDish(+el.dataset.dish);
  else if ((el = t.closest('[data-cat]'))) { state.cat = el.dataset.cat; renderList(); go('list'); }
  else if ((el = t.closest('[data-qty]'))) { state.qty = Math.max(1, state.qty + +el.dataset.qty); updateDish(); }
  else if ((el = t.closest('[data-del]'))) { state.cart.splice(+el.dataset.del, 1); renderCart(); renderNav(); }
  else if ((el = t.closest('[data-noti]'))) { NOTIS[+el.dataset.noti].unread = false; renderNotis(); }
  else if ((el = t.closest('[data-eye]'))) {
    const i = $('#' + el.dataset.eye), show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    el.innerHTML = `<i class="ti ti-eye${show ? '-off' : ''}"></i>`;
  }
  else if ((el = t.closest('[data-toast]'))) toast(el.dataset.toast);
});

/* ---------- Inicio ---------- */
renderIntro(); renderHome(); renderCats(); renderNav(); renderNotis();
