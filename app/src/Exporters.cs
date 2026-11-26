using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;

namespace CycloReducto;

public static class Exporters
{
    static string F(double v) => v.ToString("0.######", CultureInfo.InvariantCulture);

    // =========================================================================
    // Binary STL Writer (compact, industry standard, supports multi-part merge)
    // =========================================================================
    public static void WriteStlBinary(string path, Mesh3D mesh, string headerText = "CycloReducto 2.0")
    {
        using var fs = File.Create(path);
        using var bw = new BinaryWriter(fs);

        var header = new byte[80];
        var bytes = Encoding.ASCII.GetBytes(headerText);
        Array.Copy(bytes, header, Math.Min(bytes.Length, 80));
        bw.Write(header);

        // Filter non-degenerate triangles
        var valid = new List<(Tri3 Tri, Pt3 Nrm)>(mesh.Triangles.Count);
        foreach (var t in mesh.Triangles)
        {
            var c = Pt3.Cross(t.B - t.A, t.C - t.A);
            double len = c.Length;
            if (len < 1e-12) continue;
            valid.Add((t, new Pt3(c.X / len, c.Y / len, c.Z / len)));
        }

        bw.Write((uint)valid.Count);
        foreach (var (t, n) in valid)
        {
            bw.Write((float)n.X); bw.Write((float)n.Y); bw.Write((float)n.Z);
            bw.Write((float)t.A.X); bw.Write((float)t.A.Y); bw.Write((float)t.A.Z);
            bw.Write((float)t.B.X); bw.Write((float)t.B.Y); bw.Write((float)t.B.Z);
            bw.Write((float)t.C.X); bw.Write((float)t.C.Y); bw.Write((float)t.C.Z);
            bw.Write((ushort)0);
        }
    }

    public static void WriteAssemblyStl(string path, Assembly3D asm)
    {
        var merged = new Mesh3D();
        foreach (var p in asm.Parts)
        {
            var xf = p.Mesh.Translated(p.AssembledOffset.X, p.AssembledOffset.Y, p.AssembledOffset.Z);
            merged.Triangles.AddRange(xf.Triangles);
        }
        WriteStlBinary(path, merged, "CycloReducto 2.0 Full Assembly");
    }

    // =========================================================================
    // AutoCAD R12 DXF Writer (multi-layer with color table)
    // =========================================================================
    static void BeginDxf(StringBuilder sb, params (string Name, int Color)[] layers)
    {
        sb.Append("0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n");
        sb.Append("0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n").Append(layers.Length).Append('\n');
        foreach (var (name, col) in layers)
        {
            sb.Append("0\nLAYER\n2\n").Append(name).Append("\n70\n0\n62\n").Append(col).Append("\n6\nCONTINUOUS\n");
        }
        sb.Append("0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n");
    }

    static void EndDxf(StringBuilder sb, string path)
    {
        sb.Append("0\nENDSEC\n0\nEOF\n");
        File.WriteAllText(path, sb.ToString(), Encoding.ASCII);
    }

    static void DxfCircle(StringBuilder sb, string layer, double x, double y, double r)
    {
        sb.Append("0\nCIRCLE\n8\n").Append(layer)
          .Append("\n10\n").Append(F(x))
          .Append("\n20\n").Append(F(y))
          .Append("\n30\n0\n40\n").Append(F(r)).Append('\n');
    }

    static void DxfLine(StringBuilder sb, string layer, double x1, double y1, double x2, double y2)
    {
        sb.Append("0\nLINE\n8\n").Append(layer)
          .Append("\n10\n").Append(F(x1)).Append("\n20\n").Append(F(y1)).Append("\n30\n0")
          .Append("\n11\n").Append(F(x2)).Append("\n21\n").Append(F(y2)).Append("\n31\n0\n");
    }

    static void DxfPolyline(StringBuilder sb, string layer, double[] xs, double[] ys)
    {
        sb.Append("0\nPOLYLINE\n8\n").Append(layer).Append("\n66\n1\n70\n1\n");
        for (int i = 0; i < xs.Length; i++)
        {
            sb.Append("0\nVERTEX\n8\n").Append(layer)
              .Append("\n10\n").Append(F(xs[i]))
              .Append("\n20\n").Append(F(ys[i])).Append('\n');
        }
        sb.Append("0\nSEQEND\n8\n").Append(layer).Append('\n');
    }

    static void DxfPolyline(StringBuilder sb, string layer, IReadOnlyList<Pt2> pts)
    {
        sb.Append("0\nPOLYLINE\n8\n").Append(layer).Append("\n66\n1\n70\n1\n");
        for (int i = 0; i < pts.Count; i++)
        {
            sb.Append("0\nVERTEX\n8\n").Append(layer)
              .Append("\n10\n").Append(F(pts[i].X))
              .Append("\n20\n").Append(F(pts[i].Y)).Append('\n');
        }
        sb.Append("0\nSEQEND\n8\n").Append(layer).Append('\n');
    }

    public static void WriteDiscDxf(string path, DesignInput inp, DesignResult r, bool isDisc2)
    {
        var sb = new StringBuilder();
        BeginDxf(sb,
            ("DISK_PROFILE", 7),
            ("CENTER_BORE", 1),
            ("OUTPUT_HOLES", 3),
            ("PITCH_CIRCLES", 8),
            ("CENTERLINES", 9));

        DxfPolyline(sb, "DISK_PROFILE", isDisc2 ? r.Disc2ProfileX : r.ProfileX, isDisc2 ? r.Disc2ProfileY : r.ProfileY);
        DxfCircle(sb, "CENTER_BORE", 0, 0, r.BoreRadius);
        DxfCircle(sb, "PITCH_CIRCLES", 0, 0, inp.OutputPitchRadius_mm);

        var holes = isDisc2 ? r.Disc2Holes : r.Disc1Holes;
        foreach (var h in holes)
            DxfCircle(sb, "OUTPUT_HOLES", h.CenterX, h.CenterY, h.Radius);

        double cross = r.TipRadius + 4.0;
        DxfLine(sb, "CENTERLINES", -cross, 0, cross, 0);
        DxfLine(sb, "CENTERLINES", 0, -cross, 0, cross);
        EndDxf(sb, path);
    }

    public static void WriteHousingBaseDxf(string path, DesignInput inp, DesignResult r)
    {
        var sb = new StringBuilder();
        BeginDxf(sb,
            ("HOUSING_OD", 7),
            ("SCALLOPED_WALL", 4),
            ("RING_PINS", 5),
            ("MOTOR_MOUNT", 2),
            ("CASING_BOLTS", 6),
            ("CENTER_BORE", 1));

        DxfCircle(sb, "HOUSING_OD", 0, 0, r.HousingOuterR);
        double wallInR = Math.Max(r.TipRadius + r.e + 0.5, r.Rw - 0.15 * r.rp);
        DxfPolyline(sb, "SCALLOPED_WALL", Poly2D.ScallopedRing(r.Rw, r.rp + 0.25, r.Zp, wallInR, true));

        for (int j = 0; j < r.Zp; j++)
        {
            double a = 2.0 * Math.PI * j / r.Zp;
            DxfCircle(sb, "RING_PINS", r.Rw * Math.Cos(a), r.Rw * Math.Sin(a), r.rp);
        }

        double shaftClearR = Math.Max(inp.InputShaftDia_mm * 0.5 + 1.2, 4.0);
        DxfCircle(sb, "CENTER_BORE", 0, 0, shaftClearR);
        DxfCircle(sb, "MOTOR_MOUNT", 0, 0, inp.MotorMount.PilotDia_mm * 0.5 + 0.15);

        if (inp.MotorMount.IsSquarePattern)
        {
            double h = inp.MotorMount.BoltSpacing_mm * 0.5;
            double br = inp.MotorMount.BoltHoleDia_mm * 0.5;
            DxfCircle(sb, "MOTOR_MOUNT", h, h, br);
            DxfCircle(sb, "MOTOR_MOUNT", -h, h, br);
            DxfCircle(sb, "MOTOR_MOUNT", -h, -h, br);
            DxfCircle(sb, "MOTOR_MOUNT", h, -h, br);
        }
        else
        {
            int cnt = Math.Max(3, inp.MotorMount.BoltCount);
            double rad = inp.MotorMount.BoltSpacing_mm * 0.5;
            double br = inp.MotorMount.BoltHoleDia_mm * 0.5;
            for (int i = 0; i < cnt; i++)
            {
                double a = 2.0 * Math.PI * i / cnt + Math.PI / cnt;
                DxfCircle(sb, "MOTOR_MOUNT", rad * Math.Cos(a), rad * Math.Sin(a), br);
            }
        }

        int cbCnt = Math.Max(4, inp.HousingBoltCount);
        for (int i = 0; i < cbCnt; i++)
        {
            double a = 2.0 * Math.PI * i / cbCnt + Math.PI / cbCnt;
            DxfCircle(sb, "CASING_BOLTS", r.HousingBoltCircleR * Math.Cos(a), r.HousingBoltCircleR * Math.Sin(a), inp.HousingBoltDia_mm * 0.5);
        }

        EndDxf(sb, path);
    }

    public static void WriteCoverDxf(string path, DesignInput inp, DesignResult r)
    {
        var sb = new StringBuilder();
        BeginDxf(sb,
            ("HOUSING_OD", 7),
            ("OUTPUT_BEARING_SEAT", 3),
            ("RING_PIN_SOCKETS", 5),
            ("CASING_BOLTS", 6));

        DxfCircle(sb, "HOUSING_OD", 0, 0, r.HousingOuterR);
        DxfCircle(sb, "OUTPUT_BEARING_SEAT", 0, 0, inp.OutputBearing.OD * 0.5 + 0.05);
        DxfCircle(sb, "OUTPUT_BEARING_SEAT", 0, 0, inp.OutputBearing.OD * 0.5 - 1.5);

        for (int j = 0; j < r.Zp; j++)
        {
            double a = 2.0 * Math.PI * j / r.Zp;
            DxfCircle(sb, "RING_PIN_SOCKETS", r.Rw * Math.Cos(a), r.Rw * Math.Sin(a), r.rp + 0.05);
        }
        int cbCnt = Math.Max(4, inp.HousingBoltCount);
        for (int i = 0; i < cbCnt; i++)
        {
            double a = 2.0 * Math.PI * i / cbCnt + Math.PI / cbCnt;
            DxfCircle(sb, "CASING_BOLTS", r.HousingBoltCircleR * Math.Cos(a), r.HousingBoltCircleR * Math.Sin(a), inp.HousingBoltDia_mm * 0.5);
        }
        EndDxf(sb, path);
    }

    public static void WriteCarrierDxf(string path, DesignInput inp, DesignResult r)
    {
        var sb = new StringBuilder();
        BeginDxf(sb,
            ("CARRIER_OD", 7),
            ("OUTPUT_PINS", 3),
            ("OUTPUT_MOUNT_BOLTS", 2),
            ("CENTER_BORE", 1));

        double hubR = Math.Min(r.CarrierFlangeR - 0.5, inp.OutputBearing.Bore * 0.5);
        double centerPilotBoreR = Math.Max(4.0, Math.Min(hubR - 3.0, inp.InputShaftDia_mm * 0.5 + r.e + 1.5));

        DxfCircle(sb, "CARRIER_OD", 0, 0, r.CarrierFlangeR);
        DxfCircle(sb, "CARRIER_OD", 0, 0, hubR);
        DxfCircle(sb, "CENTER_BORE", 0, 0, centerPilotBoreR);

        int nOut = Math.Max(3, inp.OutputPinCount);
        for (int m = 0; m < nOut; m++)
        {
            double g = 2.0 * Math.PI * m / nOut;
            DxfCircle(sb, "OUTPUT_PINS", inp.OutputPitchRadius_mm * Math.Cos(g), inp.OutputPitchRadius_mm * Math.Sin(g), inp.OutputPinDia_mm * 0.5);
        }

        double mountBoltR = (centerPilotBoreR + hubR) * 0.5;
        if (hubR - centerPilotBoreR >= 6.0)
        {
            for (int k = 0; k < 4; k++)
            {
                double a = 2.0 * Math.PI * k / 4.0 + Math.PI * 0.25;
                DxfCircle(sb, "OUTPUT_MOUNT_BOLTS", mountBoltR * Math.Cos(a), mountBoltR * Math.Sin(a), 1.7);
            }
        }
        EndDxf(sb, path);
    }

    public static void WriteAssemblyDxf(string path, DesignInput inp, DesignResult r)
    {
        var sb = new StringBuilder();
        BeginDxf(sb,
            ("HOUSING", 8),
            ("RING_PINS", 5),
            ("DISC_1", 2),
            ("DISC_2", 3),
            ("OUTPUT_PINS", 6),
            ("SHAFT", 1));

        DxfCircle(sb, "HOUSING", 0, 0, r.HousingOuterR);
        for (int j = 0; j < r.Zp; j++)
        {
            double a = 2.0 * Math.PI * j / r.Zp;
            DxfCircle(sb, "RING_PINS", r.Rw * Math.Cos(a), r.Rw * Math.Sin(a), r.rp);
        }

        // Disc 1 shifted (+e, 0)
        var d1x = r.ProfileX.Select(x => x + r.e).ToArray();
        DxfPolyline(sb, "DISC_1", d1x, r.ProfileY);
        DxfCircle(sb, "DISC_1", r.e, 0, r.BoreRadius);
        foreach (var h in r.Disc1Holes)
            DxfCircle(sb, "DISC_1", h.CenterX + r.e, h.CenterY, h.Radius);

        if (inp.DualDisc)
        {
            var d2x = r.Disc2ProfileX.Select(x => x - r.e).ToArray();
            DxfPolyline(sb, "DISC_2", d2x, r.Disc2ProfileY);
            DxfCircle(sb, "DISC_2", -r.e, 0, r.BoreRadius);
            foreach (var h in r.Disc2Holes)
                DxfCircle(sb, "DISC_2", h.CenterX - r.e, h.CenterY, h.Radius);
        }

        for (int m = 0; m < inp.OutputPinCount; m++)
        {
            double g = 2.0 * Math.PI * m / inp.OutputPinCount;
            DxfCircle(sb, "OUTPUT_PINS", inp.OutputPitchRadius_mm * Math.Cos(g), inp.OutputPitchRadius_mm * Math.Sin(g), inp.OutputPinDia_mm * 0.5);
        }
        DxfCircle(sb, "SHAFT", 0, 0, inp.InputShaftDia_mm * 0.5);
        EndDxf(sb, path);
    }

    // =========================================================================
    // BOM CSV, Design JSON & Full Package Export
    // =========================================================================
    public static void WriteBomCsv(string path, DesignResult r)
    {
        var sb = new StringBuilder();
        sb.AppendLine($"# {LegalNotice.ShortTr}");
        sb.AppendLine("ItemNo,PartName,Qty,StandardOrMaterial,Dimensions");
        foreach (var b in r.BomItems)
        {
            sb.AppendLine($"{b.ItemNo},\"{b.PartName}\",{b.Qty},\"{b.StandardOrMaterial}\",\"{b.Dimensions}\"");
        }
        File.WriteAllText(path, sb.ToString(), Encoding.UTF8);
    }

    public static void WriteDesignJson(string path, DesignInput inp, DesignResult r)
    {
        var payload = new
        {
            disclaimer = LegalNotice.ShortTr,
            preset = inp.PresetName,
            tandemMode = r.IsTandem,
            totalRatio = r.TotalRatio,
            performance = new { inp.TorqueOut_Nm, inp.N1_rpm, inp.LifeHours, inp.Safety, inp.AppFactor },
            geometry = new
            {
                r.Zp, r.Zc, r.ToothDiff, r.StageRatio, r.Rw, r.e,
                ringPinDia = 2 * r.rp, r.dr, r.ShorteningRatio_K1, r.REN,
                r.MaxAllowedRollerRadius, r.TipRadius, r.RootRadius, r.BoreRadius,
                inp.DualDisc, inp.DiscWidth_mm, inp.SpacerWidth_mm,
                inp.OutputPinCount, inp.OutputPinDia_mm, inp.OutputPitchRadius_mm, r.OutputHoleDia_mm,
                r.InnerWeb_mm, r.OuterWeb_mm, r.AdjacentHoleWeb_mm, r.HousingOuterR, r.TotalHeight_mm
            },
            stage2 = r.IsTandem && r.Stage2 != null ? new
            {
                r.Stage2.Zp, r.Stage2.Zc, r.Stage2.ToothDiff, r.Stage2.StageRatio,
                r.Stage2.Rw, r.Stage2.e, ringPinDia = 2 * r.Stage2.rp
            } : null,
            kinematics = new
            {
                r.KinematicVerified,
                r.Disc1MinPinClearance_mm,
                r.Disc2MinPinClearance_mm,
                r.OutputPinMinClearance_mm
            },
            bearings = new
            {
                center = inp.CenterBearing.Designation,
                output = inp.OutputBearing.Designation,
                roller = inp.UseBearingRollers ? inp.RollerBearing.Designation : "DIN 6325 Dowel"
            }
        };
        var json = JsonSerializer.Serialize(payload, new JsonSerializerOptions { WriteIndented = true });
        File.WriteAllText(path, json, Encoding.UTF8);
    }

    /// <summary>
    /// Exports the complete CAD + engineering package: STL (per-part + full assembly),
    /// STEP AP214 (per-part + full assembly), multi-layer DXFs, engineering report, BOM CSV, and JSON.
    /// </summary>
    public static List<string> ExportAll(string outDir, Assembly3D asm)
    {
        Directory.CreateDirectory(outDir);
        string stlDir = Path.Combine(outDir, "stl");
        string stepDir = Path.Combine(outDir, "step");
        string dxfDir = Path.Combine(outDir, "dxf");
        Directory.CreateDirectory(stlDir);
        Directory.CreateDirectory(stepDir);
        Directory.CreateDirectory(dxfDir);

        var written = new List<string>();
        var inp = asm.Input;
        var r = asm.Result;

        // Per-part STL & STEP
        foreach (var part in asm.Parts)
        {
            string stlPath = Path.Combine(stlDir, part.FileSlug + ".stl");
            WriteStlBinary(stlPath, part.Mesh, $"CycloReducto 2.0 - {part.FileSlug}");
            written.Add(stlPath);

            string stepPath = Path.Combine(stepDir, part.FileSlug + ".step");
            StepExporter.WritePartStep(stepPath, part);
            written.Add(stepPath);
        }

        // Full Assembly STL & STEP
        string asmStl = Path.Combine(stlDir, "00_full_assembly.stl");
        WriteAssemblyStl(asmStl, asm);
        written.Add(asmStl);

        string asmStep = Path.Combine(stepDir, "00_full_assembly.step");
        StepExporter.WriteAssemblyStep(asmStep, asm);
        written.Add(asmStep);

        // Multi-layer DXFs
        var r1 = r.IsTandem && r.Stage1 != null ? r.Stage1 : r;
        var r2 = r.IsTandem && r.Stage2 != null ? r.Stage2 : r;
        var inp2 = r.IsTandem && r.Stage2Input != null ? r.Stage2Input : inp;

        void AddDxf(string name, Action<string> writeFn)
        {
            string p = Path.Combine(dxfDir, name);
            writeFn(p);
            written.Add(p);
        }

        AddDxf("03_cycloidal_disc_1.dxf", p => WriteDiscDxf(p, inp, r1, false));
        if (inp.DualDisc) AddDxf("04_cycloidal_disc_2.dxf", p => WriteDiscDxf(p, inp, r1, true));
        if (r.IsTandem)
        {
            AddDxf("13_stage2_disc_1.dxf", p => WriteDiscDxf(p, inp2, r2, false));
            if (inp.Stage2DualDisc) AddDxf("14_stage2_disc_2.dxf", p => WriteDiscDxf(p, inp2, r2, true));
        }
        AddDxf("01_housing_base.dxf", p => WriteHousingBaseDxf(p, inp, r1));
        AddDxf("08_housing_cover.dxf", p => WriteCoverDxf(p, inp2, r2));
        AddDxf("07_output_carrier.dxf", p => WriteCarrierDxf(p, inp2, r2));
        AddDxf("00_assembly_2d.dxf", p => WriteAssemblyDxf(p, inp2, r2));

        // Engineering report, BOM & JSON
        string repPath = Path.Combine(outDir, "report.txt");
        File.WriteAllText(repPath, r.Report, Encoding.UTF8);
        written.Add(repPath);

        string bomPath = Path.Combine(outDir, "bom.csv");
        WriteBomCsv(bomPath, r);
        written.Add(bomPath);

        string jsonPath = Path.Combine(outDir, "design_params.json");
        WriteDesignJson(jsonPath, inp, r);
        written.Add(jsonPath);

        return written;
    }
}
