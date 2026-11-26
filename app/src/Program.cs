using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using System.Windows.Forms;

namespace CycloReducto;

static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        if (args.Length > 0 && args[0] == "--verify")
            return RunVerification();

        if (args.Length > 0 && args[0] == "--cli")
            return RunCli(args);

        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new MainForm());
        return 0;
    }

    static int RunCli(string[] args)
    {
        string presetKey = args.Length > 1 ? args[1].ToLowerInvariant() : "nema17";
        string outDir = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "output_cli");
        for (int i = 1; i < args.Length - 1; i++)
        {
            if (args[i] == "--out") outDir = args[i + 1];
        }

        DesignInput inp = presetKey switch
        {
            "nema23" => Presets.Nema23_19to1(),
            "industrial" => Presets.IndustrialBearing_11to1(),
            "duallobe" => Presets.DualLobe_12to1(),
            "oddpin" => Presets.OddPin_12to1(),
            "tandem" => Presets.Tandem_165to1(),
            _ => Presets.Nema17_29to1()
        };

        var r = Engine.Compute(inp);
        var asm = GeometryBuilder.BuildAssembly(inp, r);
        var files = Exporters.ExportAll(outDir, asm);

        Console.WriteLine(r.Report);
        Console.WriteLine("BOM:");
        foreach (var b in r.BomItems)
            Console.WriteLine($"  #{b.ItemNo} {b.PartName} x{b.Qty} [{b.StandardOrMaterial}] {b.Dimensions}");
        Console.WriteLine($"Exported {files.Count} files to {outDir}");
        return r.Checks.All(c => c.Ok) ? 0 : 1;
    }

    static int RunVerification()
    {
        Console.WriteLine("=== CYCLOREDUCTO 2.0 AUTOMATED VERIFICATION ===");
        bool allOk = true;
        string tmpRoot = Path.Combine(Path.GetTempPath(), "cycloreducto_verify_" + Guid.NewGuid().ToString("N")[..8]);

        try
        {
            foreach (var inp in Presets.AllPresets())
            {
                Console.WriteLine($"\n--- Preset: {inp.PresetName} ---");
                var r = Engine.Compute(inp);
                var asm = GeometryBuilder.BuildAssembly(inp, r);

                Console.WriteLine($"  Kinematics: Disc1MinClr={r.Disc1MinPinClearance_mm:0.####} mm, Disc2MinClr={r.Disc2MinPinClearance_mm:0.####} mm, OutPinClr={r.OutputPinMinClearance_mm:0.####} mm");
                foreach (var c in r.Checks.Where(x => !x.Ok))
                {
                    Console.WriteLine($"  [FAIL CHECK] {c}");
                    allOk = false;
                }

                foreach (var part in asm.Parts)
                {
                    var mv = MeshValidator.Validate(part.FileSlug, part.Mesh);
                    string tag = mv.IsWatertight ? "PASS" : "FAIL";
                    Console.WriteLine($"  [{tag}] {mv.PartName,-22} tris={mv.TriangleCount,6} open={mv.OpenEdges} nonMan={mv.NonManifoldEdges} degen={mv.DegenerateTriangles} vol={mv.SignedVolume_mm3:0.1}");
                    if (!mv.IsWatertight) allOk = false;
                }

                string pDir = Path.Combine(tmpRoot, inp.Pins.ToString() + "_" + inp.ToothDiff);
                var files = Exporters.ExportAll(pDir, asm);
                foreach (var sf in files.Where(f => f.EndsWith(".step")))
                {
                    if (!ValidateStepBasic(sf, out string err))
                    {
                        Console.WriteLine($"  [FAIL STEP] {Path.GetFileName(sf)}: {err}");
                        allOk = false;
                    }
                }
            }
        }
        finally
        {
            if (Directory.Exists(tmpRoot))
                Directory.Delete(tmpRoot, true);
        }

        Console.WriteLine(allOk ? "\n=== VERIFY RESULT: ALL PASSED ===" : "\n=== VERIFY RESULT: FAILURES DETECTED ===");
        return allOk ? 0 : 1;
    }

    static bool ValidateStepBasic(string path, out string error)
    {
        string text = File.ReadAllText(path);
        if (!text.StartsWith("ISO-10303-21;") || !text.Contains("END-ISO-10303-21;"))
        {
            error = "Missing ISO-10303-21 markers";
            return false;
        }
        if (text.Contains("PLANAR_SURFACE"))
        {
            error = "Contains invalid PLANAR_SURFACE entity";
            return false;
        }
        if (!text.Contains("MANIFOLD_SOLID_BREP") || !text.Contains("CLOSED_SHELL"))
        {
            error = "Missing MANIFOLD_SOLID_BREP or CLOSED_SHELL";
            return false;
        }

        var defIds = new HashSet<int>();
        foreach (Match m in Regex.Matches(text, @"^#(\d+)\s*=", RegexOptions.Multiline))
            defIds.Add(int.Parse(m.Groups[1].Value));

        int dataStart = text.IndexOf("DATA;", StringComparison.Ordinal);
        string dataBody = text[dataStart..];
        foreach (Match m in Regex.Matches(dataBody, @"#(\d+)"))
        {
            int id = int.Parse(m.Groups[1].Value);
            if (!defIds.Contains(id))
            {
                error = $"Unresolved entity reference #{id}";
                return false;
            }
        }
        error = "";
        return true;
    }
}
