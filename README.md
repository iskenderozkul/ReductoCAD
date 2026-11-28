# ReductoCAD — 3 Mimarili Hassas Redüktör Mühendislik ve Parametrik CAD Platformu
*(Sikloidal Tek/Tandem • Planet Redüktör • Gerinim Dalgalı Dişli / Strain Wave Gear)*

> [!CAUTION]
> **YASAL UYARI VE SORUMLULUK REDDİ (DISCLAIMER):**  
> Bu yazılım, web simülasyonu, hesaplamalar, 2B/3B animasyonlar ve dışa aktarılan tüm CAD/üretim dosyaları (`.step`, `.stl`, `.dxf`, `.bas`, `.py`, `.html`, `bom.csv`, mühendislik raporları) **yalnızca eğitim, araştırma ve ön tasarım amaçlıdır**.  
> Analitik modeller gerçek üretim toleranslarını, ısıl işlem kalitesini, yağlama koşullarını, dinamik darbe yüklerini ve montaj hatalarını kapsamaz. Bu yazılımın veya çıktılarının kullanılması, üretilmesi ya da herhangi bir sistemde uygulanması sonucunda doğabilecek **hiçbir mekanik arıza, iş kazası, maddi zarar veya kayıptan yazar ve katkı sağlayanlar sorumlu tutulamaz**. Nihai mühendislik doğrulaması ve tüm sorumluluk kullanıcıya aittir.
>
> *NO WARRANTY / NO LIABILITY: Provided "AS IS" for educational and preliminary design purposes only. The author assumes zero liability for manufacturing defects, mechanical failures, injuries, or damages resulting from the use of this software or its generated CAD outputs.*

---

> **Canlı Web Uygulaması (GitHub Pages):**  
> **[https://iskenderozkul.github.io/ReductoCAD/](https://iskenderozkul.github.io/ReductoCAD/)**
>
> **Kullanım Kılavuzu & Hesaplama Metodolojisi:**  
> **[Web Yardım Sayfası](https://iskenderozkul.github.io/ReductoCAD/help.html)** &bull; **[HELP.md](HELP.md)**

---

## Temel Özellikler

**ReductoCAD**, kamuya açık makine elemanları ve kinematik denklemler temelinde 3 yüksek hassasiyetli redüktör mimarisini tek platformda tasarlar, doğrular ve üretime hazır dosya paketleri üretir:

1. **Sikloidal Redüktör (Tek Kademe & 2-Kademeli Tandem):** $k=1 / k=2$ lob farkı, 180° fazlı tek/çift disk, DIN 6325 sert pim veya sabit pim rulmanı, 14 parçalı Tandem montaj.
2. **Planet Redüktör ([`docs/drives/planetary.js`](docs/drives/planetary.js)):** `ISO 21771-1/2` evolvent güneş ($Z_s$), yörüngeli ve dönen planetler ($Z_p \times N_p$), sabit iç çember ($Z_r = Z_s + 2Z_p$) ve taşıyıcı.
3. **Gerinim Dalgalı Dişli / Strain Wave Gear ([`docs/drives/strainwave.js`](docs/drives/strainwave.js)):** Eliptik dalga üreteci, yörüngeli rulman bilyaları, **canlı 3B elastik deformasyona uğrayan Flexspline** ($Z_f$) ve Circular Spline ($Z_c = Z_f + 2$).

### Öne Çıkan Mühendislik ve CAD Araçları
- **İki Aşamalı Denetim (`1. Ölçüleri Denetle` → `2. Parçayı Oluştur`):** Oversize/çakışma olan kutuları **kırmızı** gösterir, izin verilen alt/üst sınırları listeler ve tek tıkla **`Bu Değeri Koru & Diğerlerini Uyarla`** veya **`Torka Göre Boyutlandır`** uygular.
- **Hedef Boşluk (`[arcmin]`, `0 arcmin` dahil):** Diş ve pim profillerine açısal boşluk uygular; 0 arcmin teorik temas modu EHL yağ filmi uyarısı ile birlikte sunulur.
- **Word-Tipi Formüllü Mühendislik Raporu (`engineering_report.html`):** Kesirli/köklü denklemler, sayısal yerine koyma, standart rozetleri (`ISO 21771`, `ISO 6336 Ön Tasarım`, `ISO 281:2007`, `ISO 76:2006`, `DIN 743`, `ISO 898-1:2013`), 1500 d/d motor referansında Saat/Gün/Ay/Yıl (7/24 ve 8s vardiya) rulman ömürleri ve A4 Yazdır/PDF + `.html` indirme.
- **Ürün & Malzeme Hayat Ağacı + Harici `+ STL/OBJ`:** Parça bazlı malzeme değiştirme, hacimden kütle tahmini (`g/kg`), ısıl işlem/sertlik/emniyet alt dalları ve `Malzeme Ağacı` grup seçimi/görünürlük kontrolü.
- **Seçmeli CAD Format İndirme (`#exportModal`):** Yalnızca istediğiniz formatları seçerek `.zip` paketi indirin:
  - `STEP — ISO 10303-21 AP214 (2000)` (`.step` montaj & tekil parçalar)
  - `VBA 7.1 Makro & Denklemler (API 2020+)` (`.bas` + `.txt`, SolidWorks® 2020+ uyumlu)
  - `Python 3 CAD API (v2.0+)` & `FreeCAD 0.20+` (`.py`)
  - `Binary STL v1.0` (Watertight) & `ASCII DXF R12 (AC1009, mm)`

---

## Yerel Bilgisayarda Çalıştırma

> **Not:** Tarayıcılar güvenlik gereği `file://` protokolünden ES modüllerini çalıştırmaz. Yerel çalıştırma için her zaman aşağıdaki yöntemlerden birini kullanın:

- **Windows Tek Tık:** Depo kökündeki [`start_local.bat`](start_local.bat) dosyasına çift tıklayın (tarayıcıda `http://127.0.0.1:8765/docs/index.html` otomatik açılır).
- **Terminal:**
  ```powershell
  git clone https://github.com/iskenderozkul/ReductoCAD.git
  cd ReductoCAD
  python -m http.server 8765 --bind 127.0.0.1
  ```
  Tarayıcıda **`http://127.0.0.1:8765/docs/index.html`** veya **`http://127.0.0.1:8765/index.html`** adresini açın.

### Masaüstü (.NET 8 Windows) Sürümü
```powershell
dotnet build "app/src/CycloReducto.csproj" -c Release
dotnet run --project "app/src/CycloReducto.csproj" -c Release
```

---

*Marka Bildirimi: SolidWorks®, Autodesk® Fusion®, Inventor® ve AutoCAD® ilgili hak sahiplerinin tescilli ticari markalarıdır; yalnızca dosya birlikte çalışabilirliğini belirtmek amacıyla anılmıştır.*  
*Geliştirici / Yazar: **Dr. İskender ÖZKUL** (2026)*
