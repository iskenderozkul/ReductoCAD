# CycloReducto 2.0 — Tam Montaj Sikloidal Redüktör Mühendislik ve CAD Üretim Yazılımı

> **Canlı Web Sürümü (Kurulumsuz Tarayıcıda Dene — GitHub Pages):**  
> **[https://iskenderozkul.github.io/cycloidal-drive/](https://iskenderozkul.github.io/cycloidal-drive/)**
>
> Tarayıcı üzerinden kurulum yapmadan:
> - Tüm parametrelerle (**NEMA 17 / 23 / 34**, $Z_p, k, R_w, e$, çıkış pimleri, rulman seçimleri) sikloidal redüktör tasarlayabilir ve 360° kinematik doğrulamayı anlık çalıştırabilirsiniz.
> - **3B Tam Montaj & Patlatma (%0–100)** görünümünü, **canlı 3B kinematik animasyonu** ve **2B kesit animasyonunu** doğrudan tarayıcıda izleyebilirsiniz.
> - Üretilen **9 parçalı watertight `.stl`**, **ISO-10303-21 `.step`**, **katmanlı `.dxf`**, `bom.csv` ve mühendislik raporunu tek tıkla **`.zip` paketi** olarak indirebilirsiniz.
> *(Not: GitHub Pages henüz aktif değilse repo ayarlarından `Settings → Pages → Source: GitHub Actions` veya `Deploy from a branch: main / docs` seçerek 1 dakikada yayınlayabilirsiniz.)*

**CycloReducto 2.0**, tek ($k = 1$) ve ikili lob ($k = 2$) farkına sahip, tek veya 180° fazlı çift diskli **sikloidal redüktörleri** sıfırdan tasarlayan, 360° kinematik çakışma testlerinden geçiren ve **üretilebilir tam mekanik montaj** dosyalarını (STL, STEP AP214, DXF, BOM, Mühendislik Raporu) tek tıkla üreten açık kaynaklı bir Windows (.NET 8 WinForms + WPF 3B) ve HTML5 Web uygulamasıdır.

Sadece diş profili çizen basit araçların aksine CycloReducto 2.0; çıkış pimi delikleri ve merkez rulman yuvaları açılmış sikloidal disklerden, motor arayüzlü (NEMA 17/23/34/özel) ve taraklı (scalloped) sabit pim cepli alt gövdeye, 180° karşıt eksantrik kamlı mile, ara bileziğe, çıkış taşıyıcıya ve üst rulman yatağı kapağına kadar **tüm 9 parçalı mekanik montajı** watertight (su geçirmez manifold) katı olarak üretir.

---

## Üretilen Tam Mekanik Montaj Parçaları

| Parça Kodu | Bileşen | Üretilen Gerçek Mekanik Detaylar |
| :--- | :--- | :--- |
| `01_housing_base` | Alt Gövde (Motor & Pim Kasası) | NEMA 17/23/34 veya dairesel flanş motor delikleri, pilot yuvası, taban pim soketleri, taraklı (scalloped) pim cepleri, çevre gövde cıvata delikleri |
| `02_ring_pins` | Sabit Kasa Pimleri | $R_w$ dairesi üzerinde $Z_p$ adet sertleştirilmiş DIN 6325 pim veya ticari sabit pim rulmanı |
| `03_cycloidal_disc_1` | Sikloidal Disk 1 | Analitik kısaltılmış epitrokoid dış profil, merkez rulman deliği, $N_{\text{out}}$ adet çıkış tahrik pimi deliği |
| `04_cycloidal_disc_2` | Sikloidal Disk 2 (180° Faz) | $-k\pi / Z_c$ faz kaydırmalı ikiz disk (dinamik denge ve yük paylaşımı için, hem çift hem tek $Z_p$ destekli) |
| `05_eccentric_shaft` | Eksantrik Giriş Mili | 180° karşıt ikiz eksantrik kamlar ($\pm e$), ara boyun, baskı yakası ve D-kesitli motor mili kanalı |
| `06_spacer_ring` | Ara Bilezik (Spacer) | İki disk arasındaki eksenel boşluğu ve sürtünmesiz çalışmayı sağlayan ara pul/bilezik |
| `07_output_carrier` | Çıkış Taşıyıcı & Pimler | Gövdeyle yekpare $N_{\text{out}}$ adet çıkış tahrik pimi, taşıyıcı flanş, çıkış rulman muylusu ve üst montaj cıvata delikleri |
| `08_housing_cover` | Üst Kapak (Rulman Yatağı) | Çıkış ana rulmanı yuvası, tutucu omuz, pim soketleri ve alt gövde ile hizalı cıvata delikleri |
| `09_bearings` | Rulmanlar | 1 veya 2 adet eksantrik disk rulmanı (`CenterBearing`) + 1 adet çıkış ana rulmanı (`OutputBearing`) |

---

## Gereksinimler ve Kurulum

- **İşletim Sistemi:** Windows 10 / Windows 11 (x64)
- **SDK:** [.NET 8.0 SDK](https://dotnet.microsoft.com/download/dotnet/8.0) (veya üzeri, Windows Desktop Runtime dahil)

```powershell
# 1. Repoyu klonlayın
git clone https://github.com/iskenderozkul/cycloidal-drive.git
cd cycloidal-drive

# 2. Release modunda derleyin
dotnet build "app/src/CycloReducto.csproj" -c Release
```

---

## Nasıl Kullanılır? (Adım Adım)

### 1. Uygulamayı Başlatma (Grafik Arayüz - GUI)

```powershell
dotnet run --project "app/src/CycloReducto.csproj" -c Release
```

Uygulama açıldığında varsayılan olarak doğrulanmış **NEMA 17 29:1 (Referans)** tasarımı otomatik yüklenir ve hesaplanır.

---

### 2. Hazır Preset Seçimi veya Özel Tasarım Parametreleri

Üst çubuktaki **Preset** menüsünden hazır tasarımlardan birini seçebilirsiniz:
- `NEMA 17 29:1 (Referans)` — $Z_p = 30, Z_c = 29, R_w = 35\text{ mm}, e = 1.0\text{ mm}, \text{Ø}5\text{ mm pim}, 6802\text{-}2RS + 6807\text{-}2RS$
- `NEMA 23 19:1 (Orta Tork)` — $Z_p = 20, Z_c = 19, R_w = 48\text{ mm}, e = 1.5\text{ mm}$
- `Endustriyel Rulmanli 11:1` — Sabit pimleri rulmanlı yüksek tork tasarımı
- `Ikili Lob 12:1 (k=2)` — İkili lob farkı ($Z_c = Z_p - 2$, tahvil $Z_c / 2$)
- `Tek Pim Testi 12:1 (Zp=13)` — Tek sabit pim sayısında çift disk faz doğrulaması

Sol taraftaki **4 sekmeden** tüm mühendislik parametrelerini özelleştirebilirsiniz:

1. **Performans:** Çıkış torku $T_2$ [Nm], motor devri $n_1$ [rpm], hedef rulman ömrü [saat], emniyet katsayısı $SF$, kullanım faktörü $K_A$ ve disk/mil malzemeleri (`100Cr6`, `42CrMo4`, `16MnCr5`, `Ck45`, `Al 7075-T6`, `PETG/Karbon-Naylon`).
2. **Sikloid:**
   - Sabit pim sayısı $Z_p$ ve lob farkı $k \in \{1, 2\}$ (kademe tahvili $i = (Z_p - k)/k$).
   - Pim dairesi yarıçapı $R_w$ ve eksantrisite $e$ birbirinden bağımsız girilir. Sağlıklı bir profil için kısaltma oranı $K_1 = \frac{e Z_p}{k R_w} < 0.92$ (ideal $0.55\text{–}0.85$) olmalıdır; gerekirse **"K1~0.85 icin Onerilen Rw Hesapla"** butonunu kullanın.
   - Sabit pim olarak sertleştirilmiş çelik pim (`DIN 6325`) veya seçili rulman (`Sabit pim olarak RULMAN kullan`) seçebilirsiniz.
   - Profil boşluğu $d_r$: CNC işleme için `0.03–0.05 mm`, 3B yazıcı (FDM/SLA) için `0.10–0.20 mm` önerilir.
3. **Disk/Delik:**
   - **Çift Sikloidal Disk (180° Faz)** onay kutusu ile titreşimsiz çift diskli yapı açılıp kapatılır.
   - Tek disk kalınlığı, ara bilezik kalınlığı, çıkış pimi adedi $N_{\text{out}}$, çıkış pimi çapı $D_{\text{out}}$ ve çıkış dairesi yarıçapı $R_{\text{out}}$ ayarlanır.
   - Disk içi çıkış deliği çapı otomatik olarak $D_{\text{delik}} = D_{\text{out}} + 2e + 2c_{\text{out}}$ formülüyle hesaplanır. **"Optimum R_out Otomatik Yerlestir"** butonu delikleri merkez rulman ile diş dibi arasına dengeli yerleştirir.
4. **Kasa/Rulman:**
   - Motor arayüzü (`NEMA 17`, `NEMA 23`, `NEMA 34`, `Custom / Round Flange`), giriş mili çapı, kasa duvar payı, alt taban / üst kapak kalınlıkları ve kasa çevre cıvata adedi seçilir.
   - Rulman açılır listelerinde `★` programın en iyi önerisini, `✓` mevcut ölçülere sığan ticari rulmanları gösterir (`67xx`, `68xx`, `69xx`, `60xx`, `62xx`, `608-2RS`).

---

### 3. Hesaplama, 2B Kinematik Animasyon ve Kontroller

- **"HESAPLA & DOGRULA"** butonuna bastığınızda tüm geometri, 360° tam devir çakışma testi ve mukavemet analizleri çalışır.
- **Sağdaki 2B Kanvas:** Kasa & Pimler, Disk 1, Disk 2 (180°) ve Çıkış Pimleri katmanlarını tek tek açıp kapatabilir, **"▶ 2B Animasyon"** ile eksantrik dönüşü ve diş kavramasını canlı izleyebilirsiniz.
- **Alt Sekmeler:**
  - **Mühendislik Kontrolleri:** Her geometrik/kinematik/mukavemet kontrolünü `OK` (yeşil) veya `HATA` (kırmızı) olarak gösterir. Kırmızı uyarı varsa (ör. iç/dış et kalınlığı $< 1.8\text{ mm}$, alttan kesme veya düşük rulman ömrü) üretim dosyalarını basmadan önce ilgili parametreyi düzeltin.
  - **Parça Listesi (BOM):** Üretilecek parçaların adet, malzeme/standart ve ölçü özeti.
  - **Tam Mühendislik Raporu:** Detaylı kuvvet, Hertz temas basıncı, mil gerilmesi ve $L_{10h}$ rulman ömrü dökümü.

---

### 4. 3B Tam Montaj, Patlatma (Exploded View) ve Canlı 3B Animasyon

Üst çubuktaki **"3B TAM MONTAJ & PATLATMA"** butonuna tıklayın:

- **Patlatma (0–100%):** Üstteki kaydırıcıyı sürükleyerek 9 parçayı eksenel olarak ayırın; her lobu, deliği, kamı ve rulman yatağını ayrıntılı inceleyin.
- **▶ 3D Calistir:** Eksantrik mili ($\phi$), Disk 1'i ($+e$, $-k\phi/Z_c$), Disk 2'yi ($-e$, $-k\phi/Z_c$) ve Çıkış Taşıyıcıyı ($-k\phi/Z_c$) 3B sahnede gerçek kinematik oranıyla canlı çalıştırır.
- **Kasa Saydam:** Alt gövde ve üst kapağı %25 saydamlığa çekerek iç mekanizmayı çalışırken görün.
- **Fare Kontrolleri:** Sol sürükle (döndür), Orta veya `Shift + Sol` sürükle (kaydır), Tekerlek (yakınlaştır).
- **Araçlar:** `Izole Et`, `Gizle/Goster`, `Saydamlik`, tepe noktasına yapışan **`Olcu Al`** ve **`PNG Kaydet`**.

---

### 5. Üretim Dosyalarını Dışa Aktarma (STL + STEP + DXF + BOM)

Çıktı klasörünü seçip **"DISA AKTAR (STL+STEP+DXF+BOM)"** butonuna tıkladığınızda klasörde şu yapı oluşur:

```text
output/
├── stl/
│   ├── 00_full_assembly.stl      # Tam montaj (kontrol amaçlı)
│   ├── 01_housing_base.stl       # 3B baskı / CNC için hazır manifold STL
│   ├── 02_ring_pins.stl
│   ├── 03_cycloidal_disc_1.stl
│   ├── 04_cycloidal_disc_2.stl
│   ├── 05_eccentric_shaft.stl
│   ├── 06_spacer_ring.stl
│   ├── 07_output_carrier.stl
│   ├── 08_housing_cover.stl
│   └── 09_bearings.stl
├── step/
│   ├── 00_full_assembly.step     # Tüm gövdeleri içeren ISO-10303-21 STEP AP214 montaj
│   └── 01_... .. 09_....step     # SolidWorks / FreeCAD / Fusion 360 için parça STEP'leri
├── dxf/
│   ├── 00_assembly_2d.dxf        # Katmanlı 2B montaj çizimi
│   ├── 01_housing_base.dxf
│   ├── 03_cycloidal_disc_1.dxf
│   ├── 04_cycloidal_disc_2.dxf
│   ├── 07_output_carrier.dxf
│   └── 08_housing_cover.dxf
├── report.txt                    # Tam mühendislik ve doğrulama raporu
├── bom.csv                       # Excel uyumlu parça listesi (BOM)
└── design_params.json            # Tasarım parametre anlık görüntüsü
```

**Üretim İpuçları:**
- **3B Yazıcı (PrusaSlicer / Bambu Studio / Cura):** `stl/` klasöründeki `01`..`08` dosyalarını doğrudan içe aktarın (birim: **mm**). Çıkış pimleri ve sabit pimler için çelik `DIN 6325` pim kullanacaksanız `02_ring_pins.stl`'i basmanıza gerek yoktur; profil boşluğunu `dr = 0.12–0.15 mm` yapmanız önerilir.
- **CAD / CAM (SolidWorks / FreeCAD / Fusion 360):** `step/` klasöründeki `.step` dosyalarını açarak pah, kılavuz diş veya tolerans düzenlemelerini katı model üzerinde doğrudan yapabilirsiniz.
- **Lazer / Tel Erezyon / 2.5D CNC:** `dxf/` klasöründeki çok katmanlı R12 DXF dosyalarını kullanabilirsiniz.

---

### 6. Komut Satırı (CLI) ve Otomatik Doğrulama Modu

Arayüzü açmadan doğrudan üretim dosyası üretmek veya tüm testleri koşturmak için:

```powershell
# Tüm presetlerde kinematik, watertight STL ve STEP AP214 doğrulamasını çalıştır
dotnet run --project "app/src/CycloReducto.csproj" -c Release -- --verify

# Headless CLI ile seçili preset için tüm dosyaları üret
# Seçenekler: nema17 | nema23 | industrial | duallobe | oddpin
dotnet run --project "app/src/CycloReducto.csproj" -c Release -- --cli nema17 --out "./cikti_nema17"
```

---

## Matematiksel Altyapı Özeti

- **Temel Epitrokoid ($k = 1$):**
  $$X_0(t) = R_w \cos t - e \cos(Z_p t), \qquad Y_0(t) = R_w \sin t - e \sin(Z_p t)$$
- **İçe Normal Öteleme (Offset):** $\mathbf{P}(t) = \mathbf{P}_0(t) + (R_r + d_r)\,\mathbf{n}_{\text{in}}(t)$
- **Alttan Kesme (Undercut) Sınırı:** $\kappa_0(t) = \frac{x'y'' - y'x''}{(x'^2 + y'^2)^{3/2}} \implies R_{r,\max} = \frac{1}{\max(\kappa_0^+)}$
- **Çift Disk Faz Kaydırması:** Disk 2'nin çıkış deliklerinin Disk 1 ile aynı çıkış taşıyıcı pimlerine geçebilmesi için Disk 2 dış profili $-k\pi / Z_c$ radyan faz kaydırmalı üretilir.
- **Çıkış Deliği Çapı:** $D_{\text{delik}} = D_{\text{out}} + 2e + 2c_{\text{out}}$

---

## Yazar ve Lisans

- **Yazar:** Dr. İskender ÖZKUL (2026)
- **Lisans:** [MIT License](LICENSE)
