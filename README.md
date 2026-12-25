# ÇokLeb

**Leblebisi çok, lezzeti şok.**

Ağın leblebisini çikolatanın içine taşıyan hayali bir marka için tanıtım sitesi.

🔗 **Canlı site:** https://cokleb.vercel.app

https://github.com/user-attachments/assets/fa44a3bc-127c-4a3d-8ac9-66edd500865f

## Hikâyesi

İlk sürüm, Fırat Üniversitesi Bilişim ve Yazılım Topluluğu'nun (BYT) 1 Kasım 2026'da Elazığ'da düzenlediği [GakCoding](https://www.bytfirat.com/etkinlikler/gakcoding) yarışmasında 4 kişilik ekiple geliştirildi. Takımlar Elazığ'ın yöresel ürünlerinden birini seçip onun sitesini yaptı; biz Ağın leblebisini seçtik. Bu sürüm [`yarisma.html`](https://cokleb.vercel.app/yarisma.html) sayfasında duruyor.

Yarışmadan sonra siteyi tek başıma baştan yeniledim. Kaydırmaya bağlı kare animasyonu, Bitter / Karamel seçimi, demo sipariş, yeni logo ve ambalaj teması bu sürümde geldi.

## Neler var

- **Kaydırmayla oynayan giriş:** Nohutun düşüşü, kumda kavrulması, çikolatayla buluşması ve barın kırılışı, sayfa kaydırıldıkça canvas üzerinde kare kare oynar.
- **Bitter / Karamel seçimi:** Seçilen ürüne göre kareler ve kesit etiketleri değişir.
- **Ürün kesiti:** Barın katmanları işaret çizgileriyle anlatılır.
- **Demo sipariş:** Adet seçimi, anlık toplam, form doğrulaması ve WhatsApp ile gönderme seçeneği. Hiçbir şey gerçekten gönderilmez.

## Teknik ayrıntılar

Animasyon, kütüphane kullanmadan yaklaşık 670 WebP kareyle yapıldı.

- **Akıcılık:** Kareler `fetch` ile indirilir, `createImageBitmap` ile ana iş parçacığını kilitlemeden çözülür.
- **Bellek:** Yalnız o an bakılan karelerin çevresi çözülmüş tutulur; uzaktaki kareler bellekten bırakılır. Giriş ekrandan çıkınca (`IntersectionObserver`) döngü durur.
- **Mobil:** Telefonda ayrı, daha hafif kare seti yüklenir ve iki karede bir kullanılır; çizim yoğunluğu `devicePixelRatio` ile en çok 2x'e sınırlanır.
- **Erişilebilirlik:** Hareketi azalt ayarında ya da veri tasarrufu modunda animasyon yerine her sahne tek kareyle gösterilir.
- **Ağ:** İnemeyen kareler giderek seyrekleşen aralıklarla yeniden denenir. Kareler Vercel'de bir yıl önbelleğe alınır; klasör sürümlü (`kareler/v1`) olduğu için değiştiğinde eskisi kullanılmaz.

**Kullanılanlar:** HTML · CSS · JavaScript · Canvas · Vercel

## Yarışma ekibi

- [Ferihan Duha Urhan](https://www.linkedin.com/in/ferihan-duha-urhan-77171043a/)
- Hakan Altıparmak
- [Ömer Zaif](https://www.linkedin.com/in/%C3%B6mer-zaif-804b5542a/)
- [Muhammed Cengiz](https://www.linkedin.com/in/mhmdcngz/)

---

ÇokLeb hayali bir markadır; görseller yapay zekâ ile üretilmiştir.
