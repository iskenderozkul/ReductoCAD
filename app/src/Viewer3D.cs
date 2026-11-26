#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;
using System.Windows.Forms;
using System.Windows.Forms.Integration;
using WPF = System.Windows;
using Med = System.Windows.Media;
using M3D = System.Windows.Media.Media3D;

namespace CycloReducto;

public class Viewer3DForm : Form
{
    sealed class Part
    {
        public string Name = "";
        public M3D.ModelVisual3D Node = new();
        public M3D.GeometryModel3D Geo = new();
        public M3D.MeshGeometry3D Mesh = new();
        public bool OnScene;
        public Med.Color Color;
        public double Opacity = 1.0;
        public Pt3 BaseOffset;
        public double ExplodeZ;
        public int AnimGroup;
    }

    readonly System.Windows.Controls.Viewport3D vp = new();
    readonly M3D.PerspectiveCamera cam = new() { FieldOfView = 42, NearPlaneDistance = 0.05, FarPlaneDistance = 5e6 };
    readonly M3D.ModelVisual3D lightHost = new();
    readonly M3D.ModelVisual3D markerHost = new();
    readonly M3D.DirectionalLight key = new() { Color = Med.Color.FromRgb(235, 235, 235) };
    readonly M3D.DirectionalLight fill = new() { Color = Med.Color.FromRgb(110, 120, 135), Direction = new M3D.Vector3D(-0.5, -0.7, -0.4) };
    readonly M3D.AmbientLight amb = new() { Color = Med.Color.FromRgb(95, 95, 100) };
    readonly ListBox lst = new() { Dock = DockStyle.Right, Width = 245, Font = new Font("Segoe UI", 9f) };
    readonly StatusStrip status = new();
    readonly ToolStripStatusLabel lblInfo = new("Sol surukle: dondur | Orta veya Shift+Sol: kaydir | Tekerlek: yakinlastir");
    readonly List<Part> parts = new();
    int partSeq;

    Assembly3D? currentAsm;
    double explodeFactor;
    double phi;
    double speedMult = 1.0;
    int animDir = 1;
    bool housingXray;
    readonly System.Windows.Forms.Timer animTimer = new() { Interval = 30 };
    readonly TrackBar trkExplode = new() { Minimum = 0, Maximum = 100, Value = 0, Width = 120, Height = 24, TickStyle = TickStyle.None };
    readonly TrackBar trkSpeed = new() { Minimum = 1, Maximum = 40, Value = 10, Width = 80, Height = 24, TickStyle = TickStyle.None };

    M3D.Point3D target = new(0, 0, 0);
    double az = 0.85, el = 0.55, dist = 250;
    bool orbiting, panning, measuring;
    WPF.Point lastPos;
    readonly List<M3D.Point3D> pending = new();
    int measCount;

    static readonly Med.Color[] Palette =
    {
        Med.Color.FromRgb(120, 160, 200), Med.Color.FromRgb(210, 170, 90), Med.Color.FromRgb(140, 190, 140),
        Med.Color.FromRgb(200, 130, 130), Med.Color.FromRgb(160, 140, 200), Med.Color.FromRgb(120, 190, 190),
    };

    public Viewer3DForm()
    {
        Text = "3B Tam Montaj & Patlatma Goruntuleyici - CycloReducto 2.0  |  Dr. Iskender OZKUL (2026)";
        Width = 1280; Height = 820; StartPosition = FormStartPosition.CenterParent;

        var toolbar = new ToolStrip { GripStyle = ToolStripGripStyle.Hidden, Padding = new Padding(4, 2, 4, 2) };
        ToolStripButton B(string t) => new(t) { DisplayStyle = ToolStripItemDisplayStyle.Text };

        var bOpen = B("Ac (STL)");
        var bFit = B("Sigdir");
        var bIso = B("Izometrik");
        var bTop = B("Ustten");
        var bFront = B("Onden");
        var bIsolate = B("Izole Et");
        var bAll = B("Hepsi");
        var bHide = B("Gizle/Goster");
        var bDel = B("Sil");
        var bXray = B("Kasa Saydam"); bXray.CheckOnClick = true;
        var bAnim = B("▶ 3D Calistir"); bAnim.CheckOnClick = true;
        var bDir = B("Yon: CCW");
        var bReset = B("⟲ 0°");
        var bMeas = B("Olcu Al"); bMeas.CheckOnClick = true;
        var bClr = B("Olcu Temizle");
        var bPng = B("PNG Kaydet");

        var mTr = new ToolStripDropDownButton("Saydamlik") { DisplayStyle = ToolStripItemDisplayStyle.Text };
        foreach (int pct in new[] { 100, 75, 50, 25, 10 })
        {
            int p = pct;
            mTr.DropDownItems.Add(p + " %", null, (s, e) => SetOpacity(p / 100.0));
        }

        var lblExp = new ToolStripLabel("Patlatma:");
        var hostExp = new ToolStripControlHost(trkExplode);
        var lblSpd = new ToolStripLabel("Hiz:");
        var hostSpd = new ToolStripControlHost(trkSpeed);

        toolbar.Items.AddRange(new ToolStripItem[]
        {
            bOpen, bFit, bIso, bTop, bFront, new ToolStripSeparator(),
            bIsolate, bAll, bHide, bDel, new ToolStripSeparator(),
            bXray, mTr, new ToolStripSeparator(),
            lblExp, hostExp, bAnim, lblSpd, hostSpd, bDir, bReset, new ToolStripSeparator(),
            bMeas, bClr, new ToolStripSeparator(), bPng
        });

        var warnBanner = new Label
        {
            Dock = DockStyle.Top,
            Height = 24,
            BackColor = System.Drawing.Color.FromArgb(255, 243, 205),
            ForeColor = System.Drawing.Color.FromArgb(133, 77, 14),
            Text = "  " + LegalNotice.ShortTr,
            TextAlign = System.Drawing.ContentAlignment.MiddleLeft,
            Font = new Font("Segoe UI", 8.2f, FontStyle.Bold)
        };

        var host = new ElementHost { Dock = DockStyle.Fill, BackColor = System.Drawing.Color.FromArgb(232, 238, 246) };
        host.Child = vp;
        vp.Camera = cam;
        lightHost.Children.Add(new M3D.ModelVisual3D { Content = new M3D.Model3DGroup { Children = { key, fill, amb } } });
        vp.Children.Add(lightHost);
        vp.Children.Add(markerHost);

        lst.SelectedIndexChanged += (s, e) => Say(lst.SelectedItem as string ?? "Parca secili degil.");
        status.Items.Add(lblInfo);

        Controls.Add(host);
        Controls.Add(lst);
        Controls.Add(warnBanner);
        Controls.Add(toolbar);
        Controls.Add(status);
        host.BringToFront();

        bOpen.Click += (s, e) => DoOpen();
        bFit.Click += (s, e) => FitView();
        bIso.Click += (s, e) => { az = 0.85; el = 0.55; UpdateCam(); };
        bTop.Click += (s, e) => { az = 0.0; el = 1.52; UpdateCam(); };
        bFront.Click += (s, e) => { az = 0.0; el = 0.05; UpdateCam(); };
        bIsolate.Click += (s, e) => ShowOnlySelected();
        bAll.Click += (s, e) => { foreach (var p in parts) Show(p, true); Say("Tum parcalar gorunuyor."); };
        bHide.Click += (s, e) => { var p = Selected(); if (p != null) { Show(p, !p.OnScene); Say((p.OnScene ? "Gorunuyor: " : "Gizlendi: ") + p.Name); } };
        bDel.Click += (s, e) => DeleteSelected();
        bXray.CheckedChanged += (s, e) => ToggleHousingXray(bXray.Checked);
        trkExplode.ValueChanged += (s, e) => { explodeFactor = trkExplode.Value / 100.0; UpdatePartTransforms(); };
        trkSpeed.ValueChanged += (s, e) => { speedMult = trkSpeed.Value / 10.0; };
        bDir.Click += (s, e) => { animDir = -animDir; bDir.Text = animDir > 0 ? "Yon: CCW" : "Yon: CW"; };
        bReset.Click += (s, e) => { phi = 0; UpdatePartTransforms(); };
        bAnim.CheckedChanged += (s, e) =>
        {
            if (bAnim.Checked) { animTimer.Start(); bAnim.Text = "■ Durdur"; }
            else { animTimer.Stop(); bAnim.Text = "▶ 3D Calistir"; }
        };
        animTimer.Tick += (s, e) => { phi += 0.05 * speedMult * animDir; UpdatePartTransforms(); };
        bMeas.CheckedChanged += (s, e) => { measuring = bMeas.Checked; pending.Clear(); Cursor = measuring ? Cursors.Cross : Cursors.Default; Say("Olcu: ag tepe noktalarina sirayla iki kez tikla."); };
        bClr.Click += (s, e) => { markerHost.Children.Clear(); pending.Clear(); measCount = 0; Say("Olculer temizlendi."); };
        bPng.Click += (s, e) => SavePng();

        WpfEvents();
        Load += (s, e) => FitView();
        FormClosed += (s, e) => animTimer.Stop();
    }

    void Say(string m) { if (m != null) lblInfo.Text = m; }

    public void LoadAssembly(Assembly3D asm)
    {
        currentAsm = asm;
        foreach (var sp in asm.Parts)
        {
            var p = new Part
            {
                Name = sp.DisplayName,
                Color = Med.Color.FromRgb((byte)sp.DefaultR, (byte)sp.DefaultG, (byte)sp.DefaultB),
                Opacity = sp.DefaultOpacity,
                BaseOffset = sp.AssembledOffset,
                ExplodeZ = sp.ExplodeZ,
                AnimGroup = sp.AnimationGroup,
            };

            var mg = p.Mesh;
            foreach (var tri in sp.Mesh.Triangles)
            {
                var p0 = new M3D.Point3D(tri.A.X, tri.A.Y, tri.A.Z);
                var p1 = new M3D.Point3D(tri.B.X, tri.B.Y, tri.B.Z);
                var p2 = new M3D.Point3D(tri.C.X, tri.C.Y, tri.C.Z);
                var n = M3D.Vector3D.CrossProduct(p1 - p0, p2 - p0);
                if (n.LengthSquared > 1e-18) n.Normalize(); else n = new M3D.Vector3D(0, 0, 1);
                mg.Positions.Add(p0); mg.Normals.Add(n);
                mg.Positions.Add(p1); mg.Normals.Add(n);
                mg.Positions.Add(p2); mg.Normals.Add(n);
            }
            mg.Freeze();
            p.Geo.Geometry = mg;
            ApplyMaterial(p);
            p.Node.Content = p.Geo;
            Show(p, true);
            parts.Add(p);
            lst.Items.Add(p.Name);
        }
        UpdatePartTransforms();
        if (lst.Items.Count > 0) lst.SelectedIndex = 0;
        FitView();
    }

    void ToggleHousingXray(bool on)
    {
        housingXray = on;
        foreach (var p in parts)
        {
            if (p.Name.StartsWith("01 ") || p.Name.StartsWith("08 ") || p.Name.StartsWith("10 "))
            {
                p.Opacity = on ? 0.22 : (p.Name.StartsWith("01 ") ? 0.85 : p.Name.StartsWith("10 ") ? 0.80 : 0.70);
                ApplyMaterial(p);
            }
        }
        Say(housingXray ? "Kasa saydam (%22) - ic mekanizma gorunur." : "Kasa normal gorunum.");
    }

    void UpdatePartTransforms()
    {
        var res = currentAsm?.Result;
        var r1 = (res?.IsTandem == true && res.Stage1 != null) ? res.Stage1 : res;
        var r2 = (res?.IsTandem == true && res.Stage2 != null) ? res.Stage2 : res;

        double e1 = r1?.e ?? 0.0;
        int k1 = r1?.ToothDiff ?? 1;
        int zc1 = Math.Max(1, r1?.Zc ?? 1);
        double rot1 = (-k1 * phi / zc1);
        double rot1Deg = rot1 * 180.0 / Math.PI;
        double phiDeg = phi * 180.0 / Math.PI;
        double cx1 = e1 * Math.Cos(phi), cy1 = e1 * Math.Sin(phi);

        double e2 = r2?.e ?? 0.0;
        int k2 = r2?.ToothDiff ?? 1;
        int zc2 = Math.Max(1, r2?.Zc ?? 1);
        double thetaOutDeg = (-k2 * rot1 / zc2) * 180.0 / Math.PI;
        double cx2 = e2 * Math.Cos(rot1), cy2 = e2 * Math.Sin(rot1);

        foreach (var p in parts)
        {
            double ez = p.ExplodeZ * explodeFactor;
            if (p.AnimGroup == 0)
            {
                p.Node.Transform = new M3D.TranslateTransform3D(p.BaseOffset.X, p.BaseOffset.Y, p.BaseOffset.Z + ez);
            }
            else if (p.AnimGroup == 1)
            {
                var tg = new M3D.Transform3DGroup();
                tg.Children.Add(new M3D.RotateTransform3D(new M3D.AxisAngleRotation3D(new M3D.Vector3D(0, 0, 1), phiDeg)));
                tg.Children.Add(new M3D.TranslateTransform3D(0, 0, ez));
                p.Node.Transform = tg;
            }
            else if (p.AnimGroup == 2)
            {
                var tg = new M3D.Transform3DGroup();
                tg.Children.Add(new M3D.RotateTransform3D(new M3D.AxisAngleRotation3D(new M3D.Vector3D(0, 0, 1), rot1Deg)));
                tg.Children.Add(new M3D.TranslateTransform3D(cx1, cy1, p.BaseOffset.Z + ez));
                p.Node.Transform = tg;
            }
            else if (p.AnimGroup == 3)
            {
                var tg = new M3D.Transform3DGroup();
                tg.Children.Add(new M3D.RotateTransform3D(new M3D.AxisAngleRotation3D(new M3D.Vector3D(0, 0, 1), rot1Deg)));
                tg.Children.Add(new M3D.TranslateTransform3D(-cx1, -cy1, p.BaseOffset.Z + ez));
                p.Node.Transform = tg;
            }
            else if (p.AnimGroup == 4 || p.AnimGroup == 5)
            {
                var tg = new M3D.Transform3DGroup();
                tg.Children.Add(new M3D.RotateTransform3D(new M3D.AxisAngleRotation3D(new M3D.Vector3D(0, 0, 1), rot1Deg)));
                tg.Children.Add(new M3D.TranslateTransform3D(0, 0, ez));
                p.Node.Transform = tg;
            }
            else if (p.AnimGroup == 6)
            {
                var tg = new M3D.Transform3DGroup();
                tg.Children.Add(new M3D.RotateTransform3D(new M3D.AxisAngleRotation3D(new M3D.Vector3D(0, 0, 1), thetaOutDeg)));
                tg.Children.Add(new M3D.TranslateTransform3D(cx2, cy2, p.BaseOffset.Z + ez));
                p.Node.Transform = tg;
            }
            else if (p.AnimGroup == 7)
            {
                var tg = new M3D.Transform3DGroup();
                tg.Children.Add(new M3D.RotateTransform3D(new M3D.AxisAngleRotation3D(new M3D.Vector3D(0, 0, 1), thetaOutDeg)));
                tg.Children.Add(new M3D.TranslateTransform3D(-cx2, -cy2, p.BaseOffset.Z + ez));
                p.Node.Transform = tg;
            }
            else if (p.AnimGroup == 8)
            {
                var tg = new M3D.Transform3DGroup();
                tg.Children.Add(new M3D.RotateTransform3D(new M3D.AxisAngleRotation3D(new M3D.Vector3D(0, 0, 1), thetaOutDeg)));
                tg.Children.Add(new M3D.TranslateTransform3D(0, 0, ez));
                p.Node.Transform = tg;
            }
        }
    }

    // ---------- fare / kamera ----------
    void WpfEvents()
    {
        vp.MouseDown += (s, e) =>
        {
            vp.Focus();
            if (e.ChangedButton == WPF.Input.MouseButton.Left && measuring) { PickMeasure(e.GetPosition(vp)); return; }
            lastPos = e.GetPosition(vp);
            if (e.ChangedButton == WPF.Input.MouseButton.Middle ||
                (e.ChangedButton == WPF.Input.MouseButton.Left && WPF.Input.Keyboard.IsKeyDown(WPF.Input.Key.LeftShift)))
            { panning = true; }
            else if (e.ChangedButton == WPF.Input.MouseButton.Left) orbiting = true;
            if (panning || orbiting) vp.CaptureMouse();
        };
        vp.MouseUp += (s, e) =>
        {
            if (e.ChangedButton == WPF.Input.MouseButton.Middle || e.ChangedButton == WPF.Input.MouseButton.Left)
            { orbiting = false; panning = false; vp.ReleaseMouseCapture(); }
        };
        vp.MouseMove += (s, e) =>
        {
            var p = e.GetPosition(vp);
            double dx = p.X - lastPos.X, dy = p.Y - lastPos.Y;
            if (orbiting)
            {
                az -= dx * 0.008;
                el = Math.Clamp(el + dy * 0.008, -1.52, 1.52);
                UpdateCam();
            }
            else if (panning) PanScreen(dx, dy);
            if (orbiting || panning) lastPos = p;
        };
        vp.MouseWheel += (s, e) => { dist *= e.Delta > 0 ? 0.9 : 1.1; UpdateCam(); };
    }

    void PanScreen(double dx, double dy)
    {
        var look = cam.LookDirection; if (look.LengthSquared < 1e-12) return;
        look.Normalize();
        var up = new M3D.Vector3D(0, 0, 1);
        var right = M3D.Vector3D.CrossProduct(look, up);
        if (right.LengthSquared < 1e-12) right = new M3D.Vector3D(1, 0, 0); else right.Normalize();
        up = M3D.Vector3D.CrossProduct(right, look); up.Normalize();
        double k = dist * 0.0016;
        target = new M3D.Point3D(
            target.X - (right.X * dx - up.X * dy) * k,
            target.Y - (right.Y * dx - up.Y * dy) * k,
            target.Z - (right.Z * dx - up.Z * dy) * k);
        UpdateCam();
    }

    void UpdateCam()
    {
        var pos = new M3D.Point3D(
            target.X + dist * Math.Cos(el) * Math.Cos(az),
            target.Y + dist * Math.Cos(el) * Math.Sin(az),
            target.Z + dist * Math.Sin(el));
        cam.Position = pos;
        cam.LookDirection = target - pos;
        cam.UpDirection = new M3D.Vector3D(0, 0, 1);
        key.Direction = target - pos;
    }

    void FitView()
    {
        double x0 = 1e18, y0 = 1e18, z0 = 1e18, x1 = -1e18, y1 = -1e18, z1 = -1e18;
        bool any = false;
        foreach (var pa in parts)
        {
            if (!pa.OnScene) continue;
            var xf = pa.Node.Transform;
            foreach (var v0 in pa.Mesh.Positions)
            {
                var v = xf != null ? xf.Transform(v0) : v0;
                any = true;
                x0 = Math.Min(x0, v.X); y0 = Math.Min(y0, v.Y); z0 = Math.Min(z0, v.Z);
                x1 = Math.Max(x1, v.X); y1 = Math.Max(y1, v.Y); z1 = Math.Max(z1, v.Z);
            }
        }
        if (!any) return;
        target = new M3D.Point3D((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        double r = Math.Max(1e-3, Math.Max(x1 - x0, Math.Max(y1 - y0, z1 - z0)) / 2);
        dist = r * 2.8;
        UpdateCam();
    }

    // ---------- parca yonetimi ----------
    void DoOpen()
    {
        using var d = new OpenFileDialog { Filter = "STL dosyalari (*.stl)|*.stl|Tum dosyalar (*.*)|*.*", Multiselect = true };
        if (d.ShowDialog(this) != DialogResult.OK) return;
        foreach (var f in d.FileNames) AddStl(f);
        FitView();
    }

    public void AddStl(string path, double dx = 0)
    {
        try
        {
            var tris = StlIO.ReadTriangles(path);
            if (tris.Count == 0) { Say("STL bos/okunamadi: " + path); return; }
            var p = new Part
            {
                Name = Path.GetFileNameWithoutExtension(path),
                Color = Palette[partSeq++ % Palette.Length],
                BaseOffset = new Pt3(dx, 0, 0),
            };
            var mg = p.Mesh;
            foreach (var t in tris)
            {
                var n = M3D.Vector3D.CrossProduct(t[1] - t[0], t[2] - t[0]);
                if (n.LengthSquared > 1e-18) n.Normalize(); else n = new M3D.Vector3D(0, 0, 1);
                foreach (var v in t) { mg.Positions.Add(v); mg.Normals.Add(n); }
            }
            mg.Freeze();
            p.Geo.Geometry = mg;
            ApplyMaterial(p);
            p.Node.Content = p.Geo;
            p.Node.Transform = new M3D.TranslateTransform3D(dx, 0, 0);
            Show(p, true);
            parts.Add(p);
            lst.Items.Add(p.Name);
            lst.SelectedIndex = lst.Items.Count - 1;
        }
        catch (Exception ex) { Say("STL okuma hatasi: " + ex.Message); }
    }

    void Show(Part p, bool on)
    {
        if (on && !p.OnScene) { vp.Children.Add(p.Node); p.OnScene = true; }
        else if (!on && p.OnScene) { vp.Children.Remove(p.Node); p.OnScene = false; }
    }

    void ApplyMaterial(Part p)
    {
        var c = Med.Color.FromArgb((byte)Math.Round(p.Opacity * 255), p.Color.R, p.Color.G, p.Color.B);
        var grp = new M3D.MaterialGroup
        {
            Children =
            {
                new M3D.DiffuseMaterial(new Med.SolidColorBrush(c)),
                new M3D.SpecularMaterial(new Med.SolidColorBrush(Med.Colors.White), 35),
            }
        };
        p.Geo.Material = grp;
        p.Geo.BackMaterial = grp;
    }

    void SetOpacity(double o)
    {
        var p = Selected();
        if (p == null) { Say("Once parca sec."); return; }
        p.Opacity = o; ApplyMaterial(p);
        Say($"{p.Name}: opaklik %{o * 100:0}");
    }

    Part? Selected() => lst.SelectedIndex >= 0 && lst.SelectedIndex < parts.Count ? parts[lst.SelectedIndex] : null;

    void ShowOnlySelected()
    {
        var sel = Selected();
        if (sel == null) { Say("Once parca sec."); return; }
        foreach (var p in parts) Show(p, p == sel);
        FitView();
        Say("Izole: " + sel.Name);
    }

    void DeleteSelected()
    {
        int i = lst.SelectedIndex;
        if (i < 0 || i >= parts.Count) return;
        Show(parts[i], false);
        parts.RemoveAt(i);
        lst.Items.RemoveAt(i);
        FitView();
    }

    // ---------- olcu ----------
    void PickMeasure(WPF.Point screen)
    {
        var hit = HitAtVertex(screen);
        if (hit == null) { Say("Yuzey bulunamadi - modelin uzerine tikla."); return; }
        if (pending.Count == 0) { pending.Add(hit.Value); AddDot(hit.Value); Say("Olcu: ikinci tepe noktasini tikla."); return; }
        var a = pending[0]; var b = hit.Value;
        double len = (b - a).Length;
        AddDot(b); AddStick(a, b);
        measCount++;
        Say($"Olcu #{measCount}: {len.ToString("0.###", CultureInfo.InvariantCulture)} mm");
        pending.Clear();
    }

    M3D.Point3D? HitAtVertex(WPF.Point screen)
    {
        M3D.Point3D found = new(double.NaN, 0, 0);
        Med.VisualTreeHelper.HitTest(vp, null, r =>
        {
            if (r is M3D.RayMeshGeometry3DHitTestResult mh && mh.MeshHit != null && !double.IsNaN(mh.PointHit.X))
            {
                var pos = mh.MeshHit.Positions;
                var xf = mh.VisualHit is M3D.ModelVisual3D mv ? mv.Transform : null;
                var worldHit = xf != null ? xf.Transform(mh.PointHit) : mh.PointHit;
                double best = double.MaxValue;
                foreach (int idx in new[] { mh.VertexIndex1, mh.VertexIndex2, mh.VertexIndex3 })
                {
                    if (idx < 0 || idx >= pos.Count) continue;
                    var v = xf != null ? xf.Transform(pos[idx]) : pos[idx];
                    double d = (v - worldHit).LengthSquared;
                    if (d < best) { best = d; found = v; }
                }
                return Med.HitTestResultBehavior.Stop;
            }
            return Med.HitTestResultBehavior.Continue;
        }, new Med.PointHitTestParameters(screen));
        return double.IsNaN(found.X) ? null : found;
    }

    void AddDot(M3D.Point3D c)
    {
        double r = dist * 0.004;
        markerHost.Children.Add(new M3D.ModelVisual3D { Content = MeshPrims.Sphere(c, Math.Max(0.05, r), Med.Colors.Red) });
    }

    void AddStick(M3D.Point3D a, M3D.Point3D b)
    {
        var node = new M3D.ModelVisual3D
        {
            Content = MeshPrims.Cylinder(a, b, Math.Max(0.02, dist * 0.0015), Med.Colors.OrangeRed)
        };
        node.Children.Add(new M3D.ModelVisual3D { Content = MeshPrims.Sphere(a, Math.Max(0.05, dist * 0.003), Med.Colors.Red) });
        node.Children.Add(new M3D.ModelVisual3D { Content = MeshPrims.Sphere(b, Math.Max(0.05, dist * 0.003), Med.Colors.Red) });
        markerHost.Children.Add(node);
    }

    void SavePng()
    {
        using var d = new SaveFileDialog { Filter = "PNG (*.png)|*.png", FileName = "cycloreducto_3d.png" };
        if (d.ShowDialog(this) != DialogResult.OK) return;
        int w = (int)vp.ActualWidth, h = (int)vp.ActualHeight;
        if (w <= 0 || h <= 0) { Say("Goruntu henuz cizilmedi."); return; }
        var rtb = new Med.Imaging.RenderTargetBitmap(w, h, 96, 96, Med.PixelFormats.Pbgra32);
        rtb.Render(vp);
        var enc = new Med.Imaging.PngBitmapEncoder();
        enc.Frames.Add(Med.Imaging.BitmapFrame.Create(rtb));
        using var fs = File.Create(d.FileName);
        enc.Save(fs);
        Say("PNG kaydedildi: " + d.FileName);
    }
}

static class StlIO
{
    public static List<M3D.Point3D[]> ReadTriangles(string path)
    {
        var bytes = File.ReadAllBytes(path);
        if (bytes.Length < 5) return new List<M3D.Point3D[]>();
        var head = Encoding.ASCII.GetString(bytes, 0, Math.Min(5, bytes.Length));
        if (head == "solid" && LooksAscii(bytes)) return ReadAscii(bytes);
        return ReadBinary(bytes);
    }

    static bool LooksAscii(byte[] b) =>
        Encoding.ASCII.GetString(b, 0, Math.Min(b.Length, 512)).Contains("facet");

    static List<M3D.Point3D[]> ReadAscii(byte[] b)
    {
        var tris = new List<M3D.Point3D[]>();
        var cur = new List<M3D.Point3D>(3);
        foreach (var raw in Encoding.ASCII.GetString(b).Split('\n'))
        {
            var t = raw.Trim();
            if (t.StartsWith("vertex"))
            {
                var p = t.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
                if (p.Length >= 4 &&
                    double.TryParse(p[1], NumberStyles.Float, CultureInfo.InvariantCulture, out double x) &&
                    double.TryParse(p[2], NumberStyles.Float, CultureInfo.InvariantCulture, out double y) &&
                    double.TryParse(p[3], NumberStyles.Float, CultureInfo.InvariantCulture, out double z))
                    cur.Add(new M3D.Point3D(x, y, z));
            }
            else if (t.StartsWith("endfacet") || t.StartsWith("endsolid"))
            {
                if (cur.Count == 3) tris.Add(cur.ToArray());
                cur.Clear();
            }
        }
        return tris;
    }

    static List<M3D.Point3D[]> ReadBinary(byte[] b)
    {
        var tris = new List<M3D.Point3D[]>();
        if (b.Length < 84) return tris;
        uint n = BitConverter.ToUInt32(b, 80);
        int off = 84;
        for (uint i = 0; i < n && off + 50 <= b.Length; i++, off += 50)
        {
            var t = new M3D.Point3D[3];
            for (int v = 0; v < 3; v++)
            {
                int p = off + 12 + v * 12;
                t[v] = new M3D.Point3D(BitConverter.ToSingle(b, p), BitConverter.ToSingle(b, p + 4), BitConverter.ToSingle(b, p + 8));
            }
            tris.Add(t);
        }
        return tris;
    }
}

static class MeshPrims
{
    public static M3D.Model3D Sphere(M3D.Point3D c, double r, Med.Color col)
    {
        var mg = new M3D.MeshGeometry3D();
        int nLat = 8, nLon = 12;
        var grid = new M3D.Point3D[nLat + 1, nLon + 1];
        for (int i = 0; i <= nLat; i++)
            for (int j = 0; j <= nLon; j++)
            {
                double th = Math.PI * i / nLat, ph = 2 * Math.PI * j / nLon;
                grid[i, j] = new M3D.Point3D(c.X + r * Math.Sin(th) * Math.Cos(ph),
                                             c.Y + r * Math.Sin(th) * Math.Sin(ph),
                                             c.Z + r * Math.Cos(th));
            }
        for (int i = 0; i < nLat; i++)
            for (int j = 0; j < nLon; j++)
            {
                AddTri(mg, grid[i, j], grid[i + 1, j], grid[i + 1, j + 1]);
                AddTri(mg, grid[i, j], grid[i + 1, j + 1], grid[i, j + 1]);
            }
        return new M3D.GeometryModel3D(mg, Mat(col));
    }

    public static M3D.Model3D Cylinder(M3D.Point3D a, M3D.Point3D b, double r, Med.Color col)
    {
        var mg = new M3D.MeshGeometry3D();
        var ax = b - a;
        double len = ax.Length;
        if (len < 1e-9) return new M3D.GeometryModel3D(mg, Mat(col));
        var u = ax; u.Normalize();
        var t1 = Math.Abs(u.Z) < 0.9 ? new M3D.Vector3D(0, 0, 1) : new M3D.Vector3D(1, 0, 0);
        var x = M3D.Vector3D.CrossProduct(u, t1); x.Normalize();
        var y = M3D.Vector3D.CrossProduct(u, x);
        int n = 8;
        var ca = new M3D.Point3D[n]; var cb = new M3D.Point3D[n];
        for (int j = 0; j < n; j++)
        {
            double ph = 2 * Math.PI * j / n;
            double cx2 = r * Math.Cos(ph), sy2 = r * Math.Sin(ph);
            var off = new M3D.Vector3D(x.X * cx2 + y.X * sy2, x.Y * cx2 + y.Y * sy2, x.Z * cx2 + y.Z * sy2);
            ca[j] = a + off; cb[j] = b + off;
        }
        for (int j = 0; j < n; j++)
        {
            int k = (j + 1) % n;
            AddTri(mg, ca[j], cb[k], cb[j]);
            AddTri(mg, ca[j], ca[k], cb[k]);
        }
        return new M3D.GeometryModel3D(mg, Mat(col));
    }

    static M3D.Material Mat(Med.Color col) => new M3D.DiffuseMaterial(new Med.SolidColorBrush(col));

    static void AddTri(M3D.MeshGeometry3D mg, M3D.Point3D p0, M3D.Point3D p1, M3D.Point3D p2)
    {
        var n = M3D.Vector3D.CrossProduct(p1 - p0, p2 - p0);
        if (n.LengthSquared > 1e-18) n.Normalize();
        foreach (var p in new[] { p0, p1, p2 }) { mg.Positions.Add(p); mg.Normals.Add(n); }
    }
}
