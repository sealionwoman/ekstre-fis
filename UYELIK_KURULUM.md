# Üyelik ve ücretsiz deneme kurulumu (v1.3)

Bu sürümle siteye e-posta ile giriş ve ücretsiz deneme eklenir:

- Kullanıcı e-posta adresini yazar, gelen bağlantıya tıklayarak girer (şifre yok).
- İlk girişte **14 gün ve 3 ekstrelik** deneme lisansı kendiliğinden açılır.
- PDF yükleme ve önizleme serbesttir; **Excel ve CSV indirme** lisans kontrolünden geçer.
- Aynı ekstreyi tekrar indirmek hak düşürmez.
- Süre ya da hak dolunca indirme durur ve sizin yazdığınız iletişim metni görünür.
- PDF ve ekstre içeriği yine hiçbir yere gönderilmez. Sunucuda yalnızca e-posta, lisans bilgisi ve
  her ekstre için kart son 4 hane + dönemden üretilmiş tek yönlü bir özet tutulur.

`uyelik-ayar.js` boş kaldığı sürece üyelik kapalıdır ve site bugünkü gibi herkese açık çalışır.

## Kurulum (yaklaşık 20 dakika)

1. **supabase.com**'da ücretsiz hesap açın, **New project** deyin. Bölge olarak **Frankfurt (eu-central-1)** seçin.
   Veritabanı şifresini güvenli bir yere not edin.
2. Soldan **SQL Editor → New query**. `supabase/kurulum.sql` dosyasının tamamını yapıştırıp **Run**.
   "Success" görmelisiniz. Dosya tekrar çalıştırılabilir, mevcut kayıtları bozmaz.
3. **Authentication → URL Configuration**:
   - *Site URL*: `https://sealionwoman.github.io/ekstre-fis/`
   - *Redirect URLs*: aynı adresi ekleyin.
4. **Authentication → Email Templates** (isteğe bağlı ama önerilir): *Confirm signup* ve *Magic Link*
   şablonlarının konusunu ve metnini Türkçe yazın, ör. "Ekstre-fiş giriş bağlantınız". `{{ .ConfirmationURL }}`
   ifadesini silmeyin; bağlantı odur.
5. **Project Settings → API** sayfasından *Project URL* ve *anon public* anahtarını kopyalayıp
   `uyelik-ayar.js` içine yazın. `iletisim` satırına deneme bitince görünecek metni yazın.
   **service_role** anahtarını hiçbir dosyaya yazmayın.
6. GitHub'da depoda **Add file → Upload files** ile şu dosyaları yükleyin ve **Commit changes**:
   `index.html`, `uyelik.js`, `uyelik-ayar.js`, `UYELIK_KURULUM.md`, `supabase/kurulum.sql`.
7. Siteyi açın, kendi e-postanızla giriş yapıp bir ekstre indirerek deneyin.

## Lisansları yönetmek

**Table Editor → lisanslar** tablosunda her kullanıcı bir satırdır. Satıra tıklayıp değiştirin:

| Ne yapmak istiyorsunuz | plan | bitis | ekstre_hakki |
|---|---|---|---|
| Pilot kullanıcıya 3 ay ücretsiz | pilot | 3 ay sonrası | boş (sınırsız) |
| Yıllık lisans satıldı | yillik | 1 yıl sonrası | boş |
| Denemeyi 7 gün uzat | deneme | 7 gün sonrası | 3 |

Kullanılan ekstreler **kullanimlar** tablosunda görünür.

## Bilinmesi gerekenler

- Supabase'in ücretsiz e-posta gönderimi saatte birkaç e-postayla sınırlıdır. Pilot için yeterli;
  kullanıcı sayısı artınca *Authentication → SMTP Settings* ile kendi e-posta hizmetinizi bağlayın.
- Ücretsiz Supabase projesi 1 hafta hiç kullanılmazsa duraklatılır; panelden tek tıkla yeniden açılır.
- Kontrol tarayıcıda yapılır ve kod herkese açık depoda durur. Bilgili biri kodu değiştirerek kilidi
  atlayabilir. Pilot ve ilk satışlar için yeterlidir; ücretli satışa geçerken depoyu gizli yapıp
  Cloudflare Pages gibi ticari kullanıma izin veren bir barındırmaya taşımak gerekir (GitHub Pages'in
  kuralları ticari kullanıma izin vermiyor).
- E-posta adresi kişisel veridir ve sunucu yurt dışındadır (Frankfurt). Satışa başlamadan önce
  aydınlatma metni ve gizlilik politikası sayfası eklenmelidir.
- Ödeme (iyzico) bu sürümde yok. Ödeme alındığında lisansı şimdilik yukarıdaki tablodan elle uzatırsınız.
