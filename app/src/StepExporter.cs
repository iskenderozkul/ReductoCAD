using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;

namespace CycloReducto;

public static class StepExporter
{
    sealed class StepWriter
    {
        public readonly StringBuilder Sb = new();
        int _nextId = 10;

        public int Add(string entity)
        {
            int id = _nextId++;
            Sb.Append('#').Append(id).Append(" = ").Append(entity).Append(";\n");
            return id;
        }

        public static string F(double v)
        {
            if (Math.Abs(v) < 1e-11) v = 0.0;
            return v.ToString("0.#######", CultureInfo.InvariantCulture);
        }
    }

    static (long X, long Y, long Z) QKey(Pt3 p) =>
        ((long)Math.Round(p.X * 1e5), (long)Math.Round(p.Y * 1e5), (long)Math.Round(p.Z * 1e5));

    static Pt3 PerpUnit(Pt3 n)
    {
        var t = Math.Abs(n.Z) < 0.9 ? new Pt3(0, 0, 1) : new Pt3(1, 0, 0);
        return Pt3.Cross(t, n).Normalized();
    }

    /// <summary>
    /// Splits a SolidPart's faces into connected closed components (e.g. Zp individual pins in 02_ring_pins).
    /// </summary>
    static List<List<BRepFace>> SplitConnectedShells(IReadOnlyList<BRepFace> faces)
    {
        int n = faces.Count;
        var vertToFaces = new Dictionary<(long, long, long), List<int>>();
        for (int fi = 0; fi < n; fi++)
        {
            void Reg(List<Pt3> loop)
            {
                foreach (var p in loop)
                {
                    var k = QKey(p);
                    if (!vertToFaces.TryGetValue(k, out var list))
                    {
                        list = new List<int>();
                        vertToFaces[k] = list;
                    }
                    list.Add(fi);
                }
            }
            Reg(faces[fi].Outer);
            foreach (var h in faces[fi].Holes) Reg(h);
        }

        var visited = new bool[n];
        var components = new List<List<BRepFace>>();
        var q = new Queue<int>();

        for (int i = 0; i < n; i++)
        {
            if (visited[i]) continue;
            visited[i] = true;
            q.Enqueue(i);
            var comp = new List<BRepFace>();
            while (q.Count > 0)
            {
                int cur = q.Dequeue();
                comp.Add(faces[cur]);
                void VisitLoop(List<Pt3> loop)
                {
                    foreach (var p in loop)
                    {
                        if (!vertToFaces.TryGetValue(QKey(p), out var adj)) continue;
                        foreach (int nb in adj)
                        {
                            if (!visited[nb]) { visited[nb] = true; q.Enqueue(nb); }
                        }
                    }
                }
                VisitLoop(faces[cur].Outer);
                foreach (var h in faces[cur].Holes) VisitLoop(h);
            }
            components.Add(comp);
        }
        return components;
    }

    static List<int> EmitPartBodies(
        StepWriter s,
        SolidPart part,
        Pt3 translation)
    {
        var vertMap = new Dictionary<(long, long, long), (int VpId, int CpId, Pt3 Pt)>();
        var edgeMap = new Dictionary<(int, int), (int EdgeCurveId, int A, int B)>();

        int GetVertex(Pt3 raw)
        {
            var p = raw + translation;
            var k = QKey(p);
            if (vertMap.TryGetValue(k, out var info)) return info.VpId;
            int cp = s.Add($"CARTESIAN_POINT('',({StepWriter.F(p.X)},{StepWriter.F(p.Y)},{StepWriter.F(p.Z)}))");
            int vp = s.Add($"VERTEX_POINT('',#{cp})");
            vertMap[k] = (vp, cp, p);
            return vp;
        }

        // Map from vpId back to cpId & Pt3
        var vpLookup = new Dictionary<int, (int CpId, Pt3 Pt)>();
        int GetVertexTracked(Pt3 raw)
        {
            var p = raw + translation;
            var k = QKey(p);
            if (vertMap.TryGetValue(k, out var info)) return info.VpId;
            int cp = s.Add($"CARTESIAN_POINT('',({StepWriter.F(p.X)},{StepWriter.F(p.Y)},{StepWriter.F(p.Z)}))");
            int vp = s.Add($"VERTEX_POINT('',#{cp})");
            vertMap[k] = (vp, cp, p);
            vpLookup[vp] = (cp, p);
            return vp;
        }

        int OrientedEdge(int vpA, int vpB)
        {
            var key = vpA < vpB ? (vpA, vpB) : (vpB, vpA);
            if (!edgeMap.TryGetValue(key, out var ec))
            {
                var (cpA, ptA) = vpLookup[vpA];
                var (_, ptB) = vpLookup[vpB];
                var d = (ptB - ptA).Normalized();
                int dir = s.Add($"DIRECTION('',({StepWriter.F(d.X)},{StepWriter.F(d.Y)},{StepWriter.F(d.Z)}))");
                int vec = s.Add($"VECTOR('',#{dir},1.)");
                int line = s.Add($"LINE('',#{cpA},#{vec})");
                int ecId = s.Add($"EDGE_CURVE('',#{vpA},#{vpB},#{line},.T.)");
                ec = (ecId, vpA, vpB);
                edgeMap[key] = ec;
            }
            bool fwd = ec.A == vpA;
            return s.Add($"ORIENTED_EDGE('',*,*,#{ec.EdgeCurveId},.{(fwd ? "T" : "F")}.)");
        }

        int BuildEdgeLoop(IReadOnlyList<Pt3> pts)
        {
            var vps = new List<int>(pts.Count);
            foreach (var p in pts)
            {
                int vp = GetVertexTracked(p);
                if (vps.Count == 0 || vps[^1] != vp) vps.Add(vp);
            }
            if (vps.Count > 1 && vps[^1] == vps[0]) vps.RemoveAt(vps.Count - 1);

            var oes = new List<int>(vps.Count);
            for (int i = 0; i < vps.Count; i++)
            {
                int a = vps[i];
                int b = vps[(i + 1) % vps.Count];
                if (a != b) oes.Add(OrientedEdge(a, b));
            }
            return s.Add($"EDGE_LOOP('',({string.Join(",", oes.Select(x => "#" + x))}))");
        }

        var brepIds = new List<int>();
        var shells = SplitConnectedShells(part.Faces);
        int shellIdx = 0;

        foreach (var shellFaces in shells)
        {
            shellIdx++;
            var faceIds = new List<int>(shellFaces.Count);
            foreach (var f in shellFaces)
            {
                if (f.Outer.Count < 3) continue;
                int outerLoop = BuildEdgeLoop(f.Outer);
                var bounds = new List<int> { s.Add($"FACE_OUTER_BOUND('',#{outerLoop},.T.)") };
                foreach (var h in f.Holes)
                {
                    if (h.Count < 3) continue;
                    int holeLoop = BuildEdgeLoop(h);
                    bounds.Add(s.Add($"FACE_BOUND('',#{holeLoop},.T.)"));
                }

                var origin = f.Outer[0] + translation;
                var n = f.Normal.Normalized();
                var rDir = PerpUnit(n);
                int oCp = s.Add($"CARTESIAN_POINT('',({StepWriter.F(origin.X)},{StepWriter.F(origin.Y)},{StepWriter.F(origin.Z)}))");
                int nDir = s.Add($"DIRECTION('',({StepWriter.F(n.X)},{StepWriter.F(n.Y)},{StepWriter.F(n.Z)}))");
                int xDir = s.Add($"DIRECTION('',({StepWriter.F(rDir.X)},{StepWriter.F(rDir.Y)},{StepWriter.F(rDir.Z)}))");
                int ax = s.Add($"AXIS2_PLACEMENT_3D('',#{oCp},#{nDir},#{xDir})");
                int plane = s.Add($"PLANE('',#{ax})");
                faceIds.Add(s.Add($"ADVANCED_FACE('',({string.Join(",", bounds.Select(x => "#" + x))}),#{plane},.T.)"));
            }

            if (faceIds.Count == 0) continue;
            int closedShell = s.Add($"CLOSED_SHELL('',({string.Join(",", faceIds.Select(x => "#" + x))}))");
            string bodyName = shells.Count > 1 ? $"{part.FileSlug}_{shellIdx}" : part.FileSlug;
            brepIds.Add(s.Add($"MANIFOLD_SOLID_BREP('{bodyName}',#{closedShell})"));
        }

        // unused local suppressor
        _ = (Func<Pt3, int>)GetVertex;
        return brepIds;
    }

    public static void WritePartStep(string path, SolidPart part)
    {
        WriteStepCore(path, part.FileSlug, part.DisplayName, new[] { (part, new Pt3(0, 0, 0)) });
    }

    public static void WriteAssemblyStep(string path, Assembly3D asm)
    {
        var items = asm.Parts.Select(p => (p, p.AssembledOffset)).ToArray();
        WriteStepCore(path, "cycloidal_assembly", "CycloReducto 2.0 Full Reducer Assembly", items);
    }

    static string CleanAscii(string s) =>
        new string((s ?? "").Replace("°", " deg").Where(c => c >= 32 && c <= 126).ToArray());

    static void WriteStepCore(
        string path,
        string prodId,
        string prodName,
        IReadOnlyList<(SolidPart Part, Pt3 Offset)> parts)
    {
        var s = new StepWriter();
        string fileName = CleanAscii(Path.GetFileName(path));
        prodId = CleanAscii(prodId);
        prodName = CleanAscii(prodName);

        s.Sb.Append("ISO-10303-21;\nHEADER;\n");
        s.Sb.Append($"FILE_DESCRIPTION(('CycloReducto 2.0 - {prodName} - EDUCATIONAL/PRELIMINARY ONLY, NO LIABILITY'),'2;1');\n");
        s.Sb.Append($"FILE_NAME('{fileName}','{DateTime.UtcNow:yyyy-MM-ddTHH:mm:ss}',('Dr. Iskender OZKUL 2026'),('CycloReducto 2.0'),'CycloReducto 2.0','CycloReducto 2.0','');\n");
        s.Sb.Append("FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 }'));\nENDSEC;\nDATA;\n");

        int appCtx = s.Add("APPLICATION_CONTEXT('core data for automotive mechanical design processes')");
        s.Add($"APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,#{appCtx})");
        int prodCtx = s.Add($"PRODUCT_CONTEXT('',#{appCtx},'mechanical')");
        int prod = s.Add($"PRODUCT('{prodId}','{prodName}','',(#{prodCtx}))");
        int pdForm = s.Add($"PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE('','',#{prod},.NOT_KNOWN.)");
        int pdCtx = s.Add($"PRODUCT_DEFINITION_CONTEXT('part definition',#{appCtx},'design')");
        int pd = s.Add($"PRODUCT_DEFINITION('design','',#{pdForm},#{pdCtx})");
        int pds = s.Add($"PRODUCT_DEFINITION_SHAPE('','',#{pd})");

        int lenU = s.Add("(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))");
        int angU = s.Add("(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))");
        int solU = s.Add("(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())");
        int unc = s.Add($"UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-06),#{lenU},'distance_accuracy_value','confusion accuracy')");
        int geoCtx = s.Add($"(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#{unc}))GLOBAL_UNIT_ASSIGNED_CONTEXT((#{lenU},#{angU},#{solU}))REPRESENTATION_CONTEXT('ID1','3D'))");

        int oPt = s.Add("CARTESIAN_POINT('',(0.,0.,0.))");
        int zD = s.Add("DIRECTION('',(0.,0.,1.))");
        int xD = s.Add("DIRECTION('',(1.,0.,0.))");
        int rootAx = s.Add($"AXIS2_PLACEMENT_3D('',#{oPt},#{zD},#{xD})");

        var allBrepIds = new List<int>();
        foreach (var (part, offset) in parts)
        {
            allBrepIds.AddRange(EmitPartBodies(s, part, offset));
        }

        var repItems = new List<int> { rootAx };
        repItems.AddRange(allBrepIds);
        int abr = s.Add($"ADVANCED_BREP_SHAPE_REPRESENTATION('',({string.Join(",", repItems.Select(x => "#" + x))}),#{geoCtx})");
        s.Add($"SHAPE_DEFINITION_REPRESENTATION(#{pds},#{abr})");

        s.Sb.Append("ENDSEC;\nEND-ISO-10303-21;\n");
        File.WriteAllText(path, s.Sb.ToString(), Encoding.ASCII);
    }
}
