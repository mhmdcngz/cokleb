// Hero: kaydırmaya bağlı kare dizisi (canvas). Kütüphane yok.
(() => {
  // Kareler değişirse klasör adını artırın (v2…): vercel.json bu klasörü bir yıl önbelleğe aldırıyor
  const KLASOR = 'kareler/v1';
  const SAHNELER = { dusus: 52, kavrulma: 32, kalip: 48, kirilma: 76 }; // sahne başına kare sayısı
  const URUNLER = ['karamel', 'bitter']; // ilki varsayılan: seçmeden geçen onu görür
  const URUNLU = { kalip: true, kirilma: true }; // bu sahnelerin kareleri ürüne göre değişir (kalip-bitter-000.webp…)

  // Zaman çizelgesi, birim: ekran yüksekliği. Kareler bas–son arasında oynar; sahne belirBas'ta belirir, cikis'te kararır.
  const CIZELGE = [
    { ad: 'dusus', bas: 0.3, son: 1.7, cikis: 1.7 },
    { ad: 'kavrulma', bas: 1.7, son: 2.8, cikis: 4.1, karar: 0.25 },
    { ad: 'kalip', bas: 4.2, son: 5.3, cikis: 5.35, karar: 0.2, belirBas: 4, belir: 0.25 },
    { ad: 'kirilma', bas: 5.75, son: 7.45, cikis: 99, belirBas: 5.3, belir: 0.3 },
  ];
  const YAZILAR = { acilis: [-1, 0.5], dusus: [0.5, 1.6], kavrulma: [1.8, 2.9], secim: [2.95, 4], anahtar: [4.15, 99], kalip: [4.2, 5.2], bar: [5.5, 6.3], kesit: [7.2, 99], cta: [9.75, 99] };
  const ETIKET_BAS = 7.45, ETIKET_ARA = 0.55, TOPLAM = 10.3, KALIP_ANI = 4.3;
  const GECIS = 280; // ürün değiştirme geçişi (ms)
  // Dar ekranda görüntü genişliği (ekran genişliğinin katı): önemli nesne kadrajda kalsın
  const DAR_OLCEK = { dusus: 1.34, kavrulma: 1.34, kalip: 1.16, kirilma: 1.08 };
  // Telefonda görüntü büyür ve biraz aşağı iner; kamera ilk düşen nohuttan ortaya kayar
  const TELEFON_OLCEK = { ...DAR_OLCEK, dusus: 1.85, kavrulma: 1.85 }, TELEFON_DIKEY = { dusus: 0.6, kavrulma: 0.6, kalip: 0.55 };
  const NOHUT_SOL = 0.36;
  const BAR_UST = 0.27, BAR_ALT = 0.79; // kesit karesinde barın üst ve alt sınırı
  const KESIT_SOL = 0.335, KESIT_SAG = 0.665; // kesit karesinde iki yarının ortası

  // Bitter'in kesit etiketleri; Karamel'inkiler index.html'de. x / y: işaret noktasının karedeki yeri (%)
  const BITTER_ETIKET = [
    { baslik: 'Bitter çikolata kabuk', metin: 'Kırdığın an o tok sesi duyarsın. İnce, parlak ve yoğun kakaolu.' },
    {},
    { baslik: 'Karamelsiz, sade', metin: 'Tatlılık geri planda kalır; leblebinin kavruk tadı öne çıkar.', x: 68, y: 50 },
    {},
  ];

  const $ = (id) => document.getElementById(id);
  const hero = $('hero'), sahne = $('sahne'), tuval = $('tuval');
  const sinirla = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const klasor = Math.min(screen.width, screen.height) < 600 ? 'mobil' : 'genis';
  // Telefonda iki karede bir iner (veri yarıya düşer); her sahnenin son karesi korunur
  const ADIM = klasor === 'mobil' ? 2 : 1;
  const kareSayisi = (ad) => Math.ceil((SAHNELER[ad] - 1) / ADIM) + 1;
  const dosyaNo = (ad, i) => Math.min(i * ADIM, SAHNELER[ad] - 1);
  const yol = (anahtar, i) => `${KLASOR}/${klasor}/${anahtar}-${String(i).padStart(3, '0')}.webp`;
  const anahtari = (ad, u) => (URUNLU[ad] ? `${ad}-${u}` : ad);

  // --- Ürün seçimi: duraktaki iki kart ve sahne boyunca duran küçük anahtar. Adresteki ?urun=bitter de seçer.
  let urun = URUNLER.find((u) => u === new URLSearchParams(location.search).get('urun')) || URUNLER[0];
  let urunDegisti = () => {}; // çalışan sürüm (kaydırmalı ya da hareketsiz) doldurur
  const etiketler = [...document.querySelectorAll('#etiketler li')];
  const karamelEtiket = etiketler.map((li) => ({ baslik: li.querySelector('b').textContent, metin: li.querySelector('span').textContent, x: li.dataset.x, y: li.dataset.y }));
  function secimiGoster() {
    sahne.dataset.urun = urun;
    document.querySelectorAll('.secenek').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.urun === urun)));
    document.querySelectorAll('input[name="urun"]').forEach((r) => { r.checked = r.value === urun; });
    etiketler.forEach((li, i) => {
      const e = { ...karamelEtiket[i], ...(urun === 'bitter' ? BITTER_ETIKET[i] : {}) };
      li.querySelector('b').textContent = e.baslik; li.querySelector('span').textContent = e.metin;
      li.dataset.x = e.x; li.dataset.y = e.y;
    });
  }
  function sec(yeni) {
    if (yeni === urun || !URUNLER.includes(yeni)) return;
    const onceki = urun;
    urun = yeni;
    secimiGoster();
    const adres = new URL(location.href); adres.searchParams.set('urun', urun);
    try { history.replaceState(history.state, '', adres); } catch { /* dosyadan açılınca adres değişmeyebilir */ }
    urunDegisti(onceki);
  }
  document.querySelectorAll('input[name="urun"]').forEach((r) => r.addEventListener('change', () => sec(r.value)));
  secimiGoster();

  const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  if (sakin || !window.createImageBitmap || !window.ResizeObserver) duragan(); else baslat();

  // Hareketsiz sürüm: aynı yazılar, sahne başına tek kare
  function duragan() {
    const kutu = document.createElement('div');
    kutu.className = 'duragan';
    kutu.append(sahne.querySelector('.acilis'));
    const urunlu = [];
    [['dusus', 'dusus', 51], ['kavrulma', 'kavrulma', 31], ['kalip', 'kalip', 24], ['bar', 'kirilma', 0], ['kesit', 'kirilma', 75]].forEach(([yazi, ad, i]) => {
      if (yazi === 'kalip') kutu.append(sahne.querySelector('.anahtar'));
      const figure = document.createElement('figure'), img = new Image(1280, 720);
      img.loading = 'lazy'; img.alt = ''; img.src = yol(anahtari(ad, urun), i);
      if (URUNLU[ad]) urunlu.push(() => { img.src = yol(anahtari(ad, urun), i); });
      figure.append(sahne.querySelector(`[data-yazi="${yazi}"]`), img);
      kutu.append(figure);
    });
    kutu.append($('etiketler'), sahne.querySelector('.btn-cta'));
    sahne.replaceWith(kutu);
    urunDegisti = () => urunlu.forEach((f) => f());
  }

  function baslat() {
    const ctx = tuval.getContext('2d');
    const PENCERE = klasor === 'mobil' ? 6 : 14; // bellekte çözülmüş tutulan komşu kare sayısı
    const kareler = [], ilk = {};
    Object.keys(SAHNELER).flatMap((ad) => (URUNLU[ad] ? URUNLER.map((u) => [ad, u]) : [[ad, null]])).forEach(([ad, u]) => {
      const anahtar = anahtari(ad, u);
      ilk[anahtar] = kareler.length;
      for (let i = 0; i < kareSayisi(ad); i++) kareler.push({ ad, u, anahtar, i, veri: null, iniyor: false, bmp: null, cozuluyor: false });
    });

    let W = 0, H = 0, dar = false, telefon = false, hedef = 0, konum = -1, kirli = true, gorunur = false, dongude = false, tekKart = false, etiketAcik = true, merkezler = [];
    let eski = null, gecisBas = 0, secimAni = 0; // ürün değişince eski görüntü, yenisi hazır olana kadar ekranda kalır; sonra yumuşak geçiş
    ['vh', 'svh'].forEach((b) => { hero.style.height = `${(TOPLAM + 1) * 100}${b}`; }); // svh tanımayan tarayıcıda vh kalır

    function olc() {
      const w = sahne.clientWidth, h = sahne.clientHeight, k = Math.min(devicePixelRatio || 1, 2);
      if (w === W && h === H && tuval.width === Math.round(w * k)) return;
      W = w; H = h; dar = W / H < 1.15;
      telefon = dar && W < 700;
      tekKart = telefon || (!dar && (H < 560 || (W < 960 && H < 680))); // alçak ekranda dört kart üst üste biner
      Object.entries({ dar, telefon, 'tek-kart': tekKart }).forEach(([sinif, acik]) => sahne.classList.toggle(sinif, acik));
      tuval.width = Math.round(W * k); tuval.height = Math.round(H * k);
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingQuality = 'high';
      kartOlc();
    }
    const oku = () => { const r = hero.getBoundingClientRect(); hedef = sinirla(-r.top / Math.max(1, r.height - H)) * TOPLAM; };

    // --- İndirme: yalnız hero görünürken. Sıra: bakılan yer → yakın sahneler (önce seyrek) → diğer sahnelerin seyrek kareleri.
    // Uzak sahnelerin ayrıntısı, ziyaretçi yaklaşınca iner; aşağı inmeyen ziyaretçi hepsini indirmez.
    let inen = 0, hataSayisi = 0, ara = 0;
    const yakinSahne = (s) => hedef > (s.belirBas ?? s.bas) - 2.2 && hedef < s.cikis + 1;
    function siradaki() {
      let en = null, enPuan = Infinity;
      const yakin = Object.fromEntries(CIZELGE.map((s) => [s.ad, yakinSahne(s)]));
      kareler.forEach((k, no) => {
        if (k.veri || k.iniyor || k.yok >= 3) return;
        const uzaklik = Math.min(100 + no, ...merkezler.filter((m) => m.anahtar === k.anahtar).map((m) => Math.abs(m.i - k.i)));
        const seyrek = k.i % (8 / ADIM) === 0;
        if (k.u && k.u !== urun && (!seyrek || hedef < 2.3)) return; // öbür ürün: yalnız seyrek kareler, en sonda; seçilince kalanı iner
        if (!yakin[k.ad] && !seyrek) return;
        const puan = (k.u && k.u !== urun ? 5000 : uzaklik <= 4 ? 0 : yakin[k.ad] ? (seyrek ? 1000 : 2000) : 3000) + uzaklik;
        if (puan < enPuan) { en = k; enPuan = puan; }
      });
      return en;
    }
    function indir() {
      while (gorunur && !ara && inen < 6) {
        const k = siradaki();
        if (!k) return;
        k.iniyor = true; inen++;
        getir(yol(k.anahtar, dosyaNo(k.ad, k.i))).then((veri) => { k.veri = veri; hataSayisi = 0; kirli = true; }, (e) => {
          if (e.http) k.yok = (k.yok || 0) + 1; // sunucu vermiyorsa üç denemeden sonra bırakır; yerine en yakın kare çizilir
          // Bağlantı sorununda kuyruk bekler ve giderek seyrekleşen aralıklarla yeniden dener
          if (!ara) ara = setTimeout(() => { ara = 0; indir(); }, 1500 * Math.min(++hataSayisi, 6));
        }).finally(() => { inen--; k.iniyor = false; indir(); });
      }
    }
    // Blob: çözme işi ana iş parçacığının dışında yapılır. Dosya çift tıklanınca (file://) fetch çalışmaz, img kullanılır.
    async function getir(url) {
      if (location.protocol !== 'file:') {
        const iptal = new AbortController(), sure = setTimeout(() => iptal.abort(), 20000); // askıda kalan istek kuyruğu tıkamasın
        try {
          const r = await fetch(url, { signal: iptal.signal });
          if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { http: r.status });
          return await r.blob();
        } finally { clearTimeout(sure); }
      }
      const img = new Image(); img.src = url; await img.decode(); return img;
    }

    // --- Bellek: yalnız bakılan karelerin çevresi çözülmüş durur
    const pencerede = (k) => gorunur && merkezler.some((m) => m.anahtar === k.anahtar && Math.abs(m.i - k.i) <= m.r);
    function hazirla() {
      URUNLER.forEach((u) => { // büyük kesit karesi de yalnız gösterilirken bellekte kalır
        if (tamKare[u] && !(gorunur && (u === urun || u === eski))) { tamKare[u].close(); tamKare[u] = null; tamIstendi[u] = false; }
      });
      kareler.forEach((k) => {
        if (!pencerede(k)) { if (k.bmp) { k.bmp.close(); k.bmp = null; } return; }
        if (k.bmp || k.cozuluyor || !k.veri) return;
        k.cozuluyor = true;
        createImageBitmap(k.veri).then((b) => {
          if (pencerede(k)) { k.bmp = b; kirli = true; } else b.close();
        }, () => { k.veri = null; k.yok = 3; }).finally(() => { k.cozuluyor = false; });
      });
    }
    // Kesite yaklaşınca netlik bozulmasın: son karenin 1920 piksellik hâli (aynı görüntü), yalnız dar ekranda
    const tamKare = {}, tamIstendi = {};
    function tamKareHazirla(t) {
      const u = urun;
      if (!dar || tamIstendi[u] || t < 5) return;
      tamIstendi[u] = true;
      getir(`${KLASOR}/kesit-${u}.webp`).then((v) => createImageBitmap(v)).then((b) => { tamKare[u] = b; kirli = true; }, () => { setTimeout(() => { tamIstendi[u] = false; }, 5000); });
    }
    // İstenen kare hazır değilse aynı sahnenin hazır olan en yakın karesi
    function bul(ad, i, u, enUzak = kareSayisi(ad)) {
      const tam = ad === 'kirilma' && i === kareSayisi('kirilma') - 1 && tamKare[u];
      if (tam) return tam;
      for (let d = 0; d < enUzak; d++) for (const j of [i - d, i + d]) {
        const b = j >= 0 && j < kareSayisi(ad) && kareler[ilk[anahtari(ad, u)] + j].bmp;
        if (b) return b;
      }
      return null;
    }

    // Görüntünün ekrandaki yeri. Dar ekranda bar kırılırken kamera kesite yaklaşır (siyah boşluk azalır);
    // telefonda önce sol yarıya bakar, üçüncü etikette sağ yarıya kayar, sonunda geri çekilir.
    const yumusak = (v) => { const p = sinirla(v); return p * p * (3 - 2 * p); };
    function kutu(ad, t) {
      let g = dar ? W * (telefon ? TELEFON_OLCEK : DAR_OLCEK)[ad] : Math.max(W, H * 16 / 9), odak = 0.5;
      if (telefon && ad === 'dusus') odak = NOHUT_SOL + (0.5 - NOHUT_SOL) * yumusak((t - 0.6) / 1.1);
      if (dar && ad === 'kirilma') {
        const yakin = Math.max(g, Math.min(W * (telefon ? 2.4 : 1.4), H * (telefon ? 0.62 : 0.78) * 16 / 9));
        const p = yumusak((t - 6.05) / 1.4), geri = telefon ? yumusak((t - YAZILAR.cta[0] + 0.15) / 0.45) : 0;
        g += (yakin - g) * p * (1 - 0.75 * geri);
        if (telefon) odak += (KESIT_SOL + (KESIT_SAG - KESIT_SOL) * yumusak((t - ETIKET_BAS - 2 * ETIKET_ARA + 0.3) / 0.4) - 0.5) * p * (1 - geri);
      }
      const yuk = g * 9 / 16;
      return { x: sinirla(W / 2 - odak * g, W - g, 0), y: (H - yuk) * ((telefon && TELEFON_DIKEY[ad]) || 0.5), g, yuk };
    }
    function ciz(ad, kare, alfa, t, u = urun) {
      const g = bul(ad, kare, u); if (!g) return;
      const k = kutu(ad, t); ctx.globalAlpha = alfa; ctx.drawImage(g, k.x, k.y, k.g, k.yuk);
      if (k.y > 0) { // üst ve alt kenarı zemine erit
        const pay = k.yuk * (ad === 'kirilma' ? 0.14 : 0.22);
        for (const [y0, y1] of [[k.y - 1, k.y + pay], [k.y + k.yuk + 1, k.y + k.yuk - pay]]) {
          const d = ctx.createLinearGradient(0, y0, 0, y1); d.addColorStop(0, 'rgba(13,8,6,1)'); d.addColorStop(1, 'rgba(13,8,6,0)');
          ctx.fillStyle = d; ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
        }
      }
      ctx.globalAlpha = 1;
    }

    // --- Kesit etiketleri: nokta, çizgi ve kart. Geniş ekranda kartların yeri CSS'te; dar ekranda barın üstüne ve altına burada dizilir.
    const svg = $('cizgiler'), NS = 'http://www.w3.org/2000/svg';
    const isaret = etiketler.map(() => {
      const l = document.createElementNS(NS, 'line'), c = document.createElementNS(NS, 'circle');
      c.setAttribute('r', 7); svg.append(l, c); return { l, c };
    });
    let baslikAlt = 0, kartlar = []; // kartların ölçüsü ve geniş ekrandaki yeri
    function kartOlc() {
      if (!dar) etiketler.forEach((li) => { li.style.left = li.style.top = ''; });
      kartlar = etiketler.map((li) => ({ sol: li.dataset.yer.startsWith('sol'), ust: li.dataset.yer.endsWith('ust'), x: li.offsetLeft, y: li.offsetTop, w: li.offsetWidth, h: li.offsetHeight }));
      const baslik = sahne.querySelector('[data-yazi="kesit"]');
      baslikAlt = baslik.offsetTop + baslik.offsetHeight;
      kirli = true;
    }
    function etiketCiz(t) {
      if (t < ETIKET_BAS - 0.5 && !etiketAcik) return;
      etiketAcik = t >= ETIKET_BAS - 0.5;
      const k = kutu('kirilma', t);
      etiketler.forEach((li, i) => {
        const bas = ETIKET_BAS + i * ETIKET_ARA, gel = sinirla((t - bas) / 0.2);
        // Tek kartlı düzende kartlar birbirinin yerine geçer; sonuncusu yerini "Ürünleri Gör" düğmesine bırakır
        const git = tekKart ? sinirla((t - (i < etiketler.length - 1 ? bas + ETIKET_ARA - 0.12 : YAZILAR.cta[0] - 0.2)) / 0.15) : 0;
        const x = k.x + k.g * li.dataset.x / 100, y = k.y + k.yuk * li.dataset.y / 100, gorun = gel * (1 - git), { l, c } = isaret[i], o = kartlar[i];
        li.style.opacity = c.style.opacity = gorun; c.setAttribute('cx', x); c.setAttribute('cy', y);
        l.style.opacity = tekKart && !dar ? 0 : gorun;
        if (!gorun) return;
        let ux, uy; // çizginin karta değdiği yer
        if (dar) {
          const kx = sinirla((telefon ? x : W * (o.sol ? 0.26 : 0.74)) - o.w / 2, 20, W - 20 - o.w);
          const ky = o.ust ? Math.max(k.y + k.yuk * BAR_UST - 30 - o.h, baslikAlt + 12) : Math.min(k.y + k.yuk * BAR_ALT + 26, H - 88 - o.h);
          li.style.left = `${kx}px`; li.style.top = `${ky}px`;
          ux = sinirla(x, kx + 24, kx + o.w - 24); uy = o.ust ? ky + o.h : ky;
        } else { ux = o.sol ? o.x + o.w : o.x; uy = o.y + o.h / 2; }
        l.setAttribute('x1', x); l.setAttribute('y1', y); l.setAttribute('x2', x + (ux - x) * gel); l.setAttribute('y2', y + (uy - y) * gel);
      });
    }
    document.fonts?.ready.then(kartOlc);

    const yazilar = Object.entries(YAZILAR).map(([ad, [a, b]]) => ({ el: sahne.querySelector(`[data-yazi="${ad}"]`), a, b }));
    function goster(t) {
      if (t < 0.5 && !bul('dusus', 0, urun)) ctx.clearRect(0, 0, W, H); // ilk kare inene kadar CSS'teki zemin görünür
      else { ctx.fillStyle = '#0d0806'; ctx.fillRect(0, 0, W, H); }
      const cizilecek = []; merkezler = [];
      CIZELGE.forEach((s, no) => {
        const girisi = s.belirBas ?? s.bas, n = kareSayisi(s.ad);
        const kare = Math.round(sinirla((t - s.bas) / (s.son - s.bas)) * (n - 1));
        if ((no === 0 || t > girisi - 0.6) && t < s.cikis + 0.4) [urun, URUNLU[s.ad] && eski].forEach((u) => u && merkezler.push({ anahtar: anahtari(s.ad, u), i: kare, r: u === eski ? 1 : PENCERE }));
        if ((no === 0 || t >= girisi) && t <= s.cikis) cizilecek.push([s.ad, kare, Math.min(s.belir ? sinirla((t - girisi) / s.belir) : 1, s.karar ? sinirla((s.cikis - t) / s.karar) : 1)]);
      });
      hazirla();
      let gecis = 1;
      if (eski) {
        const sahnesi = cizilecek.filter(([ad]) => URUNLU[ad]), simdi = performance.now();
        // Yavaş bağlantıda 1,5 saniye sonra eldeki en yakın kareye razı olur
        if (!gecisBas && sahnesi.every(([ad, kare]) => bul(ad, kare, urun, simdi - secimAni > 1500 ? undefined : 3))) gecisBas = simdi;
        gecis = !sahnesi.length ? 1 : gecisBas ? sinirla((simdi - gecisBas) / GECIS) : 0;
      }
      cizilecek.forEach(([ad, kare, alfa]) => {
        if (eski && URUNLU[ad]) { ciz(ad, kare, alfa, t, eski); if (gecis > 0) ciz(ad, kare, alfa * gecis, t); } else ciz(ad, kare, alfa, t);
      });
      if (eski && gecis === 1) { eski = null; kirli = true; } else if (eski && gecisBas) kirli = true;
      tamKareHazirla(t);
      yazilar.forEach(({ el, a, b }) => {
        const o = Math.min(sinirla((t - a) / 0.25), sinirla((b - t) / 0.25));
        el.style.opacity = o; el.style.translate = `0 ${(1 - o) * 14}px`;
        if (el.matches('a, .secim, .anahtar')) el.style.visibility = o > 0 ? 'visible' : 'hidden'; // görünmezken tıklanmasın, sekmeyle seçilmesin
      });
      etiketCiz(t); indir();
    }

    function dongu() {
      if (!gorunur) { dongude = false; return; }
      if (konum < 0) konum = hedef;
      const fark = hedef - konum;
      if (Math.abs(fark) > 0.0005) { konum += Math.abs(fark) > 3 ? fark : fark * 0.16; kirli = true; } // büyük atlamada geriye sarmadan gider
      if (kirli) { kirli = false; goster(konum); }
      requestAnimationFrame(dongu);
    }

    addEventListener('scroll', oku, { passive: true });
    new ResizeObserver(() => { olc(); oku(); }).observe(sahne);
    new IntersectionObserver((girdiler) => {
      const simdi = girdiler[girdiler.length - 1].isIntersecting; // birden çok kayıt gelebilir; sonuncusu günceldir
      if (simdi === gorunur) return;
      gorunur = simdi;
      if (gorunur) { olc(); oku(); konum = hedef; kirli = true; if (!dongude) { dongude = true; requestAnimationFrame(dongu); } } else hazirla(); // görünmezken çözülmüş kareleri bırakır
    }).observe(hero);
    olc(); oku();

    urunDegisti = (onceki) => {
      const simdi = performance.now();
      if (urun === eski) { // geçiş bitmeden geri dönüldü: kaldığı orandan tersine oynar
        if (gecisBas) { gecisBas = simdi - (1 - sinirla((simdi - gecisBas) / GECIS)) * GECIS; eski = onceki; } else eski = null;
      } else { eski = onceki; gecisBas = 0; secimAni = simdi; setTimeout(() => { kirli = true; }, 1600); }
      kartOlc();
    };
    // Durakta seçince kalıp sahnesine iner
    document.querySelectorAll('.secenek').forEach((b) => b.addEventListener('click', () => {
      sec(b.dataset.urun);
      const r = hero.getBoundingClientRect();
      scrollTo({ top: scrollY + r.top + (KALIP_ANI + 0.25) / TOPLAM * (r.height - H), behavior: 'smooth' });
    }));
  }
})();
