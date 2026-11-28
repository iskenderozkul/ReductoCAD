# CycloReducto 2.0 — 3 Mimarili Hassas Redüktör Mühendislik ve CAD Yazılımı
*(Sikloidal Tek/Tandem • Planet Redüktör • Gerinim Dalgalı Dişli / Strain Wave Gear)*

> [!CAUTION]
> **YASAL UYARI VE SORUMLULUK REDDİ (DISCLAIMER):**  
> Bu yazılım, web simülasyonu, hesaplamalar, 2B/3B animasyonlar ve dışa aktarılan tüm CAD/üretim dosyaları (`.stl`, `.step`, `.dxf`, `bom.csv`, mühendislik raporları) **yalnızca eğitim, araştırma ve ön tasarım amaçlıdır**.  
> Analitik modeller gerçek üretim toleranslarını, ısıl işlem kalitesini, yağlama koşullarını, dinamik darbe yüklerini ve montaj hatalarını kapsamaz. Bu yazılımın veya çıktılarının kullanılması, üretilmesi ya da herhangi bir sistemde uygulanması sonucunda doğabilecek **hiçbir mekanik arıza, iş kazası, maddi zarar veya kayıptan yazar ve katkı sağlayanlar sorumlu tutulamaz**. Nihai mühendislik doğrulaması ve tüm sorumluluk kullanıcıya aittir.
>
> *NO WARRANTY / NO LIABILITY: Provided "AS IS" for educational and preliminary design purposes only. The author assumes zero liability for manufacturing defects, mechanical failures, injuries, or damages resulting from the use of this software or its generated CAD outputs.*

---

> **Canlı Web Sürümü (Kurulumsuz Tarayıcıda Dene — GitHub Pages):**  
> **[https://iskenderozkul.github.io/cycloidal-drive/](https://iskenderozkul.github.io/cycloidal-drive/)**
>
> Tarayıcı üzerinden kurulum yapmadan **3 temel hassas redüktör mimarisini** tasarlayabilir, **canlı 2B/3B animasyon** ile çalıştırabilir, **`📏 Olcu Al`** / **`Sakla`** / **`Seffaf Yap`** araçlarını kullanabilir ve watertight `.stl`, ISO-10303-21 `.step`, `.dxf`, `bom.csv` + raporu tek tıkla **`.zip` paketi** olarak indirebilirsiniz.

**CycloReducto 2.0**, kamuya açık temel kinematik ilkelere dayanan 3 hassas güç aktarım mimarisini tek platformda birleştiren açık kaynaklı bir Web (HTML5/Three.js) ve Masaüstü (.NET 8) mühendislik & B-Rep CAD üretim paketidir:
1. **Sikloidal Redüktör (Tek Kademe & 2 Kademeli Tandem):** $k = 1 / k = 2$, tek/çift disk (180° faz) ve 15 parçalı Tandem montaj.
2. **Planet Redüktör (`docs/drives/planetary.js`):** Gerçek involüt güneş ($Z_s$), yörünge + kendi ekseninde dönen planetler ($Z_p \times N_p$), sabit iç çember dişli ($Z_r$) ve taşıyıcı (*eşeksenlilik ve montaj faz kontrolleriyle*).
3. **Gerinim Dalgalı Dişli / Strain Wave Gear (`docs/drives/strainwave.js`):** Eliptik dalga üreteci (*Wave Generator*), eliptik yörüngede dönen esnek rulman bilyaları, **canlı 3B elastik eliptik deformasyona uğrayan esnek dişli kap** ($Z_f$) ve sabit iç dişli halka ($Z_c = Z_f + 2$).

---

## Üretilen Tam Mekanik Montaj Parçaları

### Tek Kademeli Montaj (9 Parça)
| Parça Kodu | Bileşen | Üretilen Gerçek Mekanik Detaylar |
| :--- | :--- | :--- |
| `01_housing_base` | Alt Gövde (Motor & Pim Kasası) | NEMA 17/23/34 veya dairesel flanş motor delikleri, pilot yuvası, taban pim soketleri, taraklı (scalloped) pim cepleri, çevre gövde cıvata delikleri |
| `02_ring_pins` | Sabit Kasa Pimleri | $R_w$ dairesi üzerinde $Z_p$ adet sertleştirilmiş DIN 6325 pim veya ticari sabit pim rulmanı |
| `03_cycloidal_disc_1` | Sikloidal Disk 1 | Analitik kısaltılmış epitrokoid dış profil, merkez rulman deliği, $N_{\text{out}}$ adet çıkış tahrik pimi deliği |
| `04_cycloidal_disc_2` | Sikloidal Disk 2 (180° Faz) | $-k\pi / Z_c$ faz kaydırmalı ikiz disk (dinamik denge ve yük paylaşımı için, hem çift hem tek $Z_p$ destekli) |
| `05_eccentric_shaft` | Eksantrik Giriş Mili | 180° karşıt ikiz eksantrik kamlar ($\pm e$), ara boyun, baskı yakası ve D-kesitli motor mili kanalı |
| `06_spacer_ring` | Ara Bilezik (Spacer) | İki disk arasındaki eksenel boşluğu sağlayan ara pul/bilezik |
| `07_output_carrier` | Çıkış Taşıyıcı & Pimler | Gövdeyle yekpare $N_{\text{out}}$ adet çıkış tahrik pimi, taşıyıcı flanş, çıkış rulman muylusu ve montaj cıvata delikleri |
| `08_housing_cover` | Üst Kapak (Rulman Yatağı) | Çıkış ana rulmanı yuvası, tutucu omuz, pim soketleri ve alt gövde ile hizalı cıvata delikleri |
| `09_bearings` | Rulmanlar | Eksantrik disk rulmanları + çıkış ana rulmanı |

### Tandem (2 Kademeli) Modül Ek Parçaları (Toplam 14 Parça)
**Tandem (2K)** modu aktif edildiğinde ($i_{\text{toplam}} = i_1 \times i_2$, örn. `11 × 15 = 165:1`):
- `10_interstage_housing`: Alt Kademe 1 ve Üst Kademe 2'yi birleştiren ortak dış çaplı ara diyafram gövde (ara rulman yatağı + K1 üst soketleri + K2 alt soketleri ve taraklı K2 pim duvarı)
- `11_interstage_shaft`: Kademe 1 çıkış pimleri + flanşı + ara rulman muylusu + Kademe 2'nin 180° fazlı eksantrik kamlarını tek parça halinde taşıyan yekpare ara mil
- `12_stage2_ring_pins`, `13_stage2_disc_1`, `14_stage2_disc_2`, `15_stage2_spacer`: Kademe 2 sabit pimleri, 180° fazlı ikiz diskleri ve ara bileziği

---

## Gereksinimler ve Kurulum (Masaüstü Sürümü)

- **İşletim Sistemi:** Windows 10 / Windows 11 (x64)
- **SDK:** [.NET 8.0 SDK](https://dotnet.microsoft.com/download/dotnet/8.0) (veya üzeri)

```powershell
git clone https://github.com/iskenderozkul/cycloidal-drive.git
cd cycloidal-drive
dotnet build "app/src/CycloReducto.csproj" -c Release
dotnet run --project "app/src/CycloReducto.csproj" -c Release
```

---

## Nasıl Kullanılır? (Adım Adım)

### 1. Hazır Preset Seçimi veya Özel Tasarım (5 Sekme)
Üst çubuktaki **Preset** menüsünden hazır tasarımlardan birini seçebilirsiniz:
- `NEMA 17 29:1 (Referans)` — $Z_p = 30, Z_c = 29, R_w = 35\text{ mm}, e = 1.0\text{ mm}$
- `NEMA 23 19:1 (Orta Tork)` — $Z_p = 20, Z_c = 19, R_w = 48\text{ mm}, e = 1.5\text{ mm}$
- `Endustriyel Rulmanli 11:1` — Sabit pimleri rulmanlı yüksek tork tasarımı
- `Ikili Lob 12:1 (k=2)` — İkili lob farkı ($Z_c = Z_p - 2$)
- `Tek Pim Testi 12:1 (Zp=13)` — Tek sabit pim sayısında çift disk doğrulaması
- **`Tandem 2-Kademe 165:1 (11x15)`** — 2 kademeli tam Tandem redüktör (`i1=11`, `i2=15`, toplam `165:1`)

Sol taraftaki **5 sekmeden** tüm parametreleri ayarlayın:
1. **Performans:** Çıkış torku $T_2$ [Nm], giriş devri $n_1$ [rpm], hedef rulman ömrü [saat], $SF$, $K_A$ ve malzemeler.
2. **Sikloid:** $Z_p$, lob farkı $k$, pim dairesi $R_w$, eksantrisite $e$, sert pim / rulman modu ve profil boşluğu $d_r$ ($K_1 = \frac{e Z_p}{k R_w} < 0.92$ önerilir).
3. **Disk/Delik:** Çift disk (180° faz), disk ve spacer kalınlıkları, çıkış pimi adedi/çapı/$R_{\text{out}}$ ($D_{\text{delik}} = D_{\text{out}} + 2e + 2c_{\text{out}}$).
4. **Kasa/Rulman:** Motor arayüzü (`NEMA 17/23/34/Custom`), giriş mili çapı, duvar/taban/kapak kalınlıkları, cıvata sayısı ve rulman seçimleri.
5. **Tandem (2K):** 2. kademe modunu açıp kapatma, $Z_{p2}, k_2, R_{w2}, e_2$, 2. kademe disk/çıkış ölçüleri, ara kademe rulmanı ve K2 eksantrik rulmanı.

### 2. Gelişmiş 2B Kinematik & Animasyon Kontrol Modülü
- **Oynatma:** `▶ Oynat / ⏸ Duraklat`, tek adım geri/ileri **`◀ -5°` / `+5° ▶`**, sıfırlama **`⟲ 0°`**.
- **Hız & Yön & Açı:** `0.1x – 4.0x` hız ayarı, `CW / CCW` dönüş yönü değiştirme ve `0° – 1080°` arası **Açı $\varphi$ kaydırıcısı (scrubber)**.
- **Katmanlar & Kuvvetler:** Kasa & Pimler, Disk 1, Disk 2, Çıkış Pimleri ve aktif sıkışan pimler üzerindeki **Temas Kuvvet Vektörleri** katmanlarını açıp kapatabilirsiniz.
- **Tandem Görünümü:** Tandem modunda `Yan Yana (1+2)`, `Kademe 1` veya `Kademe 2` arasında anlık geçiş yapabilirsiniz (ayrıca fare tekerleği ile yakınlaştırma ve sürükleyerek kaydırma desteklidir).

### 3. 3B Tam Montaj, Canlı Animasyon, Parça Kontrolü ve Ölçü Alma
- **Açık / Koyu Mühendislik Teması & Ortografik Temas Kontrolü:** Varsayılan yüksek kontrastlı **Açık Mühendislik CAD Teması**, net **CAD Kenar Çizgileri (`Kenarlar`)** ve `Ustten / Onden / Ortografik` kamera modu sayesinde perspektif derinlik yanılsaması olmadan disk loblarının pimlerle gerçek `0.05 mm` temas boşluğunu doğrulayabilirsiniz.
- **Akıllı Oversize / Geometri Koruma Sistemi:** Kendini kesen profil (`K1 >= 0.94`), üst üste binen pim/rulmanlar (`MR52–626` minyatür rulmanlar dahil otomatik seçim), alttan kesme (*undercut*) veya yetersiz çıkış/kam et kalınlığı girildiğinde bozuk 3B üretim ve CAD dışa aktarımı otomatik durdurulur; tek tıkla **`⚡ Guvenli Olculere Otomatik Duzelt`** önerisi sunulur.
- **Görsel Parametre Rehberi:** Kenar çubuğu sekmelerinin altında `Rw, e, Zp, Zc, t, Spacer, N_out, R_out, D_delik` gibi kritik ölçüleri teknik çizimle açıklayan gömülü SVG şemaları yer alır.
- **Canlı 3B Animasyon (`▶ 3B Oynat`):** Giriş eksantrik mili, Kademe 1 diskleri **+ eksantrik rulmanları**, ara kademe mili, Kademe 2 diskleri ve çıkış taşıyıcı gerçek kinematik oranlarıyla senkronize döner.
- **Parça Sakla / İzole Et / Şeffaf Yap & 3B Ölçü Alma (`📏 Ölçü Al`):** Köşe yakalama (*snap*) ve parça bazlı opaklık kontrolü.

### 4. SolidWorks 2020+, Autodesk Fusion 360, FreeCAD ve STEP AP214 Çıktıları
- **SolidWorks 2020+ (2020–2026):** Evrensel `ISO-10303-21 STEP AP214` (`.step` tekil ve tam montaj) ile doğrudan açılabilir; ayrıca indirme paketindeki `parametric/solidworks_2020_parametric.bas` VBA makrosu (`Tools → Macro → Run`) ve `solidworks_equations.txt` (`Tools → Equations → Import`) sayesinde SolidWorks içinde **Global Variables, Spline ve Extrude unsur ağacına sahip yerel düzenlenebilir `.SLDPRT`** oluşturabilirsiniz.
- **Autodesk Fusion 360:** `parametric/fusion360_parametric.py` betiği (*Utilities → Scripts and Add-Ins → Run*) ile tüm ölçüler **User Parameters** ve düzenlenebilir **Timeline / Sketch** olarak Fusion 360 içine aktarılır.
- **FreeCAD & 2B/3B:** `parametric/freecad_parametric.py`, watertight `.stl`, çok katmanlı AutoCAD R12 `.dxf`, `bom.csv`, `report.txt` ve `design_params.json`.

Web'de **"TUM PAKETI INDIR (.ZIP: STEP+SW2020+FUSION+STL+DXF)"** veya masaüstünde **"DISA AKTAR"** ile tüm üretim paketini tek tıkla alabilirsiniz.

```powershell
# Tüm presetlerde (Tandem dahil) kinematik, watertight STL ve STEP AP214 doğrulamasını çalıştır
dotnet run --project "app/src/CycloReducto.csproj" -c Release -- --verify

# Headless CLI (nema17 | nema23 | industrial | duallobe | oddpin | tandem)
dotnet run --project "app/src/CycloReducto.csproj" -c Release -- --cli tandem --out "./cikti_tandem"
```

---

## Yazar, Lisans ve Sorumluluk Reddi

- **Yazar:** Dr. İskender ÖZKUL (2026)
- **Lisans:** [MIT License](LICENSE)
- **Sorumluluk Reddi:** Bu proje ve ürettiği tüm CAD/mühendislik verileri "OLDUĞU GİBİ" (AS-IS), hiçbir garanti verilmeksizin sunulmaktadır; kullanım ve üretim riskleri tamamen kullanıcıya aittir.
