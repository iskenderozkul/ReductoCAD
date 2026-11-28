# ReductoCAD — Kullanım Kılavuzu, Mühendislik Metodolojisi ve Sorumluluk Reddi

> [!CAUTION]
> **YASAL UYARI VE SORUMLULUK REDDİ:**  
> **ReductoCAD** yazılımı, web simülasyonu, hesaplama çıktıları ve dışa aktarılan tüm CAD/üretim dosyaları (`.step`, `.stl`, `.dxf`, `.bas`, `.py`, `.html`, `bom.csv`, `report.txt`) **yalnızca eğitim, araştırma ve ön tasarım amaçlıdır**. Üretim, kullanım veya oluşabilecek hiçbir mekanik arıza/hasardan yazar (**Dr. İskender ÖZKUL**) ve katkı sağlayanlar sorumlu tutulamaz. Nihai doğrulama (`FEA`, tam `ISO 6336` dinamik analizi ve prototip testi) kullanıcıya aittir.

---

## 1. Amaç ve Desteklenen Mimariler

**ReductoCAD**, kamuya açık temel makine elemanları ve kinematik denklemler üzerine kurulu 3 hassas redüktör mimarisini tek tarayıcı arayüzünde hesaplar, 2B/3B animasyonla doğrular ve parametrik/evrensel CAD dosyaları üretir:

1. **Sikloidal Redüktör (Tek Kademe & 2 Kademeli Tandem):** Epitrokoid kısaltılmış profil ($k=1$ veya $k=2$), 180° karşıt ikiz disk, DIN 6325 sabit pim veya pim rulmanı seçeneği, iki kademeli Tandem montaj.
2. **Planet Redüktör (`ISO 21771-1/2`):** Sabit iç çember ($Z_r = Z_s + 2Z_p$), güneş girişi ($Z_s$), yörüngeli ve kendi ekseninde dönen planetler ($Z_p \times N_p$) ve çıkış taşıyıcı.
3. **Gerinim Dalgalı Dişli / Strain Wave Gear:** Eliptik dalga üreteci, yörüngeli rulman bilyaları, canlı 3B elastik deformasyona uğrayan esnek kap ($Z_f$) ve sabit iç halka ($Z_c = Z_f + 2$).

---

## 2. Web'de ve Yerel Bilgisayarda Çalıştırma

- **Canlı Web (GitHub Pages):** **[https://iskenderozkul.github.io/ReductoCAD/](https://iskenderozkul.github.io/ReductoCAD/)**
- **Etkileşimli HTML Yardım Sayfası:** **[https://iskenderozkul.github.io/ReductoCAD/help.html](https://iskenderozkul.github.io/ReductoCAD/help.html)** (veya uygulama üst çubuğundaki **`❓ Yardim / Kilavuz`** düğmesi).

### Yerel Bilgisayarda Çalıştırma
> **Önemli Not:** Tarayıcılar güvenlik gereği doğrudan çift tıklanan HTML dosyalarında (`file:///...`) ES JavaScript modüllerini çalıştırmaz. Yerel çalıştırma için mutlaka yerel HTTP sunucusu kullanın:

1. **Tek Tıkla Başlatma (Windows):** Repo kökündeki [`start_local.bat`](start_local.bat) dosyasına çift tıklayın; tarayıcınızda otomatik olarak `http://127.0.0.1:8765/docs/index.html` açılır.
2. **Komut Satırı:**
   ```powershell
   python -m http.server 8765 --bind 127.0.0.1
   ```
   Tarayıcıdan `http://127.0.0.1:8765/docs/index.html` (veya kök `http://127.0.0.1:8765/index.html`) adresini açın.

---

## 3. Adım Adım Kullanım Akışı

1. **Mimari & Preset Seçin:** Üst mimari çubuğundan sürücü tipini, **Preset** listesinden başlangıç modelini seçin.
2. **Torka Göre Boyutlandır (İsteğe Bağlı):** Çıkış torku $T_2$ [Nm] ve motor devri $n_1$ [rpm] değerlerini girip **`⚙️ Torka Gore Boyutlandir`** düğmesine tıklayın.
3. **Hedef Boşluk (`arcmin`):** İstediğiniz açısal boşluğu yazın veya teorik sıfır boşluk testi için **`0`** düğmesine basın.
4. **`1. Olculeri Denetle` → `2. Parcayi Olustur`:**
   - Parametrelerde oversize/çakışma varsa ilgili kutular **kırmızı** vurgulanır, alt/üst sınırları yazar.
   - `⚡ Hatali Degeri Sinira Cek` veya `🔧 Bu Degeri Koru & Digerlerini Uyarla` seçeneklerinden birini kullanabilirsiniz.
5. **3B Görünüm, Kamera & Ürün/Malzeme Hayat Ağacı:**
   - 10 kamera açısı (6 ortografik + 4 izometrik), `Ortografik / Perspektif`, `Patlatma` ve `📏 Olcu Al`.
   - Sağdaki **Ürün & Malzeme Hayat Ağacı** panelinde `Parca Agaci` (alt malzeme/kütle/ısıl işlem/SF düğümü + malzeme değiştirme dropdown'ı) ve `Malzeme Agaci` (malzemeye göre gruplu toplu seçim/gizleme/şeffaflık) arasında geçiş yapın. `+ STL/OBJ` ile harici parça yükleyebilirsiniz.
6. **Formüllü Mühendislik Raporu & Seçmeli CAD İndirme:**
   - `Kontroller, BOM & Rapor` sekmesinde adım adım Word denklem formatlı raporu okuyun; **`🖨 Yazdir / PDF`** veya **`📄 Formullu Rapor (.html)`** ile kaydedin.
   - Üst çubuktaki **`📦 CAD / Paket Indir...`** penceresinden yalnızca ihtiyacınız olan formatları işaretleyip `.zip` paketi indirin.

---

## 4. Kullanılan Mühendislik Hesaplamaları ve Standartlar

| Konu | Kullanılan Denklemler | Referans Standart |
|---|---|---|
| **Sikloidal Kinematik & Yük** | $i = (Z_p - k)/k$, kısaltma $K_1 = \frac{e Z_p}{k R_w} < 0.92$, Malhotra pim kuvveti $F_{\max} = \frac{T_{\text{disk}}}{0.45 Z_p R_w}$ | Litvin Epitrokoid Teorisi, Malhotra |
| **Planet Kinematik & Diş Mukavemeti** | $Z_r = Z_s + 2Z_p$, $i = 1 + Z_r/Z_s$, $(Z_s+Z_r) \bmod N_p = 0$, $\sigma_F = \frac{F_t}{b m Y_F}$, $\sigma_H$ | `ISO 21771-1/2`, `ISO 6336-2/3` *(ön tasarım)* |
| **Gerinim Dalgalı (Strain Wave)** | $i = -Z_f/(Z_c - Z_f)$, $\sigma_{b,\text{kap}} = \frac{3 E t w_0}{R_0^2}$, $\tau_{\text{kap}} = \frac{T_2}{2\pi R_0^2 t}$ | İnce Kabuk Elastisite *(FEA önerilir)* |
| **Hertz Temas Basıncı** | $p_0 = 0.418\sqrt{\frac{F_{\max}}{b} E^* (1/r_1 + 1/r_2)}$ | Hertz Elastik Temas |
| **Mil Mukavemeti** | $\tau_t = \frac{16 T K_t}{\pi d^3}$ ($K_t = 1.35$), $\sigma_{vM} = \sqrt{\sigma_b^2 + 3\tau_t^2}$, $d_{\min} = \sqrt[3]{\frac{16 T K_t SF}{\pi \tau_{\text{izin}}}}$ | `DIN 743` |
| **Rulman Ömrü & Statik Emniyet** | $P_{\text{eq}} = X F_r + Y F_a$, $L_{10} = (C / P_{\text{eq}})^3$, $s_0 = C_0 / P_0 \ge 1.2$, 1500 d/d saat/gün/ay/yıl (7/24 & 8s) | `ISO 281:2007`, `ISO 76:2006` |
| **Cıvata & Gövde Kontrolü** | Sınıf 12.9 kesme $\tau_c$, ön yükleme $F_v = 0.70 R_{p0.2} A_s$, sıkma torku $M_A \approx 0.20 F_v d_c$, duvar & kapak gerilmesi | `ISO 898-1:2013`, VDI 2230 ön yaklaşım |

---

## 5. Dışa Aktarılan Format Sürümleri & Marka Bildirimi

- **STEP:** `ISO 10303-21 AP214 (2000)` (`.step`)
- **Parametrik VBA Makro & Denklemler:** `VBA 7.1 (API 2020+)` (`.bas` + `.txt`, SolidWorks® 2020+ uyumlu)
- **Parametrik CAD Python API Betikleri:** `Python 3` — Autodesk® Fusion® API `v2.0+` & Open-Source `FreeCAD 0.20+` (`.py`)
- **Mesh:** `Binary STL v1.0` (Little-Endian, Watertight)
- **2B Çizim:** `ASCII DXF R12 (AC1009, mm)`
- **Doküman & Veri:** Formüllü `HTML5/A4`, `UTF-8 TXT`, `CSV (RFC 4180)`, `JSON (RFC 8259)`, `PKZIP 2.0`

*Marka Bildirimi: SolidWorks®, Autodesk® Fusion®, Inventor® ve AutoCAD® ilgili hak sahiplerinin tescilli ticari markalarıdır; yalnızca dosya uyumluluğu belirtmek için anılmıştır (resmi ortaklık veya onay yoktur).*
