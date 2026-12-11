const header = document.getElementById('site-header');
const nav = document.getElementById('nav');
const hamburger = document.getElementById('hamburger');

const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 20);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const setMenu = (open) => {
  nav.classList.toggle('open', open);
  hamburger.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', String(open));
  hamburger.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
};

hamburger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

// Logo: sayfanın en üstüne döner.
// Uzun animasyonu geriye oynatmamak için anında gider.
document.querySelectorAll('a.logo').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  setMenu(false);
  window.scrollTo({ top: 0, behavior: 'instant' });
  history.replaceState(null, '', location.pathname + location.search);
}));

// Yarışma sürümü düğmesi yalnız girişte görünür: aşağıda fiyatların ve formun üstünü kapatmasın (alt menüde bağlantısı var)
if ('IntersectionObserver' in window) {
  const versionBtn = document.getElementById('surum-dugme');
  new IntersectionObserver((es) => versionBtn.classList.toggle('gizli', !es[es.length - 1].isIntersecting))
    .observe(document.getElementById('hero'));
}

// Telefonda WhatsApp düğmesi sipariş bölümünde gizlenir: formdaki + düğmelerinin üstüne geliyordu
if ('IntersectionObserver' in window) {
  const waBtn = document.querySelector('.wa-float');
  new IntersectionObserver((es) => waBtn.classList.toggle('formda', es[es.length - 1].isIntersecting))
    .observe(document.getElementById('siparis'));
}

// Girişin içinden menüye basılınca bölüme doğrudan atlar; bütün animasyonun içinden kaydırarak geçmez
document.querySelectorAll('a[href^="#"]:not(.logo)').forEach((a) => a.addEventListener('click', () => {
  if (document.getElementById('hero').getBoundingClientRect().bottom < window.innerHeight * 2) return; // girişin sonu: yumuşak kaydırma kalsın
  document.documentElement.style.scrollBehavior = 'auto';
  setTimeout(() => { document.documentElement.style.scrollBehavior = ''; }, 100);
}));

// Hikâye: öğeler kaydırınca sırayla belirir
const revealEls = document.querySelectorAll('.story-title, .story-text, .why-title, .why-item');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('visible');
      io.unobserve(e.target);
    });
  }, { threshold: 0.3, rootMargin: '0px 0px -8% 0px' });
  revealEls.forEach((el) => { el.classList.add('reveal'); io.observe(el); });
}

// Ürünler: "Siparişe Ekle" ürünü saklar ve sipariş bölümüne kaydırır (form sonraki adımda bağlanacak)
const CART_KEY = 'cokleb-cart';

function readCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; }
}

function saveCart(cart) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* depolama kapalı olabilir */ }
}

function addToCart(item) {
  const cart = readCart();
  const line = cart.find((l) => l.id === item.id);
  if (line) line.qty += 1;
  else cart.push({ ...item, qty: 1 });
  saveCart(cart);
  document.dispatchEvent(new CustomEvent('cart:change', { detail: cart }));
}

document.querySelectorAll('.btn-add[data-id]').forEach((btn) => {
  btn.addEventListener('click', () => {
    addToCart({ id: btn.dataset.id, name: btn.dataset.name, price: Number(btn.dataset.price) });
    document.getElementById('siparis').scrollIntoView({ behavior: 'smooth' });
  });
});

// Sipariş formu (demo): sepetle eşleşir, toplamı hesaplar, doğrular. Hiçbir yere veri göndermez.
const orderForm = document.getElementById('order-form');
if (orderForm) {
  const fmt = (n) => `${n.toLocaleString('tr-TR')} ₺`;
  const rows = [...orderForm.querySelectorAll('.order-row')];
  const totalEl = document.getElementById('order-total');
  const field = (id) => document.getElementById(id);

  const setQty = (row, qty) => {
    const cart = readCart().filter((l) => l.id !== row.dataset.id);
    if (qty > 0) cart.push({ id: row.dataset.id, name: row.dataset.name, price: Number(row.dataset.price), qty });
    saveCart(cart);
  };

  const render = () => {
    const cart = readCart();
    let total = 0;
    rows.forEach((row) => {
      const qty = cart.find((l) => l.id === row.dataset.id)?.qty || 0;
      total += qty * Number(row.dataset.price);
      row.querySelector('.step-qty').textContent = qty;
      row.querySelector('.step-minus').disabled = qty === 0;
      row.querySelector('.step-plus').disabled = qty >= 20;
      row.classList.toggle('selected', qty > 0);
    });
    totalEl.textContent = fmt(total);
    if (total > 0) showError('e-products', '');
  };

  const showError = (id, msg, input) => {
    field(id).textContent = msg;
    if (input) input.setAttribute('aria-invalid', String(Boolean(msg)));
  };

  rows.forEach((row) => {
    const qty = () => readCart().find((l) => l.id === row.dataset.id)?.qty || 0;
    row.querySelector('.step-minus').addEventListener('click', () => { setQty(row, qty() - 1); render(); });
    row.querySelector('.step-plus').addEventListener('click', () => { setQty(row, Math.min(20, qty() + 1)); render(); });
  });

  document.addEventListener('cart:change', render);
  render();

  const showDone = (o) => {
    const done = field('order-done');
    field('order-done-title').textContent = `Teşekkürler, ${o.name.split(/\s+/)[0]}!`;
    const list = field('order-done-list');
    list.replaceChildren(...o.cart.map((l) => {
      const li = document.createElement('li');
      const name = document.createElement('span');
      const sum = document.createElement('span');
      name.textContent = `${l.name} x${l.qty}`;
      sum.textContent = fmt(l.price * l.qty);
      li.append(name, sum);
      return li;
    }));
    field('order-done-total').textContent = o.total;
    orderForm.hidden = true;
    done.hidden = false;
    done.focus();
  };

  // Doğrulama: boş ya da anlamsız gönderim olmasın
  const inputs = { name: field('f-name'), phone: field('f-phone'), city: field('f-city'), address: field('f-address') };
  const clean = (v) => v.replace(/\s+/g, ' ').trim();
  // Türkiye cep numarası: 5xx…, 05xx…, 905xx…, +905xx… kabul; 0 5xx xxx xx xx biçimine çevrilir
  const normPhone = (v) => {
    const d = v.replace(/\D/g, '').replace(/^(90|0)(?=5\d{9}$)/, '');
    return /^5\d{9}$/.test(d) ? `0${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8)}` : null;
  };
  const RULES = {
    name: [(v) => /^[\p{L}.'’-]{2,}( [\p{L}.'’-]{2,})+$/u.test(v), 'Lütfen adınızı ve soyadınızı yazın (ör. Ayşe Yılmaz).'],
    phone: [(v) => normPhone(v) !== null, 'Geçerli bir cep telefonu yazın (ör. 05xx xxx xx xx).'],
    city: [(v) => /^[\p{L} .'’-]{2,40}$/u.test(v) && /\p{L}{2}/u.test(v), 'Lütfen şehrinizi yazın.'],
    address: [(v) => v.length >= 10 && /\p{L}{3}/u.test(v), 'Lütfen mahalle, sokak ve kapı numarasıyla açık adresinizi yazın.'],
  };
  const checkField = (key) => {
    const [ok, msg] = RULES[key];
    const valid = ok(clean(inputs[key].value));
    showError(`e-${key}`, valid ? '' : msg, inputs[key]);
    return valid;
  };
  // Hata varsa kullanıcı düzelttikçe mesaj kalkar
  Object.keys(inputs).forEach((key) => inputs[key].addEventListener('input', () => {
    if (inputs[key].getAttribute('aria-invalid') === 'true') checkField(key);
  }));

  // Geçerliyse sipariş nesnesini döndürür, değilse ilk hatalı alana odaklanır ve null döner
  const collectOrder = () => {
    // Fiyatı her zaman sayfadaki güncel fiyattan al (eski sepetlerde eski fiyat kalmış olabilir)
    const cart = readCart().flatMap((l) => {
      const row = rows.find((r) => r.dataset.id === l.id);
      const qty = Math.min(20, Math.floor(Number(l.qty)) || 0);
      return row && qty > 0 ? [{ ...l, qty, price: Number(row.dataset.price) }] : [];
    });
    const results = Object.keys(inputs).map((key) => [key, checkField(key)]);
    showError('e-products', cart.length ? '' : 'Lütfen en az bir ürün seçin.');
    if (!cart.length) { rows[0].querySelector('.step-plus').focus(); return null; } // ürünler formun en üstünde
    const firstBad = results.find(([, ok]) => !ok);
    if (firstBad) { inputs[firstBad[0]].focus(); return null; }
    return {
      name: clean(inputs.name.value), phone: normPhone(inputs.phone.value),
      city: clean(inputs.city.value), address: clean(inputs.address.value),
      note: field('f-note').value.trim().slice(0, 500), cart,
      lines: cart.map((l) => `${l.name} x${l.qty} = ${fmt(l.price * l.qty)}`),
      total: fmt(cart.reduce((sum, l) => sum + l.price * l.qty, 0)),
    };
  };

  // Demo: iki düğme de doğrulamadan sonra yalnız onay kartını gösterir; e-posta ya da WhatsApp mesajı gitmez
  const finishDemo = () => {
    const o = collectOrder();
    if (!o) return;
    saveCart([]);
    document.dispatchEvent(new CustomEvent('cart:change', { detail: [] }));
    showDone(o);
  };
  orderForm.addEventListener('submit', (e) => { e.preventDefault(); finishDemo(); });
  field('order-wa').addEventListener('click', finishDemo);

  // Yeni sipariş: form geri gelir; iletişim bilgileri kalır, ürünler ve not boşalır
  field('order-again').addEventListener('click', () => {
    field('f-note').value = '';
    field('order-done').hidden = true;
    orderForm.hidden = false;
    document.getElementById('siparis').scrollIntoView();
    rows[0].querySelector('.step-plus').focus({ preventScroll: true });
  });
}

// WhatsApp düğmesi (demo): sohbet açmaz, kısa bir not gösterir
const waNote = document.getElementById('wa-note');
let waTimer;
document.querySelector('.wa-float').addEventListener('click', () => {
  waNote.textContent = 'Demo sitedir, WhatsApp hattı kapalıdır.';
  clearTimeout(waTimer);
  waTimer = setTimeout(() => { waNote.textContent = ''; }, 4000);
});
