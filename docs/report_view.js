// CycloReducto 2.0 — Publication-Grade Equation-Typeset Engineering Calculation Report
// Author: Dr. Iskender OZKUL (2026)

import { DISCLAIMER_SHORT_TR, DISCLAIMER_TR, formatLife1500Summary } from './engine.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function nfmt(v, d = 2) {
  const num = Number(v);
  if (!Number.isFinite(num)) return '0';
  return Number(num.toFixed(d)).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: d
  });
}

// Word-Equation HTML math primitives
function mVar(sym, sub = '', sup = '') {
  return `<span class="m-var"><i>${sym}</i>${sub ? `<sub>${sub}</sub>` : ''}${sup ? `<sup>${sup}</sup>` : ''}</span>`;
}

function mNum(val, unit = '') {
  return `<span class="m-lit">${val}${unit ? `<span class="m-unit"> ${unit}</span>` : ''}</span>`;
}

function mFrac(numHtml, denHtml) {
  return `<span class="m-frac"><span class="m-num">${numHtml}</span><span class="m-den">${denHtml}</span></span>`;
}

function mSqrt(innerHtml, deg = '') {
  return `<span class="m-sqrt">${deg ? `<sup class="m-deg">${deg}</sup>` : ''}<span class="m-rad">√</span><span class="m-radicand">${innerHtml}</span></span>`;
}

function mPow(baseHtml, expHtml) {
  return `<span class="m-pow">${baseHtml}<sup>${expHtml}</sup></span>`;
}

function mParen(innerHtml) {
  return `<span class="m-paren">(</span>${innerHtml}<span class="m-paren">)</span>`;
}

const REPORT_EMBED_CSS = `
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 18px; background: #f1f5f9; color: #0f172a; font-family: "Segoe UI", Calibri, Arial, sans-serif; line-height: 1.5; }
  .doc-sheet { max-width: 960px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 10px; padding: 24px 28px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08); }
  .doc-cover { border-bottom: 2px solid #0284c7; padding-bottom: 14px; margin-bottom: 18px; }
  .doc-kicker { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #0369a1; }
  .doc-title { margin: 4px 0 6px; font-size: 20px; font-weight: 800; color: #0f172a; }
  .doc-meta-row { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; color: #475569; margin-bottom: 10px; }
  .doc-kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 10px; }
  .doc-kpi { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 7px; padding: 8px 10px; }
  .doc-kpi small { display: block; font-size: 10.5px; color: #64748b; }
  .doc-kpi b { font-size: 14px; color: #0f172a; }
  .doc-scope-note { margin-top: 12px; padding: 8px 12px; border-left: 4px solid #d97706; background: #fffbeb; color: #92400e; border-radius: 0 6px 6px 0; font-size: 12px; }
  .doc-section-title { margin: 22px 0 10px; padding: 6px 11px; background: #f1f5f9; border-left: 4px solid #0284c7; border-radius: 0 6px 6px 0; font-size: 14px; font-weight: 800; color: #0f172a; }
  .eq-card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px; background: #ffffff; page-break-inside: avoid; }
  .eq-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
  .eq-title { font-size: 13px; font-weight: 700; color: #0f172a; }
  .eq-badges { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .eq-std-badge { font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 12px; background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; }
  .eq-status { font-size: 10.5px; font-weight: 800; padding: 2px 8px; border-radius: 12px; }
  .eq-status.ok { background: #dcfce7; color: #166534; }
  .eq-status.cond { background: #fef3c7; color: #92400e; }
  .eq-status.err { background: #fee2e2; color: #991b1b; }
  .eq-status.info { background: #f1f5f9; color: #334155; }
  .eq-desc { font-size: 12px; color: #334155; margin-bottom: 8px; }
  .eq-math-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 14px; margin-bottom: 6px; font-family: "Cambria Math", "STIX Two Math", "Times New Roman", Georgia, serif; font-size: 16.5px; color: #0f172a; }
  .eq-line { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .eq-expr { flex: 1; text-align: center; line-height: 1.9; overflow-x: auto; }
  .eq-num { font-family: "Segoe UI", sans-serif; font-size: 11.5px; font-weight: 700; color: #64748b; white-space: nowrap; }
  .eq-subst-box { background: #eff6ff; border: 1px dashed #93c5fd; border-radius: 6px; padding: 8px 12px; font-family: "Cambria Math", "Times New Roman", serif; font-size: 14.5px; color: #1e293b; overflow-x: auto; line-height: 1.9; }
  .eq-subst-lbl { font-family: "Segoe UI", sans-serif; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #1d4ed8; display: block; margin-bottom: 2px; }
  .eq-legend { margin-top: 6px; font-size: 11px; color: #64748b; }
  .m-var i { font-style: italic; }
  .m-lit { font-family: "Cambria Math", "Times New Roman", serif; font-weight: 600; }
  .m-unit { font-family: "Segoe UI", sans-serif; font-size: 0.78em; font-weight: 600; color: #475569; }
  .m-frac { display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle; margin: 0 4px; text-align: center; line-height: 1.15; }
  .m-num { padding: 0 5px 2px; border-bottom: 1.3px solid currentColor; display: block; }
  .m-den { padding: 2px 5px 0; display: block; }
  .m-sqrt { display: inline-flex; align-items: stretch; vertical-align: middle; margin: 0 3px; }
  .m-deg { font-size: 0.7em; margin-right: -3px; align-self: flex-start; }
  .m-rad { font-size: 1.15em; line-height: 1; padding-right: 1px; }
  .m-radicand { border-top: 1.3px solid currentColor; padding: 1px 4px 0 2px; display: inline-block; }
  .doc-table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 10px; }
  .doc-table th, .doc-table td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
  .doc-table th { background: #f1f5f9; color: #334155; font-weight: 700; }
  .doc-disclaimer { margin-top: 16px; padding: 10px 12px; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 6px; font-size: 11px; color: #9a3412; white-space: pre-line; }
  @media print { body { background: #ffffff; padding: 0; } .doc-sheet { border: none; box-shadow: none; padding: 0; } }
`;

function eqCard({ num, title, standard, desc, lhs, formula, subst, result, limitText, status = 'info', legend = '' }) {
  const statusMap = {
    ok: ['ok', 'GECTI'],
    cond: ['cond', 'KOSULLU'],
    err: ['err', 'HATA'],
    info: ['info', 'BILGI']
  };
  const [stCls, stTxt] = statusMap[status] || statusMap.info;
  return `
    <div class="eq-card">
      <div class="eq-head">
        <div class="eq-title">${esc(title)}</div>
        <div class="eq-badges">
          <span class="eq-std-badge">${esc(standard)}</span>
          <span class="eq-status ${stCls}">${stTxt}</span>
        </div>
      </div>
      <div class="eq-desc">${desc}</div>
      <div class="eq-math-box">
        <div class="eq-line">
          <div class="eq-expr">${lhs} = ${formula}</div>
          <div class="eq-num">(${num})</div>
        </div>
      </div>
      <div class="eq-subst-box">
        <span class="eq-subst-lbl">Sayisal Yerine Koyma &amp; Sonuc</span>
        <div>${lhs} = ${subst} = <b>${result}</b>${limitText ? ` <span class="m-unit"> &nbsp;|&nbsp; ${esc(limitText)}</span>` : ''}</div>
      </div>
      ${legend ? `<div class="eq-legend"><b>Semboller:</b> ${legend}</div>` : ''}
    </div>
  `;
}

export function buildRichReportHtml(driveType, inp, r) {
  if (!r) return '<div class="doc-sheet">Rapor hazir degil.</div>';

  const driveNames = {
    cycloidal: r.isTandem ? 'Iki Kademeli (Tandem) Sikloidal Reduktor' : 'Tek Kademeli Sikloidal Reduktor',
    planetary: 'Planet Reduktor (Sabit Cember, Gunes Giris, Tasiyici Cikis)',
    strainwave: 'Gerinim Dalgali Disli (Strain Wave Gear)'
  };
  const archTitle = driveNames[driveType] || driveNames.cycloidal;
  const dateStr = new Date().toISOString().slice(0, 10);
  const verdict = r.verdict || 'KOSULLU';
  const verdictCls = verdict === 'GECTI' ? 'ok' : verdict === 'BASARISIZ' ? 'err' : 'cond';
  const bklArc = Number.isFinite(Number(r.backlashTarget_arcmin)) ? Number(r.backlashTarget_arcmin) : (Number(r.nominalBacklash_arcmin) || 0);
  const bklRad = (bklArc * Math.PI) / 10800.0;
  const n1 = Math.max(1, Number(inp.n1_rpm) || 1500);
  const n2 = n1 / Math.max(1e-6, r.totalRatio);
  const ka = Math.max(1.0, Number(inp.appFactor) || 1.25);
  const sf = Math.max(1.0, Number(inp.safety) || 1.5);
  const t2Nom = Number(inp.torqueOut_Nm) || 12;
  const t2Des_Nm = t2Nom * ka;
  const t2Des_Nmm = t2Des_Nm * 1000.0;
  const eta = driveType === 'planetary' ? 0.96 : (driveType === 'strainwave' ? 0.85 : (r.isTandem ? 0.74 : 0.86));
  const t1Des_Nmm = t2Des_Nmm / (r.totalRatio * eta);
  const power_W = (t2Nom * 2 * Math.PI * n2) / 60.0;

  let eqNo = 1;
  const parts = [];

  // Cover & KPI
  parts.push(`
    <div class="doc-cover">
      <div class="doc-kicker">CycloReducto 2.0 — Muhendislik Hesaplama Foyu (Dr. Iskender OZKUL)</div>
      <h2 class="doc-title">${esc(archTitle)}</h2>
      <div class="doc-meta-row">
        <span><b>Preset / Tasarim:</b> ${esc(inp.presetName || 'Ozel Tasarim')}</span>
        <span><b>Tarih:</b> ${dateStr}</span>
        <span><b>Karar:</b> <span class="eq-status ${verdictCls}">${esc(verdict)}</span></span>
      </div>
      <div class="doc-kpi-grid">
        <div class="doc-kpi"><small>Toplam Tahvil (i)</small><b>${nfmt(r.totalRatio, 2)} : 1</b></div>
        <div class="doc-kpi"><small>Cikis Torku / Guc</small><b>${nfmt(t2Nom, 1)} Nm / ${nfmt(power_W, 1)} W</b></div>
        <div class="doc-kpi"><small>Hedef Bosluk (Backlash)</small><b>${nfmt(bklArc, 2)} arcmin</b></div>
        <div class="doc-kpi"><small>Dis Kasa Boyutu</small><b>Ø${nfmt(2 * r.housingOuterR, 1)} × ${nfmt(r.totalHeight_mm, 1)} mm</b></div>
      </div>
      <div class="doc-scope-note">
        <b>Hesap Kapsami &amp; Seviye:</b> Bu dokuman analitik on tasarim denklemleri (ISO 21771, basitleştirilmiş ISO 6336-2/3, ISO 281:2007, ISO 76:2006, DIN 743, ISO 898-1:2013, Hertz elastik temas) ile olusturulmustur. Seri uretim oncesi tam ISO 6336 K<sub>v</sub>/K<sub>H&beta;</sub>, FEA ve fiziksel prototip dogrulamasi zorunludur. ${(r.verdictReasons || []).map(esc).join(' ')}
      </div>
    </div>
  `);

  // SECTION 1: KINEMATICS & GEOMETRY
  parts.push(`<div class="doc-section-title">1. Kinematik Tahvil, Hiz ve Dis Geometri Denklemleri</div>`);

  if (driveType === 'planetary') {
    const zs = r.zs, zp = r.zp, zr = r.zr, np = r.np, m = r.m;
    const alphaRad = (r.alphaDeg * Math.PI) / 180.0;
    const adjClear = 2.0 * r.orbitR * Math.sin(Math.PI / np) - 2.0 * r.raP;
    const asmRem = (zs + zr) % np;
    parts.push(eqCard({
      num: eqNo++,
      title: 'Willis Planet Tahvil Orani ve Ic Cember Dis Sayisi',
      standard: 'ISO 21771-1/2 (Planet Kinematik)',
      desc: 'Sabit cember (Ring) durumunda tasiyici cikisli planet mekanizmasinda eseksenlilik kosulu ic cember dis sayisini zorunlu kilar; tahvil orani Willis denkleminden hesaplanir.',
      lhs: mVar('i'),
      formula: `${mNum('1')} + ${mFrac(mVar('Z', 'r'), mVar('Z', 's'))} &nbsp;,&nbsp; ${mVar('Z', 'r')} = ${mVar('Z', 's')} + ${mNum('2')}${mVar('Z', 'p')}`,
      subst: `${mNum('1')} + ${mFrac(mNum(zr), mNum(zs))} &nbsp;(${mVar('Z', 'r')} = ${zs} + 2·${zp} = ${zr})`,
      result: `${nfmt(r.totalRatio, 3)} : 1`,
      limitText: `n2 = ${nfmt(n2, 2)} d/d (n1=${nfmt(n1, 0)} d/d)`,
      status: zr === zs + 2 * zp ? 'ok' : 'err',
      legend: `${mVar('Z', 's')}: Gunes dis, ${mVar('Z', 'p')}: Planet dis, ${mVar('Z', 'r')}: Cember ic dis`
    }));
    parts.push(eqCard({
      num: eqNo++,
      title: 'Simetrik Montaj Faz Kosulu, Komsu Planet Boslugu ve Kavrama Orani',
      standard: 'ISO 21771-1 (Montaj & Temas)',
      desc: 'Np adet planet dislinin ayni anda esit acisal aralikla kavrayabilmesi icin (Zs + Zr) toplami Np sayisina kalansiz bolunmeli ve komsu planet tepe daireleri cakismamalidir.',
      lhs: mVar('&Delta;', 'komsu'),
      formula: `${mNum('2')}${mVar('R', 'orb')}${mNum('sin')}${mParen(mFrac('&pi;', mVar('N', 'p')))} − ${mNum('2')}${mVar('r', 'a,p')}`,
      subst: `2·${mNum(nfmt(r.orbitR, 2), 'mm')}·sin(π/${np}) − 2·${mNum(nfmt(r.raP, 2), 'mm')}`,
      result: `${nfmt(adjClear, 2)} mm`,
      limitText: `Mod kalan = ${asmRem} (=0 olmali) | εα = ${nfmt(r.shorteningRatio_K1, 2)} (>1.20)`,
      status: asmRem === 0 && adjClear >= 0.8 && r.shorteningRatio_K1 >= 1.2 ? 'ok' : 'err',
      legend: `${mVar('R', 'orb')}: Planet yorunge yaricapi (${nfmt(r.orbitR, 2)} mm), ${mVar('r', 'a,p')}: Planet dis tepe yaricapi (${nfmt(r.raP, 2)} mm)`
    }));
  } else if (driveType === 'strainwave') {
    parts.push(eqCard({
      num: eqNo++,
      title: 'Gerinim Dalgali Tahvil Orani ve Kisa Eksen Dis Kurtarma',
      standard: 'Eliptik Dalga Kinematigi',
      desc: 'Iki dis farkli (Zc = Zf + 2) eliptik dalga ureticili sistemde Flexspline ile Circular Spline arasindaki tahvil orani dis farkina bolunur; 90° ekseninde dislerin serbest kalmasi kontrol edilir.',
      lhs: mVar('i'),
      formula: `−${mFrac(mVar('Z', 'f'), `${mVar('Z', 'c')} − ${mVar('Z', 'f')}`)} &nbsp;,&nbsp; ${mVar('&delta;', 'min')} = ${mNum('2')}${mVar('w', '0')} − (${mVar('h', 'a')} + ${mVar('h', 'f')})`,
      subst: `−${mFrac(mNum(r.zf), `${r.zc} − ${r.zf}`)} &nbsp;|&nbsp; δ = 2·${nfmt(r.w0, 3)} − (${nfmt(r.ha, 3)} + ${nfmt(r.hf, 3)})`,
      result: `|i| = ${nfmt(r.totalRatio, 1)} : 1 | δ = ${nfmt(r.shorteningRatio_K1, 3)} mm`,
      limitText: `n2 = ${nfmt(n2, 2)} d/d | Min kurtarma >= 0.05 mm`,
      status: r.shorteningRatio_K1 >= 0.05 ? 'ok' : 'err',
      legend: `${mVar('Z', 'f')}: Esnek kap dis, ${mVar('Z', 'c')}: Sabit halka dis, ${mVar('w', '0')}: Radyal esneme (${nfmt(r.w0, 2)} mm)`
    }));
  } else {
    const r1 = r.isTandem ? r.stage1 : r;
    const ratioFormula = r.isTandem
      ? `${mParen(mFrac(`${mVar('Z', 'p,1')} − ${mVar('k', '1')}`, mVar('k', '1')))} · ${mParen(mFrac(`${mVar('Z', 'p,2')} − ${mVar('k', '2')}`, mVar('k', '2')))}`
      : mFrac(`${mVar('Z', 'p')} − ${mVar('k')}`, mVar('k'));
    const ratioSubst = r.isTandem
      ? `${mParen(mFrac(`${r1.zp} − ${r1.toothDiff}`, `${r1.toothDiff}`))} · ${mParen(mFrac(`${r.stage2.zp} − ${r.stage2.toothDiff}`, `${r.stage2.toothDiff}`))}`
      : mFrac(`${r1.zp} − ${r1.toothDiff}`, `${r1.toothDiff}`);
    parts.push(eqCard({
      num: eqNo++,
      title: r.isTandem ? 'Iki Kademeli (Tandem) Sikloidal Tahvil Orani' : 'Tek Kademeli Sikloidal Tahvil Orani',
      standard: 'Epitrokoid Kinematik (AGMA / Litvin)',
      desc: 'Sikloidal disk her eksantrik turunda sabit pim adimi kadar ters yonde doner; tahvil orani lob sayisi Zc ile lob farki k oranidir.',
      lhs: mVar('i', r.isTandem ? 'top' : ''),
      formula: ratioFormula,
      subst: ratioSubst,
      result: `${nfmt(r.totalRatio, 2)} : 1`,
      limitText: `n2 = ${nfmt(n2, 2)} d/d (n1=${nfmt(n1, 0)} d/d) | Zc1=${r1.zc}${r.isTandem ? `, Zc2=${r.stage2.zc}` : ''}`,
      status: 'ok',
      legend: `${mVar('Z', 'p')}: Sabit pim sayisi, ${mVar('Z', 'c')}: Disk lob sayisi, ${mVar('k')}: Lob farki`
    }));
    parts.push(eqCard({
      num: eqNo++,
      title: 'Profil Kisaltma Orani (K1) ve Alttan Kesme (Undercut) Kontrolu',
      standard: 'Litvin Epitrokoid Egrilik Sarti',
      desc: 'Epitrokoid dis profilinde kendine kesme (cusp/undercut) olusmamasi icin kisaltma katsayisi K1 < 0.92 kalmali ve efektif sabit pim yaricapi r_p + d_r egrilik sinirini asmamalidir.',
      lhs: mVar('K', '1'),
      formula: mFrac(`${mVar('e')} · ${mVar('Z', 'p')}`, `${mVar('k')} · ${mVar('R', 'w')}`),
      subst: mFrac(`${mNum(nfmt(r1.e, 2), 'mm')} · ${r1.zp}`, `${r1.toothDiff} · ${mNum(nfmt(r1.rw, 2), 'mm')}`),
      result: nfmt(r1.shorteningRatio_K1, 3),
      limitText: `K1 < 0.92 | Efektif pim r=${nfmt(r1.rp + r1.dr, 2)} mm <= Max ${nfmt(r1.maxAllowedRollerRadius, 2)} mm`,
      status: r1.shorteningRatio_K1 <= 0.92 && (r1.rp + r1.dr) <= r1.maxAllowedRollerRadius ? 'ok' : 'err',
      legend: `${mVar('e')}: Eksantrisite, ${mVar('R', 'w')}: Pim yerlesim yaricapi, ${mVar('d', 'r')}: Radyal profil boslugu`
    }));
  }

  // SECTION 2: TORQUE, POWER & BACKLASH
  parts.push(`<div class="doc-section-title">2. Tasarim Torku, Mekanik Guc ve Bosluk (Backlash) Donusumu</div>`);
  parts.push(eqCard({
    num: eqNo++,
    title: 'Kullanim Faktorlu Tasarim Torku ve Giris Mili Torku',
    standard: 'ISO 6336-1 (KA) / Guc Aktarimi',
    desc: 'Dinamik darbe ve rejim etkilerini kapsamak icin nominal cikis torku kullanim faktoru KA ile carpilir; tahmini verim (η) uzerinden motor giris torku belirlenir.',
    lhs: mVar('T', '1'),
    formula: mFrac(`${mVar('T', '2')} · ${mVar('K', 'A')}`, `${mVar('i')} · ${mVar('&eta;')}`),
    subst: mFrac(`${mNum(nfmt(t2Nom, 2), 'Nm')} · ${nfmt(ka, 2)}`, `${nfmt(r.totalRatio, 2)} · ${nfmt(eta, 2)}`),
    result: `${nfmt(t1Des_Nmm / 1000.0, 3)} Nm`,
    limitText: `T2,tasarim = ${nfmt(t2Des_Nm, 2)} Nm | Mekanik Guc P = ${nfmt(power_W, 1)} W`,
    status: 'info',
    legend: `${mVar('T', '2')}: Nominal cikis torku, ${mVar('K', 'A')}: Kullanim faktoru, ${mVar('&eta;')}: Tahmini kademe verimi`
  }));

  const rRefBkl = driveType === 'planetary' ? r.orbitR : (driveType === 'strainwave' ? r.r0 : (Number(inp.outputPitchRadius_mm) || 22));
  const jLinMm = rRefBkl * bklRad;
  parts.push(eqCard({
    num: eqNo++,
    title: 'Hedef Acisal Bosluktan (arcmin) Tegetsel Profil Toleransina Donusum',
    standard: 'ISO 1328-1 / Hassas Reduktor Kinematigi',
    desc: 'Kullanicinin istedigi acisal bosluk (arcmin) radyan cinsine cevrilerek temas yaricapi uzerinde izin verilen dogrusal bosluga donusturulur. 0 arcmin yalnizca teorik CAD temasidir.',
    lhs: `${mVar('j', 't')}`,
    formula: `${mVar('R', 'ref')} · ${mFrac(`${mVar('&Delta;&theta;', 'arcmin')} · &pi;`, mNum('10800'))}`,
    subst: `${mNum(nfmt(rRefBkl, 2), 'mm')} · ${mFrac(`${nfmt(bklArc, 2)} · π`, '10800')}`,
    result: `${nfmt(jLinMm, 4)} mm`,
    limitText: bklArc <= 0.01 ? '0 arcmin: EHL yag filmi & imalat icin min +1..3 arcmin pratik pay onerilir' : `Δθ = ${nfmt(bklRad * 1000, 3)} mrad`,
    status: bklArc <= 0.01 ? 'cond' : 'ok',
    legend: `${mVar('R', 'ref')}: Referans temas/cikis yaricapi (${nfmt(rRefBkl, 2)} mm), 1° = 60 arcmin → π/10800 rad`
  }));

  // SECTION 3: GEAR / LOBE & HERTZ CONTACT STRESSES
  parts.push(`<div class="doc-section-title">3. Dis / Lob Mukavemeti ve Hertz Yuzey Temas Analizi</div>`);
  if (driveType === 'planetary') {
    const kGamma = r.np >= 4 ? 1.20 : 1.12;
    const b = r.b, m = r.m, zs = r.zs, zp = r.zp;
    const alpha = (r.alphaDeg * Math.PI) / 180.0;
    const ft = r.ftPerPlanet_N;
    const lewisY = 0.30 + Math.min(0.18, (zs - 14) * 0.008);
    const sigF = ft / (b * m * lewisY);
    const zE = Math.sqrt(1.0 / (Math.PI * (2.0 * (1.0 - r.discSteel.nu * r.discSteel.nu) / r.discSteel.e_MPa)));
    const u = zp / zs;
    const sigH = zE * Math.sqrt((ft / (b * 2.0 * r.rpS)) * ((u + 1.0) / u) * (2.0 / Math.sin(2.0 * alpha)));
    const sigFLim = r.discSteel.sigmaAllow_MPa / sf;
    parts.push(eqCard({
      num: eqNo++,
      title: 'Planet Dis Dibi Egilme Gerilmesi (Lewis / ISO 6336-3 On Tasarim)',
      standard: 'ISO 6336-3 (Basitlestirilmis On Tasarim)',
      desc: 'Kuvvet paylasim dengesizligi faktoru Kγ ile her planete dusen tegetsel kuvvet Ft hesaplanir ve modul m ile genislik b uzerinden kok egilme gerilmesi denetlenir.',
      lhs: mVar('&sigma;', 'F'),
      formula: mFrac(mVar('F', 't'), `${mVar('b')} · ${mVar('m')} · ${mVar('Y', 'F')}`),
      subst: mFrac(mNum(nfmt(ft, 1), 'N'), `${nfmt(b, 1)} · ${nfmt(m, 2)} · ${nfmt(lewisY, 3)}`),
      result: `${nfmt(sigF, 1)} MPa`,
      limitText: `Izin <= ${nfmt(sigFLim, 0)} MPa (Kγ=${kGamma}, onerilen min m=${r.recommendedModule_mm} mm)`,
      status: sigF <= sigFLim ? 'ok' : 'err',
      legend: `${mVar('F', 't')}: Planet tegetsel yuku, ${mVar('b')}: Dis genisligi, ${mVar('m')}: Modul, ${mVar('Y', 'F')}: Lewis dis form faktoru`
    }));
    parts.push(eqCard({
      num: eqNo++,
      title: 'Gunes–Planet Yuzey Temas Basinci (Hertz / ISO 6336-2 On Tasarim)',
      standard: 'ISO 6336-2 & Hertz (On Tasarim)',
      desc: 'Dis yanagi temasinda olusan maksimum Hertz basinci malzeme elastisite faktoru ZE ve disli oranindan u = Zp/Zs hesaplanir.',
      lhs: mVar('&sigma;', 'H'),
      formula: `${mVar('Z', 'E')} · ${mSqrt(mFrac(mVar('F', 't'), `${mVar('b')} · ${mVar('d', '1')}`) + ' · ' + mFrac(`${mVar('u')} + 1`, mVar('u')) + ' · ' + mFrac('2', 'sin(2&alpha;)'))}`,
      subst: `${nfmt(zE, 1)} · ${mSqrt(mFrac(nfmt(ft, 1), `${nfmt(b, 1)} · ${nfmt(2 * r.rpS, 1)}`) + ' · ' + mFrac(`${nfmt(u, 2)} + 1`, nfmt(u, 2)) + ' · ' + mFrac('2', `sin(${nfmt(2 * r.alphaDeg, 0)}°)`))}`,
      result: `${nfmt(sigH, 0)} MPa`,
      limitText: `Izin <= ${r.discSteel.p0Allow_MPa} MPa (${r.discSteel.name})`,
      status: sigH <= r.discSteel.p0Allow_MPa ? 'ok' : 'err',
      legend: `${mVar('Z', 'E')}: Elastisite faktoru (${nfmt(zE, 1)} √MPa), ${mVar('d', '1')}: Gunes bolum capi`
    }));
  } else if (driveType === 'strainwave') {
    const sigmaBend = (3.0 * r.discSteel.e_MPa * r.t * r.w0) / (r.r0 * r.r0);
    const tauCup = (t2Nom * 1000.0) / (2.0 * Math.PI * r.r0 * r.r0 * r.t);
    const bendLim = r.discSteel.sigmaAllow_MPa * 1.15;
    parts.push(eqCard({
      num: eqNo++,
      title: 'Flexspline Esnek Kap Cevresel Egilme ve Burulma Gerilmesi',
      standard: 'Ince Kabuk Elastisite (FEA On Tasarim)',
      desc: 'Eliptik kam her turda esnek kabi w0 kadar radyal esnettigi icin kap duvar kalinligi t ile orantili cevrimsel egilme gerilmesi ve tork burulma kaymasi olusur.',
      lhs: mVar('&sigma;', 'b,kap'),
      formula: `${mFrac(`3 · ${mVar('E')} · ${mVar('t')} · ${mVar('w', '0')}`, mPow(mVar('R', '0'), '2'))} &nbsp;,&nbsp; ${mVar('&tau;', 'kap')} = ${mFrac(mVar('T', '2'), `2&pi; · ${mPow(mVar('R', '0'), '2')} · ${mVar('t')}`)}`,
      subst: `${mFrac(`3 · ${nfmt(r.discSteel.e_MPa, 0)} · ${nfmt(r.t, 2)} · ${nfmt(r.w0, 2)}`, `${nfmt(r.r0, 2)}²`)} &nbsp;|&nbsp; τ = ${mFrac(nfmt(t2Nom * 1000, 0), `2π · ${nfmt(r.r0, 2)}² · ${nfmt(r.t, 2)}`)}`,
      result: `σ=${nfmt(sigmaBend, 1)} MPa | τ=${nfmt(tauCup, 1)} MPa`,
      limitText: `Limitler: σ <= ${nfmt(bendLim, 0)} MPa | τ <= ${r.discSteel.tauAllow_MPa} MPa`,
      status: sigmaBend <= bendLim && tauCup <= r.discSteel.tauAllow_MPa ? 'ok' : 'err',
      legend: `${mVar('R', '0')}: Esnek kap yaricapi (${nfmt(r.r0, 2)} mm), ${mVar('t')}: Et kalinligi (${nfmt(r.t, 2)} mm)`
    }));
  } else {
    const r1 = r.isTandem ? r.stage1 : r;
    const tPerDisc = inp.dualDisc ? 0.55 * r1.t2_Nmm : r1.t2_Nmm;
    const E1 = r1.discSteel.e_MPa, E2 = 206000, nu1 = r1.discSteel.nu, nu2 = 0.30;
    const Estar = 2.0 / ((1.0 - nu1 * nu1) / E1 + (1.0 - nu2 * nu2) / E2);
    const sumRho = 1.0 / r1.rp + 1.0 / Math.max(r1.minCurvRadius, 0.3);
    parts.push(eqCard({
      num: eqNo++,
      title: 'Malhotra Maksimum Pim Temas Kuvveti ve Hertz Yuzey Basinci (Disk–Sabit Pim)',
      standard: 'Hertz Silindir–Egrilik Temasi & Malhotra Yuk Dagilimi',
      desc: 'Sikloidal diskte torkun yalnizca ~%45 bolgedeki pimler tarafindan tasindigi kabul edilir; cift diskte (180° faz) tek disk payi %55 yuk katsayisi ile hesaplanip Hertz temas basincina sokulur.',
      lhs: mVar('p', '0'),
      formula: `0.418 · ${mSqrt(`${mFrac(mVar('F', 'max'), mVar('b', 'temas'))} · ${mVar('E', '*')} · ${mParen(`${mFrac('1', mVar('r', 'p'))} + ${mFrac('1', mVar('&rho;', 'min'))}`)}`)} &nbsp;,&nbsp; ${mVar('F', 'max')} = ${mFrac(mVar('T', 'disk'), `0.45 · ${mVar('Z', 'p')} · ${mVar('R', 'w')}`)}`,
      subst: `0.418 · ${mSqrt(`${mFrac(nfmt(r1.fmax_N, 0), nfmt(r1.contactWidth, 1))} · ${nfmt(Estar, 0)} · ${mParen(`${mFrac('1', nfmt(r1.rp, 2))} + ${mFrac('1', nfmt(Math.max(r1.minCurvRadius, 0.3), 2))}`)}`)} (Fmax=${nfmt(r1.fmax_N, 0)} N)`,
      result: `${nfmt(r1.hertz_p0, 0)} MPa`,
      limitText: `Izin <= ${r1.discSteel.p0Allow_MPa} MPa (${r1.discSteel.name}) | Tek disk payi T=${nfmt(tPerDisc / 1000, 2)} Nm`,
      status: r1.hertz_p0 <= r1.discSteel.p0Allow_MPa ? 'ok' : 'err',
      legend: `${mVar('E', '*')}: Esdeger elastisite modulu (${nfmt(Estar, 0)} MPa), ${mVar('&rho;', 'min')}: Min dis egrilik yaricapi (${nfmt(r1.minCurvRadius, 2)} mm)`
    }));
    const pinLim = 720.0 / sf;
    parts.push(eqCard({
      num: eqNo++,
      title: 'Cikis Pimleri Ankastre Egilme & Hertz Temas Basinci',
      standard: 'Elastik Egilme + Hertz (DIN 6325 / Alasimli Celik)',
      desc: 'Cikis tasiyici flansina ankastre bagli cikis pimlerinin disk delik ic duvarinda yarattigi ezilme (p0,cikis) ve egilme gerilmesi (σb) denetlenir.',
      lhs: mVar('&sigma;', 'b,cikis'),
      formula: `${mFrac(`32 · ${mVar('F', 'out')} · ${mVar('L', 'kol')}`, `&pi; · ${mPow(mVar('d', 'out'), '3')}`)}`,
      subst: `${mFrac(`32 · ${nfmt(r1.foutPin_N, 0)} · L`, `π · ${nfmt(inp.outputPinDia_mm, 1)}³`)}`,
      result: `σb=${nfmt(r1.outPinBending_MPa, 1)} MPa | p0,out=${nfmt(r1.hertz_outPin_p0, 0)} MPa`,
      limitText: `σb <= ${nfmt(pinLim, 0)} MPa | p0,out <= ${r1.discSteel.p0Allow_MPa} MPa`,
      status: r1.outPinBending_MPa <= pinLim && r1.hertz_outPin_p0 <= r1.discSteel.p0Allow_MPa ? 'ok' : 'err',
      legend: `${mVar('F', 'out')}: Tek cikis pimi kuvveti (${nfmt(r1.foutPin_N, 0)} N), ${mVar('d', 'out')}: Cikis pimi capi (${nfmt(inp.outputPinDia_mm, 1)} mm)`
    }));
  }

  // SECTION 4: SHAFTS (DIN 743)
  parts.push(`<div class="doc-section-title">4. Giris ve Cikis Mili Mukavemeti (DIN 743)</div>`);
  const dShaftIn = Math.max(3.0, Number(inp.inputShaftDia_mm) || 5.0);
  const shaftRow = (r.materialRows || []).find(m => m.part.toLowerCase().includes('mil') || m.part.toLowerCase().includes('eksantrik'));
  const tauInCalc = (16.0 * t1Des_Nmm * 1.35) / (Math.PI * Math.pow(dShaftIn, 3));
  const dMinIn = Math.cbrt((16.0 * t1Des_Nmm * 1.35 * sf) / (Math.PI * r.shaftSteel.tauAllow_MPa));
  parts.push(eqCard({
    num: eqNo++,
    title: 'Giris Mili Centik Faktorlu Burulma & Minimum Mil Capi (Kt = 1.35)',
    standard: 'DIN 743 (Kama / D-Mil Centik Etkisi)',
    desc: 'Motor milindeki D-duzlugu veya kama kanali gerilme yigilmasini hesaba katmak icin Kt = 1.35 centik faktoru uygulanir; secilen mil capi minimum gerekli capla karsilastirilir.',
    lhs: `${mVar('&tau;', 't')} &nbsp;,&nbsp; ${mVar('d', 'min')}`,
    formula: `${mFrac(`16 · ${mVar('T', '1')} · ${mVar('K', 't')}`, `&pi; · ${mPow(mVar('d', 'mil'), '3')}`)} &nbsp;,&nbsp; ${mSqrt(mFrac(`16 · ${mVar('T', '1')} · ${mVar('K', 't')} · ${mVar('SF')}`, `&pi; · ${mVar('&tau;', 'izin')}`), '3')}`,
    subst: `${mFrac(`16 · ${nfmt(t1Des_Nmm, 0)} · 1.35`, `π · ${nfmt(dShaftIn, 2)}³`)} &nbsp;|&nbsp; ${mSqrt(mFrac(`16 · ${nfmt(t1Des_Nmm, 0)} · 1.35 · ${nfmt(sf, 2)}`, `π · ${r.shaftSteel.tauAllow_MPa}`), '3')}`,
    result: `τt=${nfmt(tauInCalc, 1)} MPa | dmin=${nfmt(dMinIn, 2)} mm`,
    limitText: `Secilen Ø${nfmt(dShaftIn, 2)} mm${shaftRow ? ` | Rapor: ${shaftRow.calcStress} (SF=${shaftRow.sf}x)` : ''}`,
    status: dShaftIn >= dMinIn && (!shaftRow || shaftRow.ok) ? 'ok' : 'err',
    legend: `${mVar('K', 't')} = 1.35 (D-mil / kama), ${mVar('SF')} = ${nfmt(sf, 2)}, ${mVar('&tau;', 'izin')} = ${r.shaftSteel.tauAllow_MPa} MPa (${r.shaftSteel.name})`
  }));

  // SECTION 5: BEARINGS (ISO 281 & ISO 76)
  parts.push(`<div class="doc-section-title">5. Rulman Omru (ISO 281:2007) ve Statik Emniyet Analizi (ISO 76:2006)</div>`);
  parts.push(eqCard({
    num: eqNo++,
    title: 'Esdeger Dinamik Yuk, Nominal L10 Omru ve 1500 d/d Motor Cevrimi',
    standard: 'ISO 281:2007 & ISO 76:2006',
    desc: 'Rulmanlar kendi gercek bagil devir hizlarinda (eksantrikte giris+cikis, sabit pimde yuvarlanma orani) hesaplanir; radyal Fr ile dis eksenel Fa bilesenleri ISO 281 X/Y faktorleriyle birlestirilir.',
    lhs: `${mVar('L', '10')}`,
    formula: `${mPow(mParen(mFrac(mVar('C'), mVar('P', 'eq'))), '3')} &nbsp;,&nbsp; ${mVar('P', 'eq')} = ${mVar('X')}·${mVar('F', 'r')} + ${mVar('Y')}·${mVar('F', 'a')} &nbsp;,&nbsp; ${mVar('L', '10h')} = ${mFrac(`10^6 · ${mVar('L', '10')}`, `60 · ${mVar('n', 'bagil')}`)}`,
    subst: `${(r.bearingRows || []).slice(0, 1).map(b => `${mPow(mParen(mFrac(nfmt(b.c_kN * 1000, 0), nfmt(b.P_N, 0))), '3')} (${esc(b.roleName)}: ${esc(b.designation)})`).join('')}`,
    result: `${(r.bearingRows || []).length} Rulman Grubu Hesaplandi`,
    limitText: `Hedef Omur >= ${nfmt(inp.lifeHours, 0)} saat | Statik Emniyet s0 = C0 / P0 >= 1.2`,
    status: (r.bearingRows || []).every(b => b.okStatic && b.hoursActual >= (Number(inp.lifeHours) || 0)) ? 'ok' : 'cond',
    legend: `${mVar('C')}: Dinamik yuk sayisi [N], ${mVar('C', '0')}: Statik yuk sayisi, ${mVar('n', 'bagil')}: Rulmana ozel gercek bagil devir [d/d]`
  }));

  if ((r.bearingRows || []).length > 0) {
    parts.push(`
      <table class="doc-table">
        <thead>
          <tr><th>Rulman &amp; Kod</th><th>C / C0 [kN]</th><th>Peq = X·Fr + Y·Fa</th><th>Bagil Hiz (Kullanici / 1500 Ref)</th><th>L10 [Mdevir]</th><th>1500 d/d Omur (Saat / Gun / Yil)</th><th>Statik s0</th></tr>
        </thead>
        <tbody>
          ${r.bearingRows.map(b => `
            <tr>
              <td><b>${esc(b.roleName)}</b><br>${esc(b.designation)}</td>
              <td>${b.c_kN} / ${b.c0_kN}</td>
              <td><b>${nfmt(b.P_N, 0)} N</b><br><small>Fr=${nfmt(b.Fr_N, 0)} N, Fa=${nfmt(b.Fa_N, 0)} N (X=${b.X}, Y=${b.Y})</small></td>
              <td>${nfmt(b.nActual_rpm, 1)} / ${nfmt(b.nAt1500_rpm, 1)} d/d</td>
              <td><b>${b.L10_mrev >= 10000 ? '>10,000' : nfmt(b.L10_mrev, 1)}</b></td>
              <td>${esc(formatLife1500Summary(b))}</td>
              <td><b>${nfmt(b.s0, 2)}</b> (${b.okStatic ? 'OK' : 'DUSUK'})</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `);
  }

  // SECTION 6: BOLTS & HOUSING
  if (r.boltHousing) {
    const bh = r.boltHousing;
    const minT = Math.min(Number(inp.baseThickness_mm) || 8, Number(inp.coverThickness_mm) || 9);
    parts.push(`<div class="doc-section-title">6. Kasa Civatalari, On Yukleme &amp; Govde Sac Et Kalinligi</div>`);
    parts.push(eqCard({
      num: eqNo++,
      title: `Flans Civata Kesme, Surtunme Kapasitesi & Sikma Torku (${bh.metricLabel})`,
      standard: 'ISO 898-1:2013 (Sinif 12.9) & VDI 2230 On Yaklasim',
      desc: 'Kasa baglanti civatalari hem saf kesme gerilmesine (τc) karsi hem de on yukleme (Fv = 0.70·Rp0.2·As) ile olusan flans surtunme torkuna karsi kontrol edilir; taban/kapak kalinliklari kontrol edilir.',
      lhs: `${mVar('&tau;', 'c')} &nbsp;,&nbsp; ${mVar('M', 'A')}`,
      formula: `${mFrac(mVar('T', '2,des'), `${mVar('n', 'b')} · ${mVar('R', 'bcd')} · ${mVar('A', 's')}`)} &nbsp;,&nbsp; ${mVar('M', 'A')} &approx; 0.20 · ${mVar('F', 'v')} · ${mVar('d', 'c')}`,
      subst: `${mFrac(nfmt(t2Des_Nmm, 0), `${bh.nBolts} · ${nfmt(r.commonBoltCircleR || r.housingBoltCircleR, 1)} · ${nfmt(bh.as_mm2, 1)}`)} &nbsp;|&nbsp; MA = 0.20 · ${nfmt(bh.F_preload_N, 0)} N · ${esc(bh.metricLabel)}`,
      result: `τc=${nfmt(bh.tauBolt_MPa, 1)} MPa | MA=${nfmt(bh.tighteningTorque_Nm, 1)} Nm`,
      limitText: `Izin τc <= ${nfmt(bh.tauLimit_MPa, 0)} MPa (SF=${nfmt(bh.sfBoltShear, 2)}x) | Surtunme T=${nfmt(bh.T_slip_Nm, 0)} Nm | Govde Duvar/Plaka max=${nfmt(Math.max(bh.sigmaWall_MPa, bh.sigmaPlate_MPa), 1)} MPa (t_min=${nfmt(minT, 1)} mm)`,
      status: bh.sfBoltShear >= 1.5 && bh.sfHousing >= sf ? 'ok' : 'err',
      legend: `${mVar('n', 'b')}: Civata adedi (${bh.nBolts}), ${mVar('A', 's')}: Cekme gerilme alani (${nfmt(bh.as_mm2, 1)} mm²), ${mVar('F', 'v')}: On gerilme (${nfmt(bh.F_preload_N, 0)} N)`
    }));
  }

  parts.push(`<div class="doc-disclaimer">${esc(DISCLAIMER_TR)}</div>`);
  return `<div class="doc-sheet">${parts.join('')}</div>`;
}

export function exportStandaloneReportHtml(driveType, inp, r) {
  const title = `CycloReducto 2.0 — ${driveType.toUpperCase()} Muhendislik Hesaplama Raporu`;
  const body = buildRichReportHtml(driveType, inp, r);
  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<style>${REPORT_EMBED_CSS}</style>
</head>
<body>
${body}
</body>
</html>`;
}
