#nullable enable
using System;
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
    NumericUpDown numTorque, numN1, numLife, numSafety, numKA;
    NumericUpDown numZp, numRw, numEcc, numPinDia, numClearance;
    NumericUpDown numDiscWidth, numSpacerWidth, numOutPinCnt, numOutPinDia, numOutPitchR, numOutHoleClr;
    NumericUpDown numShaftDia, numWall, numBaseT, numCoverT, numBolts;
    CheckBox chkBearingRollers, chkDualDisc, chkAutoBearings;
    CheckBox chkShowHousing, chkShowDisc1, chkShowDisc2, chkShowOutPins;
    TextBox txtOut, txtReport;
    DataGridView dgvChecks, dgvBom;
    Panel preview;
    Label lblStatus;
    Button btnCalc, btn3D, btnExport, btnAnim;
    System.Windows.Forms.Timer animTimer = new() { Interval = 25 };
    double phi;

    sealed class BearingItem
    {
        public Bearing B;
        public string Mark = "   ";
        public override string ToString() => $"{Mark}{B.Designation}  Ø{B.Bore:0.#}x{B.OD:0.#}x{B.Width:0.#}  C={B.C_kN:0.##}kN";
    }

    public MainForm()
    {
        Text = "CycloReducto 2.0 - Profesyonel Sikloidal Reduktor & Tam Montaj CAD  |  Dr. Iskender OZKUL (2026)";
        Width = 1380; Height = 880;
        StartPosition = FormStartPosition.CenterScreen;
        Font = new Font("Segoe UI", 9f);

        // Top bar
        var topPanel = new Panel { Dock = DockStyle.Top, Height = 44, BackColor = Color.FromArgb(240, 244, 250), Padding = new Padding(8, 6, 8, 6) };
        var lblP = new Label { Text = "Preset:", Left = 10, Top = 12, AutoSize = true, Font = new Font("Segoe UI", 9f, FontStyle.Bold) };
        cboPreset = new ComboBox { Left = 64, Top = 8, Width = 235, DropDownStyle = ComboBoxStyle.DropDownList };
        foreach (var p in Presets.AllPresets()) cboPreset.Items.Add(p.PresetName);
        cboPreset.Items.Add("Ozel / Custom");
        cboPreset.SelectedIndex = 0;

        btnCalc = new Button { Text = "HESAPLA & DOGRULA", Left = 310, Top = 6, Width = 170, Height = 30, BackColor = Color.FromArgb(30, 105, 190), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };
        btn3D = new Button { Text = "3B TAM MONTAJ & PATLATMA", Left = 488, Top = 6, Width = 205, Height = 30, BackColor = Color.FromArgb(40, 140, 95), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };
        btnExport = new Button { Text = "DISA AKTAR (STL+STEP+DXF+BOM)", Left = 701, Top = 6, Width = 240, Height = 30, BackColor = Color.FromArgb(90, 75, 155), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };

        var lblO = new Label { Text = "Cikti:", Left = 955, Top = 12, AutoSize = true };
        txtOut = new TextBox { Left = 995, Top = 9, Width = 310, Text = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "output") };
        var btnBrowse = new Button { Text = "...", Left = 1312, Top = 8, Width = 36, Height = 25 };
        btnBrowse.Click += (s, e) => { using var d = new FolderBrowserDialog { SelectedPath = txtOut.Text }; if (d.ShowDialog() == DialogResult.OK) txtOut.Text = d.SelectedPath; };

        topPanel.Controls.AddRange(new Control[] { lblP, cboPreset, btnCalc, btn3D, btnExport, lblO, txtOut, btnBrowse });
        Controls.Add(topPanel);

        // Left tabbed input panel
        var tabs = new TabControl { Left = 10, Top = 52, Width = 375, Height = 515 };
        var tPerf = new TabPage("Performans");
        var tCyc = new TabPage("Sikloid");
        var tDisc = new TabPage("Disk/Delik");
        var tHouse = new TabPage("Kasa/Rulman");
        tabs.TabPages.AddRange(new[] { tPerf, tCyc, tDisc, tHouse });
        Controls.Add(tabs);

        static NumericUpDown Num(double min, double max, double step, int dec) =>
            new() { Minimum = (decimal)min, Maximum = (decimal)max, Increment = (decimal)step, DecimalPlaces = dec, Width = 125 };

        static void Row(TabPage p, ref int y, string label, Control c)
        {
            p.Controls.Add(new Label { Text = label, Left = 12, Top = y + 4, Width = 210 });
            c.Left = 228; c.Top = y;
            p.Controls.Add(c);
            y += 32;
        }

        // Tab 1: Performance
        int y1 = 16;
        numTorque = Num(0.5, 5000, 1, 1); Row(tPerf, ref y1, "Cikis torku T2 [Nm]", numTorque);
        numN1 = Num(1, 10000, 25, 0); Row(tPerf, ref y1, "Motor devri n1 [rpm]", numN1);
        numLife = Num(100, 200000, 500, 0); Row(tPerf, ref y1, "Hedef rulman omru [saat]", numLife);
        numSafety = Num(1.0, 5.0, 0.1, 2); Row(tPerf, ref y1, "Emniyet katsayisi SF", numSafety);
        numKA = Num(1.0, 3.0, 0.05, 2); Row(tPerf, ref y1, "Kullanim faktoru KA", numKA);
        cboDiscMat = new ComboBox { Width = 210, DropDownStyle = ComboBoxStyle.DropDownList };
        cboShaftMat = new ComboBox { Width = 210, DropDownStyle = ComboBoxStyle.DropDownList };
        foreach (var m in Materials.List) { cboDiscMat.Items.Add(m); cboShaftMat.Items.Add(m); }
        tPerf.Controls.Add(new Label { Text = "Disk & Govde Malzemesi", Left = 12, Top = y1, AutoSize = true });
        cboDiscMat.Left = 12; cboDiscMat.Top = y1 + 20; cboDiscMat.Width = 335; tPerf.Controls.Add(cboDiscMat); y1 += 54;
        tPerf.Controls.Add(new Label { Text = "Mil & Pimler Malzemesi", Left = 12, Top = y1, AutoSize = true });
        cboShaftMat.Left = 12; cboShaftMat.Top = y1 + 20; cboShaftMat.Width = 335; tPerf.Controls.Add(cboShaftMat);

        // Tab 2: Cycloid geometry
        int y2 = 16;
        numZp = Num(6, 60, 1, 0); Row(tCyc, ref y2, "Sabit pim sayisi Zp", numZp);
        cboLob = new ComboBox { Width = 125, DropDownStyle = ComboBoxStyle.DropDownList };
        cboLob.Items.AddRange(new object[] { "1 - tek fark", "2 - ikili lob" });
        Row(tCyc, ref y2, "Lob farki k (Zc=Zp-k)", cboLob);
        numRw = Num(10, 300, 0.5, 2); Row(tCyc, ref y2, "Pim pitch yaricapi Rw [mm]", numRw);
        numEcc = Num(0.2, 15, 0.05, 2); Row(tCyc, ref y2, "Eksantrisite e [mm]", numEcc);
        chkBearingRollers = new CheckBox { Text = "Sabit pim olarak RULMAN kullan (secili rulman OD)", Left = 12, Top = y2, AutoSize = true };
        tCyc.Controls.Add(chkBearingRollers); y2 += 28;
        numPinDia = Num(2, 40, 0.5, 2); Row(tCyc, ref y2, "Sert sabit pim capi [mm]", numPinDia);
        numClearance = Num(0, 0.5, 0.01, 3); Row(tCyc, ref y2, "Profil boslugu dr [mm]", numClearance);
        var btnSuggestRw = new Button { Text = "K1~0.85 icin Onerilen Rw Hesapla", Left = 12, Top = y2 + 4, Width = 335, Height = 28 };
        btnSuggestRw.Click += (s, e) =>
        {
            int k = cboLob.SelectedIndex == 1 ? 2 : 1;
            double recRw = Math.Round((double)numEcc.Value * (double)numZp.Value / (k * 0.85), 1);
            numRw.Value = (decimal)Math.Clamp(recRw, 10, 300);
            Calculate();
        };
        tCyc.Controls.Add(btnSuggestRw);

        // Tab 3: Discs & Output Holes
        int y3 = 16;
        chkDualDisc = new CheckBox { Text = "Cift Sikloidal Disk (180° Faz - Dinamik Denge)", Left = 12, Top = y3, AutoSize = true };
        tDisc.Controls.Add(chkDualDisc); y3 += 30;
        numDiscWidth = Num(2, 40, 0.5, 1); Row(tDisc, ref y3, "Tek disk kalinligi [mm]", numDiscWidth);
        numSpacerWidth = Num(0.5, 20, 0.5, 1); Row(tDisc, ref y3, "Ara bilezik (spacer) [mm]", numSpacerWidth);
        numOutPinCnt = Num(3, 16, 1, 0); Row(tDisc, ref y3, "Cikis pimi adedi N_out", numOutPinCnt);
        numOutPinDia = Num(2, 30, 0.5, 1); Row(tDisc, ref y3, "Cikis pimi capi [mm]", numOutPinDia);
        numOutPitchR = Num(6, 200, 0.5, 1); Row(tDisc, ref y3, "Cikis pim dairesi R_out [mm]", numOutPitchR);
        numOutHoleClr = Num(0, 0.5, 0.01, 3); Row(tDisc, ref y3, "Cikis deligi radyal bosluk [mm]", numOutHoleClr);
        var btnAutoOut = new Button { Text = "Optimum R_out Otomatik Yerlestir", Left = 12, Top = y3 + 4, Width = 335, Height = 28 };
        btnAutoOut.Click += (s, e) => { ReadInputs(); inp.AutoOutputLayout = true; Calculate(); inp.AutoOutputLayout = false; numOutPitchR.Value = (decimal)inp.OutputPitchRadius_mm; };
        tDisc.Controls.Add(btnAutoOut);

        // Tab 4: Housing, Motor & Bearings
        int y4 = 16;
        cboMotor = new ComboBox { Width = 145, DropDownStyle = ComboBoxStyle.DropDownList };
        foreach (var mm in Catalog.MotorMounts) cboMotor.Items.Add(mm.Name);
        cboMotor.Left = 202; cboMotor.Top = y4;
        tHouse.Controls.Add(new Label { Text = "Motor Arayuzu", Left = 12, Top = y4 + 4, Width = 180 });
        tHouse.Controls.Add(cboMotor); y4 += 31;

        numShaftDia = Num(3, 30, 0.5, 2); Row(tHouse, ref y4, "Motor giris mili capi [mm]", numShaftDia);
        numWall = Num(3, 30, 0.5, 1); Row(tHouse, ref y4, "Kasa dis duvar payi [mm]", numWall);
        numBaseT = Num(4, 30, 0.5, 1); Row(tHouse, ref y4, "Alt taban kalinligi [mm]", numBaseT);
        numCoverT = Num(4, 30, 0.5, 1); Row(tHouse, ref y4, "Ust kapak kalinligi [mm]", numCoverT);
        numBolts = Num(4, 16, 1, 0); Row(tHouse, ref y4, "Kasa cevre civata adedi", numBolts);

        chkAutoBearings = new CheckBox { Text = "Rulmanlari otomatik sec", Left = 12, Top = y4, AutoSize = true };
        tHouse.Controls.Add(chkAutoBearings); y4 += 26;

        ComboBox MkBear(string lbl)
        {
            tHouse.Controls.Add(new Label { Text = lbl, Left = 12, Top = y4 + 4, Width = 115 });
            var c = new ComboBox { Left = 130, Top = y4, Width = 225, DropDownStyle = ComboBoxStyle.DropDownList, DropDownHeight = 360 };
            tHouse.Controls.Add(c);
            y4 += 30;
            return c;
        }
        cboRoller = MkBear("Pim rulmani");
        cboCenter = MkBear("Eksantrik yatak");
        cboOutput = MkBear("Cikis rulmani");

        // Status label under left tabs
        lblStatus = new Label { Left = 10, Top = 572, Width = 375, Height = 44, Font = new Font("Segoe UI", 9f, FontStyle.Bold) };
        Controls.Add(lblStatus);

        // Center-Right 2D Kinematic Canvas + Controls
        var canvasCtrl = new Panel { Left = 395, Top = 52, Width = 960, Height = 34, Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right };
        chkShowHousing = new CheckBox { Text = "Kasa & Pimler", Left = 4, Top = 7, AutoSize = true, Checked = true };
        chkShowDisc1 = new CheckBox { Text = "Disk 1", Left = 118, Top = 7, AutoSize = true, Checked = true };
        chkShowDisc2 = new CheckBox { Text = "Disk 2 (180°)", Left = 190, Top = 7, AutoSize = true, Checked = true };
        chkShowOutPins = new CheckBox { Text = "Cikis Pimleri", Left = 300, Top = 7, AutoSize = true, Checked = true };
        btnAnim = new Button { Text = "▶ 2B Animasyon", Left = 415, Top = 3, Width = 130, Height = 26 };
        btnAnim.Click += (s, e) => ToggleAnim();
        canvasCtrl.Controls.AddRange(new Control[] { chkShowHousing, chkShowDisc1, chkShowDisc2, chkShowOutPins, btnAnim });
        Controls.Add(canvasCtrl);

        preview = new Panel { Left = 395, Top = 88, Width = 960, Height = 480, BackColor = Color.White, BorderStyle = BorderStyle.FixedSingle, Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right };
        typeof(Panel).GetProperty("DoubleBuffered", System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic)!.SetValue(preview, true);
        preview.Paint += Preview_Paint;
        Controls.Add(preview);

        // Bottom Tabs: Checks, BOM, Report
        var botTabs = new TabControl { Left = 10, Top = 620, Width = 1345, Height = 210, Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right };
        var tChk = new TabPage("Muhendislik Kontrolleri");
        var tBom = new TabPage("Parca Listesi (BOM)");
        var tRep = new TabPage("Tam Muhendislik Raporu");
        botTabs.TabPages.AddRange(new[] { tChk, tBom, tRep });

        dgvChecks = new DataGridView { Dock = DockStyle.Fill, ReadOnly = true, AllowUserToAddRows = false, RowHeadersVisible = false, AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.Fill, BackgroundColor = Color.White };
        dgvChecks.Columns.Add("Status", "Durum"); dgvChecks.Columns[0].FillWeight = 12;
        dgvChecks.Columns.Add("Name", "Kontrol"); dgvChecks.Columns[1].FillWeight = 30;
        dgvChecks.Columns.Add("Value", "Deger"); dgvChecks.Columns[2].FillWeight = 15;
        dgvChecks.Columns.Add("Limit", "Limit"); dgvChecks.Columns[3].FillWeight = 15;
        dgvChecks.Columns.Add("Detail", "Aciklama"); dgvChecks.Columns[4].FillWeight = 45;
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

        // Wire events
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
            var mm = Catalog.FindMotorMount(mn);
            numShaftDia.Value = (decimal)mm.ShaftDia_mm;
        };
        foreach (var chk in new[] { chkShowHousing, chkShowDisc1, chkShowDisc2, chkShowOutPins })
            chk.CheckedChanged += (s, e) => preview.Invalidate();

        btnCalc.Click += (s, e) => Calculate();
        btn3D.Click += (s, e) => Open3D();
        btnExport.Click += (s, e) => ExportFiles();
        animTimer.Tick += (s, e) => { phi += 0.05; if (phi > 1e4) phi = 0; preview.Invalidate(); };

        LoadInputToUi(inp);
        Calculate();
    }

    void ToggleAnim()
    {
        if (animTimer.Enabled) { animTimer.Stop(); btnAnim.Text = "▶ 2B Animasyon"; }
        else { animTimer.Start(); btnAnim.Text = "■ Durdur"; }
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

        RefreshBearingLists();
        SetCbo(cboRoller, inp.RollerBearing.Designation);
        SetCbo(cboCenter, inp.CenterBearing.Designation);
        SetCbo(cboOutput, inp.OutputBearing.Designation);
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

        if (!inp.AutoBearings)
        {
            if (cboRoller.SelectedItem is BearingItem rbi) inp.RollerBearing = rbi.B;
            if (cboCenter.SelectedItem is BearingItem cbi) inp.CenterBearing = cbi.B;
            if (cboOutput.SelectedItem is BearingItem obi) inp.OutputBearing = obi.B;
        }
    }

    void RefreshBearingLists()
    {
        Engine.Recommend(inp, out var rr, out var cc, out var oo);
        Mark(cboRoller, b => b == rr ? "★ " : Engine.RollerFits(inp, b) ? "✓ " : "   ");
        Mark(cboCenter, b => b == cc ? "★ " : Engine.CenterFits(inp, b) ? "✓ " : "   ");
        Mark(cboOutput, b => b == oo ? "★ " : Engine.OutputFits(inp, b) ? "✓ " : "   ");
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
            ? $"ONAYLANDI  |  Tahvil {res.StageRatio:0.##}:1 | Kasa Ø{2 * res.HousingOuterR:0.#}x{res.TotalHeight_mm:0.#} mm | Disk1/2 bosluk: {res.Disc1MinPinClearance_mm:0.###}/{res.Disc2MinPinClearance_mm:0.###} mm"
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
            lblStatus.Text = $"{files.Count} dosya disa aktarildi -> {txtOut.Text} (stl/, step/, dxf/, report.txt, bom.csv)";
            MessageBox.Show(this, $"{files.Count} adet uretim & muhendislik dosyasi olusturuldu:\n{txtOut.Text}",
                "Disa Aktarim Tamamlandi", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, ex.Message, "Cikti hatasi", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    void Preview_Paint(object? sender, PaintEventArgs e)
    {
        var g = e.Graphics;
        g.SmoothingMode = SmoothingMode.AntiAlias;
        g.Clear(Color.White);
        if (res == null || res.ProfileX.Length == 0) return;

        double extent = res.HousingOuterR + 4.0;
        float sc = (float)(Math.Min(preview.Width, preview.Height) * 0.45 / extent);
        float cx = preview.Width * 0.5f, cy = preview.Height * 0.5f;
        PointF T(double x, double y) => new(cx + (float)x * sc, cy - (float)y * sc);

        if (chkShowHousing.Checked)
        {
            using var penOut = new Pen(Color.FromArgb(90, 110, 130), 2.0f);
            g.DrawEllipse(penOut, cx - (float)res.HousingOuterR * sc, cy - (float)res.HousingOuterR * sc, 2 * (float)res.HousingOuterR * sc, 2 * (float)res.HousingOuterR * sc);

            // Casing bolts
            for (int i = 0; i < inp.HousingBoltCount; i++)
            {
                double a = 2 * Math.PI * i / inp.HousingBoltCount + Math.PI / inp.HousingBoltCount;
                var bp = T(res.HousingBoltCircleR * Math.Cos(a), res.HousingBoltCircleR * Math.Sin(a));
                float br = (float)(inp.HousingBoltDia_mm * 0.5 * sc);
                g.DrawEllipse(Pens.SlateGray, bp.X - br, bp.Y - br, 2 * br, 2 * br);
            }

            // Ring pins
            using var penPin = new Pen(Color.SteelBlue, 1.4f);
            using var brPin = new SolidBrush(Color.FromArgb(70, 70, 130, 180));
            for (int j = 0; j < res.Zp; j++)
            {
                double a = 2 * Math.PI * j / res.Zp;
                var p = T(res.Rw * Math.Cos(a), res.Rw * Math.Sin(a));
                float r = (float)(res.rp * sc);
                g.FillEllipse(brPin, p.X - r, p.Y - r, 2 * r, 2 * r);
                g.DrawEllipse(penPin, p.X - r, p.Y - r, 2 * r, 2 * r);
            }
        }

        double rot = -phi * res.ToothDiff / res.Zc;
        double cr = Math.Cos(rot), sr = Math.Sin(rot);
        double camx = res.e * Math.Cos(phi), camy = res.e * Math.Sin(phi);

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
            float brR = (float)(res.BoreRadius * sc);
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

        if (chkShowDisc2.Checked && inp.DualDisc)
            DrawDisc(res.Disc2ProfileX, res.Disc2ProfileY, res.Disc2Holes, -camx, -camy, Color.FromArgb(45, 70, 175, 110), Color.SeaGreen, DashStyle.Dash);

        if (chkShowDisc1.Checked)
            DrawDisc(res.ProfileX, res.ProfileY, res.Disc1Holes, camx, camy, Color.FromArgb(65, 220, 165, 55), Color.Black, DashStyle.Solid);

        if (chkShowOutPins.Checked)
        {
            using var brOut = new SolidBrush(Color.FromArgb(140, 200, 60, 60));
            using var pnOut = new Pen(Color.DarkRed, 1.4f);
            float opr = (float)(inp.OutputPinDia_mm * 0.5 * sc);
            for (int m = 0; m < inp.OutputPinCount; m++)
            {
                double a = 2 * Math.PI * m / inp.OutputPinCount + rot;
                var op = T(inp.OutputPitchRadius_mm * Math.Cos(a), inp.OutputPitchRadius_mm * Math.Sin(a));
                g.FillEllipse(brOut, op.X - opr, op.Y - opr, 2 * opr, 2 * opr);
                g.DrawEllipse(pnOut, op.X - opr, op.Y - opr, 2 * opr, 2 * opr);
            }
        }

        // Eccentric crank arm
        var dc1 = T(camx, camy);
        using (var penCrank = new Pen(Color.DarkOrange, 2.5f))
            g.DrawLine(penCrank, cx, cy, dc1.X, dc1.Y);
        g.FillEllipse(Brushes.DarkOrange, dc1.X - 3, dc1.Y - 3, 6, 6);

        string hud = $"Zp={res.Zp}  Zc={res.Zc}  k={res.ToothDiff}  i={res.StageRatio:0.##}:1  Rw={res.Rw:0.#}mm  e={res.e:0.##}mm  K1={res.ShorteningRatio_K1:0.###}  D_delik={res.OutputHoleDia_mm:0.##}mm  phi={phi % (2 * Math.PI):0.##}rad";
        TextRenderer.DrawText(g, hud, new Font("Segoe UI", 8.5f), new Point(8, preview.Height - 22), Color.DimGray);
    }
}
