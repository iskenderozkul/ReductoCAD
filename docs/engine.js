// CycloReducto 2.0 — Engineering Calculation, Single & Two-Stage (Tandem) Cycloidal Engine & 360° Kinematic Verifier
// Author: Dr. Iskender OZKUL (2026)

export const DISCLAIMER_SHORT_TR =
  'SORUMLULUK REDDI: Bu yazilim/simulasyon ve uretilen CAD/muhendislik ciktilari yalnizca egitim ve on tasarim amaclidir; uretim, kullanim veya dogabilecek hicbir hasar/kayiptan sorumluluk kabul edilmez.';

export const DISCLAIMER_TR =
  'YASAL UYARI VE SORUMLULUK REDDI (DISCLAIMER)\n' +
  '1. Bu yazilim, web simulasyonu, hesaplamalar, 2B/3B goruntuler ve disa aktarilan tum CAD dosyalari (STL, STEP, DXF, BOM, rapor) yalnizca egitim, arastirma ve on tasarim amacli saglanmaktadir.\n' +
  '2. Uretilen geometriler ve mukavemet/rulman omru tahminleri analitik yaklasimlara dayanir; gercek uretim toleranslari, isil islem, yaglama, montaj hatalari, dinamik darbe yukleri ve malzeme kusurlarini kapsamaz.\n' +
  '3. Bu yazilimin veya ciktilarinin kullanilmasi sonucu olusabilecek mekanik ariza, is kazasi, maddi zarar veya veri kaybindan yazar ve katki saglayanlar hicbir sekilde sorumlu tutulamaz. Tum sorumluluk ve nihai muhendislik dogrulamasi kullaniciya aittir.';

export const CATALOG = {
  ballBearings: [
    // Miniature series for compact roller-pin & small NEMA designs
    { designation: 'MR52-2RS', bore: 2, od: 5, width: 2.5, c_kN: 0.19, c0_kN: 0.06, series: 'MR' },
    { designation: 'MR63-2RS', bore: 3, od: 6, width: 2.5, c_kN: 0.21, c0_kN: 0.07, series: 'MR' },
    { designation: 'MR74-2RS', bore: 4, od: 7, width: 2.5, c_kN: 0.25, c0_kN: 0.09, series: 'MR' },
    { designation: 'MR84-2RS', bore: 4, od: 8, width: 3.0, c_kN: 0.39, c0_kN: 0.14, series: 'MR' },
    { designation: 'MR95-2RS', bore: 5, od: 9, width: 3.0, c_kN: 0.43, c0_kN: 0.17, series: 'MR' },
    { designation: 'MR105-2RS', bore: 5, od: 10, width: 4.0, c_kN: 0.54, c0_kN: 0.22, series: 'MR' },
    { designation: '623-2RS', bore: 3, od: 10, width: 4.0, c_kN: 0.63, c0_kN: 0.22, series: '62x' },
    { designation: '624-2RS', bore: 4, od: 13, width: 5.0, c_kN: 1.30, c0_kN: 0.49, series: '62x' },
    { designation: '625-2RS', bore: 5, od: 16, width: 5.0, c_kN: 1.73, c0_kN: 0.67, series: '62x' },
    { designation: '626-2RS', bore: 6, od: 19, width: 6.0, c_kN: 2.34, c0_kN: 0.89, series: '62x' },

    { designation: '6700-2RS', bore: 10, od: 15, width: 4, c_kN: 0.85, c0_kN: 0.43, series: '67xx' },
    { designation: '6701-2RS', bore: 12, od: 18, width: 4, c_kN: 0.93, c0_kN: 0.53, series: '67xx' },
    { designation: '6702-2RS', bore: 15, od: 21, width: 4, c_kN: 0.94, c0_kN: 0.58, series: '67xx' },
    { designation: '6703-2RS', bore: 17, od: 23, width: 4, c_kN: 1.00, c0_kN: 0.66, series: '67xx' },
    { designation: '6704-2RS', bore: 20, od: 27, width: 4, c_kN: 1.04, c0_kN: 0.72, series: '67xx' },
    { designation: '6705-2RS', bore: 25, od: 32, width: 4, c_kN: 1.09, c0_kN: 0.84, series: '67xx' },
    { designation: '6706-2RS', bore: 30, od: 37, width: 4, c_kN: 1.14, c0_kN: 0.95, series: '67xx' },
    { designation: '6707-2RS', bore: 35, od: 44, width: 5, c_kN: 1.85, c0_kN: 1.60, series: '67xx' },
    { designation: '6708-2RS', bore: 40, od: 50, width: 6, c_kN: 2.51, c0_kN: 2.24, series: '67xx' },

    { designation: '6800-2RS', bore: 10, od: 19, width: 5, c_kN: 1.72, c0_kN: 0.84, series: '68xx' },
    { designation: '6801-2RS', bore: 12, od: 21, width: 5, c_kN: 1.92, c0_kN: 1.04, series: '68xx' },
    { designation: '6802-2RS', bore: 15, od: 24, width: 5, c_kN: 2.08, c0_kN: 1.25, series: '68xx' },
    { designation: '6803-2RS', bore: 17, od: 26, width: 5, c_kN: 2.24, c0_kN: 1.46, series: '68xx' },
    { designation: '6804-2RS', bore: 20, od: 32, width: 7, c_kN: 4.02, c0_kN: 2.47, series: '68xx' },
    { designation: '6805-2RS', bore: 25, od: 37, width: 7, c_kN: 4.30, c0_kN: 2.95, series: '68xx' },
    { designation: '6806-2RS', bore: 30, od: 42, width: 7, c_kN: 4.54, c0_kN: 3.40, series: '68xx' },
    { designation: '6807-2RS', bore: 35, od: 47, width: 7, c_kN: 4.75, c0_kN: 3.80, series: '68xx' },
    { designation: '6808-2RS', bore: 40, od: 52, width: 7, c_kN: 4.92, c0_kN: 4.18, series: '68xx' },
    { designation: '6809-2RS', bore: 45, od: 58, width: 7, c_kN: 6.20, c0_kN: 5.40, series: '68xx' },
    { designation: '6810-2RS', bore: 50, od: 65, width: 7, c_kN: 6.60, c0_kN: 6.10, series: '68xx' },

    { designation: '6900-2RS', bore: 10, od: 22, width: 6, c_kN: 2.70, c0_kN: 1.27, series: '69xx' },
    { designation: '6901-2RS', bore: 12, od: 24, width: 6, c_kN: 2.89, c0_kN: 1.46, series: '69xx' },
    { designation: '6902-2RS', bore: 15, od: 28, width: 7, c_kN: 4.32, c0_kN: 2.26, series: '69xx' },
    { designation: '6903-2RS', bore: 17, od: 30, width: 7, c_kN: 4.60, c0_kN: 2.55, series: '69xx' },
    { designation: '6904-2RS', bore: 20, od: 37, width: 9, c_kN: 6.38, c0_kN: 3.68, series: '69xx' },
    { designation: '6905-2RS', bore: 25, od: 42, width: 9, c_kN: 7.02, c0_kN: 4.54, series: '69xx' },
    { designation: '6906-2RS', bore: 30, od: 47, width: 9, c_kN: 7.25, c0_kN: 5.00, series: '69xx' },
    { designation: '6907-2RS', bore: 35, od: 55, width: 10, c_kN: 10.9, c0_kN: 7.80, series: '69xx' },
    { designation: '6908-2RS', bore: 40, od: 62, width: 12, c_kN: 13.7, c0_kN: 10.0, series: '69xx' },

    { designation: '6000-2RS', bore: 10, od: 26, width: 8, c_kN: 4.55, c0_kN: 1.96, series: '60xx' },
    { designation: '6001-2RS', bore: 12, od: 28, width: 8, c_kN: 5.07, c0_kN: 2.36, series: '60xx' },
    { designation: '6002-2RS', bore: 15, od: 32, width: 9, c_kN: 5.59, c0_kN: 2.85, series: '60xx' },
    { designation: '6003-2RS', bore: 17, od: 35, width: 10, c_kN: 6.05, c0_kN: 3.25, series: '60xx' },
    { designation: '6004-2RS', bore: 20, od: 42, width: 12, c_kN: 9.36, c0_kN: 5.00, series: '60xx' },
    { designation: '6005-2RS', bore: 25, od: 47, width: 12, c_kN: 11.2, c0_kN: 6.55, series: '60xx' },
    { designation: '6006-2RS', bore: 30, od: 55, width: 13, c_kN: 13.3, c0_kN: 8.30, series: '60xx' },
    { designation: '6007-2RS', bore: 35, od: 62, width: 14, c_kN: 15.9, c0_kN: 10.3, series: '60xx' },
    { designation: '6008-2RS', bore: 40, od: 68, width: 15, c_kN: 16.8, c0_kN: 11.5, series: '60xx' },

    { designation: '6200-2RS', bore: 10, od: 30, width: 9, c_kN: 5.07, c0_kN: 2.36, series: '62xx' },
    { designation: '6201-2RS', bore: 12, od: 32, width: 10, c_kN: 6.89, c0_kN: 3.10, series: '62xx' },
    { designation: '6202-2RS', bore: 15, od: 35, width: 11, c_kN: 7.80, c0_kN: 3.75, series: '62xx' },
    { designation: '6203-2RS', bore: 17, od: 40, width: 12, c_kN: 9.56, c0_kN: 4.75, series: '62xx' },
    { designation: '6204-2RS', bore: 20, od: 47, width: 14, c_kN: 12.7, c0_kN: 6.55, series: '62xx' },
    { designation: '6205-2RS', bore: 25, od: 52, width: 15, c_kN: 14.0, c0_kN: 7.80, series: '62xx' },
    { designation: '6206-2RS', bore: 30, od: 62, width: 16, c_kN: 19.5, c0_kN: 11.2, series: '62xx' },

    { designation: '608-2RS', bore: 8, od: 22, width: 7, c_kN: 3.30, c0_kN: 1.37, series: '608' },
  ],

  motorMounts: [
    { name: 'NEMA 17', flangeSize_mm: 42.3, boltSpacing_mm: 31.0, boltHoleDia_mm: 3.4, boltCount: 4, isSquarePattern: true, pilotDia_mm: 22.2, pilotDepth_mm: 2.5, shaftDia_mm: 5.0 },
    { name: 'NEMA 23', flangeSize_mm: 57.2, boltSpacing_mm: 47.14, boltHoleDia_mm: 5.5, boltCount: 4, isSquarePattern: true, pilotDia_mm: 38.1, pilotDepth_mm: 2.5, shaftDia_mm: 6.35 },
    { name: 'NEMA 34', flangeSize_mm: 86.0, boltSpacing_mm: 69.6, boltHoleDia_mm: 6.6, boltCount: 4, isSquarePattern: true, pilotDia_mm: 73.0, pilotDepth_mm: 3.0, shaftDia_mm: 14.0 },
    { name: 'Custom / Round Flange', flangeSize_mm: 50.0, boltSpacing_mm: 42.0, boltHoleDia_mm: 4.5, boltCount: 4, isSquarePattern: false, pilotDia_mm: 24.0, pilotDepth_mm: 2.5, shaftDia_mm: 8.0 },
  ],

  materials: [
    { name: '100Cr6 (Rulman Celigi, 60 HRC)', e_MPa: 206000, nu: 0.30, sigmaAllow_MPa: 600, p0Allow_MPa: 1600, tauAllow_MPa: 350, rm_MPa: 2150, rp02_MPa: 1700, hardness: '60-64 HRC', heatTreat: 'Su verme + dusuk temper', density_g_cm3: 7.85 },
    { name: '42CrMo4 (Induksiyon Sert, 58 HRC)', e_MPa: 206000, nu: 0.30, sigmaAllow_MPa: 450, p0Allow_MPa: 1400, tauAllow_MPa: 280, rm_MPa: 1100, rp02_MPa: 900, hardness: '56-60 HRC (yuzey)', heatTreat: 'Islah + induksiyon sertlestirme', density_g_cm3: 7.85 },
    { name: '16MnCr5 (Sementasyon Celigi)', e_MPa: 206000, nu: 0.30, sigmaAllow_MPa: 350, p0Allow_MPa: 1200, tauAllow_MPa: 210, rm_MPa: 1050, rp02_MPa: 780, hardness: '58-62 HRC (kabuk)', heatTreat: 'Karbonitrur / Sementasyon', density_g_cm3: 7.85 },
    { name: 'Ck45 (Iyilestirilmis Celik)', e_MPa: 205000, nu: 0.30, sigmaAllow_MPa: 240, p0Allow_MPa: 900, tauAllow_MPa: 150, rm_MPa: 700, rp02_MPa: 490, hardness: '210-250 HB', heatTreat: 'Normallestirme / Islah', density_g_cm3: 7.85 },
    { name: 'Al 7075-T6 (Aluminyum Alasimi)', e_MPa: 71700, nu: 0.33, sigmaAllow_MPa: 210, p0Allow_MPa: 520, tauAllow_MPa: 125, rm_MPa: 540, rp02_MPa: 470, hardness: '150 HB', heatTreat: 'T6 yapay yaslandirma', density_g_cm3: 2.81 },
    { name: 'PETG / Karbon-Naylon (3B Baski)', e_MPa: 3200, nu: 0.38, sigmaAllow_MPa: 38, p0Allow_MPa: 85, tauAllow_MPa: 22, rm_MPa: 62, rp02_MPa: 48, hardness: '80 Shore D', heatTreat: 'Katmanli imalat (anizotropik)', density_g_cm3: 1.25 },
  ],

  findBearing(name) {
    const exact = this.ballBearings.find(b => b.designation.toLowerCase() === String(name).toLowerCase());
    if (exact) return exact;
    return (
      this.ballBearings.find(b => b.designation.toLowerCase().startsWith(String(name).toLowerCase())) ||
      this.ballBearings.find(b => b.designation === '6802-2RS') ||
      this.ballBearings[0]
    );
  },

  findMotorMount(name) {
    return this.motorMounts.find(m => m.name.toLowerCase() === String(name).toLowerCase()) || this.motorMounts[0];
  },

  findMaterial(prefix) {
    return this.materials.find(m => m.name.toLowerCase().startsWith(String(prefix).toLowerCase())) || this.materials[1];
  }
};

const STAGE2_DEFAULTS = {
  tandemMode: false,
  backlash_arcmin: 5.0,
  axialLoad_N: 0.0,
  stage2Pins: 16,
  stage2ToothDiff: 1,
  stage2Rw: 48.0,
  stage2Ecc: 1.5,
  stage2RingPinDia: 8.0,
  stage2DualDisc: true,
  stage2DiscWidth: 7.0,
  stage2SpacerWidth: 2.0,
  stage2OutPinCount: 6,
  stage2OutPinDia: 10.0,
  stage2OutPitchR: 29.0,
  stage2CenterBearingName: '6804-2RS',
  interstageBearingName: '6806-2RS',
};

export const PRESETS = {
  nema17: {
    ...STAGE2_DEFAULTS,
    key: 'nema17',
    presetName: 'NEMA 17 29:1 (Referans)',
    torqueOut_Nm: 12.0, n1_rpm: 300.0, lifeHours: 10000.0, safety: 1.5, appFactor: 1.5,
    pins: 30, toothDiff: 1, ringPitchRadius_mm: 35.0, eccentricity_mm: 1.0,
    useBearingRollers: false, ringPinDia_mm: 5.0, profileClearance_mm: 0.05,
    dualDisc: true, discWidth_mm: 5.0, spacerWidth_mm: 1.5,
    outputPinCount: 6, outputPinDia_mm: 8.0, outputPitchRadius_mm: 22.0, outputHoleClearance_mm: 0.05,
    motorMountName: 'NEMA 17', inputShaftDia_mm: 5.0, housingWall_mm: 6.0, baseThickness_mm: 8.0, coverThickness_mm: 9.0,
    housingBoltCount: 6, housingBoltDia_mm: 3.4,
    discSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)', shaftSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)',
    autoBearings: false, rollerBearingName: '6802-2RS', centerBearingName: '6802-2RS', outputBearingName: '6807-2RS',
    profileSegments: 720,
  },
  nema23: {
    ...STAGE2_DEFAULTS,
    key: 'nema23',
    presetName: 'NEMA 23 19:1 (Orta Tork)',
    torqueOut_Nm: 35.0, n1_rpm: 400.0, lifeHours: 12000.0, safety: 1.5, appFactor: 1.6,
    pins: 20, toothDiff: 1, ringPitchRadius_mm: 48.0, eccentricity_mm: 1.5,
    useBearingRollers: false, ringPinDia_mm: 8.0, profileClearance_mm: 0.05,
    dualDisc: true, discWidth_mm: 7.0, spacerWidth_mm: 2.0,
    outputPinCount: 6, outputPinDia_mm: 10.0, outputPitchRadius_mm: 29.0, outputHoleClearance_mm: 0.05,
    motorMountName: 'NEMA 23', inputShaftDia_mm: 6.35, housingWall_mm: 7.0, baseThickness_mm: 10.0, coverThickness_mm: 11.0,
    housingBoltCount: 8, housingBoltDia_mm: 4.5,
    discSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)', shaftSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)',
    autoBearings: false, rollerBearingName: '6802-2RS', centerBearingName: '6904-2RS', outputBearingName: '6809-2RS',
    profileSegments: 720,
  },
  industrial: {
    ...STAGE2_DEFAULTS,
    key: 'industrial',
    presetName: 'Endustriyel Rulmanli 11:1',
    torqueOut_Nm: 50.0, n1_rpm: 600.0, lifeHours: 15000.0, safety: 1.5, appFactor: 1.75,
    pins: 12, toothDiff: 1, ringPitchRadius_mm: 58.0, eccentricity_mm: 2.5,
    useBearingRollers: true, ringPinDia_mm: 24.0, profileClearance_mm: 0.05,
    dualDisc: true, discWidth_mm: 8.0, spacerWidth_mm: 2.0,
    outputPinCount: 6, outputPinDia_mm: 10.0, outputPitchRadius_mm: 33.5, outputHoleClearance_mm: 0.05,
    motorMountName: 'NEMA 34', inputShaftDia_mm: 14.0, housingWall_mm: 8.0, baseThickness_mm: 12.0, coverThickness_mm: 13.0,
    housingBoltCount: 8, housingBoltDia_mm: 5.5,
    discSteelName: '100Cr6 (Rulman Celigi, 60 HRC)', shaftSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)',
    autoBearings: false, rollerBearingName: '6802-2RS', centerBearingName: '6005-2RS', outputBearingName: '6008-2RS',
    profileSegments: 720,
  },
  duallobe: {
    ...STAGE2_DEFAULTS,
    key: 'duallobe',
    presetName: 'Ikili Lob 12:1 (k=2)',
    torqueOut_Nm: 25.0, n1_rpm: 300.0, lifeHours: 10000.0, safety: 1.5, appFactor: 1.5,
    pins: 26, toothDiff: 2, ringPitchRadius_mm: 46.0, eccentricity_mm: 1.2,
    useBearingRollers: false, ringPinDia_mm: 6.0, profileClearance_mm: 0.05,
    dualDisc: true, discWidth_mm: 6.0, spacerWidth_mm: 1.5,
    outputPinCount: 6, outputPinDia_mm: 8.0, outputPitchRadius_mm: 28.0, outputHoleClearance_mm: 0.05,
    motorMountName: 'NEMA 23', inputShaftDia_mm: 6.35, housingWall_mm: 7.0, baseThickness_mm: 9.0, coverThickness_mm: 10.0,
    housingBoltCount: 8, housingBoltDia_mm: 4.5,
    discSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)', shaftSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)',
    autoBearings: false, rollerBearingName: '6802-2RS', centerBearingName: '6903-2RS', outputBearingName: '6808-2RS',
    profileSegments: 720,
  },
  oddpin: {
    ...STAGE2_DEFAULTS,
    key: 'oddpin',
    presetName: 'Tek Pim Testi 12:1 (Zp=13)',
    torqueOut_Nm: 18.0, n1_rpm: 300.0, lifeHours: 10000.0, safety: 1.5, appFactor: 1.5,
    pins: 13, toothDiff: 1, ringPitchRadius_mm: 46.0, eccentricity_mm: 1.8,
    useBearingRollers: false, ringPinDia_mm: 10.0, profileClearance_mm: 0.05,
    dualDisc: true, discWidth_mm: 6.0, spacerWidth_mm: 1.5,
    outputPinCount: 6, outputPinDia_mm: 8.0, outputPitchRadius_mm: 26.0, outputHoleClearance_mm: 0.05,
    motorMountName: 'NEMA 23', inputShaftDia_mm: 6.35, housingWall_mm: 7.0, baseThickness_mm: 9.0, coverThickness_mm: 10.0,
    housingBoltCount: 6, housingBoltDia_mm: 4.5,
    discSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)', shaftSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)',
    autoBearings: false, rollerBearingName: '6802-2RS', centerBearingName: '6903-2RS', outputBearingName: '6808-2RS',
    profileSegments: 720,
  },
  tandem165: {
    key: 'tandem165',
    presetName: 'Tandem 2-Kademe 165:1 (11x15)',
    tandemMode: true,
    torqueOut_Nm: 45.0, n1_rpm: 600.0, lifeHours: 10000.0, safety: 1.5, appFactor: 1.5,
    // Stage 1 (11:1)
    pins: 12, toothDiff: 1, ringPitchRadius_mm: 38.0, eccentricity_mm: 1.2,
    useBearingRollers: false, ringPinDia_mm: 6.0, profileClearance_mm: 0.05,
    dualDisc: true, discWidth_mm: 5.0, spacerWidth_mm: 1.5,
    outputPinCount: 6, outputPinDia_mm: 6.0, outputPitchRadius_mm: 23.0, outputHoleClearance_mm: 0.05,
    motorMountName: 'NEMA 17', inputShaftDia_mm: 5.0, housingWall_mm: 6.0, baseThickness_mm: 8.0, coverThickness_mm: 10.0,
    housingBoltCount: 8, housingBoltDia_mm: 4.5,
    discSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)', shaftSteelName: '42CrMo4 (Induksiyon Sert, 58 HRC)',
    autoBearings: false, rollerBearingName: '6802-2RS', centerBearingName: '6802-2RS', outputBearingName: '6809-2RS',
    profileSegments: 720,
    // Stage 2 (15:1)
    stage2Pins: 16, stage2ToothDiff: 1, stage2Rw: 48.0, stage2Ecc: 1.5,
    stage2RingPinDia: 8.0, stage2DualDisc: true, stage2DiscWidth: 7.0, stage2SpacerWidth: 2.0,
    stage2OutPinCount: 6, stage2OutPinDia: 10.0, stage2OutPitchR: 29.0,
    stage2CenterBearingName: '6804-2RS', interstageBearingName: '6806-2RS'
  }
};

export function effectiveRollerRadius(inp) {
  const rb = CATALOG.findBearing(inp.rollerBearingName);
  const nominal = inp.useBearingRollers ? rb.od / 2.0 : inp.ringPinDia_mm / 2.0;
  return Math.max(0.2, nominal);
}

function ensureCcwArrays(x, y, r) {
  let area2 = 0;
  const n = x.length;
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    area2 += x[i] * y[k] - x[k] * y[i];
  }
  if (area2 < 0) {
    x.reverse();
    y.reverse();
    r.reverse();
  }
}

function estimateMaxPositiveCurvature(x, y) {
  const n = x.length;
  let maxK = 0;
  for (let i = 0; i < n; i++) {
    const i0 = (i - 1 + n) % n;
    const i2 = (i + 1) % n;
    const ax = x[i] - x[i0], ay = y[i] - y[i0];
    const bx = x[i2] - x[i], by = y[i2] - y[i];
    const la = Math.hypot(ax, ay);
    const lb = Math.hypot(bx, by);
    const lc = Math.hypot(x[i2] - x[i0], y[i2] - y[i0]);
    const cross = ax * by - ay * bx;
    if (cross <= 0 || la < 1e-9 || lb < 1e-9 || lc < 1e-9) continue;
    const k = (2.0 * cross) / (la * lb * lc);
    if (k > maxK) maxK = k;
  }
  return maxK;
}

function minFlankCurvatureRadius(x, y) {
  const n = x.length;
  let minRho = Infinity;
  for (let i = 0; i < n; i++) {
    const x1 = x[i], y1 = y[i];
    const x2 = x[(i + 1) % n], y2 = y[(i + 1) % n];
    const x3 = x[(i + 2) % n], y3 = y[(i + 2) % n];
    const la = Math.hypot(x2 - x1, y2 - y1);
    const lb = Math.hypot(x3 - x2, y3 - y2);
    const lc = Math.hypot(x3 - x1, y3 - y1);
    const area2 = Math.abs((x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1));
    if (area2 < 1e-8) continue;
    const rho = (la * lb * lc) / area2;
    if (rho < minRho) minRho = rho;
  }
  return minRho === Infinity ? 5.0 : minRho;
}

function buildProfile(inp, N) {
  const zp = Math.max(6, Math.round(inp.pins));
  const td = Math.min(2, Math.max(1, Math.round(inp.toothDiff)));
  const zc = zp - td;
  const e = Math.max(0.05, inp.eccentricity_mm);
  const rw = Math.max((e * zp) / td + 0.05, inp.ringPitchRadius_mm);
  const rrNominal = effectiveRollerRadius(inp);
  const rrEff = rrNominal + Math.max(0.0, inp.profileClearance_mm);

  if (td === 1) {
    const mFine = Math.max(4096, zp * 180);
    const rawX = new Array(mFine);
    const rawY = new Array(mFine);
    const rawAng = new Array(mFine);
    let maxPosKappa = 0.0;

    for (let i = 0; i < mFine; i++) {
      const t = (2.0 * Math.PI * i) / mFine;
      const ct = Math.cos(t), st = Math.sin(t);
      const czt = Math.cos(zp * t), szt = Math.sin(zp * t);
      const x0 = rw * ct - e * czt;
      const y0 = rw * st - e * szt;
      const dx = -rw * st + e * zp * szt;
      const dy = rw * ct - e * zp * czt;
      const ddx = -rw * ct + e * zp * zp * czt;
      const ddy = -rw * st + e * zp * zp * szt;
      const norm2 = Math.max(dx * dx + dy * dy, 1e-18);
      const norm = Math.sqrt(norm2);
      const kappa = (dx * ddy - dy * ddx) / Math.pow(norm2, 1.5);
      if (kappa > maxPosKappa) maxPosKappa = kappa;
      const nx = -dy / norm;
      const ny = dx / norm;
      rawX[i] = x0 + rrEff * nx;
      rawY[i] = y0 + rrEff * ny;
      rawAng[i] = Math.atan2(ny, nx);
    }

    const keptX = [rawX[0]];
    const keptY = [rawY[0]];
    let lastA = rawAng[0];
    const maxAngStep = (3.5 * Math.PI) / 180.0;

    for (let i = 1; i < mFine; i++) {
      const dist = Math.hypot(rawX[i] - keptX[keptX.length - 1], rawY[i] - keptY[keptY.length - 1]);
      let da = rawAng[i] - lastA;
      while (da > Math.PI) da -= 2.0 * Math.PI;
      while (da < -Math.PI) da += 2.0 * Math.PI;
      if (dist >= 0.30 || Math.abs(da) >= maxAngStep) {
        keptX.push(rawX[i]);
        keptY.push(rawY[i]);
        lastA = rawAng[i];
      }
    }

    const profR = keptX.map((x, idx) => Math.hypot(x, keptY[idx]));
    ensureCcwArrays(keptX, keptY, profR);
    return {
      profX: keptX,
      profY: keptY,
      profR,
      maxAllowedRollerRadius: maxPosKappa > 1e-9 ? 1.0 / maxPosKappa : Infinity,
      anyGap: false
    };
  }

  // k = 2 envelope
  const g = zc % 2 === 0 ? 2 : 1;
  const phiMax = (2.0 * Math.PI * zc) / g;
  const M = Math.max(zp * zc * 8, 900);
  const profX = new Array(N);
  const profY = new Array(N);
  const profR = new Array(N);
  let anyGap = false;

  for (let i = 0; i < N; i++) {
    const beta = (2.0 * Math.PI * i) / N;
    const ux = Math.cos(beta), uy = Math.sin(beta);
    let best = Number.MAX_VALUE;
    for (let k = 0; k <= M; k++) {
      const phi = (phiMax * k) / M;
      const rot = (td * phi) / zc;
      const cr = Math.cos(rot), sr = Math.sin(rot);
      const cx = e * Math.cos(phi), cy = e * Math.sin(phi);
      for (let j = 0; j < zp; j++) {
        const a = (2.0 * Math.PI * j) / zp;
        const pxw = rw * Math.cos(a) - cx;
        const pyw = rw * Math.sin(a) - cy;
        const px = cr * pxw - sr * pyw;
        const py = sr * pxw + cr * pyw;
        const along = px * ux + py * uy;
        if (along <= 0) continue;
        const perp2 = px * px + py * py - along * along;
        if (perp2 >= rrEff * rrEff) continue;
        const entry = along - Math.sqrt(rrEff * rrEff - perp2);
        if (entry < best) best = entry;
      }
    }
    if (best === Number.MAX_VALUE) { best = 0.5; anyGap = true; }
    const rad = Math.max(best, 0.5);
    profR[i] = rad;
    profX[i] = rad * ux;
    profY[i] = rad * uy;
  }

  const maxK2 = estimateMaxPositiveCurvature(profX, profY);
  ensureCcwArrays(profX, profY, profR);
  return {
    profX,
    profY,
    profR,
    maxAllowedRollerRadius: maxK2 > 1e-9 ? rrEff + 1.0 / maxK2 : rw * 0.45,
    anyGap
  };
}

function signedDistanceToPolygon(px, py, vx, vy) {
  const n = vx.length;
  let minDist2 = Number.MAX_VALUE;
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = vx[i], yi = vy[i];
    const xj = vx[j], yj = vy[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-30) + xi) {
      inside = !inside;
    }
    const dx = xi - xj, dy = yi - yj;
    const len2 = dx * dx + dy * dy;
    const t = len2 > 1e-24 ? Math.min(1.0, Math.max(0.0, ((px - xj) * dx + (py - yj) * dy) / len2)) : 0.0;
    const cx = xj + t * dx, cy = yj + t * dy;
    const d2 = (px - cx) * (px - cx) + (py - cy) * (py - cy);
    if (d2 < minDist2) minDist2 = d2;
  }
  const dist = Math.sqrt(minDist2);
  return inside ? -dist : dist;
}

function verifyKinematics(inp, r) {
  const steps = 72;
  const n = r.profileX.length;
  const wx = new Float64Array(n);
  const wy = new Float64Array(n);
  let minClr1 = Number.MAX_VALUE;
  let minClr2 = Number.MAX_VALUE;
  let minOutClr = Number.MAX_VALUE;
  const holeR = r.outputHoleDia_mm / 2.0;
  const outPinR = inp.outputPinDia_mm / 2.0;

  for (let s = 0; s < steps; s++) {
    const phi = (2.0 * Math.PI * s) / steps;
    const rot = (-r.toothDiff * phi) / r.zc;
    const cr = Math.cos(rot), sr = Math.sin(rot);
    const camx = r.e * Math.cos(phi), camy = r.e * Math.sin(phi);

    for (let i = 0; i < n; i++) {
      wx[i] = cr * r.profileX[i] - sr * r.profileY[i] + camx;
      wy[i] = sr * r.profileX[i] + cr * r.profileY[i] + camy;
    }
    for (let j = 0; j < r.zp; j++) {
      const a = (2.0 * Math.PI * j) / r.zp;
      const sd = signedDistanceToPolygon(r.rw * Math.cos(a), r.rw * Math.sin(a), wx, wy);
      if (sd - r.rp < minClr1) minClr1 = sd - r.rp;
    }

    if (inp.dualDisc) {
      for (let i = 0; i < n; i++) {
        wx[i] = cr * r.disc2ProfileX[i] - sr * r.disc2ProfileY[i] - camx;
        wy[i] = sr * r.disc2ProfileX[i] + cr * r.disc2ProfileY[i] - camy;
      }
      for (let j = 0; j < r.zp; j++) {
        const a = (2.0 * Math.PI * j) / r.zp;
        const sd = signedDistanceToPolygon(r.rw * Math.cos(a), r.rw * Math.sin(a), wx, wy);
        if (sd - r.rp < minClr2) minClr2 = sd - r.rp;
      }
    }

    for (let m = 0; m < inp.outputPinCount; m++) {
      const g = (2.0 * Math.PI * m) / inp.outputPinCount;
      const px = inp.outputPitchRadius_mm * Math.cos(g + rot);
      const py = inp.outputPitchRadius_mm * Math.sin(g + rot);
      const h1 = r.disc1Holes[m];
      const hx1 = cr * h1.cx - sr * h1.cy + camx;
      const hy1 = sr * h1.cx + cr * h1.cy + camy;
      const c1 = holeR - outPinR - Math.hypot(px - hx1, py - hy1);
      if (c1 < minOutClr) minOutClr = c1;
      if (inp.dualDisc) {
        const h2 = r.disc2Holes[m];
        const hx2 = cr * h2.cx - sr * h2.cy - camx;
        const hy2 = sr * h2.cx + cr * h2.cy - camy;
        const c2 = holeR - outPinR - Math.hypot(px - hx2, py - hy2);
        if (c2 < minOutClr) minOutClr = c2;
      }
    }
  }

  r.disc1MinPinClearance_mm = minClr1;
  r.disc2MinPinClearance_mm = inp.dualDisc ? minClr2 : minClr1;
  r.outputPinMinClearance_mm = minOutClr;
  r.kinematicVerified =
    r.disc1MinPinClearance_mm >= -0.008 &&
    (!inp.dualDisc || r.disc2MinPinClearance_mm >= -0.008) &&
    r.outputPinMinClearance_mm >= -0.005;
}

export function computeMaxRollerRadius(zp, rw, e, k = 1) {
  const safeZp = Math.max(6, Math.round(zp));
  const safeK = Math.min(2, Math.max(1, Math.round(k)));
  const lobes = safeZp - safeK;
  const freq = safeZp / safeK;
  let maxK = 0.0;
  const samples = safeK === 1 ? 72 : 360;
  const span = safeK === 1 ? (2.0 * Math.PI) / Math.max(1, lobes) : 2.0 * Math.PI;
  for (let i = 0; i < samples; i++) {
    const t = (span * i) / samples;
    const ct = Math.cos(t), st = Math.sin(t);
    const cz = Math.cos(freq * t), sz = Math.sin(freq * t);
    const dx = -rw * st + e * freq * sz;
    const dy = rw * ct - e * freq * cz;
    const ddx = -rw * ct + e * freq * freq * cz;
    const ddy = -rw * st + e * freq * freq * sz;
    const norm2 = Math.max(dx * dx + dy * dy, 1e-18);
    const kap = (dx * ddy - dy * ddx) / Math.pow(norm2, 1.5);
    if (kap > maxK) maxK = kap;
  }
  return maxK > 1e-6 ? 1.0 / maxK : rw;
}

export function pickFittingRollerBearing(zp, rw, e, k = 1, dr = 0.05) {
  const safeZp = Math.max(6, Math.round(zp));
  const safeK = Math.min(2, Math.max(1, Math.round(k)));
  const chord = 2.0 * rw * Math.sin(Math.PI / safeZp);
  const maxR = computeMaxRollerRadius(safeZp, rw, e, safeK) * 0.96;
  const maxOdByChord = chord - 0.8;
  const maxOdByUndercut = 2.0 * Math.max(0.5, maxR - dr);
  const maxOd = Math.min(maxOdByChord, maxOdByUndercut);
  return (
    CATALOG.ballBearings
      .filter(b => b.od <= maxOd)
      .sort((a, b) => b.od - a.od)[0] || null
  );
}

export function computeBearingLifeTable(bearing, Fr_N, Fa_N, KA, nActual_rpm, nAt1500_rpm, roleName) {
  const fr = Math.max(0.5, Number(Fr_N) || 0.5);
  const fa = Math.max(0.0, Number(Fa_N) || 0.0);
  const ka = Math.max(1.0, Number(KA) || 1.0);
  const ratio = fa / fr;
  const X = fa > 0 && ratio > 0.25 ? 0.56 : 1.0;
  const Y = fa > 0 && ratio > 0.25 ? 1.60 : 0.0;
  const P_N = Math.max(1.0, ka * (X * fr + Y * fa));
  const cN = bearing.c_kN * 1000.0;
  const c0N = bearing.c0_kN * 1000.0;
  const L10_mrev = Math.min(1e7, Math.pow(cN / P_N, 3.0));
  const L10_rev = L10_mrev * 1e6;

  const nAct = Math.max(0.05, Number(nActual_rpm) || 1.0);
  const n1500 = Math.max(0.05, Number(nAt1500_rpm) || 1.0);
  const hoursActual = L10_rev / (60.0 * nAct);
  const hours1500 = L10_rev / (60.0 * n1500);
  const days24 = hours1500 / 24.0;
  const months24 = hours1500 / 720.0;
  const years24 = hours1500 / 8760.0;
  const days8 = hours1500 / 8.0;
  const months8 = hours1500 / 240.0;
  const years8 = hours1500 / 2920.0;

  const P0_N = Math.max(fr, 0.6 * fr + 0.5 * fa, 1.0);
  const s0 = c0N / P0_N;

  return {
    roleName,
    designation: bearing.designation,
    c_kN: bearing.c_kN,
    c0_kN: bearing.c0_kN,
    Fr_N: fr,
    Fa_N: fa,
    X,
    Y,
    P_N,
    nActual_rpm: nAct,
    nAt1500_rpm: n1500,
    L10_mrev,
    L10_rev,
    hoursActual,
    hours1500,
    days24,
    months24,
    years24,
    days8,
    months8,
    years8,
    s0,
    okStatic: s0 >= 1.2
  };
}

export function computeBoltAndHousingCheck(T2_des_Nmm, nBolts, boltDia_mm, boltCircleR_mm, wall_mm, base_mm, cover_mm, Fr_wall_N, Fa_N, mat) {
  const nB = Math.max(4, Math.round(nBolts || 6));
  const mDia = Math.max(3, Math.round((boltDia_mm || 4.5) - 0.4));
  const as_mm2 = 0.7854 * Math.pow(mDia * 0.85, 2);
  const rp02Bolt = 1080.0; // ISO 898-1 Class 12.9
  const F_preload_N = 0.70 * rp02Bolt * as_mm2;
  const tighteningTorque_Nm = (0.20 * F_preload_N * mDia) / 1000.0;
  const bcdR = Math.max(10.0, boltCircleR_mm || 30.0);
  const F_shear_N = Math.max(0, T2_des_Nmm) / (nB * bcdR);
  const tauBolt_MPa = F_shear_N / Math.max(1.0, as_mm2);
  const tauLimit_MPa = 0.58 * rp02Bolt;
  const sfBoltShear = tauLimit_MPa / Math.max(0.1, tauBolt_MPa);
  const T_slip_Nm = (0.15 * F_preload_N * nB * bcdR) / 1000.0;

  const spanH = Math.max(10.0, bcdR * 0.45);
  const sigmaWall_MPa = Math.max(0, Fr_wall_N) / Math.max(1.0, (wall_mm || 6.0) * spanH);
  const minPlateT = Math.max(2.0, Math.min(base_mm || 8.0, cover_mm || 9.0));
  const fAxEff = Math.max(Fa_N || 0, (Fr_wall_N || 0) * 0.15);
  const sigmaPlate_MPa = (3.0 * fAxEff) / (2.0 * Math.PI * minPlateT * minPlateT);
  const housingYield = mat?.rp02_MPa || mat?.sigmaAllow_MPa || 350.0;
  const sfHousing = housingYield / Math.max(0.1, sigmaWall_MPa, sigmaPlate_MPa);

  return {
    metricLabel: `M${mDia} (12.9)`,
    nBolts: nB,
    as_mm2,
    F_preload_N,
    tighteningTorque_Nm,
    tauBolt_MPa,
    tauLimit_MPa,
    sfBoltShear,
    T_slip_Nm,
    sigmaWall_MPa,
    sigmaPlate_MPa,
    housingYield_MPa: housingYield,
    sfHousing
  };
}

export function applyCycloidalBacklash(inp) {
  if (inp.backlash_arcmin === undefined || inp.backlash_arcmin === null || !Number.isFinite(Number(inp.backlash_arcmin))) {
    return inp;
  }
  const jArc = Math.max(0, Number(inp.backlash_arcmin));
  if (jArc <= 0.0001) {
    inp.profileClearance_mm = 0.0;
    inp.outputHoleClearance_mm = 0.0;
    return inp;
  }
  const jRad = (jArc * Math.PI) / 10800.0;
  const rOut = Math.max(6.0, Number(inp.outputPitchRadius_mm) || 22.0);
  const rw = Math.max(10.0, Number(inp.ringPitchRadius_mm) || 35.0);
  // 65% of output play at output carrier holes (1:1 lever), 35% at ring-pin flanks
  const cOut = Math.round(0.65 * 0.5 * rOut * jRad * 1000) / 1000;
  const dr = Math.round(0.35 * (rw / 2.5) * jRad * 1000) / 1000;
  inp.outputHoleClearance_mm = Math.max(0, cOut);
  inp.profileClearance_mm = Math.max(0, dr);
  return inp;
}

export function formatLife1500Summary(row) {
  if (row.L10_mrev >= 10000 || row.hours1500 >= 250000) {
    return `> 10,000 Mdevir | 1500 d/d: > 250,000 saat (> 28 yil 7/24)`;
  }
  const yrStr = row.years24 >= 10 ? row.years24.toFixed(1) : row.years24.toFixed(2);
  const yr8Str = row.years8 >= 10 ? row.years8.toFixed(1) : row.years8.toFixed(2);
  return `${row.L10_mrev.toFixed(1)} Mdevir | 1500 d/d: ${row.hours1500.toFixed(0)} saat = ${row.days24.toFixed(1)} gun = ${row.months24.toFixed(1)} ay = ${yrStr} yil (7/24) | 8s vardiya: ${yr8Str} yil`;
}

export function autoSelectBearings(inp) {
  const e = Math.max(0.2, inp.eccentricity_mm);
  const zp = Math.max(6, Math.round(inp.pins));
  const td = Math.min(2, Math.max(1, Math.round(inp.toothDiff)));
  const rw = Math.max((e * zp) / td + 1.0, inp.ringPitchRadius_mm);

  if (inp.useBearingRollers) {
    const roller = pickFittingRollerBearing(zp, rw, e, td, inp.profileClearance_mm ?? 0.05);
    if (roller) inp.rollerBearingName = roller.designation;
  }

  const rr = effectiveRollerRadius(inp);
  const rootApprox = rw - e - rr;
  const minCenterBore = inp.inputShaftDia_mm + 2.0 * e + 2.5;
  const maxCenterOd = Math.max(12.0, (rootApprox - 6.0) * 1.15);

  const center = CATALOG.ballBearings
    .filter(b => b.bore >= minCenterBore && b.od <= maxCenterOd && b.width <= inp.discWidth_mm + 0.1)
    .sort((a, b) => b.c_kN - a.c_kN)[0];
  if (center) inp.centerBearingName = center.designation;

  const curCenter = CATALOG.findBearing(inp.centerBearingName);
  const targetOutBore = Math.max(inp.outputPitchRadius_mm * 1.1, curCenter.bore + 10.0);
  const output = CATALOG.ballBearings
    .filter(b => b.bore >= targetOutBore && b.od / 2.0 <= rw + rr + 6.0)
    .sort((a, b) => Math.abs(a.bore - targetOutBore) - Math.abs(b.bore - targetOutBore) || b.c_kN - a.c_kN)[0];
  if (output) inp.outputBearingName = output.designation;
}

function computeStageCore(inp, stageLabel, checkCamWall = true) {
  const motorMount = CATALOG.findMotorMount(inp.motorMountName);
  const discSteel = CATALOG.findMaterial(inp.discSteelName);
  const shaftSteel = CATALOG.findMaterial(inp.shaftSteelName);
  const rollerBearing = CATALOG.findBearing(inp.rollerBearingName);
  const centerBearing = CATALOG.findBearing(inp.centerBearingName);
  const outputBearing = CATALOG.findBearing(inp.outputBearingName);

  const zp = Math.max(6, Math.round(inp.pins));
  const td = Math.min(2, Math.max(1, Math.round(inp.toothDiff)));
  const zc = zp - td;
  const e = Math.max(0.05, inp.eccentricity_mm);
  const rw = Math.max(1.0, inp.ringPitchRadius_mm);
  const rp = effectiveRollerRadius(inp);
  const dr = Math.max(0.0, inp.profileClearance_mm);
  const contactWidth = inp.useBearingRollers ? Math.min(inp.discWidth_mm, rollerBearing.width) : inp.discWidth_mm;
  const stageRatio = zc / td;
  const shorteningRatio_K1 = (e * zp) / (td * rw);
  const ren = (rw * td) / (e * zp);
  const boreRadius = centerBearing.od / 2.0;

  const N = Math.min(1440, Math.max(180, Math.round(inp.profileSegments || 720)));
  const prof = buildProfile(inp, N);
  const tipRadius = Math.max(...prof.profR);
  const rootRadius = Math.min(...prof.profR);
  const minCurvRadius = minFlankCurvatureRadius(prof.profX, prof.profY);

  const nProf = prof.profX.length;
  const phaseShift = (-td * Math.PI) / zc;
  const cp = Math.cos(phaseShift), sp = Math.sin(phaseShift);
  const disc2ProfileX = new Array(nProf);
  const disc2ProfileY = new Array(nProf);
  for (let i = 0; i < nProf; i++) {
    disc2ProfileX[i] = cp * prof.profX[i] - sp * prof.profY[i];
    disc2ProfileY[i] = sp * prof.profX[i] + cp * prof.profY[i];
  }

  if (inp.autoOutputLayout) {
    const autoHoleDia = inp.outputPinDia_mm + 2.0 * e + 2.0 * inp.outputHoleClearance_mm;
    const rMin = boreRadius + autoHoleDia / 2.0 + 2.5;
    const rMax = rootRadius - autoHoleDia / 2.0 - 2.5;
    if (rMax > rMin) inp.outputPitchRadius_mm = Math.round(((rMin + rMax) * 0.5) * 10) / 10;
  }

  const outputHoleDia_mm = inp.outputPinDia_mm + 2.0 * e + 2.0 * inp.outputHoleClearance_mm;
  const outHoleR = outputHoleDia_mm / 2.0;
  const nOut = Math.max(3, Math.round(inp.outputPinCount));
  const disc1Holes = [];
  const disc2Holes = [];
  for (let m = 0; m < nOut; m++) {
    const g = (2.0 * Math.PI * m) / nOut;
    const h = { cx: inp.outputPitchRadius_mm * Math.cos(g), cy: inp.outputPitchRadius_mm * Math.sin(g), r: outHoleR };
    disc1Holes.push(h);
    disc2Holes.push(h);
  }

  const innerWeb_mm = inp.outputPitchRadius_mm - outHoleR - boreRadius;
  const outerWeb_mm = rootRadius - (inp.outputPitchRadius_mm + outHoleR);
  const holeChord = 2.0 * inp.outputPitchRadius_mm * Math.sin(Math.PI / nOut);
  const adjacentHoleWeb_mm = holeChord - outputHoleDia_mm;
  const pinChord = 2.0 * rw * Math.sin(Math.PI / zp);
  const pinChordGap_mm = pinChord - 2.0 * rp;
  const camMinWall_mm = centerBearing.bore / 2.0 - e - inp.inputShaftDia_mm / 2.0;

  const r = {
    zp, zc, toothDiff: td, stageRatio, rw, e, rp, dr, contactWidth,
    shorteningRatio_K1, ren, maxAllowedRollerRadius: prof.maxAllowedRollerRadius,
    anyGap: !!prof.anyGap, pinChord_mm: pinChord,
    profileX: prof.profX, profileY: prof.profY, profileR: prof.profR,
    disc2ProfileX, disc2ProfileY,
    tipRadius, rootRadius, minCurvRadius, boreRadius,
    outputHoleDia_mm, innerWeb_mm, outerWeb_mm, adjacentHoleWeb_mm, pinChordGap_mm, camMinWall_mm,
    disc1Holes, disc2Holes,
    motorMount, discSteel, shaftSteel, rollerBearing, centerBearing, outputBearing
  };

  verifyKinematics(inp, r);

  const housingMinInner = tipRadius + e + 1.0;
  r.housingInnerR = Math.max(housingMinInner, rw + rp + 0.5);
  let boltCircleR = rw + rp + Math.max(3.0, inp.housingBoltDia_mm * 0.9);
  let housingOuterR = Math.max(boltCircleR + inp.housingBoltDia_mm * 0.9 + 2.5, rw + rp + inp.housingWall_mm);
  const motorCornerR = motorMount.isSquarePattern
    ? motorMount.boltSpacing_mm * Math.SQRT2 * 0.5 + motorMount.boltHoleDia_mm
    : motorMount.flangeSize_mm * 0.5;
  if (housingOuterR < motorCornerR + 2.0) housingOuterR = Math.ceil(motorCornerR + 2.0);
  boltCircleR = Math.max(rw + rp + inp.housingBoltDia_mm * 0.8 + 1.8, housingOuterR - inp.housingBoltDia_mm - 2.0);
  r.housingOuterR = housingOuterR;
  r.housingBoltCircleR = boltCircleR;
  r.carrierFlangeR = Math.min(r.housingInnerR - 1.5, inp.outputPitchRadius_mm + inp.outputPinDia_mm / 2.0 + 3.0);

  const st = { baseZ0: 0.0, baseZ1: inp.baseThickness_mm, baseClearance: 0.4, topClearance: 0.4 };
  st.disc1Z0 = st.baseZ1 + st.baseClearance;
  st.disc1Z1 = st.disc1Z0 + inp.discWidth_mm;
  if (inp.dualDisc) {
    st.spacerZ0 = st.disc1Z1;
    st.spacerZ1 = st.spacerZ0 + inp.spacerWidth_mm;
    st.disc2Z0 = st.spacerZ1;
    st.disc2Z1 = st.disc2Z0 + inp.discWidth_mm;
  } else {
    st.spacerZ0 = st.disc1Z1; st.spacerZ1 = st.disc1Z1;
    st.disc2Z0 = st.disc1Z1; st.disc2Z1 = st.disc1Z1;
  }
  const discsTopZ = inp.dualDisc ? st.disc2Z1 : st.disc1Z1;
  st.housingTopZ = discsTopZ + st.topClearance;
  const pinSeatDepth = Math.min(3.0, inp.baseThickness_mm * 0.4);
  st.ringPinsZ0 = st.baseZ1 - pinSeatDepth;
  st.ringPinsZ1 = st.housingTopZ + Math.min(2.5, inp.coverThickness_mm * 0.35);
  st.coverZ0 = st.housingTopZ;
  st.coverZ1 = st.coverZ0 + inp.coverThickness_mm;
  st.coverLipHeight = Math.max(1.5, inp.coverThickness_mm - outputBearing.width);
  st.outputPinsZ0 = st.disc1Z0 + 0.5;
  const carrierFlangeThick = Math.max(3.5, Math.min(5.0, st.coverLipHeight + 2.0));
  st.carrierFlangeZ0 = st.housingTopZ + 0.5;
  st.carrierFlangeZ1 = st.carrierFlangeZ0 + carrierFlangeThick;
  st.outputPinsZ1 = st.carrierFlangeZ0;
  st.outputHubZ0 = st.carrierFlangeZ1;
  st.outputHubZ1 = st.coverZ1 + 4.0;
  st.eccentricCollarZ0 = st.baseZ1 - 0.5;
  st.eccentricCollarZ1 = st.disc1Z0;
  st.eccentricPilotZ0 = discsTopZ;
  st.eccentricPilotZ1 = st.carrierFlangeZ0 - 0.5;
  st.totalHeight = Math.max(st.coverZ1, st.outputHubZ1);
  r.stackup = st;
  r.totalHeight_mm = st.totalHeight;

  let polyArea = 0;
  for (let i = 0; i < nProf; i++) {
    const k = (i + 1) % nProf;
    polyArea += r.profileX[i] * r.profileY[k] - r.profileX[k] * r.profileY[i];
  }
  const netDiscArea = Math.abs(polyArea) * 0.5 - Math.PI * boreRadius * boreRadius - nOut * Math.PI * outHoleR * outHoleR;
  r.discMass_g = Math.max(0, netDiscArea) * inp.discWidth_mm * (discSteel.density_g_cm3 / 1000.0);

  r.t2_Nmm = inp.torqueOut_Nm * 1000.0 * inp.appFactor;
  const eta = 0.86;
  r.t1_Nmm = r.t2_Nmm / (stageRatio * eta);
  const tPerDisc = inp.dualDisc ? 0.55 * r.t2_Nmm : r.t2_Nmm;
  r.fmax_N = tPerDisc / (0.45 * zp * rw);
  r.foutPin_N = tPerDisc / (0.45 * nOut * inp.outputPitchRadius_mm);

  const E1 = discSteel.e_MPa, E2 = 206000.0, nu1 = discSteel.nu, nu2 = 0.30;
  const Estar = 2.0 / ((1.0 - nu1 * nu1) / E1 + (1.0 - nu2 * nu2) / E2);
  const sumRhoRing = 1.0 / rp + 1.0 / Math.max(minCurvRadius, 0.3);
  r.hertz_p0 = 0.418 * Math.sqrt(Math.max(0, (r.fmax_N / Math.max(contactWidth, 0.5)) * Estar * sumRhoRing));
  r.hertz_a_mm = (2.0 * r.fmax_N) / (Math.PI * Math.max(r.hertz_p0, 1.0) * Math.max(contactWidth, 0.5));

  const rOutPin = inp.outputPinDia_mm / 2.0;
  const sumRhoOut = Math.max(0.005, 1.0 / rOutPin - 1.0 / outHoleR);
  r.hertz_outPin_p0 = 0.418 * Math.sqrt(Math.max(0, (r.foutPin_N / Math.max(inp.discWidth_mm, 0.5)) * Estar * sumRhoOut));

  const dPin = 2.0 * rp;
  const pinSpan = (st.housingTopZ - st.baseZ1) * 0.5;
  r.pinBending_MPa = inp.useBearingRollers ? 0.0 : (r.fmax_N * pinSpan * 0.25) / ((Math.PI * Math.pow(dPin, 3)) / 32.0);
  const outArm = inp.dualDisc ? (st.carrierFlangeZ0 - st.disc1Z0) * 0.55 : inp.discWidth_mm * 0.5 + 1.0;
  r.outPinBending_MPa = (r.foutPin_N * outArm) / ((Math.PI * Math.pow(inp.outputPinDia_mm, 3)) / 32.0);

  const n2 = inp.n1_rpm / stageRatio;
  const nRelDisc = inp.n1_rpm / zc;
  const nEcc = Math.max(inp.n1_rpm + n2, 0.1);
  r.rollerL10h = inp.useBearingRollers
    ? (1e6 / (60.0 * Math.max(nRelDisc, 0.1))) * Math.pow((rollerBearing.c_kN * 1000.0) / Math.max(r.fmax_N, 1.0), 3.0)
    : Infinity;
  const pCenter = Math.max(1.0, (1.25 * tPerDisc) / rw);
  r.centerL10h = (1e6 / (60.0 * nEcc)) * Math.pow((centerBearing.c_kN * 1000.0) / pCenter, 3.0);
  const pOut = Math.max(1.0, r.fmax_N * 0.75);
  r.outputL10h = (1e6 / (60.0 * Math.max(n2, 0.1))) * Math.pow((outputBearing.c_kN * 1000.0) / pOut, 3.0);

  const dShaftIn = Math.max(inp.inputShaftDia_mm, 3.0);
  const r1 = r; // local alias clarity
  const dCam = Math.max(centerBearing.bore, 4.0);
  const lc = inp.discWidth_mm + 4.0;
  const sigB = (32.0 * pCenter * lc * 0.5) / (Math.PI * Math.pow(dCam, 3));
  const tauT = (16.0 * r.t1_Nmm * 1.35) / (Math.PI * Math.pow(dShaftIn, 3)); // Kt=1.35 DIN 743 keyway/D-flat
  r.shaftVonMises_MPa = Math.sqrt(sigB * sigB + 3.0 * tauT * tauT);
  r.inputShaftMinD = Math.cbrt((16.0 * r.t1_Nmm * 1.35 * inp.safety) / (Math.PI * shaftSteel.tauAllow_MPa));

  const outWallD = Math.max(4.0, outputBearing.bore);
  r.outputShaftTau_MPa = (16.0 * r.t2_Nmm) / (Math.PI * Math.pow(outWallD, 3));
  r.outputShaftMinD = Math.cbrt((16.0 * r.t2_Nmm * inp.safety) / (Math.PI * shaftSteel.tauAllow_MPa));

  // True relative speeds (ISO 281:2007) at user n1 and 1500 rpm reference
  // Note: r.fmax_N, pCenter, pOut already include inp.appFactor (KA) from r.t2_Nmm -> pass KA=1.0 to avoid double-counting KA!
  const nRelRoller_user = (inp.n1_rpm * (rw / Math.max(0.5, rp))) / Math.max(1, zc);
  const nRelRoller_1500 = (1500.0 * (rw / Math.max(0.5, rp))) / Math.max(1, zc);
  const nRelCenter_user = inp.n1_rpm * (1.0 + 1.0 / Math.max(1, stageRatio));
  const nRelCenter_1500 = 1500.0 * (1.0 + 1.0 / Math.max(1, stageRatio));
  const nOut_user = Math.max(0.05, n2);
  const nOut_1500 = 1500.0 / Math.max(1, stageRatio);

  const axialLoad = Math.max(0, Number(inp.axialLoad_N) || 0) * inp.appFactor;
  const bearingRows = [];
  if (inp.useBearingRollers) {
    const rbRow = computeBearingLifeTable(rollerBearing, r.fmax_N, 0, 1.0, nRelRoller_user, nRelRoller_1500, `${stageLabel || 'K1'} Sabit Pim Rulmani`);
    bearingRows.push(rbRow);
    r.rollerL10h = rbRow.hoursActual;
  } else {
    r.rollerL10h = Infinity;
  }
  const cbRow = computeBearingLifeTable(centerBearing, pCenter, 0, 1.0, nRelCenter_user, nRelCenter_1500, `${stageLabel || 'K1'} Eksantrik Disk Rulmani`);
  const obRow = computeBearingLifeTable(outputBearing, pOut, axialLoad, 1.0, nOut_user, nOut_1500, `${stageLabel || 'K1'} Cikis Ana Rulmani`);
  bearingRows.push(cbRow, obRow);
  r.centerL10h = cbRow.hoursActual;
  r.outputL10h = obRow.hoursActual;
  r.bearingRows = bearingRows;

  r.boltHousing = computeBoltAndHousingCheck(
    r.t2_Nmm, inp.housingBoltCount, inp.housingBoltDia_mm, r.housingBoltCircleR,
    inp.housingWall_mm, inp.baseThickness_mm, inp.coverThickness_mm,
    r.fmax_N * 2.2, axialLoad, discSteel
  );

  // Backlash readout (nominal CAD + production estimate)
  const jOutRad = (2.0 * inp.outputHoleClearance_mm) / Math.max(1.0, inp.outputPitchRadius_mm);
  const jPinRad = (2.5 * dr) / Math.max(1.0, rw);
  r.nominalBacklash_arcmin = (jOutRad + jPinRad) * (10800.0 / Math.PI);
  r.backlashTarget_arcmin = Number.isFinite(Number(inp.backlash_arcmin)) ? Math.max(0, Number(inp.backlash_arcmin)) : r.nominalBacklash_arcmin;

  const materialRows = [
    {
      part: `${stageLabel || 'K1'} Sikloidal Disk(ler)`,
      material: discSteel.name,
      standard: 'Hertz + Malhotra (on tasarim)',
      calcStress: `${r.hertz_p0.toFixed(0)} MPa`,
      limitStress: `${discSteel.p0Allow_MPa} MPa`,
      sf: (discSteel.p0Allow_MPa / Math.max(1, r.hertz_p0)).toFixed(2),
      ok: r.hertz_p0 <= discSteel.p0Allow_MPa,
      note: `Tepe Ø${(2 * tipRadius).toFixed(1)}, kalinlik ${inp.discWidth_mm} mm (${discSteel.heatTreat || '-'})`
    },
    {
      part: `${stageLabel || 'K1'} Sabit Pimler (${zp}x)`,
      material: inp.useBearingRollers ? rollerBearing.designation : '100Cr6 / DIN 6325',
      standard: inp.useBearingRollers ? 'ISO 281:2007' : 'Pim egilme + Hertz',
      calcStress: inp.useBearingRollers ? `P=${r.fmax_N.toFixed(0)} N` : `${r.pinBending_MPa.toFixed(1)} MPa`,
      limitStress: inp.useBearingRollers ? `L10>${inp.lifeHours}h` : `${(720 / inp.safety).toFixed(0)} MPa`,
      sf: inp.useBearingRollers ? (r.rollerL10h / Math.max(1, inp.lifeHours)).toFixed(2) : ((720 / inp.safety) / Math.max(0.1, r.pinBending_MPa)).toFixed(2),
      ok: inp.useBearingRollers ? r.rollerL10h >= inp.lifeHours : r.pinBending_MPa <= 720 / inp.safety,
      note: `Ø${dPin.toFixed(1)} mm @ Rw=${rw} mm`
    },
    {
      part: `${stageLabel || 'K1'} Cikis Pimleri (${nOut}x)`,
      material: shaftSteel.name,
      standard: 'Hertz + ankastre egilme',
      calcStress: `${r.outPinBending_MPa.toFixed(1)} MPa`,
      limitStress: `${(720 / inp.safety).toFixed(0)} MPa`,
      sf: ((720 / inp.safety) / Math.max(0.1, r.outPinBending_MPa)).toFixed(2),
      ok: r.outPinBending_MPa <= 720 / inp.safety && r.hertz_outPin_p0 <= discSteel.p0Allow_MPa,
      note: `Ø${inp.outputPinDia_mm} mm @ R_out=${inp.outputPitchRadius_mm} mm`
    },
    {
      part: `${stageLabel || 'K1'} Eksantrik Giris Mili`,
      material: shaftSteel.name,
      standard: 'DIN 743 (bilesik vM, Kt=1.35)',
      calcStress: `${r.shaftVonMises_MPa.toFixed(1)} MPa`,
      limitStress: `${(shaftSteel.sigmaAllow_MPa / inp.safety).toFixed(0)} MPa`,
      sf: ((shaftSteel.sigmaAllow_MPa / inp.safety) / Math.max(0.1, r.shaftVonMises_MPa)).toFixed(2),
      ok: r.shaftVonMises_MPa <= shaftSteel.sigmaAllow_MPa / inp.safety,
      note: `Min mil Ø${r.inputShaftMinD.toFixed(1)} mm <= secilen Ø${inp.inputShaftDia_mm} mm`
    },
    {
      part: `${stageLabel || 'K1'} Cikis Tasiyici Mili`,
      material: shaftSteel.name,
      standard: 'DIN 743 (burulma)',
      calcStress: `${r.outputShaftTau_MPa.toFixed(1)} MPa`,
      limitStress: `${(shaftSteel.tauAllow_MPa / inp.safety).toFixed(0)} MPa`,
      sf: ((shaftSteel.tauAllow_MPa / inp.safety) / Math.max(0.1, r.outputShaftTau_MPa)).toFixed(2),
      ok: r.outputShaftTau_MPa <= shaftSteel.tauAllow_MPa / inp.safety,
      note: `Min cikis Ø${r.outputShaftMinD.toFixed(1)} mm <= Ø${outWallD.toFixed(1)} mm`
    },
    {
      part: `${stageLabel || 'K1'} Govde Duvari & Kapak`,
      material: discSteel.name,
      standard: 'Cember cekme + plaka egilme',
      calcStress: `${Math.max(r.boltHousing.sigmaWall_MPa, r.boltHousing.sigmaPlate_MPa).toFixed(1)} MPa`,
      limitStress: `${(r.boltHousing.housingYield_MPa / inp.safety).toFixed(0)} MPa`,
      sf: (r.boltHousing.sfHousing / inp.safety).toFixed(2),
      ok: r.boltHousing.sfHousing >= inp.safety,
      note: `Duvar ${inp.housingWall_mm} mm, Taban ${inp.baseThickness_mm} mm, Kapak ${inp.coverThickness_mm} mm`
    },
    {
      part: `${stageLabel || 'K1'} Kasa Civatalari (${r.boltHousing.nBolts}x ${r.boltHousing.metricLabel})`,
      material: '12.9 Celik (ISO 898-1)',
      standard: 'ISO 898-1:2013 (kesme & on yuk)',
      calcStress: `${r.boltHousing.tauBolt_MPa.toFixed(1)} MPa`,
      limitStress: `${r.boltHousing.tauLimit_MPa.toFixed(0)} MPa`,
      sf: r.boltHousing.sfBoltShear.toFixed(2),
      ok: r.boltHousing.sfBoltShear >= 1.5,
      note: `Onerilen sikma torku: ${r.boltHousing.tighteningTorque_Nm.toFixed(1)} Nm (Surtunme kap: ${r.boltHousing.T_slip_Nm.toFixed(0)} Nm)`
    }
  ];
  r.materialRows = materialRows;

  const pfx = stageLabel ? `${stageLabel} ` : '';
  const checks = [];
  const chkLe = (name, value, limit, unit, detail) => checks.push({ name: pfx + name, value, limit, unit, ok: value <= limit, detail });
  const chkGe = (name, value, limit, unit, detail) => checks.push({ name: pfx + name, value, limit, unit, ok: value >= limit, detail });

  chkLe('Geometri: Kisaltma orani K1 = e*Zp/(k*Rw)', shorteningRatio_K1, 0.92, '', `REN = ${ren.toFixed(3)} (K1 < 0.92 onerilir)`);
  chkLe('Geometri: Alttan kesme (Undercut)', rp + dr, r.maxAllowedRollerRadius, 'mm', `Efektif pim r=${(rp + dr).toFixed(2)} < max=${r.maxAllowedRollerRadius.toFixed(2)} mm`);
  chkGe('Kinematik: Disk 1 pim boslugu', r.disc1MinPinClearance_mm, -0.015, 'mm', '360° tam devir pim-lob cakisma testi (Disk 1)');
  if (inp.dualDisc) chkGe('Kinematik: Disk 2 (180°) pim boslugu', r.disc2MinPinClearance_mm, -0.015, 'mm', '360° tam devir pim-lob cakisma testi (Disk 2)');
  chkGe('Kinematik: Cikis pimi delik boslugu', r.outputPinMinClearance_mm, -0.01, 'mm', 'Cikis pimleri delik cidarina carpmamali');
  chkGe('Geometri: Ic et (merkez - cikis deligi)', innerWeb_mm, 1.8, 'mm', 'Merkez rulman yatagi ile cikis deligi arasi minimum et');
  chkGe('Geometri: Dis et (cikis deligi - dis dibi)', outerWeb_mm, 1.8, 'mm', 'Cikis deligi ile sikloid dis dibi arasi minimum et');
  chkGe('Geometri: Cikis delikleri arasi et', adjacentHoleWeb_mm, 1.8, 'mm', 'Komsu cikis delikleri arasi kopru et kalinligi');
  chkGe('Geometri: Sabit pimler arasi bosluk', pinChordGap_mm, 0.5, 'mm', 'Kasa cevresindeki komsu sabit pimler arasi aciklik');
  if (checkCamWall) {
    chkGe('Geometri: Eksantrik kam et kalinligi', camMinWall_mm, 1.2, 'mm', `(R_rulman=${(centerBearing.bore / 2).toFixed(1)} - e=${e} - R_mil=${(inp.inputShaftDia_mm / 2).toFixed(1)})`);
  }
  if (prof.anyGap) checks.push({ name: pfx + 'Geometri: Zarf kapanisi', value: 1, limit: 0, unit: '', ok: false, detail: 'k=2 zarf profili olusturulamadi' });

  chkLe('Mukavemet: Hertz dis temasi p0', r.hertz_p0, discSteel.p0Allow_MPa, 'MPa', discSteel.name);
  chkLe('Mukavemet: Cikis pimi Hertz temasi', r.hertz_outPin_p0, discSteel.p0Allow_MPa, 'MPa', `F_out=${r.foutPin_N.toFixed(0)} N / pim`);
  if (!inp.useBearingRollers) chkLe('Mukavemet: Sabit pim egilme', r.pinBending_MPa, 720.0 / inp.safety, 'MPa', `DIN 6325 Ø${dPin.toFixed(1)} sert pim`);
  else chkGe('Rulman: Pim rulmani L10 omru', Math.min(r.rollerL10h, 1e8), inp.lifeHours, 'h', rollerBearing.designation);
  chkLe('Mukavemet: Cikis pimi egilme', r.outPinBending_MPa, 720.0 / inp.safety, 'MPa', `${nOut} adet Ø${inp.outputPinDia_mm} mm cikis pimi`);
  chkLe('Mukavemet: Eksantrik mil von Mises', r.shaftVonMises_MPa, shaftSteel.sigmaAllow_MPa / inp.safety, 'MPa', shaftSteel.name);
  chkGe('Rulman: Eksantrik rulman L10', Math.min(r.centerL10h, 1e8), inp.lifeHours, 'h', centerBearing.designation);
  chkGe('Rulman: Cikis ana rulman L10', Math.min(r.outputL10h, 1e8), inp.lifeHours, 'h', outputBearing.designation);
  chkLe('Mukavemet: Cikis tasiyici kesme', r.outputShaftTau_MPa, shaftSteel.tauAllow_MPa / inp.safety, 'MPa', `Min mil capi Ø${r.outputShaftMinD.toFixed(1)} mm`);
  chkGe('Civata: ISO 898-1 (12.9) kesme emniyeti', r.boltHousing.sfBoltShear, 1.5, 'x', `${r.boltHousing.nBolts}x ${r.boltHousing.metricLabel}, sikma=${r.boltHousing.tighteningTorque_Nm.toFixed(1)} Nm`);
  chkGe('Govde: Duvar ve kapak emniyeti', r.boltHousing.sfHousing, inp.safety, 'x', `Duvar=${inp.housingWall_mm} mm, Taban=${inp.baseThickness_mm} mm`);

  r.checks = checks;
  return r;
}

export function computeDesign(rawInp) {
  const inp = { ...STAGE2_DEFAULTS, ...rawInp };
  if (inp.useArcminBacklash !== false) applyCycloidalBacklash(inp);
  if (inp.autoBearings) autoSelectBearings(inp);

  if (!inp.tandemMode) {
    const r = computeStageCore(inp, '', true);
    r.isTandem = false;
    r.totalRatio = r.stageRatio;
    r.commonHousingOuterR = r.housingOuterR;
    r.commonBoltCircleR = r.housingBoltCircleR;

    const st = r.stackup;
    const nOut = Math.max(3, Math.round(inp.outputPinCount));
    const bom = [];
    let idx = 1;
    bom.push({ itemNo: idx++, partName: '01 Alt Govde (Motor & Pim Kasasi)', qty: 1, material: r.discSteel.name, dimensions: `OD Ø${(2 * r.housingOuterR).toFixed(1)} x H${st.housingTopZ.toFixed(1)} mm (${r.motorMount.name})` });
    bom.push({ itemNo: idx++, partName: '02 Sabit Kasa Pimleri', qty: r.zp, material: inp.useBearingRollers ? r.rollerBearing.designation : 'DIN 6325 Sertlestirilmis Celik', dimensions: `Ø${(2 * r.rp).toFixed(1)} x L${(st.ringPinsZ1 - st.ringPinsZ0).toFixed(1)} mm, Rw=${r.rw}` });
    bom.push({ itemNo: idx++, partName: '03 Sikloidal Disk 1', qty: 1, material: r.discSteel.name, dimensions: `Zc=${r.zc}, Tepe Ø${(2 * r.tipRadius).toFixed(1)}, Kalinlik ${inp.discWidth_mm} mm, ${nOut} delik` });
    if (inp.dualDisc) {
      bom.push({ itemNo: idx++, partName: '04 Sikloidal Disk 2 (180° Faz)', qty: 1, material: r.discSteel.name, dimensions: `Zc=${r.zc}, Faz kayik ${((-r.toothDiff * 180) / r.zc).toFixed(2)}°, Kalinlik ${inp.discWidth_mm} mm` });
      bom.push({ itemNo: idx++, partName: '06 Ara Bilezik (Spacer)', qty: 1, material: 'Ck45 / Paslanmaz', dimensions: `ID Ø${(r.centerBearing.bore + 2 * r.e + 1).toFixed(1)} x OD Ø${(r.centerBearing.od + 4).toFixed(1)} x ${inp.spacerWidth_mm} mm` });
    }
    bom.push({ itemNo: idx++, partName: '05 Eksantrik Giris Mili', qty: 1, material: r.shaftSteel.name, dimensions: `Mil Ø${inp.inputShaftDia_mm}, e=${r.e} mm, Kam Ø${r.centerBearing.bore}` });
    bom.push({ itemNo: idx++, partName: '07 Cikis Tasiyici & Pimler', qty: 1, material: r.shaftSteel.name, dimensions: `${nOut}x Ø${inp.outputPinDia_mm} pim @ R=${inp.outputPitchRadius_mm} mm` });
    bom.push({ itemNo: idx++, partName: '08 Ust Kapak (Rulman Yatagi)', qty: 1, material: r.discSteel.name, dimensions: `OD Ø${(2 * r.housingOuterR).toFixed(1)} x ${inp.coverThickness_mm} mm` });
    bom.push({ itemNo: idx++, partName: '09a Eksantrik Disk Rulmani', qty: inp.dualDisc ? 2 : 1, material: r.centerBearing.designation, dimensions: `Ø${r.centerBearing.bore}x${r.centerBearing.od}x${r.centerBearing.width} mm` });
    bom.push({ itemNo: idx++, partName: '09b Cikis Ana Rulmani', qty: 1, material: r.outputBearing.designation, dimensions: `Ø${r.outputBearing.bore}x${r.outputBearing.od}x${r.outputBearing.width} mm` });
    r.bom = bom;

    const bad = r.checks.filter(c => !c.ok).length;
    const gChk = evaluateGeometryGuard('cycloidal', inp, r);
    const verdictReasons = [];
    if (gChk.blocked || bad > 0) {
      r.verdict = 'BASARISIZ';
      verdictReasons.push(`${bad} muhendislik/geometri kontrolu sinir disinda.`);
    } else if (r.backlashTarget_arcmin <= 0.01) {
      r.verdict = 'KOSULLU';
      verdictReasons.push('0 arcmin teorik sifir bosluk secildi: EHL yag filmi ve imalat toleransi icin on yukleme/secmeli montaj gereklidir.');
    } else {
      r.verdict = 'KOSULLU';
      verdictReasons.push('Tum on tasarim kontrolleri (Hertz, DIN 743 vM, ISO 281, ISO 898-1) basarili; uretim oncesi prototip & FEA dogrulamasi gerekir.');
    }
    r.verdictReasons = verdictReasons;

    r.report = [
      'CYCLOREDUCTO 2.0 - SIKLOIDAL REDUKTOR MUHENDISLIK RAPORU',
      `KARAR: ${r.verdict} — ${verdictReasons.join(' ')}`,
      'Tasarim: Dr. Iskender OZKUL (2026)',
      '-----------------------------------------------------------------',
      DISCLAIMER_SHORT_TR,
      '=================================================================',
      `Preset / Tasarim : ${inp.presetName}`,
      `Calisma          : T2=${inp.torqueOut_Nm} Nm, n1=${inp.n1_rpm} rpm, KA=${inp.appFactor}, SF=${inp.safety}, Fa=${inp.axialLoad_N || 0} N, Omur=${inp.lifeHours} h`,
      `Bosluk (Backlash): Hedef=${r.backlashTarget_arcmin.toFixed(2)} arcmin | Teorik CAD=${r.nominalBacklash_arcmin.toFixed(2)} arcmin (dr=${r.dr.toFixed(3)} mm, c_out=${inp.outputHoleClearance_mm.toFixed(3)} mm)`,
      'Not              : Uretimde CNC/taslama toleranslari nedeniyle fiziksel bosluk +1.5..4 arcmin sapma gosterebilir.',
      '',
      '1. SIKLOIDAL GEOMETRI VE DELIK ANALIZI',
      `  Zp=${r.zp} | Zc=${r.zc} | k=${r.toothDiff} | Tahvil i=${r.stageRatio.toFixed(3)}:1 | Cift Disk=${inp.dualDisc ? 'EVET' : 'HAYIR'}`,
      `  Rw=${r.rw.toFixed(2)} mm | e=${r.e.toFixed(2)} mm | K1=${r.shorteningRatio_K1.toFixed(3)} | REN=${r.ren.toFixed(3)}`,
      `  Sabit pim Ø${(2 * r.rp).toFixed(2)} mm | dr=${r.dr.toFixed(3)} mm | Max r_pim=${r.maxAllowedRollerRadius.toFixed(3)} mm`,
      `  Tepe R=${r.tipRadius.toFixed(2)} mm | Dis dibi R=${r.rootRadius.toFixed(2)} mm | Min egrilik R=${r.minCurvRadius.toFixed(2)} mm`,
      `  Merkez deligi Ø${(2 * r.boreRadius).toFixed(1)} mm (${r.centerBearing.designation}) | Cikis delikleri: ${nOut}x Ø${r.outputHoleDia_mm.toFixed(2)} mm @ R=${inp.outputPitchRadius_mm} mm`,
      `  Etler -> Ic=${r.innerWeb_mm.toFixed(2)} mm | Dis=${r.outerWeb_mm.toFixed(2)} mm | Ara=${r.adjacentHoleWeb_mm.toFixed(2)} mm | Pim araligi=${r.pinChordGap_mm.toFixed(2)} mm`,
      `  360° Kinematik Bosluk -> Disk1=${r.disc1MinPinClearance_mm.toFixed(4)} mm | Disk2=${r.disc2MinPinClearance_mm.toFixed(4)} mm | Cikis=${r.outputPinMinClearance_mm.toFixed(4)} mm`,
      '',
      '2. RULMAN OMURLERI (ISO 281:2007 & ISO 76:2006 — GERCEK BAGIL HIZ + 1500 d/d MOTOR REFERANSI)',
      ...r.bearingRows.map(b => `  * ${b.roleName} [${b.designation}, C=${b.c_kN}kN, C0=${b.c0_kN}kN, P=${b.P_N.toFixed(0)}N @ ${b.nAt1500_rpm.toFixed(0)}rpm(1500 motor)]: ${formatLife1500Summary(b)} | s0=${b.s0.toFixed(2)}`),
      '',
      '3. KRITIK ELEMAN MALZEME, MIL, SAC/GOVDE & CIVATA ANALIZI',
      ...r.materialRows.map(m => `  * [${m.ok ? 'OK' : 'HATA'}] ${m.part}: ${m.calcStress} / ${m.limitStress} (SF=${m.sf}) — ${m.material} [${m.standard}] | ${m.note}`),
      '',
      '4. KONTROL LISTESI',
      ...r.checks.map(c => `  [${c.ok ? 'OK  ' : 'HATA'}] ${c.name}: ${c.value.toFixed(3)}${c.unit} (limit ${c.limit.toFixed(3)}${c.unit}) - ${c.detail}`),
      '',
      DISCLAIMER_TR
    ].join('\n');

    return { input: inp, result: r };
  }

  // ---- TWO-STAGE (TANDEM) SOLVER ----
  const zp1 = Math.max(6, Math.round(inp.pins));
  const td1 = Math.min(2, Math.max(1, Math.round(inp.toothDiff)));
  const i1 = (zp1 - td1) / td1;
  const zp2 = Math.max(6, Math.round(inp.stage2Pins));
  const td2 = Math.min(2, Math.max(1, Math.round(inp.stage2ToothDiff)));
  const i2 = (zp2 - td2) / td2;
  const totalRatio = i1 * i2;

  const interBearing = CATALOG.findBearing(inp.interstageBearingName);
  const eta = 0.86;
  const torqueMid_Nm = inp.torqueOut_Nm / (i2 * eta);
  const nMid_rpm = inp.n1_rpm / i1;

  // Stage 1 input (drives Stage 2 via interstage shaft)
  const inp1 = {
    ...inp,
    torqueOut_Nm: torqueMid_Nm,
    outputBearingName: inp.interstageBearingName
  };
  const r1 = computeStageCore(inp1, '[K1]', true);

  // Stage 2 input (receives nMid_rpm and delivers full torqueOut_Nm)
  const inp2 = {
    ...inp,
    torqueOut_Nm: inp.torqueOut_Nm,
    n1_rpm: nMid_rpm,
    pins: zp2,
    toothDiff: td2,
    ringPitchRadius_mm: inp.stage2Rw,
    eccentricity_mm: inp.stage2Ecc,
    useBearingRollers: false,
    ringPinDia_mm: inp.stage2RingPinDia,
    dualDisc: inp.stage2DualDisc,
    discWidth_mm: inp.stage2DiscWidth,
    spacerWidth_mm: inp.stage2SpacerWidth,
    outputPinCount: inp.stage2OutPinCount,
    outputPinDia_mm: inp.stage2OutPinDia,
    outputPitchRadius_mm: inp.stage2OutPitchR,
    centerBearingName: inp.stage2CenterBearingName,
    inputShaftDia_mm: interBearing.bore,
    baseThickness_mm: Math.max(9.0, interBearing.width + 2.5),
    autoOutputLayout: false
  };
  const r2 = computeStageCore(inp2, '[K2]', false);
  if (inp.autoOutputLayout) inp.stage2OutPitchR = inp2.outputPitchRadius_mm;

  const commonHousingOuterR = Math.max(r1.housingOuterR, r2.housingOuterR);
  const commonBoltCircleR = Math.max(r1.housingBoltCircleR, r2.housingBoltCircleR);

  // Unified Z stackup for Tandem
  const st1 = r1.stackup;
  const diaphragmThick = Math.max(8.5, interBearing.width + 2.0);
  const adapterBaseZ = st1.housingTopZ; // Z where interstage housing starts
  const st2Offset = adapterBaseZ + diaphragmThick - r2.stackup.baseZ1;
  const st2 = {
    baseZ0: adapterBaseZ,
    baseZ1: adapterBaseZ + diaphragmThick,
    disc1Z0: r2.stackup.disc1Z0 + st2Offset,
    disc1Z1: r2.stackup.disc1Z1 + st2Offset,
    spacerZ0: r2.stackup.spacerZ0 + st2Offset,
    spacerZ1: r2.stackup.spacerZ1 + st2Offset,
    disc2Z0: r2.stackup.disc2Z0 + st2Offset,
    disc2Z1: r2.stackup.disc2Z1 + st2Offset,
    housingTopZ: r2.stackup.housingTopZ + st2Offset,
    ringPinsZ0: r2.stackup.ringPinsZ0 + st2Offset,
    ringPinsZ1: r2.stackup.ringPinsZ1 + st2Offset,
    coverZ0: r2.stackup.coverZ0 + st2Offset,
    coverZ1: r2.stackup.coverZ1 + st2Offset,
    coverLipHeight: r2.stackup.coverLipHeight,
    outputPinsZ0: r2.stackup.outputPinsZ0 + st2Offset,
    carrierFlangeZ0: r2.stackup.carrierFlangeZ0 + st2Offset,
    carrierFlangeZ1: r2.stackup.carrierFlangeZ1 + st2Offset,
    outputPinsZ1: r2.stackup.outputPinsZ1 + st2Offset,
    outputHubZ0: r2.stackup.outputHubZ0 + st2Offset,
    outputHubZ1: r2.stackup.outputHubZ1 + st2Offset,
    eccentricCollarZ0: r2.stackup.eccentricCollarZ0 + st2Offset,
    eccentricCollarZ1: r2.stackup.eccentricCollarZ1 + st2Offset,
    eccentricPilotZ0: r2.stackup.eccentricPilotZ0 + st2Offset,
    eccentricPilotZ1: r2.stackup.eccentricPilotZ1 + st2Offset,
  };
  st2.totalHeight = Math.max(st2.coverZ1, st2.outputHubZ1);

  const combinedChecks = [...r1.checks, ...r2.checks];
  const interRow = computeBearingLifeTable(
    interBearing, r1.fmax_N * 0.85, 0, 1.0,
    Math.max(0.05, inp.n1_rpm / i1), 1500.0 / i1, '[Ara] Diyafram Rulmani'
  );
  const k2Rows = (r2.bearingRows || []).map(b => {
    const scale1500 = 1500.0 / Math.max(0.1, inp.n1_rpm);
    return computeBearingLifeTable(
      CATALOG.findBearing(b.designation), b.Fr_N, b.Fa_N, 1.0,
      b.nActual_rpm, b.nActual_rpm * scale1500, b.roleName
    );
  });
  const allBearingRows = [...(r1.bearingRows || []), interRow, ...k2Rows];
  const badT = combinedChecks.filter(c => !c.ok).length;
  const r = {
    ...r1,
    isTandem: true,
    stage1: r1,
    stage2: r2,
    inp2,
    interstageBearing: interBearing,
    stageRatio: r1.stageRatio,
    totalRatio,
    commonHousingOuterR,
    commonBoltCircleR,
    housingOuterR: commonHousingOuterR,
    housingBoltCircleR: commonBoltCircleR,
    st2,
    totalHeight_mm: st2.totalHeight,
    checks: combinedChecks,
    bearingRows: allBearingRows,
    materialRows: [...(r1.materialRows || []), ...(r2.materialRows || [])],
    boltHousing: r2.boltHousing,
    nominalBacklash_arcmin: (r1.nominalBacklash_arcmin / i2) + r2.nominalBacklash_arcmin,
    backlashTarget_arcmin: Number.isFinite(Number(inp.backlash_arcmin)) ? Math.max(0, Number(inp.backlash_arcmin)) : r2.backlashTarget_arcmin,
    verdict: badT > 0 ? 'BASARISIZ' : 'KOSULLU',
    verdictReasons: badT > 0 ? [`${badT} tandem kontrolu basarisiz.`] : ['Tandem 2-kademeli on tasarim kontrolleri tamamlandi; nihai FEA ve prototip testi gereklidir.'],
    kinematicVerified: r1.kinematicVerified && r2.kinematicVerified,
  };

  // BOM for Tandem (up to 15 part types)
  const bom = [];
  let idx = 1;
  bom.push({ itemNo: idx++, partName: '01 Alt Govde (Kademe 1 + Motor)', qty: 1, material: r1.discSteel.name, dimensions: `OD Ø${(2 * commonHousingOuterR).toFixed(1)} x H${st1.housingTopZ.toFixed(1)} mm (${r1.motorMount.name})` });
  bom.push({ itemNo: idx++, partName: '02 Kademe 1 Sabit Pimleri', qty: r1.zp, material: 'DIN 6325 Celik', dimensions: `Ø${(2 * r1.rp).toFixed(1)} x L${(st1.ringPinsZ1 - st1.ringPinsZ0).toFixed(1)} mm, Rw1=${r1.rw}` });
  bom.push({ itemNo: idx++, partName: '03 Kademe 1 Disk 1', qty: 1, material: r1.discSteel.name, dimensions: `Zc1=${r1.zc}, Tepe Ø${(2 * r1.tipRadius).toFixed(1)} x ${inp.discWidth_mm} mm` });
  if (inp.dualDisc) {
    bom.push({ itemNo: idx++, partName: '04 Kademe 1 Disk 2 (180°)', qty: 1, material: r1.discSteel.name, dimensions: `Zc1=${r1.zc}, Faz ${((-r1.toothDiff * 180) / r1.zc).toFixed(1)}°` });
    bom.push({ itemNo: idx++, partName: '06 Kademe 1 Ara Bilezik', qty: 1, material: 'Ck45 / Paslanmaz', dimensions: `${inp.spacerWidth_mm} mm` });
  }
  bom.push({ itemNo: idx++, partName: '05 Giris Eksantrik Mili', qty: 1, material: r1.shaftSteel.name, dimensions: `Mil Ø${inp.inputShaftDia_mm}, e1=${r1.e} mm` });
  bom.push({ itemNo: idx++, partName: '10 Ara Kademe Govdesi', qty: 1, material: r1.discSteel.name, dimensions: `OD Ø${(2 * commonHousingOuterR).toFixed(1)}, Diyafram ${diaphragmThick.toFixed(1)} mm` });
  bom.push({ itemNo: idx++, partName: '11 Ara Kademe Tasiyici + Kam Mili', qty: 1, material: r1.shaftSteel.name, dimensions: `${inp.outputPinCount}x Ø${inp.outputPinDia_mm} pim + e2=${r2.e} mm kam` });
  bom.push({ itemNo: idx++, partName: '12 Kademe 2 Sabit Pimleri', qty: r2.zp, material: 'DIN 6325 Celik', dimensions: `Ø${(2 * r2.rp).toFixed(1)} x L${(st2.ringPinsZ1 - st2.ringPinsZ0).toFixed(1)} mm, Rw2=${r2.rw}` });
  bom.push({ itemNo: idx++, partName: '13 Kademe 2 Disk 1', qty: 1, material: r2.discSteel.name, dimensions: `Zc2=${r2.zc}, Tepe Ø${(2 * r2.tipRadius).toFixed(1)} x ${inp.stage2DiscWidth} mm` });
  if (inp.stage2DualDisc) {
    bom.push({ itemNo: idx++, partName: '14 Kademe 2 Disk 2 (180°)', qty: 1, material: r2.discSteel.name, dimensions: `Zc2=${r2.zc}, Faz ${((-r2.toothDiff * 180) / r2.zc).toFixed(1)}°` });
    bom.push({ itemNo: idx++, partName: '15 Kademe 2 Ara Bilezik', qty: 1, material: 'Ck45 / Paslanmaz', dimensions: `${inp.stage2SpacerWidth} mm` });
  }
  bom.push({ itemNo: idx++, partName: '07 Nihai Cikis Tasiyici & Pimler', qty: 1, material: r2.shaftSteel.name, dimensions: `${inp.stage2OutPinCount}x Ø${inp.stage2OutPinDia} pim @ R=${inp.stage2OutPitchR} mm` });
  bom.push({ itemNo: idx++, partName: '08 Ust Kapak (Kademe 2)', qty: 1, material: r2.discSteel.name, dimensions: `OD Ø${(2 * commonHousingOuterR).toFixed(1)} x ${inp.coverThickness_mm} mm` });
  bom.push({ itemNo: idx++, partName: '09 Rulman Seti (K1 + Ara + K2 + Cikis)', qty: (inp.dualDisc ? 2 : 1) + 1 + (inp.stage2DualDisc ? 2 : 1) + 1, material: `${r1.centerBearing.designation} / ${interBearing.designation} / ${r2.centerBearing.designation} / ${r2.outputBearing.designation}`, dimensions: 'Tam rulman seti' });
  r.bom = bom;

  const bad = combinedChecks.filter(c => !c.ok).length;
  r.report = [
    'CYCLOREDUCTO 2.0 - TANDEM (2 KADEMELI) SIKLOIDAL REDUKTOR RAPORU',
    'Tasarim: Dr. Iskender OZKUL (2026)',
    '-----------------------------------------------------------------',
    DISCLAIMER_SHORT_TR,
    '=================================================================',
    `Preset / Tasarim : ${inp.presetName}`,
    `Toplam Tahvil    : i_toplam = i1 (${i1}:1) x i2 (${i2}:1) = ${totalRatio.toFixed(2)}:1`,
    `Calisma          : T_cikis=${inp.torqueOut_Nm} Nm @ ${(inp.n1_rpm / totalRatio).toFixed(2)} rpm | Giris n1=${inp.n1_rpm} rpm | T_ara=${torqueMid_Nm.toFixed(2)} Nm`,
    `Ortak Kasa OD    : Ø${(2 * commonHousingOuterR).toFixed(1)} mm | Toplam Yukseklik: ${st2.totalHeight.toFixed(1)} mm`,
    '',
    `KADEME 1: Zp1=${r1.zp}, Zc1=${r1.zc}, Rw1=${r1.rw} mm, e1=${r1.e} mm, K1=${r1.shorteningRatio_K1.toFixed(3)}, Disk1/2 bosluk=${r1.disc1MinPinClearance_mm.toFixed(4)}/${r1.disc2MinPinClearance_mm.toFixed(4)} mm`,
    `KADEME 2: Zp2=${r2.zp}, Zc2=${r2.zc}, Rw2=${r2.rw} mm, e2=${r2.e} mm, K1=${r2.shorteningRatio_K1.toFixed(3)}, Disk1/2 bosluk=${r2.disc1MinPinClearance_mm.toFixed(4)}/${r2.disc2MinPinClearance_mm.toFixed(4)} mm`,
    `Hertz p0 -> K1=${r1.hertz_p0.toFixed(0)} MPa | K2=${r2.hertz_p0.toFixed(0)} MPa | Eksantrik L10 K1=${r1.centerL10h.toFixed(0)} h / K2=${r2.centerL10h.toFixed(0)} h`,
    '',
    'KONTROL LISTESI (K1 + K2):',
    ...combinedChecks.map(c => `  [${c.ok ? 'OK  ' : 'HATA'}] ${c.name}: ${c.value.toFixed(3)}${c.unit} (limit ${c.limit.toFixed(3)}${c.unit})`),
    '',
    'RULMAN OMURLERI (ISO 281:2007 — 1500 d/d MOTOR REFERANSI):',
    ...allBearingRows.map(b => `  * ${b.roleName} [${b.designation}]: ${formatLife1500Summary(b)}`),
    '',
    bad === 0 ? `KARAR: ${r.verdict} — TUM TANDEM (K1 + K2) ON TASARIM KONTROLLERI ONAYLANDI.` : `KARAR: BASARISIZ — ${bad} ADET HATA/UYARI VAR.`,
    '',
    DISCLAIMER_TR
  ].join('\n');

  return { input: inp, result: r };
}

export function evaluateGeometryGuard(driveType, rawInp, r) {
  const errors = [];
  const warnings = [];
  const fieldIssues = [];
  const inp = rawInp || {};

  const pushIssue = item => {
    fieldIssues.push({
      ...item,
      rangeText: [
        item.min != null ? `Alt sinir: ${item.min}` : null,
        item.max != null ? `Ust sinir: ${item.max}` : null
      ].filter(Boolean).join(' | ')
    });
  };

  if (driveType === 'planetary') {
    const shaftDia = Number(inp.inputShaftDia_mm) || 0;
    const shaftR = shaftDia * 0.5;
    if (!Number.isFinite(r.m) || r.m < 0.4 || r.zs < 10 || r.zp < 10) {
      errors.push('Gecersiz dis sayisi veya modul (Zs >= 10, Zp >= 10, m >= 0.4 mm olmali).');
      pushIssue({
        fieldId: 'pl_module_mm', tabId: null, label: 'Modul m [mm]',
        current: `${r.m} mm`, min: '0.4 mm', max: '5.0 mm',
        message: 'Modul veya dis sayisi fiziksel alt sinirin altinda.',
        keepAndAdapt: 'Zs >= 12, Zp >= 12 ve m >= 0.4 mm secin.'
      });
    }
    if ((r.zs + r.zr) % r.np !== 0) {
      const validNps = [2, 3, 4, 5, 6].filter(n => (r.zs + r.zr) % n === 0);
      let nearZs = r.zs;
      for (let d = 1; d <= 20; d++) {
        if ((r.zs + d + r.zs + d + 2 * r.zp) % r.np === 0) { nearZs = r.zs + d; break; }
        if (r.zs - d >= 12 && (r.zs - d + r.zs - d + 2 * r.zp) % r.np === 0) { nearZs = r.zs - d; break; }
      }
      errors.push(`Planet montaj faz kosulu saglanmiyor: (Zs+Zr)=${r.zs + r.zr}, Np=${r.np}'e tam bolunmuyor.`);
      pushIssue({
        fieldId: 'pl_np', tabId: null, label: 'Planet Adedi Np',
        current: `${r.np}`, min: validNps[0] ?? '2', max: validNps[validNps.length - 1] ?? '6',
        message: `(Zs+Zr)=${r.zs + r.zr} sayisi ${r.np}'e tam bolunmuyor (Uygun Np: ${validNps.join(', ') || 'yok'}).`,
        keepAndAdapt: `Np=${r.np} sabit kalacaksa Gunes Dis Sayisi Zs'yi ${nearZs} yapin.`
      });
    }
    const adjClear = 2.0 * r.orbitR * Math.sin(Math.PI / r.np) - 2.0 * r.raP;
    if (adjClear < 0.4) {
      const maxNp = [6, 5, 4, 3, 2].find(n => 2.0 * r.orbitR * Math.sin(Math.PI / n) - 2.0 * r.raP >= 0.4) || 2;
      const zsMin = Math.max(12, Math.ceil((2 * r.raP + 0.5) / (r.m * Math.sin(Math.PI / r.np)) - r.zp));
      errors.push(`Komsu planet disliler birbirine carpiyor (bosluk=${adjClear.toFixed(2)} mm < 0.40 mm).`);
      pushIssue({
        fieldId: 'pl_np', tabId: null, label: 'Planet Adedi Np',
        current: `${r.np} adet`, min: '2 adet', max: `${maxNp} adet`,
        message: `Komsu planet uclari cakisiyor (bosluk=${adjClear.toFixed(2)} mm < 0.40 mm).`,
        keepAndAdapt: `Np=${r.np} gerekiyorsa Zs >= ${zsMin} yapin veya Zp'yi kucultun.`
      });
    }
    const maxShaft = Math.max(3.0, Math.floor((2.0 * (r.rpS - 1.35 * r.m - 0.7)) * 10) / 10);
    if (shaftR >= r.rpS - 1.35 * r.m - 0.6) {
      const minMod = Math.ceil(((shaftR + 0.8) / Math.max(0.8, 0.5 * r.zs - 1.35)) * 20) / 20;
      const minZs = Math.max(12, Math.ceil((shaftR + 0.8) / (0.5 * r.m) + 2.7));
      errors.push(`Oversize giris mili (Ø${shaftDia} mm) gunes disli dis dibini deliyor.`);
      pushIssue({
        fieldId: 'pl_inputShaftDia_mm', tabId: null, label: 'Giris Mili Capi [mm]',
        current: `Ø${shaftDia} mm`, min: '3.0 mm', max: `${maxShaft.toFixed(1)} mm`,
        message: `Mil yaricapi (${shaftR.toFixed(2)} mm) gunes dis dibini (${(r.rpS - 1.25 * r.m).toFixed(2)} mm) deliyor.`,
        keepAndAdapt: `Bu mil (Ø${shaftDia} mm) gerekiyorsa Modul m >= ${minMod.toFixed(2)} mm veya Zs >= ${minZs} yapin.`
      });
    }
    if (r.planetPinR * 2.0 >= (r.rpP - 1.25 * r.m) * 1.45) {
      errors.push('Planet tasiyici pimi planet disli et payina sigmiyor.');
      pushIssue({
        fieldId: 'pl_zp', tabId: null, label: 'Planet Dis Sayisi Zp',
        current: `${r.zp}`, min: '12', max: '80',
        message: 'Planet disli ic et payi planet pimi icin yetersiz.',
        keepAndAdapt: `Zp veya Modul m degerini artirin.`
      });
    }
    return { blocked: errors.length > 0, errors, warnings, fieldIssues };
  }

  if (driveType === 'strainwave') {
    const shaftDia = Number(inp.inputShaftDia_mm) || 0;
    const shaftR = shaftDia * 0.5;
    if (r.zf % 2 !== 0 || r.zf < 40) {
      errors.push('Esnek dis sayisi Zf >= 40 ve cift sayi olmalidir.');
      pushIssue({
        fieldId: 'sw_zf', tabId: null, label: 'Esnek Dis Sayisi Zf',
        current: `${r.zf}`, min: '40 (cift)', max: '240',
        message: 'Zc - Zf = 2 sarti icin Zf >= 40 ve cift sayi olmalidir.',
        keepAndAdapt: `Zf'yi en yakin cift sayiya (${r.zf + (r.zf % 2)}) yuvarlayin.`
      });
    }
    if (
      r.rWallIn <= shaftR + 4.2 ||
      r.camMinorR <= shaftR + 0.8 ||
      r.camMajorR + 2.0 * (r.ballR || 0.7) > r.rWallIn + r.w0 + 0.05
    ) {
      const maxShaft = Math.max(3.0, Math.floor((2.0 * Math.max(1.5, r.rWallIn - 4.3)) * 10) / 10);
      const minMod = Math.ceil(((2.0 * (shaftR + 4.6 + r.t + 0.15)) / Math.max(40, r.zf - 0.92)) * 20) / 20;
      const minZf = Math.ceil((2.0 * (shaftR + 4.6 + r.t + 0.46 * r.m + 0.15)) / Math.max(0.25, r.m) / 2) * 2;
      errors.push(`Oversize giris mili (Ø${shaftDia} mm) veya kucuk kap ic capi (rWallIn=${r.rWallIn.toFixed(1)} mm): dalga ureteci sigmiyor.`);
      pushIssue({
        fieldId: 'sw_inputShaftDia_mm', tabId: null, label: 'Giris Mili Capi [mm]',
        current: `Ø${shaftDia} mm`, min: '3.0 mm', max: `${maxShaft.toFixed(1)} mm`,
        message: `Mil capi esnek kap ic bosluguna (Ø${(2 * r.rWallIn).toFixed(1)} mm) ve bilyalara yer birakmiyor.`,
        keepAndAdapt: `Bu mil (Ø${shaftDia} mm) gerekiyorsa Dis Modulu m >= ${minMod.toFixed(2)} mm veya Zf >= ${minZf} yapin.`
      });
    }
    const minorClr = 2.0 * r.w0 - (r.ha + r.hf);
    if (minorClr < 0.04) {
      errors.push(`Kisa eksende disler ayrilamiyor (bosluk=${minorClr.toFixed(3)} mm < 0.04 mm).`);
      pushIssue({
        fieldId: 'sw_module_mm', tabId: null, label: 'Dis Modulu m [mm]',
        current: `${r.m} mm`, min: '0.25 mm', max: '2.0 mm',
        message: '90° ekseninde dis ucu kurtarmasi yetersiz.',
        keepAndAdapt: 'Modul m >= 0.30 mm secin.'
      });
    }
    if (r.toothW >= r.cupL - 4.0) {
      errors.push(`Disli yuz genisligi (${r.toothW} mm) kap boyuna (${r.cupL} mm) gore cok buyuk.`);
      pushIssue({
        fieldId: 'sw_toothWidth_mm', tabId: null, label: 'Disli Yuz Genisligi [mm]',
        current: `${r.toothW} mm`, min: '4.0 mm', max: `${Math.max(4, r.cupL - 5).toFixed(1)} mm`,
        message: `Dis genisligi kap boyunun (${r.cupL} mm) elastik etek bolgesini tuketiyor.`,
        keepAndAdapt: `Bu dis genisligi (${r.toothW} mm) gerekiyorsa Esnek Kap Boyu L >= ${(r.toothW + 6).toFixed(0)} mm yapin.`
      });
    }
    return { blocked: errors.length > 0, errors, warnings, fieldIssues };
  }

  // Cycloidal (Single or Tandem)
  const validateStage = (s, sInp, label, checkCam, isS2) => {
    const pfx = label ? `${label} ` : '';
    const fId = (s1Id, s2Id) => (isS2 ? s2Id : s1Id);
    const tCyc = isS2 ? 'tabTandem' : 'tabCyc';
    const tDisc = isS2 ? 'tabTandem' : 'tabDisc';
    const tHouse = isS2 ? 'tabTandem' : 'tabHouse';

    if (!Number.isFinite(s.rw) || s.rw < 10 || s.e < 0.2 || s.zp < 6) {
      errors.push(`${pfx}Temel sikloid parametreleri gecersiz (Rw >= 10 mm, e >= 0.2 mm, Zp >= 6).`);
      pushIssue({
        fieldId: fId('ringPitchRadius_mm', 'stage2Rw'), tabId: tCyc,
        label: `${pfx}Pim Pitch Rw [mm]`, current: `${s.rw} mm`, min: '10.0 mm', max: null,
        message: 'Rw >= 10 mm, e >= 0.2 mm ve Zp >= 6 olmalidir.',
        keepAndAdapt: 'Gecerli fiziksel alt sinirlara cekin.'
      });
      return;
    }

    if (s.shorteningRatio_K1 >= 0.94) {
      const maxE = Math.floor(((0.90 * s.toothDiff * s.rw) / s.zp) * 100) / 100;
      const minRw = Math.ceil(((s.e * s.zp) / (0.90 * s.toothDiff)) * 2) / 2;
      const maxZp = Math.max(6, Math.floor((0.90 * s.toothDiff * s.rw) / s.e));
      errors.push(`${pfx}Kisaltma orani K1=${s.shorteningRatio_K1.toFixed(3)} >= 0.94: sikloid lob profili kendi uzerine katlaniyor.`);
      pushIssue({
        fieldId: fId('eccentricity_mm', 'stage2Ecc'), tabId: tCyc,
        label: `${pfx}Eksantrisite e [mm]`, current: `${s.e} mm`, min: '0.20 mm', max: `${maxE.toFixed(2)} mm`,
        message: `K1=${s.shorteningRatio_K1.toFixed(3)} >= 0.94: profil kendine katlaniyor (cusp).`,
        keepAndAdapt: `e=${s.e} mm sabit kalacaksa Pim Pitch Rw >= ${minRw.toFixed(1)} mm yapin veya Zp <= ${maxZp} dusurun.`
      });
    }

    if (s.pinChordGap_mm < 0.6 || s.rp + s.dr >= s.maxAllowedRollerRadius * 0.985) {
      const maxDiaChord = s.pinChord_mm - 0.7;
      const maxDiaUndercut = 2.0 * (s.maxAllowedRollerRadius * 0.96 - s.dr);
      const maxPinD = Math.max(2.0, Math.floor(Math.min(maxDiaChord, maxDiaUndercut) * 10) / 10);
      const minRwChord = (2.0 * s.rp + 0.8) / (2.0 * Math.sin(Math.PI / s.zp));
      const rwNeeded = Math.ceil(Math.max(minRwChord, s.rw * ((s.rp + s.dr) / Math.max(0.2, s.maxAllowedRollerRadius * 0.94))) * 2) / 2;
      const zpMax = Math.max(6, Math.floor(Math.PI / Math.asin(Math.min(0.99, (2.0 * s.rp + 0.8) / (2.0 * s.rw)))));
      const msgTxt = s.pinChordGap_mm < 0.6
        ? `${pfx}Oversize sabit pim/rulman: pimler ust uste biniyor (bosluk=${s.pinChordGap_mm.toFixed(2)} mm < 0.60 mm).`
        : `${pfx}Alttan kesme (Undercut): pim capi izin verilen profil egriligini asiyor.`;
      errors.push(msgTxt);
      const useRoll = !isS2 && !!sInp.useBearingRollers;
      pushIssue({
        fieldId: useRoll ? 'rollerBearingName' : fId('ringPinDia_mm', 'stage2RingPinDia'),
        tabId: useRoll ? 'tabHouse' : tCyc,
        label: useRoll ? 'Pim Rulmani (Rulman Modunda)' : `${pfx}Sabit Pim Capi [mm]`,
        current: useRoll ? `${s.rollerBearing.designation} (Ø${(2 * s.rp).toFixed(1)})` : `Ø${(2 * s.rp).toFixed(1)} mm`,
        min: useRoll ? '5.0 mm (MR52-2RS)' : '2.0 mm',
        max: `${maxPinD.toFixed(1)} mm`,
        message: msgTxt,
        keepAndAdapt: `Bu pim/rulman capi (Ø${(2 * s.rp).toFixed(1)} mm) gerekiyorsa Pim Pitch Rw >= ${rwNeeded.toFixed(1)} mm yapin veya Zp <= ${zpMax} adet secin.`
      });
    }

    if (s.boreRadius >= s.rootRadius - 1.5) {
      const maxOd = Math.max(10.0, Math.floor((s.rootRadius - 1.8) * 2 * 10) / 10);
      const rwNeeded = Math.ceil((s.boreRadius + 3.0 + s.e + s.rp) * 2) / 2;
      errors.push(`${pfx}Oversize merkez rulman: rulman dis capi (Ø${(2 * s.boreRadius).toFixed(1)} mm) dis dibine tasiyor.`);
      pushIssue({
        fieldId: fId('centerBearingName', 'stage2CenterBearingName'), tabId: tHouse,
        label: `${pfx}Eksantrik Disk Rulmani`,
        current: `${s.centerBearing.designation} (OD Ø${(2 * s.boreRadius).toFixed(1)} mm)`,
        min: `${(sInp.inputShaftDia_mm + 2 * s.e + 2).toFixed(1)} mm (ic)`, max: `OD <= ${maxOd.toFixed(1)} mm`,
        message: `Rulman dis capi dis dibini (Ø${(2 * s.rootRadius).toFixed(1)} mm) asiyor.`,
        keepAndAdapt: `Bu rulman (${s.centerBearing.designation}) gerekiyorsa Pim Pitch Rw >= ${rwNeeded.toFixed(1)} mm yapin.`
      });
    }

    const outHoleR = s.outputHoleDia_mm * 0.5;
    const nOut = Math.max(3, Math.round(isS2 ? sInp.stage2OutPinCount ?? sInp.outputPinCount : sInp.outputPinCount));
    const outPinD = isS2 ? (sInp.stage2OutPinDia ?? sInp.outputPinDia_mm) : sInp.outputPinDia_mm;
    const outPitchR = isS2 ? (sInp.stage2OutPitchR ?? sInp.outputPitchRadius_mm) : sInp.outputPitchRadius_mm;
    const outClr = Number(sInp.outputHoleClearance_mm) ?? 0.05;

    if (s.innerWeb_mm < 0.6 || s.outerWeb_mm < 0.6) {
      const rOutMin = s.boreRadius + outHoleR + 0.8;
      const rOutMax = s.rootRadius - outHoleR - 0.8;
      const maxPinAllow = Math.max(2.0, Math.floor(((s.rootRadius - s.boreRadius - 2.0) - 2 * s.e - 2 * outClr) * 10) / 10);
      const msg = s.innerWeb_mm < 0.6
        ? `${pfx}Cikis delikleri merkez rulman yatagini kesiyor (ic et=${s.innerWeb_mm.toFixed(2)} mm < 0.60 mm).`
        : `${pfx}Cikis delikleri sikloid dis profilini delip disari tasiyor (dis et=${s.outerWeb_mm.toFixed(2)} mm < 0.60 mm).`;
      errors.push(msg);
      if (rOutMin < rOutMax) {
        pushIssue({
          fieldId: fId('outputPitchRadius_mm', 'stage2OutPitchR'), tabId: tDisc,
          label: `${pfx}Cikis Pitch R_out [mm]`, current: `${outPitchR} mm`,
          min: `${rOutMin.toFixed(1)} mm`, max: `${rOutMax.toFixed(1)} mm`,
          message: msg,
          keepAndAdapt: `R_out=${outPitchR} mm sabit kalacaksa Cikis Pimi Capini <= ${maxPinAllow.toFixed(1)} mm yapin veya Pim Pitch Rw'yi buyutun.`
        });
      } else {
        pushIssue({
          fieldId: fId('outputPinDia_mm', 'stage2OutPinDia'), tabId: tDisc,
          label: `${pfx}Cikis Pimi Capi [mm]`, current: `Ø${outPinD} mm`,
          min: '2.0 mm', max: `${maxPinAllow.toFixed(1)} mm`,
          message: msg,
          keepAndAdapt: `Bu cikis pimi capi (Ø${outPinD} mm) gerekiyorsa Pim Pitch Rw'yi buyutun veya daha kucuk Merkez Rulman secin.`
        });
      }
    }

    if (s.adjacentHoleWeb_mm < 0.6) {
      const maxN = Math.max(3, Math.floor(Math.PI / Math.asin(Math.min(0.99, (s.outputHoleDia_mm + 0.8) / (2.0 * Math.max(1, outPitchR))))));
      const maxPinByChord = Math.max(2.0, Math.floor((2 * outPitchR * Math.sin(Math.PI / nOut) - 0.8 - 2 * s.e - 2 * outClr) * 10) / 10);
      const msg = `${pfx}Komsu cikis delikleri birbirini kesiyor (ara et=${s.adjacentHoleWeb_mm.toFixed(2)} mm < 0.60 mm).`;
      errors.push(msg);
      pushIssue({
        fieldId: fId('outputPinCount', 'stage2OutPinCount'), tabId: tDisc,
        label: `${pfx}Cikis Pimi Adedi N_out`, current: `${nOut} adet`,
        min: '3 adet', max: `${maxN} adet`,
        message: msg,
        keepAndAdapt: `N_out=${nOut} gerekiyorsa R_out'u buyutun veya Cikis Pimi Capini <= ${maxPinByChord.toFixed(1)} mm yapin.`
      });
    }

    if (checkCam && s.camMinWall_mm < 0.4) {
      const maxShaft = Math.max(3.0, Math.floor((s.centerBearing.bore - 2.0 * s.e - 0.9) * 10) / 10);
      const minBearBore = Math.ceil((Number(sInp.inputShaftDia_mm) || 5) + 2.0 * s.e + 1.0);
      const msg = `${pfx}Eksantrik kam duvar kalinligi yetersiz (${s.camMinWall_mm.toFixed(2)} mm < 0.40 mm): giris mili kam capini deliyor.`;
      errors.push(msg);
      pushIssue({
        fieldId: 'inputShaftDia_mm', tabId: 'tabHouse',
        label: 'Giris Mili Capi [mm]', current: `Ø${sInp.inputShaftDia_mm} mm`,
        min: '3.0 mm', max: `${maxShaft.toFixed(1)} mm`,
        message: msg,
        keepAndAdapt: `Bu giris mili (Ø${sInp.inputShaftDia_mm} mm) gerekiyorsa Eksantrik Disk Rulmani ic capini >= ${minBearBore} mm secin veya Eksantrisite e'yi kucultun.`
      });
    }

    if (
      s.disc1MinPinClearance_mm < -0.02 ||
      (sInp.dualDisc && s.disc2MinPinClearance_mm < -0.02) ||
      s.outputPinMinClearance_mm < -0.02
    ) {
      errors.push(`${pfx}360° kinematik cakisma tespit edildi: hareket sirasinda parcalar birbirine carpiyor.`);
    }
    if (s.profileX.length < 24 || s.anyGap) {
      errors.push(`${pfx}Sikloid zarf egrisi kapatilamadi; k ve Zp degerlerini kontrol edin.`);
    }
    if (s.housingOuterR <= s.rw + s.rp + 2.0) {
      errors.push(`${pfx}Kasa dis duvar payi sabit pim ceplerini kurtarmiyor.`);
      pushIssue({
        fieldId: 'housingWall_mm', tabId: 'tabHouse',
        label: 'Kasa Dis Duvar Payi [mm]', current: `${sInp.housingWall_mm} mm`,
        min: '3.5 mm', max: null,
        message: 'Kasa dis duvar payi sabit pim cepleri icin yetersiz.',
        keepAndAdapt: 'Kasa Dis Duvar Payini en az 4.0 mm yapin.'
      });
    }
  };

  if (r.isTandem) {
    validateStage(r.stage1, inp, '[K1]', true, false);
    validateStage(r.stage2, r.inp2, '[K2]', false, true);
  } else {
    validateStage(r, inp, '', true, false);
  }
  return { blocked: errors.length > 0, errors, warnings, fieldIssues };
}

export function autoFixGeometry(driveType, rawInp) {
  const inp = { ...rawInp };

  if (driveType === 'planetary') {
    inp.np = Math.max(2, Math.min(6, Math.round(Number(inp.np) || 3)));
    inp.zp = Math.max(12, Math.round(Number(inp.zp) || 27));
    let zs = Math.max(12, Math.round(Number(inp.zs) || 18));
    // Find nearest zs satisfying (zs + zs + 2*zp) % np === 0 and adjClear >= 0.6
    let found = false;
    for (let delta = 0; delta <= 40; delta++) {
      for (const cand of delta === 0 ? [zs] : [zs + delta, zs - delta]) {
        if (cand < 12) continue;
        const zr = cand + 2 * inp.zp;
        if ((cand + zr) % inp.np !== 0) continue;
        const m = Math.max(0.5, Number(inp.module_mm) || 1.25);
        const orbitR = 0.5 * m * (cand + inp.zp);
        const raP = 0.5 * m * inp.zp + 0.95 * m;
        if (2.0 * orbitR * Math.sin(Math.PI / inp.np) - 2.0 * raP >= 0.6) {
          zs = cand;
          found = true;
          break;
        }
      }
      if (found) break;
    }
    if (!found) {
      inp.np = 3;
      zs = Math.max(12, Math.round(zs / 3) * 3);
    }
    inp.zs = zs;
    const m = Math.max(0.5, Number(inp.module_mm) || 1.25);
    const maxShaft = Math.floor((0.5 * m * zs - 1.35 * m - 1.2) * 2 * 10) / 10;
    if (inp.inputShaftDia_mm > maxShaft) inp.inputShaftDia_mm = Math.max(3.0, maxShaft);
    return inp;
  }

  if (driveType === 'strainwave') {
    let zf = Math.max(40, Math.round(Number(inp.zf) || 100));
    if (zf % 2 !== 0) zf += 1;
    inp.zf = zf;
    inp.cupLength_mm = Math.max(18, Number(inp.cupLength_mm) || 28);
    inp.toothWidth_mm = Math.max(4, Math.min(inp.cupLength_mm - 6, Number(inp.toothWidth_mm) || 8.5));
    const m = Math.max(0.25, Number(inp.module_mm) || 0.5);
    const minWallInReq = (Number(inp.inputShaftDia_mm) || 5) * 0.5 + 5.2 + 2.0 * m;
    const r0 = 0.5 * m * zf;
    if (r0 - 0.46 * m - 0.15 - (Number(inp.wallThickness_mm) || 0.65) <= minWallInReq) {
      const neededR0 = minWallInReq + (Number(inp.wallThickness_mm) || 0.65) + 0.46 * m + 1.5;
      inp.module_mm = Math.ceil(((2 * neededR0) / zf) * 20) / 20;
    }
    return inp;
  }

  // Cycloidal Auto-Fix
  const repairStage = st => {
    st.zp = Math.max(6, Math.round(st.zp));
    st.k = Math.min(2, Math.max(1, Math.round(st.k)));
    st.e = Math.max(0.25, st.e);
    st.dr = Math.max(0.0, st.dr);

    // 1. Keep K1 <= 0.85
    const minRwK1 = Math.ceil(((st.e * st.zp) / (st.k * 0.82)) * 2) / 2;
    if (st.rw < minRwK1) st.rw = minRwK1;

    // 2. Keep adjacent ring pins/rollers from overlapping + prevent undercut
    if (st.useRollers) {
      let rb = pickFittingRollerBearing(st.zp, st.rw, st.e, st.k, st.dr);
      if (!rb) {
        rb = CATALOG.findBearing('MR52-2RS');
        const minChordNeeded = rb.od + 0.9;
        const minRwChord = Math.ceil((minChordNeeded / (2 * Math.sin(Math.PI / st.zp))) * 2) / 2;
        st.rw = Math.max(st.rw, minRwChord);
        const testMaxR = computeMaxRollerRadius(st.zp, st.rw, st.e, st.k) * 0.95;
        if (rb.od * 0.5 + st.dr >= testMaxR) {
          st.rw = Math.ceil((st.rw * ((rb.od * 0.5 + st.dr + 0.3) / Math.max(0.2, testMaxR))) * 2) / 2;
        }
      }
      st.rollerBearingName = rb.designation;
      st.pinDia = rb.od;
    } else {
      const chord = 2.0 * st.rw * Math.sin(Math.PI / st.zp);
      const maxR = computeMaxRollerRadius(st.zp, st.rw, st.e, st.k) * 0.92;
      const maxPinD = Math.max(2.0, Math.min(chord - 0.9, 2.0 * (maxR - st.dr)));
      if (st.pinDia > maxPinD) st.pinDia = Math.max(2.0, Math.floor(maxPinD * 2) / 2);
      if (chord - st.pinDia < 0.8) {
        st.rw = Math.ceil(((st.pinDia + 1.0) / (2 * Math.sin(Math.PI / st.zp))) * 2) / 2;
      }
    }

    // 3. Center bearing clearance vs input shaft + e and disc root
    const rp = st.pinDia * 0.5;
    const rootApprox = st.rw - st.e - rp;
    const minBore = st.shaftDia + 2 * st.e + 2.0;
    const maxOd = Math.max(10.0, 2.0 * (rootApprox - 6.0));
    let cb = CATALOG.findBearing(st.centerBearingName);
    if (cb.bore < minBore || cb.od > maxOd) {
      const fitC = CATALOG.ballBearings
        .filter(b => b.bore >= minBore && b.od <= maxOd)
        .sort((a, b) => a.od - b.od)[0];
      if (fitC) cb = fitC;
      else {
        const minRootNeeded = cb.od * 0.5 + 8.0;
        st.rw = Math.max(st.rw, Math.ceil((minRootNeeded + st.e + rp) * 2) / 2);
      }
      st.centerBearingName = cb.designation;
    }

    // 4. Output pin count/size & pitch placement inside [boreR, rootR]
    const boreR = cb.od * 0.5;
    const rootFinal = Math.max(boreR + 8.0, st.rw - st.e - rp - 0.5);
    const radialSpan = rootFinal - boreR - 3.6;
    const maxHoleD = Math.max(3.0, radialSpan * 0.72);
    const maxPinDOut = Math.max(2.0, Math.floor((maxHoleD - 2 * st.e - 2 * st.outClr) * 2) / 2);
    if (st.outPinDia > maxPinDOut) st.outPinDia = maxPinDOut;
    const outHoleD = st.outPinDia + 2 * st.e + 2 * st.outClr;
    const midR = Math.round(((boreR + rootFinal) * 0.5) * 10) / 10;
    st.outPitchR = midR;
    const maxNout = Math.max(3, Math.floor(Math.PI / Math.asin(Math.min(0.95, (outHoleD + 2.0) / (2.0 * midR)))));
    if (st.outPinCount > maxNout) st.outPinCount = maxNout;
    return st;
  };

  const s1 = repairStage({
    zp: Number(inp.pins) || 30,
    k: Number(inp.toothDiff) || 1,
    rw: Number(inp.ringPitchRadius_mm) || 35,
    e: Number(inp.eccentricity_mm) || 1.0,
    useRollers: !!inp.useBearingRollers,
    pinDia: Number(inp.ringPinDia_mm) || 5.0,
    dr: Number(inp.profileClearance_mm) ?? 0.05,
    rollerBearingName: inp.rollerBearingName,
    centerBearingName: inp.centerBearingName,
    shaftDia: Number(inp.inputShaftDia_mm) || 5.0,
    outPinCount: Number(inp.outputPinCount) || 6,
    outPinDia: Number(inp.outputPinDia_mm) || 8.0,
    outPitchR: Number(inp.outputPitchRadius_mm) || 22.0,
    outClr: Number(inp.outputHoleClearance_mm) ?? 0.05
  });
  inp.pins = s1.zp;
  inp.toothDiff = s1.k;
  inp.ringPitchRadius_mm = s1.rw;
  inp.eccentricity_mm = s1.e;
  inp.ringPinDia_mm = s1.pinDia;
  inp.rollerBearingName = s1.rollerBearingName;
  inp.centerBearingName = s1.centerBearingName;
  inp.outputPinCount = s1.outPinCount;
  inp.outputPinDia_mm = s1.outPinDia;
  inp.outputPitchRadius_mm = s1.outPitchR;

  if (inp.tandemMode) {
    const interB = CATALOG.findBearing(inp.interstageBearingName);
    const s2 = repairStage({
      zp: Number(inp.stage2Pins) || 16,
      k: Number(inp.stage2ToothDiff) || 1,
      rw: Number(inp.stage2Rw) || 48,
      e: Number(inp.stage2Ecc) || 1.5,
      useRollers: false,
      pinDia: Number(inp.stage2RingPinDia) || 8.0,
      dr: Number(inp.profileClearance_mm) ?? 0.05,
      rollerBearingName: inp.rollerBearingName,
      centerBearingName: inp.stage2CenterBearingName,
      shaftDia: interB.bore,
      outPinCount: Number(inp.stage2OutPinCount) || 6,
      outPinDia: Number(inp.stage2OutPinDia) || 10.0,
      outPitchR: Number(inp.stage2OutPitchR) || 29.0,
      outClr: Number(inp.outputHoleClearance_mm) ?? 0.05
    });
    inp.stage2Pins = s2.zp;
    inp.stage2ToothDiff = s2.k;
    inp.stage2Rw = s2.rw;
    inp.stage2Ecc = s2.e;
    inp.stage2RingPinDia = s2.pinDia;
    inp.stage2CenterBearingName = s2.centerBearingName;
    inp.stage2OutPinCount = s2.outPinCount;
    inp.stage2OutPinDia = s2.outPinDia;
    inp.stage2OutPitchR = s2.outPitchR;
  }

  return inp;
}

export function sizeByTorque(driveType, rawInp) {
  let inp = { ...rawInp };
  const matDisc = CATALOG.findMaterial(inp.discSteelName);
  const matShaft = CATALOG.findMaterial(inp.shaftSteelName);
  const ka = Math.max(1.0, Number(inp.appFactor) || 1.5);
  const sf = Math.max(1.2, Number(inp.safety) || 1.5);
  const t2_Nmm = Math.max(1000, (Number(inp.torqueOut_Nm) || 20) * 1000.0 * ka);

  if (driveType === 'planetary') {
    const zs = Math.max(12, Math.round(inp.zs || 18));
    const zp = Math.max(12, Math.round(inp.zp || 27));
    const np = Math.max(2, Math.min(6, Math.round(inp.np || 3)));
    const zr = zs + 2 * zp;
    const ratio = 1.0 + zr / zs;
    const t1_Nmm = t2_Nmm / (ratio * 0.96);
    const dShaftMin = Math.cbrt((16.0 * t1_Nmm * 1.35 * sf) / (Math.PI * matShaft.tauAllow_MPa));
    const modules = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 2.5, 3.0, 4.0];
    let chosenM = modules[modules.length - 1];
    let chosenB = Math.round(12 * chosenM);
    for (const m of modules) {
      const rpS = 0.5 * m * zs;
      if (dShaftMin * 0.5 >= rpS - 1.5 * m) continue;
      const orbR = 0.5 * m * (zs + zp);
      const b = Math.max(10, Math.round(11 * m));
      const kG = np >= 4 ? 1.2 : 1.12;
      const ft = (t2_Nmm * kG) / (np * orbR * 2.0);
      const yF = 0.30 + Math.min(0.18, (zs - 14) * 0.008);
      const sigB = ft / (b * m * yF);
      const zE = Math.sqrt(1.0 / (Math.PI * (2.0 * (1.0 - matDisc.nu * matDisc.nu) / matDisc.e_MPa)));
      const aRad = ((inp.pressureAngle_deg || 20) * Math.PI) / 180.0;
      const u = zp / zs;
      const sigH = zE * Math.sqrt((ft / (b * 2.0 * rpS)) * ((u + 1) / u) * (2.0 / Math.sin(2.0 * aRad)));
      if (sigB <= matDisc.sigmaAllow_MPa / sf && sigH <= matDisc.p0Allow_MPa) {
        chosenM = m;
        chosenB = b;
        break;
      }
    }
    inp.module_mm = chosenM;
    inp.faceWidth_mm = chosenB;
    inp.inputShaftDia_mm = Math.max(Math.ceil(dShaftMin * 2) / 2, inp.inputShaftDia_mm || 5.0);
    inp.housingWall_mm = Math.max(6.0, Math.round((4.5 + chosenM * 2.0) * 2) / 2);
    inp.baseThickness_mm = Math.max(8.0, Math.round((5.0 + chosenB * 0.25) * 2) / 2);
    inp.coverThickness_mm = Math.max(9.0, inp.baseThickness_mm + 1.0);
    inp = autoFixGeometry('planetary', inp);
    return {
      input: inp,
      summary: `T2=${inp.torqueOut_Nm} Nm icin secildi: DIN 780 modul m=${chosenM} mm, dis genisligi b=${chosenB} mm, mil Ø${inp.inputShaftDia_mm} mm, duvar=${inp.housingWall_mm} mm.`
    };
  }

  if (driveType === 'strainwave') {
    const zf = Math.max(60, Math.round(inp.zf || 100));
    const ratio = zf * 0.5;
    const t1_Nmm = t2_Nmm / (ratio * 0.85);
    const dShaftMin = Math.cbrt((16.0 * t1_Nmm * 1.35 * sf) / (Math.PI * matShaft.tauAllow_MPa));
    const mods = [0.35, 0.45, 0.5, 0.6, 0.75, 0.9, 1.0, 1.25];
    let chM = 0.5, chT = 0.65, chL = 28;
    for (const m of mods) {
      const r0 = 0.5 * m * zf;
      if (r0 <= dShaftMin * 0.5 + 8.0) continue;
      const tReq = Math.max(0.45, t2_Nmm / (2.0 * Math.PI * r0 * r0 * (matDisc.tauAllow_MPa / sf)));
      const tCand = Math.min(Math.round(Math.max(0.55, r0 * 0.028) * 20) / 20, Math.round(tReq * 1.35 * 20) / 20);
      const sigBend = (3.0 * matDisc.e_MPa * Math.max(0.5, tCand) * m) / (r0 * r0);
      if (tCand >= tReq && sigBend <= matDisc.sigmaAllow_MPa * 1.15) {
        chM = m;
        chT = Math.max(0.5, tCand);
        chL = Math.max(20, Math.round(0.55 * 2 * r0));
        break;
      }
    }
    inp.module_mm = chM;
    inp.wallThickness_mm = chT;
    inp.cupLength_mm = chL;
    inp.toothWidth_mm = Math.max(6, Math.round(chL * 0.30));
    inp.inputShaftDia_mm = Math.max(Math.ceil(dShaftMin * 2) / 2, inp.inputShaftDia_mm || 5.0);
    inp.housingWall_mm = Math.max(6.0, Math.round((4.5 + chM * 4.0) * 2) / 2);
    inp = autoFixGeometry('strainwave', inp);
    return {
      input: inp,
      summary: `T2=${inp.torqueOut_Nm} Nm icin secildi: m=${inp.module_mm} mm, kap et=${inp.wallThickness_mm} mm, boy L=${inp.cupLength_mm} mm, mil Ø${inp.inputShaftDia_mm} mm.`
    };
  }

  // Cycloidal Torque Sizing
  const zp = Math.max(8, Math.round(inp.pins || 30));
  const k = Math.min(2, Math.max(1, Math.round(inp.toothDiff || 1)));
  const ratio = (zp - k) / k;
  const t1_Nmm = t2_Nmm / (ratio * 0.86);
  const dShaftMin = Math.cbrt((16.0 * t1_Nmm * 1.35 * sf) / (Math.PI * matShaft.tauAllow_MPa));
  inp.inputShaftDia_mm = Math.max(Math.ceil(dShaftMin * 2) / 2, inp.inputShaftDia_mm || 5.0);

  // Estimate required Rw & discWidth to keep Hertz within p0Allow
  let candRw = Math.max(28, Number(inp.ringPitchRadius_mm) || 35);
  let candB = Math.max(5, Number(inp.discWidth_mm) || 5);
  for (let iter = 0; iter < 14; iter++) {
    const fMax = (0.55 * t2_Nmm) / (0.45 * zp * candRw);
    const estHertz = 0.418 * Math.sqrt((fMax / Math.max(3, candB)) * matDisc.e_MPa * (1.0 / Math.max(2, Number(inp.ringPinDia_mm || 5) * 0.5) + 0.35));
    if (estHertz <= matDisc.p0Allow_MPa * 0.92) break;
    candRw = Math.round((candRw + 4.0) * 2) / 2;
    candB = Math.round((candB + 0.5) * 2) / 2;
  }
  inp.ringPitchRadius_mm = candRw;
  inp.discWidth_mm = Math.min(18, candB);
  inp.eccentricity_mm = Math.max(0.6, Math.round(((0.80 * k * candRw) / zp) * 20) / 20);
  inp.housingWall_mm = Math.max(6.0, Math.round((4.5 + candRw * 0.04) * 2) / 2);
  inp.baseThickness_mm = Math.max(8.0, Math.round((5.5 + candB * 0.4) * 2) / 2);
  inp.coverThickness_mm = Math.max(9.0, inp.baseThickness_mm + 1.0);
  inp.autoBearings = true;
  autoSelectBearings(inp);
  inp = autoFixGeometry('cycloidal', inp);
  return {
    input: inp,
    summary: `T2=${inp.torqueOut_Nm} Nm icin secildi: Rw=${inp.ringPitchRadius_mm} mm, e=${inp.eccentricity_mm} mm, b=${inp.discWidth_mm} mm, mil Ø${inp.inputShaftDia_mm} mm, merkez=${inp.centerBearingName}, cikis=${inp.outputBearingName}.`
  };
}

export function adaptOthersForIssue(driveType, rawInp, primaryIssue) {
  const inp = { ...rawInp };
  const fId = primaryIssue?.fieldId || '';

  if (driveType === 'planetary') {
    if (fId === 'pl_inputShaftDia_mm') {
      const zs = Math.max(12, Math.round(Number(inp.zs) || 18));
      const shaftR = (Number(inp.inputShaftDia_mm) || 6) * 0.5;
      const minMod = (shaftR + 1.0) / Math.max(0.8, 0.5 * zs - 1.35);
      const std = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0];
      inp.module_mm = std.find(m => m >= minMod) || Math.ceil(minMod * 10) / 10;
      return autoFixGeometry('planetary', inp);
    }
    if (fId === 'pl_np') {
      inp.np = Math.max(2, Math.min(6, Math.round(Number(inp.np) || 3)));
      const zp = Math.max(12, Math.round(Number(inp.zp) || 27));
      const m = Math.max(0.5, Number(inp.module_mm) || 1.25);
      let zs = Math.max(12, Math.round(Number(inp.zs) || 18));
      for (let cand = 12; cand <= 120; cand++) {
        const zr = cand + 2 * zp;
        const orbR = 0.5 * m * (cand + zp);
        const raP = 0.5 * m * zp + 0.95 * m;
        if ((cand + zr) % inp.np === 0 && 2.0 * orbR * Math.sin(Math.PI / inp.np) - 2.0 * raP >= 0.8 && cand >= zs) {
          zs = cand;
          break;
        }
      }
      inp.zs = zs;
      return autoFixGeometry('planetary', inp);
    }
    return autoFixGeometry('planetary', inp);
  }

  if (driveType === 'strainwave') {
    if (fId === 'sw_toothWidth_mm') {
      inp.cupLength_mm = Math.max(Number(inp.cupLength_mm) || 28, (Number(inp.toothWidth_mm) || 10) + 8.0);
      return inp;
    }
    if (fId === 'sw_inputShaftDia_mm') {
      const zf = Math.max(40, Math.round((Number(inp.zf) || 100) / 2) * 2);
      inp.zf = zf;
      const shaftR = (Number(inp.inputShaftDia_mm) || 5) * 0.5;
      const t = Math.max(0.35, Number(inp.wallThickness_mm) || 0.65);
      const minMod = (2.0 * (shaftR + 5.4 + t)) / Math.max(40, zf - 0.92);
      inp.module_mm = Math.ceil(Math.max(Number(inp.module_mm) || 0.5, minMod) * 20) / 20;
      const r0 = 0.5 * inp.module_mm * zf;
      inp.cupLength_mm = Math.max(Number(inp.cupLength_mm) || 28, Math.round(0.52 * 2 * r0));
      return inp;
    }
    return autoFixGeometry('strainwave', inp);
  }

  // Cycloidal: preserve user's locked primary parameter and expand Rw / bearings around it
  if (fId === 'ringPinDia_mm' || fId === 'rollerBearingName' || fId === 'stage2RingPinDia') {
    const isS2 = fId === 'stage2RingPinDia';
    const zp = isS2 ? (Number(inp.stage2Pins) || 16) : (Number(inp.pins) || 30);
    const k = isS2 ? (Number(inp.stage2ToothDiff) || 1) : (Number(inp.toothDiff) || 1);
    const e = isS2 ? (Number(inp.stage2Ecc) || 1.5) : (Number(inp.eccentricity_mm) || 1.0);
    const dr = Number(inp.profileClearance_mm) ?? 0.05;
    const pinD = isS2
      ? (Number(inp.stage2RingPinDia) || 8)
      : (inp.useBearingRollers ? CATALOG.findBearing(inp.rollerBearingName).od : (Number(inp.ringPinDia_mm) || 5));
    const rp = pinD * 0.5;
    let rwNew = Math.ceil(((pinD + 1.2) / (2.0 * Math.sin(Math.PI / zp))) * 2) / 2;
    rwNew = Math.max(rwNew, Math.ceil(((e * zp) / (0.82 * k)) * 2) / 2);
    for (let iter = 0; iter < 30; iter++) {
      const maxR = computeMaxRollerRadius(zp, rwNew, e, k) * 0.92;
      if (rp + dr <= maxR && 2 * rwNew * Math.sin(Math.PI / zp) - pinD >= 0.9) break;
      rwNew += 2.0;
    }
    if (isS2) inp.stage2Rw = rwNew;
    else inp.ringPitchRadius_mm = rwNew;
    return autoFixGeometry('cycloidal', inp);
  }

  if (fId === 'eccentricity_mm' || fId === 'stage2Ecc') {
    const isS2 = fId === 'stage2Ecc';
    const zp = isS2 ? (Number(inp.stage2Pins) || 16) : (Number(inp.pins) || 30);
    const k = isS2 ? (Number(inp.stage2ToothDiff) || 1) : (Number(inp.toothDiff) || 1);
    const e = isS2 ? (Number(inp.stage2Ecc) || 1.5) : (Number(inp.eccentricity_mm) || 1.0);
    const rwMin = Math.ceil(((e * zp) / (0.80 * k)) * 2) / 2;
    if (isS2) inp.stage2Rw = Math.max(Number(inp.stage2Rw) || 48, rwMin);
    else inp.ringPitchRadius_mm = Math.max(Number(inp.ringPitchRadius_mm) || 35, rwMin);
    if (!isS2) {
      const minBore = (Number(inp.inputShaftDia_mm) || 5) + 2.0 * e + 2.0;
      const fitC = CATALOG.ballBearings.filter(b => b.bore >= minBore).sort((a, b) => a.od - b.od)[0];
      if (fitC) inp.centerBearingName = fitC.designation;
    }
    return autoFixGeometry('cycloidal', inp);
  }

  if (fId === 'inputShaftDia_mm') {
    const e = Number(inp.eccentricity_mm) || 1.0;
    const minBore = (Number(inp.inputShaftDia_mm) || 5) + 2.0 * e + 2.0;
    const fitC = CATALOG.ballBearings.filter(b => b.bore >= minBore).sort((a, b) => a.od - b.od)[0];
    if (fitC) {
      inp.centerBearingName = fitC.designation;
      const pinD = inp.useBearingRollers ? CATALOG.findBearing(inp.rollerBearingName).od : (Number(inp.ringPinDia_mm) || 5);
      const minRw = Math.ceil((fitC.od * 0.5 + 10.0 + e + pinD * 0.5) * 2) / 2;
      inp.ringPitchRadius_mm = Math.max(Number(inp.ringPitchRadius_mm) || 35, minRw);
    }
    return autoFixGeometry('cycloidal', inp);
  }

  if (fId === 'centerBearingName' || fId === 'outputPinDia_mm' || fId === 'outputPitchRadius_mm' || fId === 'outputPinCount') {
    const cb = CATALOG.findBearing(inp.centerBearingName);
    const e = Number(inp.eccentricity_mm) || 1.0;
    const outClr = Number(inp.outputHoleClearance_mm) ?? 0.05;
    const holeD = (Number(inp.outputPinDia_mm) || 8) + 2 * e + 2 * outClr;
    const nOut = Math.max(3, Math.round(Number(inp.outputPinCount) || 6));
    const minRoutByChord = (holeD + 2.0) / (2.0 * Math.sin(Math.PI / nOut));
    const minRoutByBore = cb.od * 0.5 + holeD * 0.5 + 2.0;
    const rOutNeed = Math.max(Number(inp.outputPitchRadius_mm) || 22, minRoutByChord, minRoutByBore);
    const pinD = inp.useBearingRollers ? CATALOG.findBearing(inp.rollerBearingName).od : (Number(inp.ringPinDia_mm) || 5);
    const minRw = Math.ceil((rOutNeed + holeD * 0.5 + 2.5 + e + pinD * 0.5) * 2) / 2;
    inp.ringPitchRadius_mm = Math.max(Number(inp.ringPitchRadius_mm) || 35, minRw);
    if (fId !== 'outputPitchRadius_mm') inp.outputPitchRadius_mm = Math.round(rOutNeed * 10) / 10;
    return autoFixGeometry('cycloidal', inp);
  }

  return autoFixGeometry('cycloidal', inp);
}
