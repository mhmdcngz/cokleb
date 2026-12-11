// Hero: kaydırmaya bağlı kare dizisi (canvas). Kütüphane yok.
(() => {
  // Kareler değişirse klasör adını artırın (v2…): vercel.json bu klasörü bir yıl önbelleğe aldırıyor
  const KLASOR = 'kareler/v1';
  const SAHNELER = { dusus: 52, kavrulma: 32, kalip: 48, kirilma: 76 }; // sahne başına kare sayısı

  // Zaman çizelgesi, birim: ekran yüksekliği. Kareler bas–son arasında oynar; sahne belirBas'ta belirir, cikis'te kararır.
  const CIZELGE = [
    { ad: 'dusus', bas: 0.8, son: 2.9, cikis: 2.9 },
    { ad: 'kavrulma', bas: 2.9, son: 4.7, cikis: 5, karar: 0.25 },
    { ad: 'kalip', bas: 5.1, son: 6.8, cikis: 6.85, karar: 0.2, belirBas: 4.9, belir: 0.25 },
    { ad: 'kirilma', bas: 7.5, son: 10, cikis: 99, belirBas: 6.8, belir: 0.3 },
  ];
  const YAZILAR = { acilis: [-1, 0.75], dusus: [1, 2.7], kavrulma: [3.1, 4.7], kalip: [5.15, 6.5], bar: [7, 8], kesit: [9.7, 99], cta: [12, 99] };
  const ETIKET_BAS = 10, ETIKET_ARA = 0.45, TOPLAM = 12.6;
  // Dar ekranda görüntü genişliği (ekran genişliğinin katı): önemli nesne kadrajda kalsın
  const DAR_OLCEK = { dusus: 1.34, kavrulma: 1.34, kalip: 1.16, kirilma: 1.04 };

  const $ = (id) => document.getElementById(id);
  const hero = $('hero'), sahne = $('sahne'), tuval = $('tuval');
  const sinirla = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const klasor = Math.min(screen.width, screen.height) < 600 ? 'mobil' : 'genis';
  const yol = (ad, i) => `${KLASOR}/${klasor}/${ad}-${String(i).padStart(3, '0')}.webp`;

  const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  if (sakin || !window.createImageBitmap || !window.ResizeObserver) duragan(); else baslat();

  // Hareketsiz sürüm: aynı yazılar, sahne başına tek kare
  function duragan() {
    const kutu = document.createElement('div');
    kutu.className = 'duragan';
    kutu.append(sahne.querySelector('.acilis'));
    [['dusus', 'dusus', 51], ['kavrulma', 'kavrulma', 31], ['kalip', 'kalip', 24], ['bar', 'kirilma', 0], ['kesit', 'kirilma', 75]].forEach(([yazi, ad, i]) => {
      const figure = document.createElement('figure'), img = new Image(1280, 720);
      img.loading = 'lazy'; img.alt = ''; img.src = yol(ad, i);
      figure.append(sahne.querySelector(`[data-yazi="${yazi}"]`), img);
      kutu.append(figure);
    });
    kutu.append($('etiketler'), sahne.querySelector('.btn-cta'));
    sahne.replaceWith(kutu);
  }

  function baslat() {
    const ctx = tuval.getContext('2d');
    const PENCERE = klasor === 'mobil' ? 10 : 14; // bellekte çözülmüş tutulan komşu kare sayısı
    const kareler = [], ilk = {};
    Object.entries(SAHNELER).forEach(([ad, n]) => {
      ilk[ad] = kareler.length;
      for (let i = 0; i < n; i++) kareler.push({ ad, i, veri: null, iniyor: false, bmp: null, cozuluyor: false });
    });

    let W = 0, H = 0, dar = false, hedef = 0, konum = -1, kirli = true, gorunur = false, dongude = false, tekKart = false, merkezler = [];
    ['vh', 'svh'].forEach((b) => { hero.style.height = `${(TOPLAM + 1) * 100}${b}`; }); // svh tanımayan tarayıcıda vh kalır

    function olc() {
      const w = sahne.clientWidth, h = sahne.clientHeight, k = Math.min(devicePixelRatio || 1, 2);
      if (w === W && h === H && tuval.width === Math.round(w * k)) return;
      W = w; H = h; dar = W / H < 1.15;
      tekKart = dar || H < 560; // alçak ekranda (yatay telefon) dört kart üst üste biner
      sahne.classList.toggle('dar', dar); sahne.classList.toggle('tek-kart', tekKart);
      tuval.width = Math.round(W * k); tuval.height = Math.round(H * k);
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingQuality = 'high';
      kirli = true;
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
        const uzaklik = merkezler.length ? Math.min(...merkezler.map((m) => Math.abs(m - no))) : no;
        const seyrek = k.i % 8 === 0;
        if (!yakin[k.ad] && !seyrek) return;
        const puan = (uzaklik <= 4 ? 0 : yakin[k.ad] ? (seyrek ? 1000 : 2000) : 3000) + uzaklik;
        if (puan < enPuan) { en = k; enPuan = puan; }
      });
      return en;
    }
    function indir() {
      while (gorunur && !ara && inen < 6) {
        const k = siradaki();
        if (!k) return;
        k.iniyor = true; inen++;
        getir(yol(k.ad, k.i)).then((veri) => { k.veri = veri; hataSayisi = 0; kirli = true; }, (e) => {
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
    const pencerede = (no) => gorunur && merkezler.some((m) => Math.abs(no - m) <= PENCERE);
    function hazirla() {
      kareler.forEach((k, no) => {
        if (!pencerede(no)) { if (k.bmp) { k.bmp.close(); k.bmp = null; } return; }
        if (k.bmp || k.cozuluyor || !k.veri) return;
        k.cozuluyor = true;
        createImageBitmap(k.veri).then((b) => {
          if (pencerede(no)) { k.bmp = b; kirli = true; } else b.close();
        }, () => {}).finally(() => { k.cozuluyor = false; });
      });
    }
    // İstenen kare hazır değilse aynı sahnenin hazır olan en yakın karesi
    function bul(ad, i) {
      for (let d = 0; d < SAHNELER[ad]; d++) for (const j of [i - d, i + d]) {
        const b = j >= 0 && j < SAHNELER[ad] && kareler[ilk[ad] + j].bmp;
        if (b) return b;
      }
      return null;
    }

    const kutu = (ad) => {
      const g = dar ? W * DAR_OLCEK[ad] : Math.max(W, H * 16 / 9), y = g * 9 / 16;
      return { x: (W - g) / 2, y: (H - y) / 2, g, yuk: y };
    };
    function ciz(ad, kare, alfa) {
      const g = bul(ad, kare); if (!g) return;
      const k = kutu(ad); ctx.globalAlpha = alfa; ctx.drawImage(g, k.x, k.y, k.g, k.yuk);
      if (dar) { // üst ve alt kenarı zemine erit
        const pay = k.yuk * 0.22;
        for (const [y0, y1] of [[k.y - 1, k.y + pay], [k.y + k.yuk + 1, k.y + k.yuk - pay]]) {
          const d = ctx.createLinearGradient(0, y0, 0, y1); d.addColorStop(0, 'rgba(13,8,6,1)'); d.addColorStop(1, 'rgba(13,8,6,0)');
          ctx.fillStyle = d; ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
        }
      }
      ctx.globalAlpha = 1;
    }

    // --- Kesit etiketleri: nokta, çizgi ve kart
    const etiketler = [...document.querySelectorAll('#etiketler li')], svg = $('cizgiler'), NS = 'http://www.w3.org/2000/svg';
    const isaret = etiketler.map(() => {
      const l = document.createElementNS(NS, 'line'), c = document.createElementNS(NS, 'circle');
      c.setAttribute('r', 5); svg.append(l, c); return { l, c };
    });
    function etiketCiz(t) {
      const k = kutu('kirilma');
      etiketler.forEach((li, i) => {
        const bas = ETIKET_BAS + i * ETIKET_ARA, gel = sinirla((t - bas) / 0.2);
        // Telefonda kartlar birbirinin yerine geçer; sonuncusu yerini "Ürünleri Gör" düğmesine bırakır
        const git = tekKart ? sinirla((t - (i < etiketler.length - 1 ? bas + ETIKET_ARA : YAZILAR.cta[0] - 0.1)) / 0.15) : 0;
        const x = k.x + k.g * li.dataset.x / 100, y = k.y + k.yuk * li.dataset.y / 100, { l, c } = isaret[i];
        li.style.opacity = gel * (1 - git); c.style.opacity = tekKart ? gel * (1 - git) : gel; c.setAttribute('cx', x); c.setAttribute('cy', y);
        l.style.opacity = tekKart ? 0 : gel; if (tekKart || !gel) return;
        const sol = li.dataset.yer.startsWith('sol'), kx = sol ? li.offsetLeft + li.offsetWidth : li.offsetLeft, ky = li.offsetTop + li.offsetHeight / 2;
        l.setAttribute('x1', x); l.setAttribute('y1', y); l.setAttribute('x2', x + (kx - x) * gel); l.setAttribute('y2', y + (ky - y) * gel);
      });
    }

    const yazilar = Object.entries(YAZILAR).map(([ad, [a, b]]) => ({ el: sahne.querySelector(`[data-yazi="${ad}"]`), a, b }));
    function goster(t) {
      ctx.fillStyle = '#0d0806'; ctx.fillRect(0, 0, W, H);
      const cizilecek = []; merkezler = [];
      CIZELGE.forEach((s, no) => {
        const girisi = s.belirBas ?? s.bas, n = SAHNELER[s.ad];
        const kare = Math.round(sinirla((t - s.bas) / (s.son - s.bas)) * (n - 1));
        if ((no === 0 || t > girisi - 0.6) && t < s.cikis + 0.4) merkezler.push(ilk[s.ad] + kare);
        if ((no === 0 || t >= girisi) && t <= s.cikis) cizilecek.push([s.ad, kare, Math.min(s.belir ? sinirla((t - girisi) / s.belir) : 1, s.karar ? sinirla((s.cikis - t) / s.karar) : 1)]);
      });
      hazirla(); cizilecek.forEach((c) => ciz(...c));
      yazilar.forEach(({ el, a, b }) => {
        const o = Math.min(sinirla((t - a) / 0.25), sinirla((b - t) / 0.25));
        el.style.opacity = o; el.style.translate = `0 ${(1 - o) * 14}px`;
        if (el.matches('a')) el.style.visibility = o > 0 ? 'visible' : 'hidden'; // görünmezken tıklanmasın, sekmeyle seçilmesin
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
  }
})();
