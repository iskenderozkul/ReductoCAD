#nullable enable
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Linq;
using System.Windows.Forms;

namespace CycloReducto;

public class MainForm : Form
{
    DesignInput inp = Presets.Nema17_29to1();
    DesignResult? res;
    Assembly3D? asm;
    bool loadingPreset;

    ComboBox cboPreset, cboDiscMat, cboShaftMat, cboLob, cboMotor, cboRoller, cboCenter, cboOutput;
    ComboBox cboLob2, cboInterBear, cboCenter2, cboStage2View;
    NumericUpDown numTorque, numN1, numLife, numSafety, numKA;
    NumericUpDown numZp, numRw, numEcc, numPinDia, numClearance;
    NumericUpDown numDiscWidth, numSpacerWidth, numOutPinCnt, numOutPinDia, numOutPitchR, numOutHoleClr;
    NumericUpDown numShaftDia, numWall, numBaseT, numCoverT, numBolts;
    NumericUpDown numZp2, numRw2, numEcc2, numPinDia2, numDiscW2, numSpacer2, numOutCnt2, numOutDia2, numOutR2;
    CheckBox chkBearingRollers, chkDualDisc, chkAutoBearings, chkTandem, chkDualDisc2;
    CheckBox chkShowHousing, chkShowDisc1, chkShowDisc2, chkShowOutPins, chkShowForces;
    TrackBar trkPhi2d, trkSpeed2d;
    Label lblPhi2d, lblSpeed2d, lblStatus;
    TextBox txtOut, txtReport;
    DataGridView dgvChecks, dgvBom;
    Panel preview;
    Button btnCalc, btn3D, btnExport, btnAnim, btnDir2d;
    System.Windows.Forms.Timer animTimer = new() { Interval = 25 };
    double phi;
    double speed2d = 1.0;
    int dir2d = 1;

    sealed class BearingItem
    {
        public Bearing B;
        public string Mark = "   ";
        public override string ToString() => $"{Mark}{B.Designation}  Ø{B.Bore:0.#}x{B.OD:0.#}x{B.Width:0.#}  C={B.C_kN:0.##}kN";
    }

    public MainForm()
    {
        Text = "CycloReducto 2.0 - Tek & Tandem Sikloidal Reduktor Tasarim ve Tam Montaj CAD  |  Dr. Iskender OZKUL (2026)";
        Width = 1420; Height = 910;
        StartPosition = FormStartPosition.CenterScreen;
        Font = new Font("Segoe UI", 9f);

        // Top bar
        var topPanel = new Panel { Dock = DockStyle.Top, Height = 44, BackColor = Color.FromArgb(240, 244, 250) };
        var lblP = new Label { Text = "Preset:", Left = 10, Top = 12, AutoSize = true, Font = new Font("Segoe UI", 9f, FontStyle.Bold) };
        cboPreset = new ComboBox { Left = 64, Top = 8, Width = 235, DropDownStyle = ComboBoxStyle.DropDownList };
        foreach (var p in Presets.AllPresets()) cboPreset.Items.Add(p.PresetName);
        cboPreset.Items.Add("Ozel / Custom");
        cboPreset.SelectedIndex = 0;

        btnCalc = new Button { Text = "HESAPLA & DOGRULA", Left = 310, Top = 6, Width = 170, Height = 30, BackColor = Color.FromArgb(30, 105, 190), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };
        btn3D = new Button { Text = "3B TAM MONTAJ & PATLATMA", Left = 488, Top = 6, Width = 205, Height = 30, BackColor = Color.FromArgb(40, 140, 95), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };
        btnExport = new Button { Text = "DISA AKTAR (STL+STEP+DXF+BOM)", Left = 701, Top = 6, Width = 240, Height = 30, BackColor = Color.FromArgb(90, 75, 155), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };

        var lblO = new Label { Text = "Cikti:", Left = 955, Top = 12, AutoSize = true };
        txtOut = new TextBox { Left = 995, Top = 9, Width = 325, Text = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "output") };
        var btnBrowse = new Button { Text = "...", Left = 1326, Top = 8, Width = 36, Height = 25 };
        btnBrowse.Click += (s, e) => { using var d = new FolderBrowserDialog { SelectedPath = txtOut.Text }; if (d.ShowDialog() == DialogResult.OK) txtOut.Text = d.SelectedPath; };

        topPanel.Controls.AddRange(new Control[] { lblP, cboPreset, btnCalc, btn3D, btnExport, lblO, txtOut, btnBrowse });

        // Disclaimer banner
        var warnPanel = new Panel { Dock = DockStyle.Top, Height = 28, BackColor = Color.FromArgb(255, 243, 205) };
        var lblWarn = new Label
        {
            Left = 10, Top = 5, Width = 1200, AutoSize = false, Height = 20,
            ForeColor = Color.FromArgb(133, 77, 14),
            Font = new Font("Segoe UI", 8.5f, FontStyle.Bold),
            Text = LegalNotice.ShortTr
        };
        var btnLegal = new Button { Text = "Yasal Uyari", Left = 1235, Top = 3, Width = 110, Height = 22, Anchor = AnchorStyles.Top | AnchorStyles.Right };
        btnLegal.Click += (s, e) => MessageBox.Show(this, LegalNotice.FullTr, "Yasal Uyari ve Sorumluluk Reddi", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        warnPanel.Controls.AddRange(new Control[] { lblWarn, btnLegal });

        Controls.Add(warnPanel);
        Controls.Add(topPanel);

        // Left tabbed input panel (5 tabs including Tandem)
        var tabs = new TabControl { Left = 10, Top = 78, Width = 385, Height = 515 };
        var tPerf = new TabPage("Performans");
        var tCyc = new TabPage("Sikloid");
        var tDisc = new TabPage("Disk/Delik");
        var tHouse = new TabPage("Kasa/Rulman");
        var tTandem = new TabPage("Tandem (2K)");
        tabs.TabPages.AddRange(new[] { tPerf, tCyc, tDisc, tHouse, tTandem });
        Controls.Add(tabs);

        static NumericUpDown Num(double min, double max, double step, int dec) =>
            new() { Minimum = (decimal)min, Maximum = (decimal)max, Increment = (decimal)step, DecimalPlaces = dec, Width = 122 };

        static void Row(TabPage p, ref int y, string label, Control c)
        {
            p.Controls.Add(new Label { Text = label, Left = 10, Top = y + 4, Width = 215 });
            c.Left = 232; c.Top = y;
            p.Controls.Add(c);
            y += 30;
        }

        // Tab 1: Performance
        int y1 = 14;
        numTorque = Num(0.5, 5000, 1, 1); Row(tPerf, ref y1, "Cikis torku T2 [Nm]", numTorque);
        numN1 = Num(1, 10000, 25, 0); Row(tPerf, ref y1, "Motor devri n1 [rpm]", numN1);
        numLife = Num(100, 200000, 500, 0); Row(tPerf, ref y1, "Hedef rulman omru [saat]", numLife);
        numSafety = Num(1.0, 5.0, 0.1, 2); Row(tPerf, ref y1, "Emniyet katsayisi SF", numSafety);
        numKA = Num(1.0, 3.0, 0.05, 2); Row(tPerf, ref y1, "Kullanim faktoru KA", numKA);
        cboDiscMat = new ComboBox { Width = 345, DropDownStyle = ComboBoxStyle.DropDownList };
        cboShaftMat = new ComboBox { Width = 345, DropDownStyle = ComboBoxStyle.DropDownList };
        foreach (var m in Materials.List) { cboDiscMat.Items.Add(m); cboShaftMat.Items.Add(m); }
        tPerf.Controls.Add(new Label { Text = "Disk & Govde Malzemesi", Left = 10, Top = y1, AutoSize = true });
        cboDiscMat.Left = 10; cboDiscMat.Top = y1 + 20; tPerf.Controls.Add(cboDiscMat); y1 += 54;
        tPerf.Controls.Add(new Label { Text = "Mil & Pimler Malzemesi", Left = 10, Top = y1, AutoSize = true });
        cboShaftMat.Left = 10; cboShaftMat.Top = y1 + 20; tPerf.Controls.Add(cboShaftMat);

        // Tab 2: Cycloid
        int y2 = 14;
        numZp = Num(6, 60, 1, 0); Row(tCyc, ref y2, "Sabit pim sayisi Zp", numZp);
        cboLob = new ComboBox { Width = 122, DropDownStyle = ComboBoxStyle.DropDownList };
        cboLob.Items.AddRange(new object[] { "1 - tek fark", "2 - ikili lob" });
        Row(tCyc, ref y2, "Lob farki k (Zc=Zp-k)", cboLob);
        numRw = Num(10, 300, 0.5, 2); Row(tCyc, ref y2, "Pim pitch yaricapi Rw [mm]", numRw);
        numEcc = Num(0.2, 15, 0.05, 2); Row(tCyc, ref y2, "Eksantrisite e [mm]", numEcc);
        chkBearingRollers = new CheckBox { Text = "Sabit pim olarak RULMAN kullan", Left = 10, Top = y2, AutoSize = true };
        tCyc.Controls.Add(chkBearingRollers); y2 += 26;
        numPinDia = Num(2, 40, 0.5, 2); Row(tCyc, ref y2, "Sert sabit pim capi [mm]", numPinDia);
        numClearance = Num(0, 0.5, 0.01, 3); Row(tCyc, ref y2, "Profil boslugu dr [mm]", numClearance);
        var btnSuggestRw = new Button { Text = "K1~0.85 icin Onerilen Rw Hesapla", Left = 10, Top = y2 + 4, Width = 345, Height = 28 };
        btnSuggestRw.Click += (s, e) =>
        {
            int k = cboLob.SelectedIndex == 1 ? 2 : 1;
            double recRw = Math.Round((double)numEcc.Value * (double)numZp.Value / (k * 0.85), 1);
            numRw.Value = (decimal)Math.Clamp(recRw, 10, 300);
            Calculate();
        };
        tCyc.Controls.Add(btnSuggestRw);

        // Tab 3: Discs & Output
        int y3 = 14;
        chkDualDisc = new CheckBox { Text = "Cift Sikloidal Disk (180° Faz)", Left = 10, Top = y3, AutoSize = true };
        tDisc.Controls.Add(chkDualDisc); y3 += 28;
        numDiscWidth = Num(2, 40, 0.5, 1); Row(tDisc, ref y3, "Tek disk kalinligi [mm]", numDiscWidth);
        numSpacerWidth = Num(0.5, 20, 0.5, 1); Row(tDisc, ref y3, "Ara bilezik (spacer) [mm]", numSpacerWidth);
        numOutPinCnt = Num(3, 16, 1, 0); Row(tDisc, ref y3, "Cikis pimi adedi N_out", numOutPinCnt);
        numOutPinDia = Num(2, 30, 0.5, 1); Row(tDisc, ref y3, "Cikis pimi capi [mm]", numOutPinDia);
        numOutPitchR = Num(6, 200, 0.5, 1); Row(tDisc, ref y3, "Cikis pim dairesi R_out [mm]", numOutPitchR);
        numOutHoleClr = Num(0, 0.5, 0.01, 3); Row(tDisc, ref y3, "Cikis deligi radyal bosluk [mm]", numOutHoleClr);
        var btnAutoOut = new Button { Text = "Optimum R_out Otomatik Yerlestir", Left = 10, Top = y3 + 4, Width = 345, Height = 28 };
        btnAutoOut.Click += (s, e) => { ReadInputs(); inp.AutoOutputLayout = true; Calculate(); inp.AutoOutputLayout = false; numOutPitchR.Value = (decimal)inp.OutputPitchRadius_mm; };
        tDisc.Controls.Add(btnAutoOut);

        // Tab 4: Housing & Bearings
        int y4 = 14;
        cboMotor = new ComboBox { Width = 140, DropDownStyle = ComboBoxStyle.DropDownList };
        foreach (var mm in Catalog.MotorMounts) cboMotor.Items.Add(mm.Name);
        cboMotor.Left = 214; cboMotor.Top = y4;
        tHouse.Controls.Add(new Label { Text = "Motor Arayuzu", Left = 10, Top = y4 + 4, Width = 195 });
        tHouse.Controls.Add(cboMotor); y4 += 30;
        numShaftDia = Num(3, 30, 0.5, 2); Row(tHouse, ref y4, "Motor giris mili capi [mm]", numShaftDia);
        numWall = Num(3, 30, 0.5, 1); Row(tHouse, ref y4, "Kasa dis duvar payi [mm]", numWall);
        numBaseT = Num(4, 30, 0.5, 1); Row(tHouse, ref y4, "Alt taban kalinligi [mm]", numBaseT);
        numCoverT = Num(4, 30, 0.5, 1); Row(tHouse, ref y4, "Ust kapak kalinligi [mm]", numCoverT);
        numBolts = Num(4, 16, 1, 0); Row(tHouse, ref y4, "Kasa cevre civata adedi", numBolts);
        chkAutoBearings = new CheckBox { Text = "Rulmanlari otomatik sec", Left = 10, Top = y4, AutoSize = true };
        tHouse.Controls.Add(chkAutoBearings); y4 += 25;

        ComboBox MkBear(TabPage tp, ref int yy, string lbl)
        {
            tp.Controls.Add(new Label { Text = lbl, Left = 10, Top = yy + 4, Width = 120 });
            var c = new ComboBox { Left = 134, Top = yy, Width = 225, DropDownStyle = ComboBoxStyle.DropDownList, DropDownHeight = 360 };
            tp.Controls.Add(c);
            yy += 29;
            return c;
        }
        cboRoller = MkBear(tHouse, ref y4, "Pim rulmani");
        cboCenter = MkBear(tHouse, ref y4, "Eksantrik yatak");
        cboOutput = MkBear(tHouse, ref y4, "Cikis rulmani");

        // Tab 5: Tandem (Stage 2)
        int y5 = 12;
        chkTandem = new CheckBox { Text = "Tandem (2 Kademeli Reduktor) Aktif", Left = 10, Top = y5, AutoSize = true, ForeColor = Color.DarkBlue, Font = new Font("Segoe UI", 9f, FontStyle.Bold) };
        tTandem.Controls.Add(chkTandem); y5 += 26;
        numZp2 = Num(6, 60, 1, 0); Row(tTandem, ref y5, "K2 sabit pim sayisi Zp2", numZp2);
        cboLob2 = new ComboBox { Width = 122, DropDownStyle = ComboBoxStyle.DropDownList };
        cboLob2.Items.AddRange(new object[] { "1 - tek fark", "2 - ikili lob" });
        Row(tTandem, ref y5, "K2 lob farki k2", cboLob2);
        numRw2 = Num(15, 300, 0.5, 2); Row(tTandem, ref y5, "K2 pim pitch Rw2 [mm]", numRw2);
        numEcc2 = Num(0.2, 15, 0.05, 2); Row(tTandem, ref y5, "K2 eksantrisite e2 [mm]", numEcc2);
        numPinDia2 = Num(2, 40, 0.5, 2); Row(tTandem, ref y5, "K2 sabit pim capi [mm]", numPinDia2);
        chkDualDisc2 = new CheckBox { Text = "K2 Cift Sikloidal Disk (180°)", Left = 10, Top = y5, AutoSize = true };
        tTandem.Controls.Add(chkDualDisc2); y5 += 24;
        numDiscW2 = Num(2, 40, 0.5, 1); Row(tTandem, ref y5, "K2 disk kalinligi [mm]", numDiscW2);
        numSpacer2 = Num(0.5, 20, 0.5, 1); Row(tTandem, ref y5, "K2 ara bilezik [mm]", numSpacer2);
        numOutCnt2 = Num(3, 16, 1, 0); Row(tTandem, ref y5, "K2 cikis pimi adedi", numOutCnt2);
        numOutDia2 = Num(2, 30, 0.5, 1); Row(tTandem, ref y5, "K2 cikis pimi capi [mm]", numOutDia2);
        numOutR2 = Num(6, 200, 0.5, 1); Row(tTandem, ref y5, "K2 cikis pitch R_out2 [mm]", numOutR2);
        cboInterBear = MkBear(tTandem, ref y5, "Ara kademe rulman");
        cboCenter2 = MkBear(tTandem, ref y5, "K2 eksantrik rulman");

        lblStatus = new Label { Left = 10, Top = 597, Width = 385, Height = 36, Font = new Font("Segoe UI", 8.8f, FontStyle.Bold) };
        Controls.Add(lblStatus);

        // 2D Animation Control Module (2 rows above 2D canvas)
        var animRow1 = new Panel { Left = 404, Top = 76, Width = 990, Height = 32, Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right };
        btnAnim = new Button { Text = "▶ Oynat", Left = 0, Top = 3, Width = 92, Height = 26 };
        var btnStepBack = new Button { Text = "◀ -5°", Left = 96, Top = 3, Width = 54, Height = 26 };
        var btnStepFwd = new Button { Text = "+5° ▶", Left = 154, Top = 3, Width = 54, Height = 26 };
        var btnResetPhi = new Button { Text = "⟲ 0°", Left = 212, Top = 3, Width = 48, Height = 26 };
        animRow1.Controls.Add(new Label { Text = "Hiz:", Left = 266, Top = 8, AutoSize = true });
        trkSpeed2d = new TrackBar { Left = 296, Top = 2, Width = 90, Height = 26, Minimum = 1, Maximum = 40, Value = 10, TickStyle = TickStyle.None };
        lblSpeed2d = new Label { Text = "1.0x", Left = 388, Top = 8, Width = 36 };
        btnDir2d = new Button { Text = "Yon: CCW", Left = 428, Top = 3, Width = 78, Height = 26 };
        animRow1.Controls.Add(new Label { Text = "Aci:", Left = 512, Top = 8, AutoSize = true });
        trkPhi2d = new TrackBar { Left = 542, Top = 2, Width = 170, Height = 26, Minimum = 0, Maximum = 1080, Value = 0, TickStyle = TickStyle.None };
        lblPhi2d = new Label { Text = "0°", Left = 716, Top = 8, Width = 42 };
        cboStage2View = new ComboBox { Left = 762, Top = 4, Width = 140, DropDownStyle = ComboBoxStyle.DropDownList, Visible = false };
        cboStage2View.Items.AddRange(new object[] { "Yan Yana (1+2)", "Kademe 1", "Kademe 2" });
        cboStage2View.SelectedIndex = 0;

        animRow1.Controls.AddRange(new Control[] { btnAnim, btnStepBack, btnStepFwd, btnResetPhi, trkSpeed2d, lblSpeed2d, btnDir2d, trkPhi2d, lblPhi2d, cboStage2View });
        Controls.Add(animRow1);

        var animRow2 = new Panel { Left = 404, Top = 108, Width = 990, Height = 26, Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right };
        chkShowHousing = new CheckBox { Text = "Kasa & Pimler", Left = 2, Top = 4, AutoSize = true, Checked = true };
        chkShowDisc1 = new CheckBox { Text = "Disk 1", Left = 115, Top = 4, AutoSize = true, Checked = true };
        chkShowDisc2 = new CheckBox { Text = "Disk 2 (180°)", Left = 185, Top = 4, AutoSize = true, Checked = true };
        chkShowOutPins = new CheckBox { Text = "Cikis Pimleri", Left = 295, Top = 4, AutoSize = true, Checked = true };
        chkShowForces = new CheckBox { Text = "Temas Kuvvet Vektorleri", Left = 400, Top = 4, AutoSize = true, Checked = true };
        animRow2.Controls.AddRange(new Control[] { chkShowHousing, chkShowDisc1, chkShowDisc2, chkShowOutPins, chkShowForces });
        Controls.Add(animRow2);

        preview = new Panel { Left = 404, Top = 136, Width = 990, Height = 456, BackColor = Color.White, BorderStyle = BorderStyle.FixedSingle, Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right };
        typeof(Panel).GetProperty("DoubleBuffered", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic)!.SetValue(preview, true);
        preview.Paint += Preview_Paint;
        Controls.Add(preview);

        // Bottom Tabs
        var botTabs = new TabControl { Left = 10, Top = 636, Width = 1385, Height = 225, Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right };
        var tChk = new TabPage("Muhendislik Kontrolleri");
        var tBom = new TabPage("Parca Listesi (BOM)");
        var tRep = new TabPage("Tam Muhendislik Raporu");
        botTabs.TabPages.AddRange(new[] { tChk, tBom, tRep });

        dgvChecks = new DataGridView { Dock = DockStyle.Fill, ReadOnly = true, AllowUserToAddRows = false, RowHeadersVisible = false, AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.Fill, BackgroundColor = Color.White };
        dgvChecks.Columns.Add("Status", "Durum"); dgvChecks.Columns[0].FillWeight = 12;
        dgvChecks.Columns.Add("Name", "Kontrol"); dgvChecks.Columns[1].FillWeight = 32;
        dgvChecks.Columns.Add("Value", "Deger"); dgvChecks.Columns[2].FillWeight = 14;
        dgvChecks.Columns.Add("Limit", "Limit"); dgvChecks.Columns[3].FillWeight = 14;
        dgvChecks.Columns.Add("Detail", "Aciklama"); dgvChecks.Columns[4].FillWeight = 42;
        tChk.Controls.Add(dgvChecks);

        dgvBom = new DataGridView { Dock = DockStyle.Fill, ReadOnly = true, AllowUserToAddRows = false, RowHeadersVisible = false, AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.Fill, BackgroundColor = Color.White };
        dgvBom.Columns.Add("No", "#"); dgvBom.Columns[0].FillWeight = 6;
        dgvBom.Columns.Add("Part", "Parca Adi"); dgvBom.Columns[1].FillWeight = 28;
        dgvBom.Columns.Add("Qty", "Adet"); dgvBom.Columns[2].FillWeight = 8;
        dgvBom.Columns.Add("Mat", "Malzeme / Standart"); dgvBom.Columns[3].FillWeight = 26;
        dgvBom.Columns.Add("Dim", "Olcu / Not"); dgvBom.Columns[4].FillWeight = 32;
        tBom.Controls.Add(dgvBom);

        txtReport = new TextBox { Dock = DockStyle.Fill, Multiline = true, ReadOnly = true, ScrollBars = ScrollBars.Both, WordWrap = false, Font = new Font("Consolas", 9f) };
        tRep.Controls.Add(txtReport);
        Controls.Add(botTabs);

        // Events
        cboPreset.SelectedIndexChanged += (s, e) =>
        {
            var all = Presets.AllPresets();
            if (cboPreset.SelectedIndex >= 0 && cboPreset.SelectedIndex < all.Length)
            {
                LoadInputToUi(all[cboPreset.SelectedIndex]);
                Calculate();
            }
        };
        cboMotor.SelectedIndexChanged += (s, e) =>
        {
            if (loadingPreset || cboMotor.SelectedItem is not string mn) return;
            numShaftDia.Value = (decimal)Catalog.FindMotorMount(mn).ShaftDia_mm;
        };
        chkTandem.CheckedChanged += (s, e) => { if (!loadingPreset) Calculate(); };
        cboStage2View.SelectedIndexChanged += (s, e) => preview.Invalidate();

        btnAnim.Click += (s, e) => ToggleAnim();
        btnStepBack.Click += (s, e) => { animTimer.Stop(); btnAnim.Text = "▶ Oynat"; phi -= 5.0 * Math.PI / 180.0; SyncPhiUi(); preview.Invalidate(); };
        btnStepFwd.Click += (s, e) => { animTimer.Stop(); btnAnim.Text = "▶ Oynat"; phi += 5.0 * Math.PI / 180.0; SyncPhiUi(); preview.Invalidate(); };
        btnResetPhi.Click += (s, e) => { phi = 0; SyncPhiUi(); preview.Invalidate(); };
        trkSpeed2d.ValueChanged += (s, e) => { speed2d = trkSpeed2d.Value / 10.0; lblSpeed2d.Text = $"{speed2d:0.0}x"; };
        btnDir2d.Click += (s, e) => { dir2d = -dir2d; btnDir2d.Text = dir2d > 0 ? "Yon: CCW" : "Yon: CW"; };
        trkPhi2d.Scroll += (s, e) => { animTimer.Stop(); btnAnim.Text = "▶ Oynat"; phi = trkPhi2d.Value * Math.PI / 180.0; lblPhi2d.Text = $"{trkPhi2d.Value}°"; preview.Invalidate(); };

        foreach (var chk in new[] { chkShowHousing, chkShowDisc1, chkShowDisc2, chkShowOutPins, chkShowForces })
            chk.CheckedChanged += (s, e) => preview.Invalidate();

        btnCalc.Click += (s, e) => Calculate();
        btn3D.Click += (s, e) => Open3D();
        btnExport.Click += (s, e) => ExportFiles();
        animTimer.Tick += (s, e) => { phi += 0.045 * speed2d * dir2d; SyncPhiUi(); preview.Invalidate(); };

        LoadInputToUi(inp);
        Calculate();
    }

    void SyncPhiUi()
    {
        int deg = (int)Math.Round(((phi * 180.0 / Math.PI) % 1080 + 1080) % 1080);
        if (deg <= trkPhi2d.Maximum && !trkPhi2d.Focused) trkPhi2d.Value = deg;
        lblPhi2d.Text = $"{deg}°";
    }

    void ToggleAnim()
    {
        if (animTimer.Enabled) { animTimer.Stop(); btnAnim.Text = "▶ Oynat"; }
        else { animTimer.Start(); btnAnim.Text = "⏸ Duraklat"; }
    }

    void LoadInputToUi(DesignInput src)
    {
        loadingPreset = true;
        inp = src.Clone();
        numTorque.Value = (decimal)inp.TorqueOut_Nm;
        numN1.Value = (decimal)inp.N1_rpm;
        numLife.Value = (decimal)inp.LifeHours;
        numSafety.Value = (decimal)inp.Safety;
        numKA.Value = (decimal)inp.AppFactor;
        cboDiscMat.SelectedItem = inp.DiscSteel;
        cboShaftMat.SelectedItem = inp.ShaftSteel;

        numZp.Value = inp.Pins;
        cboLob.SelectedIndex = inp.ToothDiff == 2 ? 1 : 0;
        numRw.Value = (decimal)inp.RingPitchRadius_mm;
        numEcc.Value = (decimal)inp.Eccentricity_mm;
        chkBearingRollers.Checked = inp.UseBearingRollers;
        numPinDia.Value = (decimal)inp.RingPinDia_mm;
        numClearance.Value = (decimal)inp.ProfileClearance_mm;

        chkDualDisc.Checked = inp.DualDisc;
        numDiscWidth.Value = (decimal)inp.DiscWidth_mm;
        numSpacerWidth.Value = (decimal)inp.SpacerWidth_mm;
        numOutPinCnt.Value = inp.OutputPinCount;
        numOutPinDia.Value = (decimal)inp.OutputPinDia_mm;
        numOutPitchR.Value = (decimal)inp.OutputPitchRadius_mm;
        numOutHoleClr.Value = (decimal)inp.OutputHoleClearance_mm;

        cboMotor.SelectedItem = inp.MotorMount.Name;
        numShaftDia.Value = (decimal)inp.InputShaftDia_mm;
        numWall.Value = (decimal)inp.HousingWall_mm;
        numBaseT.Value = (decimal)inp.BaseThickness_mm;
        numCoverT.Value = (decimal)inp.CoverThickness_mm;
        numBolts.Value = inp.HousingBoltCount;
        chkAutoBearings.Checked = inp.AutoBearings;

        chkTandem.Checked = inp.TandemMode;
        numZp2.Value = inp.Stage2Pins;
        cboLob2.SelectedIndex = inp.Stage2ToothDiff == 2 ? 1 : 0;
        numRw2.Value = (decimal)inp.Stage2Rw;
        numEcc2.Value = (decimal)inp.Stage2Ecc;
        numPinDia2.Value = (decimal)inp.Stage2RingPinDia;
        chkDualDisc2.Checked = inp.Stage2DualDisc;
        numDiscW2.Value = (decimal)inp.Stage2DiscWidth;
        numSpacer2.Value = (decimal)inp.Stage2SpacerWidth;
        numOutCnt2.Value = inp.Stage2OutPinCount;
        numOutDia2.Value = (decimal)inp.Stage2OutPinDia;
        numOutR2.Value = (decimal)inp.Stage2OutPitchR;

        RefreshBearingLists();
        SetCbo(cboRoller, inp.RollerBearing.Designation);
        SetCbo(cboCenter, inp.CenterBearing.Designation);
        SetCbo(cboOutput, inp.OutputBearing.Designation);
        SetCbo(cboInterBear, inp.InterstageBearing.Designation);
        SetCbo(cboCenter2, inp.Stage2CenterBearing.Designation);
        loadingPreset = false;
    }

    void ReadInputs()
    {
        inp.TorqueOut_Nm = (double)numTorque.Value;
        inp.N1_rpm = (double)numN1.Value;
        inp.LifeHours = (double)numLife.Value;
        inp.Safety = (double)numSafety.Value;
        inp.AppFactor = (double)numKA.Value;
        if (cboDiscMat.SelectedItem is SteelMaterial dm) inp.DiscSteel = dm;
        if (cboShaftMat.SelectedItem is SteelMaterial sm) inp.ShaftSteel = sm;

        inp.Pins = (int)numZp.Value;
        inp.ToothDiff = cboLob.SelectedIndex == 1 ? 2 : 1;
        inp.RingPitchRadius_mm = (double)numRw.Value;
        inp.Eccentricity_mm = (double)numEcc.Value;
        inp.UseBearingRollers = chkBearingRollers.Checked;
        inp.RingPinDia_mm = (double)numPinDia.Value;
        inp.ProfileClearance_mm = (double)numClearance.Value;

        inp.DualDisc = chkDualDisc.Checked;
        inp.DiscWidth_mm = (double)numDiscWidth.Value;
        inp.SpacerWidth_mm = (double)numSpacerWidth.Value;
        inp.OutputPinCount = (int)numOutPinCnt.Value;
        inp.OutputPinDia_mm = (double)numOutPinDia.Value;
        inp.OutputPitchRadius_mm = (double)numOutPitchR.Value;
        inp.OutputHoleClearance_mm = (double)numOutHoleClr.Value;

        if (cboMotor.SelectedItem is string mn) inp.MotorMount = Catalog.FindMotorMount(mn);
        inp.InputShaftDia_mm = (double)numShaftDia.Value;
        inp.HousingWall_mm = (double)numWall.Value;
        inp.BaseThickness_mm = (double)numBaseT.Value;
        inp.CoverThickness_mm = (double)numCoverT.Value;
        inp.HousingBoltCount = (int)numBolts.Value;
        inp.AutoBearings = chkAutoBearings.Checked;

        inp.TandemMode = chkTandem.Checked;
        inp.Stage2Pins = (int)numZp2.Value;
        inp.Stage2ToothDiff = cboLob2.SelectedIndex == 1 ? 2 : 1;
        inp.Stage2Rw = (double)numRw2.Value;
        inp.Stage2Ecc = (double)numEcc2.Value;
        inp.Stage2RingPinDia = (double)numPinDia2.Value;
        inp.Stage2DualDisc = chkDualDisc2.Checked;
        inp.Stage2DiscWidth = (double)numDiscW2.Value;
        inp.Stage2SpacerWidth = (double)numSpacer2.Value;
        inp.Stage2OutPinCount = (int)numOutCnt2.Value;
        inp.Stage2OutPinDia = (double)numOutDia2.Value;
        inp.Stage2OutPitchR = (double)numOutR2.Value;

        if (!inp.AutoBearings)
        {
            if (cboRoller.SelectedItem is BearingItem rbi) inp.RollerBearing = rbi.B;
            if (cboCenter.SelectedItem is BearingItem cbi) inp.CenterBearing = cbi.B;
            if (cboOutput.SelectedItem is BearingItem obi) inp.OutputBearing = obi.B;
        }
        if (cboInterBear.SelectedItem is BearingItem ibi) inp.InterstageBearing = ibi.B;
        if (cboCenter2.SelectedItem is BearingItem c2bi) inp.Stage2CenterBearing = c2bi.B;
    }

    void RefreshBearingLists()
    {
        Engine.Recommend(inp, out var rr, out var cc, out var oo);
        Mark(cboRoller, b => b == rr ? "★ " : Engine.RollerFits(inp, b) ? "✓ " : "   ");
        Mark(cboCenter, b => b == cc ? "★ " : Engine.CenterFits(inp, b) ? "✓ " : "   ");
        Mark(cboOutput, b => b == oo ? "★ " : Engine.OutputFits(inp, b) ? "✓ " : "   ");
        Mark(cboInterBear, b => "✓ ");
        Mark(cboCenter2, b => "✓ ");
    }

    static void Mark(ComboBox c, Func<Bearing, string> mark)
    {
        string keep = (c.SelectedItem as BearingItem)?.B.Designation ?? "";
        c.BeginUpdate();
        c.Items.Clear();
        foreach (var b in Catalog.BallBearings) c.Items.Add(new BearingItem { B = b, Mark = mark(b) });
        c.SelectedIndex = 0;
        for (int i = 0; i < c.Items.Count; i++)
            if (c.Items[i] is BearingItem bi && bi.B.Designation == keep) { c.SelectedIndex = i; break; }
        c.EndUpdate();
    }

    static void SetCbo(ComboBox c, string desig)
    {
        for (int i = 0; i < c.Items.Count; i++)
            if (c.Items[i] is BearingItem bi && bi.B.Designation == desig) { c.SelectedIndex = i; return; }
    }

    void Calculate()
    {
        ReadInputs();
        if (inp.AutoBearings) Engine.AutoSelectBearings(inp);
        res = Engine.Compute(inp);
        asm = GeometryBuilder.BuildAssembly(inp, res);

        RefreshBearingLists();
        SetCbo(cboRoller, inp.RollerBearing.Designation);
        SetCbo(cboCenter, inp.CenterBearing.Designation);
        SetCbo(cboOutput, inp.OutputBearing.Designation);
        SetCbo(cboInterBear, inp.InterstageBearing.Designation);
        SetCbo(cboCenter2, inp.Stage2CenterBearing.Designation);
        cboStage2View.Visible = res.IsTandem;

        txtReport.Text = res.Report;

        dgvChecks.Rows.Clear();
        foreach (var c in res.Checks)
        {
            int idx = dgvChecks.Rows.Add(c.Ok ? "OK" : "HATA", c.Name, $"{c.Value:0.###} {c.Unit}", $"{c.Limit:0.###} {c.Unit}", c.Detail);
            dgvChecks.Rows[idx].Cells[0].Style.ForeColor = c.Ok ? Color.DarkGreen : Color.Firebrick;
            dgvChecks.Rows[idx].Cells[0].Style.Font = new Font("Segoe UI", 9f, FontStyle.Bold);
        }

        dgvBom.Rows.Clear();
        foreach (var b in res.BomItems)
            dgvBom.Rows.Add(b.ItemNo, b.PartName, b.Qty, b.StandardOrMaterial, b.Dimensions);

        int bad = res.Checks.Count(c => !c.Ok);
        lblStatus.ForeColor = bad == 0 ? Color.DarkGreen : Color.Firebrick;
        lblStatus.Text = bad == 0
            ? $"ONAYLANDI  |  {(res.IsTandem ? "Tandem " : "")}Tahvil {res.TotalRatio:0.#}:1 | Kasa Ø{2 * res.HousingOuterR:0.#}x{res.TotalHeight_mm:0.#} mm"
            : $"{bad} KONTROL HATALI  |  Lutfen alt tablodaki kirmizi maddeleri duzeltin.";

        preview.Invalidate();
    }

    void Open3D()
    {
        if (asm == null) Calculate();
        if (asm == null) return;
        var v = new Viewer3DForm();
        v.LoadAssembly(asm);
        v.Show(this);
    }

    void ExportFiles()
    {
        if (asm == null) Calculate();
        if (asm == null) return;
        try
        {
            var files = Exporters.ExportAll(txtOut.Text, asm);
            lblStatus.ForeColor = Color.DarkBlue;
            lblStatus.Text = $"{files.Count} dosya disa aktarildi -> {txtOut.Text}";
            MessageBox.Show(this, $"{files.Count} adet uretim & muhendislik dosyasi olusturuldu:\n{txtOut.Text}\n\n{LegalNotice.ShortTr}",
                "Disa Aktarim Tamamlandi", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, ex.Message, "Cikti hatasi", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    void DrawStage2D(Graphics g, DesignInput sInp, DesignResult sRes, float cx, float cy, float sc, double phiCam, string label)
    {
        PointF T(double x, double y) => new(cx + (float)x * sc, cy - (float)y * sc);
        double outerR = res!.CommonHousingOuterR > 0 ? res.CommonHousingOuterR : sRes.HousingOuterR;

        if (chkShowHousing.Checked)
        {
            using var penOut = new Pen(Color.FromArgb(90, 110, 130), 2.0f);
            g.DrawEllipse(penOut, cx - (float)outerR * sc, cy - (float)outerR * sc, 2 * (float)outerR * sc, 2 * (float)outerR * sc);

            using var penPin = new Pen(Color.SteelBlue, 1.4f);
            using var brPin = new SolidBrush(Color.FromArgb(70, 70, 130, 180));
            for (int j = 0; j < sRes.Zp; j++)
            {
                double a = 2 * Math.PI * j / sRes.Zp;
                var p = T(sRes.Rw * Math.Cos(a), sRes.Rw * Math.Sin(a));
                float r = (float)(sRes.rp * sc);
                g.FillEllipse(brPin, p.X - r, p.Y - r, 2 * r, 2 * r);
                g.DrawEllipse(penPin, p.X - r, p.Y - r, 2 * r, 2 * r);
            }
        }

        double rot = -phiCam * sRes.ToothDiff / sRes.Zc;
        double cr = Math.Cos(rot), sr = Math.Sin(rot);
        double camx = sRes.e * Math.Cos(phiCam), camy = sRes.e * Math.Sin(phiCam);

        void DrawDisc(double[] px, double[] py, List<OutputHoleSpec> holes, double dx, double dy, Color fill, Color line, DashStyle style)
        {
            var pts = new PointF[px.Length];
            for (int i = 0; i < px.Length; i++)
                pts[i] = T(cr * px[i] - sr * py[i] + dx, sr * px[i] + cr * py[i] + dy);
            using var br = new SolidBrush(fill);
            using var pn = new Pen(line, 1.5f) { DashStyle = style };
            g.FillPolygon(br, pts);
            g.DrawPolygon(pn, pts);

            var dc = T(dx, dy);
            float brR = (float)(sRes.BoreRadius * sc);
            g.FillEllipse(Brushes.White, dc.X - brR, dc.Y - brR, 2 * brR, 2 * brR);
            g.DrawEllipse(pn, dc.X - brR, dc.Y - brR, 2 * brR, 2 * brR);

            foreach (var h in holes)
            {
                double wx = cr * h.CenterX - sr * h.CenterY + dx;
                double wy = sr * h.CenterX + cr * h.CenterY + dy;
                var hp = T(wx, wy);
                float hr = (float)(h.Radius * sc);
                g.FillEllipse(Brushes.White, hp.X - hr, hp.Y - hr, 2 * hr, 2 * hr);
                g.DrawEllipse(pn, hp.X - hr, hp.Y - hr, 2 * hr, 2 * hr);
            }
        }

        if (chkShowDisc2.Checked && sInp.DualDisc)
            DrawDisc(sRes.Disc2ProfileX, sRes.Disc2ProfileY, sRes.Disc2Holes, -camx, -camy, Color.FromArgb(45, 70, 175, 110), Color.SeaGreen, DashStyle.Dash);

        if (chkShowDisc1.Checked)
            DrawDisc(sRes.ProfileX, sRes.ProfileY, sRes.Disc1Holes, camx, camy, Color.FromArgb(65, 220, 165, 55), Color.Black, DashStyle.Solid);

        if (chkShowOutPins.Checked)
        {
            using var brOut = new SolidBrush(Color.FromArgb(140, 200, 60, 60));
            using var pnOut = new Pen(Color.DarkRed, 1.4f);
            float opr = (float)(sInp.OutputPinDia_mm * 0.5 * sc);
            for (int m = 0; m < sInp.OutputPinCount; m++)
            {
                double a = 2 * Math.PI * m / sInp.OutputPinCount + rot;
                var op = T(sInp.OutputPitchRadius_mm * Math.Cos(a), sInp.OutputPitchRadius_mm * Math.Sin(a));
                g.FillEllipse(brOut, op.X - opr, op.Y - opr, 2 * opr, 2 * opr);
                g.DrawEllipse(pnOut, op.X - opr, op.Y - opr, 2 * opr, 2 * opr);
            }
        }

        if (chkShowForces.Checked)
        {
            double tangAng = phiCam + (dir2d >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
            double txDir = Math.Cos(tangAng), tyDir = Math.Sin(tangAng);
            using var penF = new Pen(Color.Crimson, 1.8f) { EndCap = LineCap.ArrowAnchor };
            for (int j = 0; j < sRes.Zp; j++)
            {
                double a = 2 * Math.PI * j / sRes.Zp;
                double rx = Math.Cos(a), ry = Math.Sin(a);
                double load = rx * txDir + ry * tyDir;
                if (load <= 0.12) continue;
                double lenMm = 3.5 + 8.0 * load;
                var p0 = T(sRes.Rw * rx, sRes.Rw * ry);
                var p1 = T((sRes.Rw - lenMm) * rx, (sRes.Rw - lenMm) * ry);
                g.DrawLine(penF, p0, p1);
            }
        }

        var dc1 = T(camx, camy);
        using (var penCrank = new Pen(Color.DarkOrange, 2.5f))
            g.DrawLine(penCrank, cx, cy, dc1.X, dc1.Y);
        g.FillEllipse(Brushes.DarkOrange, dc1.X - 3, dc1.Y - 3, 6, 6);

        if (!string.IsNullOrEmpty(label))
            TextRenderer.DrawText(g, label, new Font("Segoe UI", 8.5f, FontStyle.Bold), new Point((int)(cx - outerR * sc), 24), Color.DarkSlateBlue);
    }

    void Preview_Paint(object? sender, PaintEventArgs e)
    {
        var g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.Clear(Color.White);
        if (res == null || res.ProfileX.Length == 0) return;

        double outerR = res.CommonHousingOuterR > 0 ? res.CommonHousingOuterR : res.HousingOuterR;
        double extent = outerR + 5.0;
        var r1 = res.IsTandem && res.Stage1 != null ? res.Stage1 : res;
        double rot1 = -phi * r1.ToothDiff / r1.Zc;

        if (res.IsTandem && res.Stage2 != null && res.Stage2Input != null)
        {
            int mode = cboStage2View.SelectedIndex;
            if (mode == 0)
            {
                float sc = (float)(Math.Min(preview.Width * 0.48, preview.Height) * 0.41 / extent);
                float gap = Math.Max((float)outerR * sc * 2.15f, preview.Width * 0.46f);
                DrawStage2D(g, inp, r1, preview.Width * 0.5f - gap * 0.5f, preview.Height * 0.5f, sc, phi, $"KADEME 1 (i1={r1.StageRatio}:1)");
                DrawStage2D(g, res.Stage2Input, res.Stage2, preview.Width * 0.5f + gap * 0.5f, preview.Height * 0.5f, sc, rot1, $"KADEME 2 (i2={res.Stage2.StageRatio}:1)");
            }
            else if (mode == 2)
            {
                float sc = (float)(Math.Min(preview.Width, preview.Height) * 0.43 / extent);
                DrawStage2D(g, res.Stage2Input, res.Stage2, preview.Width * 0.5f, preview.Height * 0.5f, sc, rot1, $"KADEME 2 (i2={res.Stage2.StageRatio}:1)");
            }
            else
            {
                float sc = (float)(Math.Min(preview.Width, preview.Height) * 0.43 / extent);
                DrawStage2D(g, inp, r1, preview.Width * 0.5f, preview.Height * 0.5f, sc, phi, $"KADEME 1 (i1={r1.StageRatio}:1)");
            }
        }
        else
        {
            float sc = (float)(Math.Min(preview.Width, preview.Height) * 0.44 / extent);
            DrawStage2D(g, inp, r1, preview.Width * 0.5f, preview.Height * 0.5f, sc, phi, "");
        }

        TextRenderer.DrawText(g, "UYARI: Yalnizca egitim/on tasarim amaclidir; uretim/kullanim sorumlulugu kabul edilmez.",
            new Font("Segoe UI", 8f), new Point(8, 4), Color.DarkGoldenrod);
        string hud = $"Tahvil={res.TotalRatio:0.#}:1  phi={(phi * 180 / Math.PI % 360 + 360) % 360:0}°  theta1={rot1 * 180 / Math.PI:0.#}°  K1={r1.ShorteningRatio_K1:0.###}";
        TextRenderer.DrawText(g, hud, new Font("Segoe UI", 8.5f), new Point(8, preview.Height - 22), Color.DimGray);
    }
}
