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

// Logo: sayfanın en üstüne döner. Hero sabitlendiği (pin) için #hero çapası çalışmıyor; doğrudan 0'a kaydırıyoruz.
// Uzun animasyonu geriye oynatmamak için anında gider.
document.querySelectorAll('a.logo').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  setMenu(false);
  window.scrollTo({ top: 0, behavior: 'instant' });
  history.replaceState(null, '', location.pathname + location.search);
}));

// Hero: kaydırmaya bağlı hikâye animasyonu
const hero = document.getElementById('hero');

// Görsel yoksa yer tutucu göster
document.querySelectorAll('img[data-ph]').forEach((img) => {
  const fallback = () => { img.parentElement.classList.add('ph'); img.remove(); };
  if (img.complete && img.naturalWidth === 0) fallback();
  else img.addEventListener('error', fallback, { once: true });
});

function initHero() {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  gsap.matchMedia().add({ motion: '(prefers-reduced-motion: no-preference)', mobile: '(max-width: 767px)' }, (ctx) => {
    if (!ctx.conditions.motion) return;
    const isMobile = ctx.conditions.mobile;
    const $ = (id) => document.getElementById(id);
    const stage = $('stage'), chick = $('chick'), slot = $('chickSlot');

    // Logo sahnesindeki nohut: logonun yanındaki yuvada durur
    const startX = () => slot.offsetLeft + slot.offsetWidth / 2 - stage.clientWidth / 2;
    const startY = () => slot.offsetTop + slot.offsetHeight / 2 - stage.clientHeight / 2;

    // Akış: logo (OPEN) → nohut sahnesi (INTRO) → fabrika (FAB) → bar ve sonrası (tl)
    const SHIFT = 0; // 7. sahne ve sonrası için ek gecikme (exploded kaldırıldı)
    const OPEN = 1.6; // logo + slogan
    const INTRO = 6; // nohut sahnesi (düşüş → kavrulma)
    const FAB = 7.4; // fabrika; bitiminde bar sahnesi başlar (kamera yaklaşması burada biter)
    const BAR_AT = 10.6; // tl içinde bar sahnesinin başladığı an
    const STORY_AT = OPEN + INTRO + FAB - BAR_AT; // tl'nin master'daki konumu
    const SCROLL_PER_UNIT = 40; // 1 animasyon birimi için kaydırma mesafesi (% ekran yüksekliği); büyüdükçe animasyon yavaşlar
    const TOTAL = STORY_AT + 21.4 + SHIFT; // tl'nin uzunluğu: kesit etiketleri (4 × 1.2) + CTA + bekleme

    const master = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, start: 'top top', end: `+=${Math.round(SCROLL_PER_UNIT * TOTAL)}%`, pin: true, scrub: 1,
        anticipatePin: 1, invalidateOnRefresh: true,
      },
    });
    const tl = gsap.timeline({ defaults: { ease: 'none' } }); // bar ve sonrası; master'a STORY_AT konumunda eklenir

    const fadeIn = (el, at) => tl.fromTo(el, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7 }, at);
    const fadeOut = (el, at) => tl.to(el, { opacity: 0, y: -16, duration: 0.6 }, at);

    // 0: açılış — nohutlar düşer, kumda seker, yuvarlanır, kavrulur
    const ns = $('nohutSahne');
    const nsChicks = gsap.utils.toArray('.ns-chick').filter((el) => getComputedStyle(el).display !== 'none');
    const nsBodies = nsChicks.map((el) => el.querySelector('.ns-body'));
    const nsSand = $('nsSand'), nsGlow = $('nsGlow'), grainsEl = $('nsGrains');
    const n = nsChicks.length;
    const FRACS = isMobile ? [0.1, 0.26, 0.42, 0.58, 0.74, 0.9] : [0.08, 0.2, 0.31, 0.42, 0.52, 0.62, 0.72, 0.83, 0.93];
    const DIRS = [1, -1, 1, 1, -1, 1, -1, -1, 1];
    const DISTS = [48, 72, 36, 64, 80, 42, 58, 70, 52]; // yuvarlanma mesafesi (px)
    const ORDER = [4, 1, 7, 0, 5, 2, 8, 3, 6].filter((k) => k < n); // düşüş sırası
    const FALL_ROT = nsChicks.map((_, i) => (i % 2 ? 180 : -180));

    // Yerleşim: kum yüzeyi, her nohutun iniş/son konumu; yeniden ölçümde (refresh) tazelenir
    let nsCache = null;
    const lay = () => {
      if (nsCache) return nsCache;
      const W = ns.clientWidth, H = ns.clientHeight;
      const surf = H - 180 * Math.max(W / 1440, nsSand.offsetHeight / 240); // kum yüzeyinin y'si
      nsCache = nsChicks.map((el, i) => {
        const s = el.offsetWidth, dist = DISTS[i] * (isMobile ? 0.7 : 1), cx = FRACS[i] * W;
        return { s, top: surf - s + 6, finalX: cx - s / 2, landX: cx - DIRS[i] * dist - s / 2, deg: DIRS[i] * (dist / (s / 2)) * (180 / Math.PI) };
      });
      return nsCache;
    };
    const dropCache = () => { nsCache = null; };
    ScrollTrigger.addEventListener('refreshInit', dropCache);

    const intro = gsap.timeline({ defaults: { ease: 'none' } });
    nsChicks.forEach((el, i) => {
      const svg = el.querySelector('svg');
      const d = () => lay()[i];
      const t = 0.3 + ORDER.indexOf(i) * 0.06; // a) düşüş (stagger 0.06)
      const L = t + 1; // yere değme anı

      intro.fromTo(el, { x: () => d().landX, y: () => -1.2 * ns.clientHeight, scaleX: 1, scaleY: 1 },
        { y: () => d().top, duration: 1, ease: 'power2.in' }, t);
      intro.fromTo(svg, { rotation: 0 }, { rotation: FALL_ROT[i], duration: 1 }, t);

      // b) ezilme ve iki kez sekme
      intro.to(el, { scaleY: 0.85, scaleX: 1.1, duration: 0.08, ease: 'power1.out' }, L);
      intro.to(el, { scaleY: 1, scaleX: 1, duration: 0.2, ease: 'power2.out' }, L + 0.08);
      intro.to(el, { y: () => d().top - 40, duration: 0.2, ease: 'power2.out' }, L + 0.08);
      intro.to(el, { y: () => d().top, duration: 0.2, ease: 'power2.in' }, L + 0.28);
      intro.to(el, { y: () => d().top - 12, duration: 0.12, ease: 'power2.out' }, L + 0.48);
      intro.to(el, { y: () => d().top, duration: 0.12, ease: 'power2.in' }, L + 0.6);

      // c) yuvarlanma: dönüş = mesafe / yarıçap
      intro.to(el, { x: () => d().finalX, duration: 0.8, ease: 'power1.out' }, L + 0.25);
      intro.to(svg, { rotation: () => FALL_ROT[i] + d().deg, duration: 0.8, ease: 'power1.out' }, L + 0.25);

      // d) kum çarpması: 4-6 kum tanesi yukarı saçılır
      const gx = () => d().landX + d().s / 2, gy = () => d().top + d().s - 2;
      for (let k = 0, count = 4 + Math.floor(Math.random() * 3); k < count; k++) {
        const g = document.createElement('span');
        const size = 2 + Math.random() * 2;
        g.className = 'grain';
        g.style.cssText = `width:${size}px;height:${size}px;background:${Math.random() < 0.5 ? '#E0B070' : '#C8862B'}`;
        grainsEl.appendChild(g);
        const dx = (Math.random() - 0.5) * 60, dy = 20 + Math.random() * 30;
        intro.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.02 }, L);
        intro.fromTo(g, { x: gx, y: gy }, { x: () => gx() + dx, y: () => gy() - dy, duration: 0.5, ease: 'power1.out' }, L);
        intro.to(g, { opacity: 0, duration: 0.3 }, L + 0.2);
      }
    });

    // Duman: dört nohutun üstünden ince çizgiler yükselir
    gsap.utils.toArray('.ns-smoke').forEach((sm, k) => {
      const i = Math.round((k * 2 + 1) * (n - 1) / 8);
      const x0 = () => lay()[i].finalX + lay()[i].s / 2 - 12;
      const y0 = () => lay()[i].top - 70;
      const at = 4 + k * 0.4;
      intro.fromTo(sm, { x: x0, y: y0 }, { y: () => y0() - 90, duration: 1.5, ease: 'power1.out' }, at);
      intro.fromTo(sm, { opacity: 0 }, { opacity: 0.6, duration: 0.5 }, at);
      intro.to(sm, { opacity: 0, duration: 1 }, at + 0.5);
    });

    // e) kavrulma: köz nefes alır, nohutlar kızarır, metin değişir
    intro.to('#nt1', { opacity: 0, duration: 0.5 }, 3.2);
    intro.fromTo('#nt2', { opacity: 0 }, { opacity: 1, duration: 0.5 }, 3.5);
    intro.fromTo(nsGlow, { opacity: 0.6, scale: 1 }, { opacity: 1, scale: 1.08, duration: 2.8, ease: 'sine.inOut' }, 3.2);
    intro.to(nsBodies, { fill: '#D9A65A', duration: 1.5 }, 3.4);
    intro.to(nsBodies, { fill: '#B9772A', duration: 1.1 }, 4.9);

    // Fabrika: leblebiler banda dökülür, makineye girer, çikolata bar çıkar
    const fab = gsap.timeline({ defaults: { ease: 'none' } });
    const fabrika = $('fabrika'), fbBelt = $('fbBelt'), fbMachine = $('fbMachine'), fbBar = $('fbBar'), realBar = $('bar');
    const fbStripes = $('fbStripes'), fbWheels = gsap.utils.toArray('.fb-wheel'), fbPuffs = gsap.utils.toArray('.fb-puff');
    const fs = isMobile ? 0.75 : 1, barScale = 1 / 3, slotGap = isMobile ? 40 : 55;
    const EXIT_GAP = 30; // bar tamamen çıktıktan sonra frenleyerek aldığı yol (px)

    // Yerleşim (px, sahne koordinatları); lay() ile aynı anda tazelenir
    let fbCache = null;
    const fl = () => {
      if (fbCache) return fbCache;
      const W = ns.clientWidth, H = ns.clientHeight;
      const surf = H * 0.58 + 8 * fs; // bant yüzeyi
      const bodyLeft = W / 2 - 110 * fs; // makine gövdesinin sol kenarı (giriş ağzı)
      const mouth = W / 2 + 70 * fs; // çıkış ağzı
      const bw = fbBar.offsetWidth, bh = fbBar.offsetHeight;
      const slots = nsChicks.map((el, i) => {
        const s = el.offsetWidth, cx = bodyLeft - 30 * fs - (n - 1 - i) * slotGap;
        return { x: cx - s / 2, top: surf - s + 4, enter: bodyLeft + 4 };
      });
      const barW = bw * barScale, barH = bh * barScale;
      const barX1 = mouth + barW / 2 - W / 2; // sol kenar ağızda: bar tamamen çıkmış
      const barX2 = barX1 + EXIT_GAP; // bantta durduğu yer
      const barY = surf - barH / 2 - H / 2;
      // Kamera: .fabrika barın merkezi etrafında büyür ve kayar; bar, gerçek görselin kutusuna oturur
      const frame = ns.getBoundingClientRect(), real = realBar.getBoundingClientRect();
      const ox = W / 2 + barX2, oy = H / 2 + barY; // durmuş barın merkezi (fabrika koordinatları)
      fbCache = { surf, mouth, slots, barX0: barX1 - barW, barX1, barX2, barY, ox, oy,
        zoom: real.width / barW,
        tx: real.left - frame.left + real.width / 2 - ox,
        ty: real.top - frame.top + real.height / 2 - oy };
      return fbCache;
    };
    const dropFabCache = () => { fbCache = null; };
    ScrollTrigger.addEventListener('refreshInit', dropFabCache);

    // Bant çalışırken: çizgiler kayar, tekerlekler döner
    let wheelTurn = 0;
    const runBelt = (at, dur) => {
      wheelTurn += dur * 360;
      fab.fromTo(fbStripes, { x: 0 }, { x: 40, duration: 0.2, repeat: Math.round(dur / 0.2) - 1, immediateRender: false }, at);
      fab.to(fbWheels, { rotation: wheelTurn, transformOrigin: '50% 50%', duration: dur }, at);
    };

    // Giriş: kum ve köz solar, bant ve makine belirir, metin yukarı kayar ve değişir
    fab.to([nsSand, nsGlow], { opacity: 0, duration: 0.8 }, 0);
    fab.fromTo(fbBelt, { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0.1);
    fab.fromTo(fbMachine, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }, 0.1);
    fab.to('.ns-text', { y: () => -ns.clientHeight * 0.32, duration: 0.8, ease: 'power2.inOut' }, 0);
    fab.to('#nt2', { opacity: 0, duration: 0.5 }, 0.5);
    fab.fromTo('#nt3', { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.9);

    // a) leblebiler kumdan kalkıp yay çizerek bandın sol başına dökülür
    const carry = (dist) => dist / 250; // bant hızı: 250 px / birim
    nsChicks.forEach((el, i) => {
      const svg = el.querySelector('svg');
      const spot = () => fl().slots[i];
      const at = 0.2 + i * 0.05;
      fab.to(el, { x: () => spot().x, duration: 0.9, ease: 'power1.inOut' }, at);
      fab.to(el, { y: () => Math.min(lay()[i].top, spot().top) - 70, duration: 0.45, ease: 'power2.out' }, at);
      fab.to(el, { y: () => spot().top, duration: 0.45, ease: 'power2.in' }, at + 0.45);
      fab.to(svg, { rotation: () => FALL_ROT[i] + lay()[i].deg + 120, duration: 0.9, ease: 'power1.inOut' }, at);

      // c) bantla sağa ilerler, giriş ağzında makinenin arkasına geçer
      const dur = carry(fl().slots[i].enter - fl().slots[i].x);
      fab.to(el, { x: () => spot().enter, duration: dur }, 1.5);
      fab.fromTo(el, { opacity: 1 }, { opacity: 0, duration: 0.01, immediateRender: false }, 1.5 + dur);
    });
    runBelt(1.5, 2.1);

    // d) makine çalışır: dişliler, girdap, nabız gibi ışık, titreme, baca dumanı
    fab.to('#fbGearL', { rotation: 360, transformOrigin: '50% 50%', duration: 3.2 }, 2);
    fab.to('#fbGearR', { rotation: -360, transformOrigin: '50% 50%', duration: 3.2 }, 2);
    fab.to('#fbSpiral', { rotation: 720, svgOrigin: '140 150', duration: 3.2 }, 2);
    fab.to('#fbLight', { fill: '#E0601F', duration: 0.3, repeat: 9, yoyo: true, ease: 'sine.inOut' }, 2.2);
    fab.fromTo(fbMachine, { x: -2 }, { x: 2, duration: 0.06, repeat: 13, yoyo: true, ease: 'sine.inOut', immediateRender: false }, 3);
    fab.to(fbMachine, { x: 0, duration: 0.05 }, 3.85);
    fbPuffs.forEach((p, k) => {
      const at = 2.4 + k * 0.5;
      fab.fromTo(p, { y: 0, scale: 0.6 }, { y: -60, scale: 1.4, transformOrigin: '50% 50%', duration: 1.2, ease: 'power1.out' }, at);
      fab.fromTo(p, { opacity: 0 }, { opacity: 0.8, duration: 0.3 }, at);
      fab.to(p, { opacity: 0, duration: 0.7 }, at + 0.5);
    });

    // e) bar çıkış ağzının arkasından bantla aynı hızda sıyrılır (clip-path: .fb-exit yalnızca ağzın sağını gösterir)
    const BAR_IN = 4.4, ZOOM = 6.3;
    const slide = carry(fbBar.offsetWidth * barScale); // bar boyu kadar yol, bant hızında
    const brake = (2 * EXIT_GAP) / 250; // power2.out'un başlangıç hızı bant hızına eşit
    const STOP = BAR_IN + slide + brake;
    fab.fromTo(fbBar, { x: () => fl().barX0, y: () => fl().barY, scale: barScale, opacity: 1 },
      { x: () => fl().barX1, duration: slide }, BAR_IN);
    fab.to(fbBar, { x: () => fl().barX2, duration: brake, ease: 'power2.out' }, BAR_IN + slide);

    // Bant ve tekerlekler barla birlikte yavaşlayıp durur
    const reps = Math.max(1, Math.round(slide / 0.2));
    fab.fromTo(fbStripes, { x: 0 }, { x: 40, duration: slide / reps, repeat: reps - 1, immediateRender: false }, BAR_IN);
    fab.fromTo(fbStripes, { x: 0 }, { x: 100 * brake, duration: brake, ease: 'power2.out', immediateRender: false }, BAR_IN + slide);
    wheelTurn += slide * 360;
    fab.to(fbWheels, { rotation: wheelTurn, transformOrigin: '50% 50%', duration: slide }, BAR_IN);
    wheelTurn += brake * 180;
    fab.to(fbWheels, { rotation: wheelTurn, transformOrigin: '50% 50%', duration: brake, ease: 'power2.out' }, BAR_IN + slide);

    // Durunca üstünden tek bir parıltı geçer
    const SHINE = STOP + 0.05;
    fab.fromTo('#fbShine', { x: 0 }, { x: 1300, duration: 0.6, ease: 'power1.inOut' }, SHINE);
    fab.fromTo('#fbShine', { opacity: 0 }, { opacity: 0.6, duration: 0.3 }, SHINE);
    fab.to('#fbShine', { opacity: 0, duration: 0.3 }, SHINE + 0.3);

    // f) kamera yaklaşır: tüm sahne barın merkezi etrafında büyür; makine, bant ve metin solar
    const origin = () => `${fl().ox}px ${fl().oy}px`;
    fab.fromTo(fabrika, { x: 0, y: 0, scale: 1, transformOrigin: origin },
      { x: () => fl().tx, y: () => fl().ty, scale: () => fl().zoom, transformOrigin: origin, duration: FAB - ZOOM, ease: 'power2.inOut' }, ZOOM);
    fab.to([fbBelt, fbMachine], { opacity: 0, duration: 0.8 }, ZOOM);
    fab.to('#nt3', { opacity: 0, duration: 0.5 }, ZOOM);

    // g) bar gerçek görselin kutusuna oturunca crossfade (gerçek görsel tl'de BAR_AT'te belirir)
    fab.to(fbBar, { opacity: 0, duration: 0.3 }, FAB);

    // 5: bar belirir
    tl.fromTo('#bar', { opacity: 0 }, { opacity: 1, duration: 0.3 }, BAR_AT); // fabrikadaki SVG barla crossfade
    fadeIn('#c5', 10.8);
    fadeOut('#c5', 12.4);

    // 6: bar kırılır, yarılar ayrılır
    const K = () => (window.innerWidth < 768 ? 0.5 : 1); // mobilde mesafeler yarı yarıya
    tl.to('#halfL', { x: () => -120 * K(), rotation: -6, duration: 1.6, ease: 'power2.inOut' }, 12.6);
    tl.to('#halfR', { x: () => 120 * K(), rotation: 6, duration: 1.6, ease: 'power2.inOut' }, 12.6);

    // 7: yarılar solar, kesit görseli arkalarından ortaya çıkar
    tl.to('#halfL, #halfR', { opacity: 0, duration: 0.8 }, 13.8 + SHIFT);
    tl.fromTo('#cut', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'power2.out' }, 13.2 + SHIFT);
    fadeIn('#c7', 14.4 + SHIFT);
    // Kesit etiketleri: görsel tam belirince (14.6) tek tek gelir; her etikete 1.2 birim
    // nokta scale 0→1 → çizgi scaleX 0→1 → kart (x ±20→0, opacity); önceki kart ve çizgi 0.35'e iner.
    // Mobilde çizgi yok; kartlar aynı alanda birbirinin yerine geçer (crossfade). Aktif noktada nabız halkası.
    const TAGS_AT = 14.6 + SHIFT, TAG_STEP = 1.2;
    const cutTags = gsap.utils.toArray('#cutTags .cut-tag');
    const part = (sel) => cutTags.map((t) => t.querySelector(sel));
    const rings = part('.cut-ring'), dots = part('.cut-dot'), lines = part('.cut-line'), cards = part('.cut-card-in');
    tl.fromTo('#cutTags', { opacity: 0 }, { opacity: 1, duration: 0.01 }, TAGS_AT);
    cutTags.forEach((tag, i) => {
      const at = TAGS_AT + i * TAG_STEP, dir = tag.dataset.side === 'left' ? -1 : 1;
      tl.fromTo(dots[i], { scale: 0 }, { scale: 1, duration: 0.25, ease: 'back.out(2)' }, at);
      tl.fromTo(rings[i], { opacity: 0 }, { opacity: 1, duration: 0.2 }, at);
      if (i > 0) tl.to(rings[i - 1], { opacity: 0, duration: 0.2 }, at);
      if (isMobile) {
        tl.fromTo(cards[i], { opacity: 0 }, { opacity: 1, duration: 0.4 }, at + 0.25);
        if (i > 0) tl.to(cards[i - 1], { opacity: 0, duration: 0.4 }, at + 0.25);
      } else {
        tl.fromTo(lines[i], { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: 'power2.out' }, at + 0.25);
        tl.fromTo(cards[i], { x: 20 * dir, opacity: 0 }, { x: 0, opacity: 1, duration: 0.4, ease: 'power2.out' }, at + 0.6);
        if (i > 0) tl.to([cards[i - 1], lines[i - 1]], { opacity: 0.35, duration: 0.3 }, at);
      }
    });
    // Sonuncudan sonra: masaüstünde hepsi birlikte 1'e döner; mobilde tek kart alanı CTA'ya yer açmak için solar
    const TAGS_END = TAGS_AT + cutTags.length * TAG_STEP;
    tl.to(rings[rings.length - 1], { opacity: 0, duration: 0.3 }, TAGS_END);
    if (isMobile) tl.to(cards[cards.length - 1], { opacity: 0, duration: 0.4 }, TAGS_END);
    else tl.to([...cards, ...lines], { opacity: 1, duration: 0.4 }, TAGS_END);
    tl.fromTo('#cta', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.6 }, TAGS_END + 0.5);
    gsap.set('#cta', { xPercent: -50 });
    tl.to({}, { duration: 0.9 }, TAGS_END + 1.1); // sonda kısa bekleme

    // Logo sahnesi solar, nohut sahnesi belirir; ardından fabrika ve bar sahnesi
    master.fromTo(chick, { x: startX, y: startY, opacity: 1, scale: 1 }, { opacity: 0, scale: 0.6, duration: 0.8 }, 0.6);
    master.to('.s1-inner', { opacity: 0, y: -40, duration: 1 }, 0.6);
    master.fromTo(ns, { opacity: 0 }, { opacity: 1, duration: 0.8 }, 1.2);
    master.add(intro, OPEN);
    master.add(fab, OPEN + INTRO);
    master.add(tl, STORY_AT);

    return () => {
      ScrollTrigger.removeEventListener('refreshInit', dropCache);
      ScrollTrigger.removeEventListener('refreshInit', dropFabCache);
      [...grainsEl.children].forEach((s) => s.remove());
    };
  });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
}

if (window.gsap && window.ScrollTrigger) initHero();
else hero.classList.add('hero--static'); // CDN yüklenemezse statik sahneler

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

document.querySelectorAll('.btn-add').forEach((btn) => {
  btn.addEventListener('click', () => {
    addToCart({ id: btn.dataset.id, name: btn.dataset.name, price: Number(btn.dataset.price) });
    document.getElementById('siparis').scrollIntoView({ behavior: 'smooth' });
  });
});

// Sipariş formu: sepetle eşleşir, toplamı hesaplar, WhatsApp mesajı hazırlar
const orderForm = document.getElementById('order-form');
if (orderForm) {
  const WA_NUMBER = '905443726446';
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

  const WEB3FORMS_KEY = '05557ab0-63a5-4d0d-8194-277b36eae43d';
  const submitBtn = field('order-submit');
  const alertEl = field('order-alert');

  // WhatsApp mesajı (onay kartındaki ikincil link için)
  const waUrl = (o) => {
    const text = [
      'Merhaba, ÇokLeb sipariş vermek istiyorum.', '',
      `Ad Soyad: ${o.name}`,
      `Telefon: ${o.phone}`,
      `Şehir: ${o.city}`,
      `Adres: ${o.address}`, '',
      'Ürünler:', ...o.lines.map((l) => `• ${l}`), '',
      `Toplam: ${o.total}`,
      ...(o.note ? ['', `Not: ${o.note}`] : []),
    ].join('\n');
    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
  };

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
    field('order-wa-link').href = waUrl(o);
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
    phone: [(v) => normPhone(v) !== null, 'Geçerli bir cep telefonu yazın (ör. 0544 372 64 46).'],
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
    alertEl.textContent = '';
    // Fiyatı her zaman sayfadaki güncel fiyattan al (eski sepetlerde eski fiyat kalmış olabilir)
    const cart = readCart().flatMap((l) => {
      const row = rows.find((r) => r.dataset.id === l.id);
      const qty = Math.min(20, Math.floor(Number(l.qty)) || 0);
      return row && qty > 0 ? [{ ...l, qty, price: Number(row.dataset.price) }] : [];
    });
    const results = Object.keys(inputs).map((key) => [key, checkField(key)]);
    showError('e-products', cart.length ? '' : 'Lütfen en az bir ürün seçin.');
    const firstBad = results.find(([, ok]) => !ok);
    if (firstBad) { inputs[firstBad[0]].focus(); return null; }
    if (!cart.length) { rows[0].querySelector('.step-plus').focus(); return null; }
    // Honeypot: gerçek kullanıcı bu gizli kutuyu göremez; işaretliyse bot kabul edip göndermiyoruz
    if (orderForm.elements.botcheck.checked) return null;
    return {
      name: clean(inputs.name.value), phone: normPhone(inputs.phone.value),
      city: clean(inputs.city.value), address: clean(inputs.address.value),
      note: field('f-note').value.trim().slice(0, 500), cart,
      lines: cart.map((l) => `${l.name} x${l.qty} = ${fmt(l.price * l.qty)}`),
      total: fmt(cart.reduce((sum, l) => sum + l.price * l.qty, 0)),
    };
  };

  // İkincil buton: aynı doğrulamadan geçer, siparişi WhatsApp mesajı olarak açar
  field('order-wa').addEventListener('click', () => {
    const o = collectOrder();
    if (o) window.open(waUrl(o), '_blank', 'noopener');
  });

  orderForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitBtn.disabled) return;
    const o = collectOrder();
    if (!o) return;

    const label = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Gönderiliyor…';
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: `Yeni ÇokLeb siparişi – ${o.name}`,
          from_name: 'ÇokLeb Sipariş',
          ad_soyad: o.name, telefon: o.phone, sehir: o.city, adres: o.address, not: o.note,
          urunler: o.lines.join('\n'),
          toplam: o.total,
          botcheck: '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!data.success) throw new Error(data.message || `HTTP ${res.status}`);
      saveCart([]);
      document.dispatchEvent(new CustomEvent('cart:change', { detail: [] }));
      showDone(o);
    } catch {
      alertEl.textContent = 'Sipariş gönderilemedi, lütfen tekrar dene.';
      alertEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = label;
    }
  });
}
