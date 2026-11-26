using System;
using System.Collections.Generic;
using System.Linq;

namespace CycloReducto;

public readonly record struct Pt2(double X, double Y)
{
    public static Pt2 operator +(Pt2 a, Pt2 b) => new(a.X + b.X, a.Y + b.Y);
    public static Pt2 operator -(Pt2 a, Pt2 b) => new(a.X - b.X, a.Y - b.Y);
}

public readonly record struct Pt3(double X, double Y, double Z)
{
    public static Pt3 operator +(Pt3 a, Pt3 b) => new(a.X + b.X, a.Y + b.Y, a.Z + b.Z);
    public static Pt3 operator -(Pt3 a, Pt3 b) => new(a.X - b.X, a.Y - b.Y, a.Z - b.Z);
    public static double Dot(Pt3 a, Pt3 b) => a.X * b.X + a.Y * b.Y + a.Z * b.Z;
    public static Pt3 Cross(Pt3 a, Pt3 b) => new(
        a.Y * b.Z - a.Z * b.Y,
        a.Z * b.X - a.X * b.Z,
        a.X * b.Y - a.Y * b.X);
    public double Length => Math.Sqrt(X * X + Y * Y + Z * Z);
    public Pt3 Normalized()
    {
        double l = Length;
        return l > 1e-12 ? new(X / l, Y / l, Z / l) : new(0, 0, 1);
    }
}

public readonly record struct Tri3(Pt3 A, Pt3 B, Pt3 C);

public class Poly2D
{
    public List<Pt2> Outer = new(); // CCW
    public List<List<Pt2>> Holes = new(); // CW

    public static double SignedArea(IReadOnlyList<Pt2> pts)
    {
        double a = 0;
        int n = pts.Count;
        for (int i = 0; i < n; i++)
        {
            var p = pts[i];
            var q = pts[(i + 1) % n];
            a += p.X * q.Y - q.X * p.Y;
        }
        return a * 0.5;
    }

    public static List<Pt2> EnsureWinding(List<Pt2> pts, bool ccw)
    {
        double a = SignedArea(pts);
        if ((ccw && a < 0) || (!ccw && a > 0))
            pts.Reverse();
        return pts;
    }

    public static List<Pt2> Circle(double cx, double cy, double r, int segs, bool ccw)
    {
        var list = new List<Pt2>(segs);
        for (int i = 0; i < segs; i++)
        {
            double a = (ccw ? 1.0 : -1.0) * 2.0 * Math.PI * i / segs;
            list.Add(new Pt2(cx + r * Math.Cos(a), cy + r * Math.Sin(a)));
        }
        return list;
    }

    public static List<Pt2> DShaftCircle(double cx, double cy, double r, double flatDepth, int segs, bool ccw)
    {
        var list = new List<Pt2>(segs);
        double xMax = r - flatDepth;
        for (int i = 0; i < segs; i++)
        {
            double a = (ccw ? 1.0 : -1.0) * 2.0 * Math.PI * i / segs;
            double x = r * Math.Cos(a);
            double y = r * Math.Sin(a);
            if (x > xMax) x = xMax;
            list.Add(new Pt2(cx + x, cy + y));
        }
        return list;
    }

    /// <summary>
    /// Generates a smooth scalloped inner housing ring contour (CW when used as hole, CCW when used as outer)
    /// that cradles Zp ring pins at pitch radius Rw with pocket radius rpPocket.
    /// </summary>
    public static List<Pt2> ScallopedRing(double rw, double rpPocket, int zp, double innerR, bool ccw)
    {
        // Ensure innerR < rw + rpPocket and check where pocket circle intersects innerR circle
        innerR = Math.Min(innerR, rw + rpPocket - 0.15);
        innerR = Math.Max(innerR, rw - rpPocket + 0.15);

        // Law of cosines for intersection angle deltaPhi from pin center ray:
        // innerR^2 = rw^2 + rpPocket^2 - 2*rw*rpPocket*cos(alpha_pin)
        // More directly: point on innerR circle at angle dtheta from pin ray:
        // dist^2 = rw^2 + innerR^2 - 2*rw*innerR*cos(dtheta) = rpPocket^2
        double cosDt = (rw * rw + innerR * innerR - rpPocket * rpPocket) / (2.0 * rw * innerR);
        cosDt = Math.Clamp(cosDt, -0.999, 0.999);
        double dtheta = Math.Acos(cosDt);
        double sector = 2.0 * Math.PI / zp;
        dtheta = Math.Min(dtheta, sector * 0.46);

        var pts = new List<Pt2>(zp * 26);
        int arcSegs = 20;
        int wallSegs = 5;

        for (int j = 0; j < zp; j++)
        {
            double aPin = j * sector;
            double px = rw * Math.Cos(aPin);
            double py = rw * Math.Sin(aPin);

            // Start & end points on innerR around pin j
            double aStart = aPin - dtheta;
            double aEnd = aPin + dtheta;
            var pStart = new Pt2(innerR * Math.Cos(aStart), innerR * Math.Sin(aStart));
            var pEnd = new Pt2(innerR * Math.Cos(aEnd), innerR * Math.Sin(aEnd));

            double ang1 = Math.Atan2(pStart.Y - py, pStart.X - px);
            double ang2 = Math.Atan2(pEnd.Y - py, pEnd.X - px);
            // Sweep along the OUTER side of the pin (through angle aPin)
            double sweep = ang2 - ang1;
            // Normalize sweep to go through aPin (outside rw)
            while (sweep > Math.PI) sweep -= 2.0 * Math.PI;
            while (sweep < -Math.PI) sweep += 2.0 * Math.PI;
            // Midpoint of arc should have radius > innerR
            double midAng = ang1 + sweep * 0.5;
            double midR2 = Math.Pow(px + rpPocket * Math.Cos(midAng), 2) + Math.Pow(py + rpPocket * Math.Sin(midAng), 2);
            if (midR2 < innerR * innerR)
            {
                sweep = sweep > 0 ? sweep - 2.0 * Math.PI : sweep + 2.0 * Math.PI;
            }

            for (int k = 0; k < arcSegs; k++)
            {
                double t = (double)k / arcSegs;
                double ang = ang1 + sweep * t;
                pts.Add(new Pt2(px + rpPocket * Math.Cos(ang), py + rpPocket * Math.Sin(ang)));
            }

            // Inner wall arc to next pin start
            double nextStart = (j + 1) * sector - dtheta;
            for (int k = 0; k < wallSegs; k++)
            {
                double t = (double)k / wallSegs;
                double ang = aEnd + (nextStart - aEnd) * t;
                pts.Add(new Pt2(innerR * Math.Cos(ang), innerR * Math.Sin(ang)));
            }
        }

        return EnsureWinding(pts, ccw);
    }
}

public static class Triangulator2D
{
    static double Cross(Pt2 o, Pt2 a, Pt2 b) => (a.X - o.X) * (b.Y - o.Y) - (a.Y - o.Y) * (b.X - o.X);

    static bool SamePt(Pt2 a, Pt2 b) =>
        Math.Abs(a.X - b.X) < 1e-9 && Math.Abs(a.Y - b.Y) < 1e-9;

    static bool PointInTri(Pt2 p, Pt2 a, Pt2 b, Pt2 c)
    {
        if (SamePt(p, a) || SamePt(p, b) || SamePt(p, c)) return false;
        double c1 = Cross(a, b, p);
        double c2 = Cross(b, c, p);
        double c3 = Cross(c, a, p);
        return c1 >= -1e-10 && c2 >= -1e-10 && c3 >= -1e-10;
    }

    /// <summary>
    /// Bridges all CW holes into the CCW outer polygon using Eberly's horizontal ray-cast method,
    /// then triangulates the resulting simple polygon via robust ear-clipping.
    /// Returns index triples referencing a flat vertex list.
    /// </summary>
    public static (List<Pt2> Verts, List<(int A, int B, int C)> Tris) Triangulate(Poly2D poly)
    {
        var outer = new List<Pt2>(poly.Outer);
        Poly2D.EnsureWinding(outer, true);

        // Sort holes descending by rightmost vertex X
        var holes = poly.Holes
            .Select(h => Poly2D.EnsureWinding(new List<Pt2>(h), false))
            .OrderByDescending(h => h.Max(p => p.X))
            .ToList();

        foreach (var hole in holes)
            outer = BridgeHole(outer, hole);

        var tris = EarClip(outer);
        return (outer, tris);
    }

    static List<Pt2> BridgeHole(List<Pt2> outer, List<Pt2> hole)
    {
        int n = outer.Count;
        int m = hole.Count;

        // Rightmost vertex M of hole
        int hIdx = 0;
        for (int i = 1; i < m; i++)
            if (hole[i].X > hole[hIdx].X || (hole[i].X == hole[hIdx].X && hole[i].Y > hole[hIdx].Y))
                hIdx = i;
        Pt2 M = hole[hIdx];

        // Cast ray (+1, 0) from M to find closest intersection I on outer edges
        double bestX = double.MaxValue;
        int bestEdge = -1;
        Pt2 bestI = M;

        for (int i = 0; i < n; i++)
        {
            Pt2 a = outer[i];
            Pt2 b = outer[(i + 1) % n];
            if ((a.Y <= M.Y && b.Y > M.Y) || (b.Y <= M.Y && a.Y > M.Y))
            {
                double t = (M.Y - a.Y) / (b.Y - a.Y);
                double ix = a.X + t * (b.X - a.X);
                if (ix >= M.X - 1e-10 && ix < bestX)
                {
                    bestX = ix;
                    bestEdge = i;
                    bestI = new Pt2(ix, M.Y);
                }
            }
        }

        // Fallback if ray missed (degenerate horizontal vertex): connect to nearest outer vertex with X >= M.X
        int visIdx;
        if (bestEdge < 0)
        {
            visIdx = 0;
            double minD2 = double.MaxValue;
            for (int i = 0; i < n; i++)
            {
                double d2 = (outer[i].X - M.X) * (outer[i].X - M.X) + (outer[i].Y - M.Y) * (outer[i].Y - M.Y);
                if (d2 < minD2) { minD2 = d2; visIdx = i; }
            }
        }
        else
        {
            Pt2 pA = outer[bestEdge];
            Pt2 pB = outer[(bestEdge + 1) % n];
            visIdx = pA.X >= pB.X ? bestEdge : (bestEdge + 1) % n;
            Pt2 P = outer[visIdx];

            // Check if any reflex vertex of outer lies inside triangle (M, bestI, P)
            // Ensure CCW order of triangle (M, bestI, P) for point-in-tri test
            Pt2 tA = M, tB = bestI, tC = P;
            if (Cross(tA, tB, tC) < 0) (tB, tC) = (tC, tB);

            double bestCos = -2.0;
            int reflexIdx = -1;
            for (int i = 0; i < n; i++)
            {
                if (i == visIdx) continue;
                Pt2 v = outer[i];
                if (v.X < M.X - 1e-10) continue;
                if (PointInTri(v, tA, tB, tC))
                {
                    double dx = v.X - M.X, dy = v.Y - M.Y;
                    double len = Math.Sqrt(dx * dx + dy * dy);
                    if (len < 1e-12) continue;
                    double cosA = dx / len;
                    if (cosA > bestCos)
                    {
                        bestCos = cosA;
                        reflexIdx = i;
                    }
                }
            }
            if (reflexIdx >= 0) visIdx = reflexIdx;
        }

        // Splice hole into outer at visIdx <-> hIdx
        var merged = new List<Pt2>(n + m + 2);
        for (int i = 0; i <= visIdx; i++) merged.Add(outer[i]);
        for (int k = 0; k <= m; k++) merged.Add(hole[(hIdx + k) % m]);
        for (int i = visIdx; i < n; i++) merged.Add(outer[i]);
        return merged;
    }

    static List<(int A, int B, int C)> EarClip(List<Pt2> pts)
    {
        int n = pts.Count;
        var tris = new List<(int, int, int)>(Math.Max(0, n - 2));
        if (n < 3) return tris;

        var idx = new List<int>(n);
        for (int i = 0; i < n; i++) idx.Add(i);

        int guard = 0;
        int iCur = 0;
        int maxGuard = n * n * 2;
        bool relaxed = false;

        while (idx.Count > 3 && guard < maxGuard)
        {
            guard++;
            int cnt = idx.Count;
            iCur %= cnt;
            int prev = idx[(iCur - 1 + cnt) % cnt];
            int curr = idx[iCur];
            int next = idx[(iCur + 1) % cnt];

            Pt2 a = pts[prev], b = pts[curr], c = pts[next];
            double area2 = Cross(a, b, c);
            bool convex = relaxed ? area2 >= -1e-9 : area2 > 1e-11;

            if (convex)
            {
                bool containsAny = false;
                for (int k = 0; k < cnt; k++)
                {
                    int vi = idx[k];
                    if (vi == prev || vi == curr || vi == next) continue;
                    if (PointInTri(pts[vi], a, b, c))
                    {
                        containsAny = true;
                        break;
                    }
                }
                if (!containsAny)
                {
                    if (Math.Abs(area2) > 1e-12)
                        tris.Add((prev, curr, next));
                    idx.RemoveAt(iCur);
                    relaxed = false;
                    continue;
                }
            }

            iCur++;
            if (iCur >= cnt && !relaxed && guard > cnt * 2)
                relaxed = true;
        }

        if (idx.Count == 3)
        {
            double a2 = Cross(pts[idx[0]], pts[idx[1]], pts[idx[2]]);
            if (Math.Abs(a2) > 1e-12)
                tris.Add((idx[0], idx[1], idx[2]));
        }
        return tris;
    }
}

/// <summary>
/// A planar B-Rep face with an outer 3D boundary loop (oriented CCW when viewed from outside normal)
/// and zero or more inner 3D hole loops (oriented CW when viewed from outside normal).
/// </summary>
public class BRepFace
{
    public List<Pt3> Outer = new();
    public List<List<Pt3>> Holes = new();
    public Pt3 Normal;
}

public class Mesh3D
{
    public List<Tri3> Triangles = new();

    public Mesh3D Translated(double dx, double dy, double dz)
    {
        var m = new Mesh3D();
        var off = new Pt3(dx, dy, dz);
        foreach (var t in Triangles)
            m.Triangles.Add(new Tri3(t.A + off, t.B + off, t.C + off));
        return m;
    }

    public Mesh3D Transformed(double dx, double dy, double dz, double rotZ)
    {
        var m = new Mesh3D();
        double cr = Math.Cos(rotZ), sr = Math.Sin(rotZ);
        Pt3 Xf(Pt3 p) => new(cr * p.X - sr * p.Y + dx, sr * p.X + cr * p.Y + dy, p.Z + dz);
        foreach (var t in Triangles)
            m.Triangles.Add(new Tri3(Xf(t.A), Xf(t.B), Xf(t.C)));
        return m;
    }
}

public class SolidPart
{
    public string FileSlug = "";
    public string DisplayName = "";
    public string Material = "";
    public List<BRepFace> Faces = new();
    public Mesh3D Mesh = new();
    public double DefaultR = 140, DefaultG = 170, DefaultB = 200, DefaultOpacity = 1.0;
    public Pt3 AssembledOffset = new(0, 0, 0);
    public double ExplodeZ = 0.0;
    public int AnimationGroup = 0; // 0=fixed, 1=eccentric_shaft, 2=disc1, 3=disc2, 4=output_carrier
}

public class Assembly3D
{
    public List<SolidPart> Parts = new();
    public DesignInput Input = new();
    public DesignResult Result = new();
}

public readonly record struct MeshValidation(
    string PartName,
    int TriangleCount,
    int OpenEdges,
    int NonManifoldEdges,
    int DegenerateTriangles,
    double SignedVolume_mm3)
{
    public bool IsWatertight => TriangleCount > 0 && OpenEdges == 0 && NonManifoldEdges == 0 && DegenerateTriangles == 0 && SignedVolume_mm3 > 0.01;
}

public static class MeshValidator
{
    static (long X, long Y, long Z) Quantize(Pt3 p) =>
        ((long)Math.Round(p.X * 1e5), (long)Math.Round(p.Y * 1e5), (long)Math.Round(p.Z * 1e5));

    public static MeshValidation Validate(string name, Mesh3D mesh)
    {
        var vertMap = new Dictionary<(long, long, long), int>();
        var edgeCounts = new Dictionary<(int, int), int>();
        int degen = 0;
        double vol6 = 0;

        int GetVert(Pt3 p)
        {
            var q = Quantize(p);
            if (!vertMap.TryGetValue(q, out int id))
            {
                id = vertMap.Count;
                vertMap[q] = id;
            }
            return id;
        }

        void AddEdge(int a, int b)
        {
            var key = a < b ? (a, b) : (b, a);
            edgeCounts[key] = edgeCounts.GetValueOrDefault(key) + 1;
        }

        foreach (var t in mesh.Triangles)
        {
            var cross = Pt3.Cross(t.B - t.A, t.C - t.A);
            if (cross.Length < 1e-10) degen++;

            vol6 += Pt3.Dot(t.A, Pt3.Cross(t.B, t.C));

            int i0 = GetVert(t.A);
            int i1 = GetVert(t.B);
            int i2 = GetVert(t.C);
            if (i0 == i1 || i1 == i2 || i2 == i0) { degen++; continue; }
            AddEdge(i0, i1);
            AddEdge(i1, i2);
            AddEdge(i2, i0);
        }

        int open = 0, nonManifold = 0;
        foreach (var kv in edgeCounts)
        {
            if (kv.Value == 1) open++;
            else if (kv.Value != 2) nonManifold++;
        }

        return new MeshValidation(name, mesh.Triangles.Count, open, nonManifold, degen, vol6 / 6.0);
    }
}

public static class GeometryBuilder
{
    static void AddCapFace(SolidPart part, Poly2D poly, double z, bool topNormalPlusZ)
    {
        var face = new BRepFace
        {
            Normal = new Pt3(0, 0, topNormalPlusZ ? 1 : -1)
        };

        var outerCopy = new List<Pt2>(poly.Outer);
        Poly2D.EnsureWinding(outerCopy, topNormalPlusZ);
        face.Outer = outerCopy.Select(p => new Pt3(p.X, p.Y, z)).ToList();

        foreach (var h in poly.Holes)
        {
            var hCopy = new List<Pt2>(h);
            Poly2D.EnsureWinding(hCopy, !topNormalPlusZ);
            face.Holes.Add(hCopy.Select(p => new Pt3(p.X, p.Y, z)).ToList());
        }
        part.Faces.Add(face);

        // Triangulate in 2D (always outer CCW, holes CW) then flip winding if -Z normal
        var (verts, tris) = Triangulator2D.Triangulate(poly);
        foreach (var (a, b, c) in tris)
        {
            var p0 = new Pt3(verts[a].X, verts[a].Y, z);
            var p1 = new Pt3(verts[b].X, verts[b].Y, z);
            var p2 = new Pt3(verts[c].X, verts[c].Y, z);
            part.Mesh.Triangles.Add(topNormalPlusZ ? new Tri3(p0, p1, p2) : new Tri3(p0, p2, p1));
        }
    }

    static void AddSideWall(SolidPart part, IReadOnlyList<Pt2> loop, double z0, double z1, bool outwardFromCcwLoop)
    {
        var pts = new List<Pt2>(loop);
        Poly2D.EnsureWinding(pts, outwardFromCcwLoop);
        int n = pts.Count;
        for (int i = 0; i < n; i++)
        {
            int k = (i + 1) % n;
            var p00 = new Pt3(pts[i].X, pts[i].Y, z0);
            var p10 = new Pt3(pts[k].X, pts[k].Y, z0);
            var p11 = new Pt3(pts[k].X, pts[k].Y, z1);
            var p01 = new Pt3(pts[i].X, pts[i].Y, z1);

            var nrm = Pt3.Cross(p10 - p00, p11 - p00).Normalized();
            part.Faces.Add(new BRepFace
            {
                Normal = nrm,
                Outer = new List<Pt3> { p00, p10, p11, p01 }
            });

            part.Mesh.Triangles.Add(new Tri3(p00, p10, p11));
            part.Mesh.Triangles.Add(new Tri3(p00, p11, p01));
        }
    }

    static void AddPrism(SolidPart part, Poly2D profile, double z0, double z1)
    {
        AddCapFace(part, profile, z0, false);
        AddCapFace(part, profile, z1, true);
        AddSideWall(part, profile.Outer, z0, z1, true);
        foreach (var hole in profile.Holes)
            AddSideWall(part, hole, z0, z1, false);
    }

    static List<List<Pt2>> MotorBoltHoles(MotorMountSpec mm, bool ccw = false)
    {
        var holes = new List<List<Pt2>>();
        double r = mm.BoltHoleDia_mm * 0.5;
        if (mm.IsSquarePattern)
        {
            double half = mm.BoltSpacing_mm * 0.5;
            double[,] coords = { { half, half }, { -half, half }, { -half, -half }, { half, -half } };
            for (int i = 0; i < 4; i++)
                holes.Add(Poly2D.Circle(coords[i, 0], coords[i, 1], r, 20, ccw));
        }
        else
        {
            int cnt = Math.Max(3, mm.BoltCount);
            double rad = mm.BoltSpacing_mm * 0.5;
            for (int i = 0; i < cnt; i++)
            {
                double a = 2.0 * Math.PI * i / cnt + Math.PI / cnt;
                holes.Add(Poly2D.Circle(rad * Math.Cos(a), rad * Math.Sin(a), r, 20, ccw));
            }
        }
        return holes;
    }

    static List<List<Pt2>> CasingBoltHoles(DesignInput inp, double boltCircleR, bool ccw = false)
    {
        var holes = new List<List<Pt2>>();
        int cnt = Math.Max(4, inp.HousingBoltCount);
        double hr = inp.HousingBoltDia_mm * 0.5;
        for (int i = 0; i < cnt; i++)
        {
            double a = 2.0 * Math.PI * i / cnt + Math.PI / cnt;
            holes.Add(Poly2D.Circle(boltCircleR * Math.Cos(a), boltCircleR * Math.Sin(a), hr, 20, ccw));
        }
        return holes;
    }

    static List<Pt2> ScallopedHousingCavity(DesignResult r, bool ccw)
    {
        double pocketR = r.rp + 0.25;
        double wallInR = Math.Max(r.TipRadius + r.e + 0.5, r.Rw - 0.15 * r.rp);
        return Poly2D.ScallopedRing(r.Rw, pocketR, r.Zp, wallInR, ccw);
    }

    static SolidPart BuildHousingBasePart(DesignInput inp, DesignResult r, double outerR, double boltCircleR, double explodeZ)
    {
        var st = r.Stackup;
        int boreSegs = 64, pinSegs = 24, outerSegs = 96;
        var pBase = new SolidPart
        {
            FileSlug = "01_housing_base",
            DisplayName = "01 Alt Govde (Motor & Pim Kasasi)",
            Material = inp.DiscSteel.Name,
            DefaultR = 75, DefaultG = 95, DefaultB = 120, DefaultOpacity = 0.85,
            ExplodeZ = explodeZ,
            AnimationGroup = 0
        };
        double shaftClearR = Math.Max(inp.InputShaftDia_mm * 0.5 + 1.2, 4.0);
        double pilotR = Math.Max(shaftClearR + 1.0, inp.MotorMount.PilotDia_mm * 0.5 + 0.15);
        double pilotDepth = Math.Min(inp.MotorMount.PilotDepth_mm, inp.BaseThickness_mm * 0.35);
        double pinSocketDepth = Math.Min(2.0, inp.BaseThickness_mm * 0.3);
        double zSocketBot = st.BaseZ1 - pinSocketDepth;

        var outerCircle = Poly2D.Circle(0, 0, outerR, outerSegs, true);
        var casingBolts = CasingBoltHoles(inp, boltCircleR, false);
        var motorBolts = MotorBoltHoles(inp.MotorMount, false);
        var scallopedHole = ScallopedHousingCavity(r, false);

        bool pilotSeparate = pilotR > shaftClearR + 0.5 && pilotDepth > 0.2;
        double zPilotTop = pilotSeparate ? pilotDepth : 0.0;

        AddSideWall(pBase, outerCircle, 0.0, st.HousingTopZ, true);
        foreach (var cb in casingBolts) AddSideWall(pBase, cb, 0.0, st.HousingTopZ, false);
        foreach (var mb in motorBolts) AddSideWall(pBase, mb, 0.0, st.BaseZ1, false);

        var botPoly = new Poly2D { Outer = new List<Pt2>(outerCircle) };
        botPoly.Holes.Add(Poly2D.Circle(0, 0, pilotSeparate ? pilotR : shaftClearR, boreSegs, false));
        botPoly.Holes.AddRange(motorBolts);
        botPoly.Holes.AddRange(casingBolts);
        AddCapFace(pBase, botPoly, 0.0, false);

        if (pilotSeparate)
        {
            AddSideWall(pBase, Poly2D.Circle(0, 0, pilotR, boreSegs, false), 0.0, zPilotTop, false);
            var stepPoly = new Poly2D { Outer = Poly2D.Circle(0, 0, pilotR, boreSegs, true) };
            stepPoly.Holes.Add(Poly2D.Circle(0, 0, shaftClearR, boreSegs, false));
            AddCapFace(pBase, stepPoly, zPilotTop, false);
        }
        AddSideWall(pBase, Poly2D.Circle(0, 0, shaftClearR, boreSegs, false), zPilotTop, st.BaseZ1, false);

        double maxMotorBoltOuter = inp.MotorMount.IsSquarePattern
            ? inp.MotorMount.BoltSpacing_mm * Math.Sqrt(2) * 0.5 + inp.MotorMount.BoltHoleDia_mm * 0.5
            : inp.MotorMount.BoltSpacing_mm * 0.5 + inp.MotorMount.BoltHoleDia_mm * 0.5;
        bool includeSockets = r.Rw - r.rp - 0.5 > Math.Max(shaftClearR, maxMotorBoltOuter) + 0.5;

        if (includeSockets)
        {
            for (int j = 0; j < r.Zp; j++)
            {
                double a = 2.0 * Math.PI * j / r.Zp;
                var sock = Poly2D.Circle(r.Rw * Math.Cos(a), r.Rw * Math.Sin(a), r.rp + 0.05, pinSegs, false);
                AddSideWall(pBase, sock, zSocketBot, st.BaseZ1, false);
                AddCapFace(pBase, new Poly2D { Outer = Poly2D.EnsureWinding(new List<Pt2>(sock), true) }, zSocketBot, true);
            }
        }

        var floorPoly = new Poly2D { Outer = Poly2D.EnsureWinding(new List<Pt2>(scallopedHole), true) };
        floorPoly.Holes.Add(Poly2D.Circle(0, 0, shaftClearR, boreSegs, false));
        floorPoly.Holes.AddRange(motorBolts);
        if (includeSockets)
        {
            for (int j = 0; j < r.Zp; j++)
            {
                double a = 2.0 * Math.PI * j / r.Zp;
                floorPoly.Holes.Add(Poly2D.Circle(r.Rw * Math.Cos(a), r.Rw * Math.Sin(a), r.rp + 0.05, pinSegs, false));
            }
        }
        AddCapFace(pBase, floorPoly, st.BaseZ1, true);
        AddSideWall(pBase, scallopedHole, st.BaseZ1, st.HousingTopZ, false);
        var topPoly = new Poly2D { Outer = new List<Pt2>(outerCircle) };
        topPoly.Holes.Add(scallopedHole);
        topPoly.Holes.AddRange(casingBolts);
        AddCapFace(pBase, topPoly, st.HousingTopZ, true);
        return pBase;
    }

    static SolidPart BuildRingPinsPart(string slug, string name, DesignInput inp, DesignResult r, double z0, double z1, double explodeZ)
    {
        var pPins = new SolidPart
        {
            FileSlug = slug, DisplayName = name,
            Material = inp.UseBearingRollers ? inp.RollerBearing.Designation : "DIN 6325 Sert Celik",
            DefaultR = 185, DefaultG = 195, DefaultB = 210, DefaultOpacity = 1.0,
            ExplodeZ = explodeZ, AnimationGroup = 0
        };
        for (int j = 0; j < r.Zp; j++)
        {
            double a = 2.0 * Math.PI * j / r.Zp;
            var pinPoly = new Poly2D { Outer = Poly2D.Circle(r.Rw * Math.Cos(a), r.Rw * Math.Sin(a), r.rp, 24, true) };
            if (inp.UseBearingRollers)
                pinPoly.Holes.Add(Poly2D.Circle(r.Rw * Math.Cos(a), r.Rw * Math.Sin(a), inp.RollerBearing.Bore * 0.5, 16, false));
            AddPrism(pPins, pinPoly, z0, z1);
        }
        return pPins;
    }

    static SolidPart BuildDiscPart(string slug, string name, DesignInput inp, DesignResult r, bool isDisc2, double width, Pt3 off, double explodeZ, int animGroup, byte cr, byte cg, byte cb)
    {
        var p = new SolidPart
        {
            FileSlug = slug, DisplayName = name, Material = inp.DiscSteel.Name,
            DefaultR = cr, DefaultG = cg, DefaultB = cb, DefaultOpacity = 1.0,
            AssembledOffset = off, ExplodeZ = explodeZ, AnimationGroup = animGroup
        };
        var px = isDisc2 ? r.Disc2ProfileX : r.ProfileX;
        var py = isDisc2 ? r.Disc2ProfileY : r.ProfileY;
        var poly = new Poly2D();
        for (int i = 0; i < px.Length; i++) poly.Outer.Add(new Pt2(px[i], py[i]));
        Poly2D.EnsureWinding(poly.Outer, true);
        poly.Holes.Add(Poly2D.Circle(0, 0, r.BoreRadius, 64, false));
        foreach (var h in (isDisc2 ? r.Disc2Holes : r.Disc1Holes))
            poly.Holes.Add(Poly2D.Circle(h.CenterX, h.CenterY, h.Radius, 32, false));
        AddPrism(p, poly, 0.0, width);
        return p;
    }

    static SolidPart BuildSpacerPart(string slug, string name, DesignResult r, Bearing centerBearing, double width, double z0, double explodeZ)
    {
        var p = new SolidPart
        {
            FileSlug = slug, DisplayName = name, Material = "Ck45 / Paslanmaz",
            DefaultR = 170, DefaultG = 140, DefaultB = 200, DefaultOpacity = 1.0,
            AssembledOffset = new Pt3(0, 0, z0), ExplodeZ = explodeZ, AnimationGroup = 0
        };
        AddPrism(p, new Poly2D
        {
            Outer = Poly2D.Circle(0, 0, centerBearing.OD * 0.5 + 2.0, 64, true),
            Holes = { Poly2D.Circle(0, 0, centerBearing.Bore * 0.5 + r.e + 0.5, 64, false) }
        }, 0.0, width);
        return p;
    }

    static SolidPart BuildEccentricShaftPart(DesignInput inp, DesignResult r, double explodeZ)
    {
        var st = r.Stackup;
        var pShaft = new SolidPart
        {
            FileSlug = "05_eccentric_shaft", DisplayName = "05 Eksantrik Giris Mili",
            Material = inp.ShaftSteel.Name,
            DefaultR = 200, DefaultG = 115, DefaultB = 115, DefaultOpacity = 1.0,
            ExplodeZ = explodeZ, AnimationGroup = 1
        };
        double rCam = inp.CenterBearing.Bore * 0.5;
        double rShaftBore = inp.InputShaftDia_mm * 0.5;
        double rCollar = rCam + r.e + 1.2;
        double rNeck = rCam - r.e - 0.15;
        bool dFlat = inp.InputShaftDia_mm <= 6.5;
        List<Pt2> MakeBore(bool ccw) => dFlat
            ? Poly2D.DShaftCircle(0, 0, rShaftBore, 0.45, 36, ccw)
            : Poly2D.Circle(0, 0, rShaftBore, 36, ccw);

        if (rNeck >= rShaftBore + 0.4)
        {
            double z0 = st.EccentricCollarZ0, z1 = st.Disc1Z0, z2 = st.Disc1Z1;
            double z3 = inp.DualDisc ? st.Disc2Z0 : st.Disc1Z1;
            double z4 = inp.DualDisc ? st.Disc2Z1 : st.Disc1Z1;
            double z5 = st.EccentricPilotZ1;
            var boreLoop = MakeBore(false);
            AddSideWall(pShaft, boreLoop, z0, z5, false);

            var collarOut = Poly2D.Circle(0, 0, rCollar, 48, true);
            var cam1Out = Poly2D.Circle(r.e, 0, rCam, 48, true);
            AddCapFace(pShaft, new Poly2D { Outer = collarOut, Holes = { boreLoop } }, z0, false);
            AddSideWall(pShaft, collarOut, z0, z1, true);
            AddCapFace(pShaft, new Poly2D { Outer = collarOut, Holes = { Poly2D.EnsureWinding(new List<Pt2>(cam1Out), false) } }, z1, true);
            AddSideWall(pShaft, cam1Out, z1, z2, true);
            var neckOut = Poly2D.Circle(0, 0, rNeck, 48, true);
            AddCapFace(pShaft, new Poly2D { Outer = cam1Out, Holes = { Poly2D.EnsureWinding(new List<Pt2>(neckOut), false) } }, z2, true);

            if (inp.DualDisc)
            {
                AddSideWall(pShaft, neckOut, z2, z3, true);
                var cam2Out = Poly2D.Circle(-r.e, 0, rCam, 48, true);
                AddCapFace(pShaft, new Poly2D { Outer = cam2Out, Holes = { Poly2D.EnsureWinding(new List<Pt2>(neckOut), false) } }, z3, false);
                AddSideWall(pShaft, cam2Out, z3, z4, true);
                AddCapFace(pShaft, new Poly2D { Outer = cam2Out, Holes = { Poly2D.EnsureWinding(new List<Pt2>(neckOut), false) } }, z4, true);
                AddSideWall(pShaft, neckOut, z4, z5, true);
            }
            else
            {
                AddSideWall(pShaft, neckOut, z2, z5, true);
            }
            AddCapFace(pShaft, new Poly2D { Outer = neckOut, Holes = { boreLoop } }, z5, true);
        }
        else
        {
            AddPrism(pShaft, new Poly2D { Outer = Poly2D.Circle(0, 0, rShaftBore + 1.0, 36, true), Holes = { MakeBore(false) } }, st.EccentricCollarZ0, st.EccentricPilotZ1);
            AddPrism(pShaft, new Poly2D { Outer = Poly2D.Circle(r.e, 0, rCam, 48, true), Holes = { MakeBore(false) } }, st.Disc1Z0, st.Disc1Z1);
            if (inp.DualDisc)
                AddPrism(pShaft, new Poly2D { Outer = Poly2D.Circle(-r.e, 0, rCam, 48, true), Holes = { MakeBore(false) } }, st.Disc2Z0, st.Disc2Z1);
        }
        return pShaft;
    }

    static SolidPart BuildOutputCarrierPart(DesignInput inp, DesignResult r, AxialStackup st, double explodeZ, int animGroup)
    {
        var pCarrier = new SolidPart
        {
            FileSlug = "07_output_carrier", DisplayName = "07 Cikis Tasiyici & Pimler",
            Material = inp.ShaftSteel.Name,
            DefaultR = 110, DefaultG = 185, DefaultB = 195, DefaultOpacity = 1.0,
            ExplodeZ = explodeZ, AnimationGroup = animGroup
        };
        double zPin0 = st.OutputPinsZ0, zFlg0 = st.CarrierFlangeZ0, zFlg1 = st.CarrierFlangeZ1, zHub1 = st.OutputHubZ1;
        double pinR = inp.OutputPinDia_mm * 0.5;
        double hubR = Math.Min(r.CarrierFlangeR - 0.5, inp.OutputBearing.Bore * 0.5);
        double centerPilotBoreR = Math.Max(4.0, Math.Min(hubR - 3.0, inp.InputShaftDia_mm * 0.5 + r.e + 1.5));

        var flangeOut = Poly2D.Circle(0, 0, r.CarrierFlangeR, 72, true);
        var hubOut = Poly2D.Circle(0, 0, hubR, 64, true);
        var centerHole = Poly2D.Circle(0, 0, centerPilotBoreR, 36, false);

        var outPinLoops = new List<List<Pt2>>();
        int nOut = Math.Max(3, inp.OutputPinCount);
        for (int m = 0; m < nOut; m++)
        {
            double g = 2.0 * Math.PI * m / nOut;
            var pLoop = Poly2D.Circle(inp.OutputPitchRadius_mm * Math.Cos(g), inp.OutputPitchRadius_mm * Math.Sin(g), pinR, 28, true);
            outPinLoops.Add(pLoop);
            AddCapFace(pCarrier, new Poly2D { Outer = pLoop }, zPin0, false);
            AddSideWall(pCarrier, pLoop, zPin0, zFlg0, true);
        }

        var flgBot = new Poly2D { Outer = flangeOut, Holes = { centerHole } };
        foreach (var pl in outPinLoops) flgBot.Holes.Add(Poly2D.EnsureWinding(new List<Pt2>(pl), false));
        AddCapFace(pCarrier, flgBot, zFlg0, false);
        AddSideWall(pCarrier, flangeOut, zFlg0, zFlg1, true);
        AddCapFace(pCarrier, new Poly2D { Outer = flangeOut, Holes = { Poly2D.EnsureWinding(new List<Pt2>(hubOut), false) } }, zFlg1, true);
        AddSideWall(pCarrier, hubOut, zFlg1, zHub1, true);
        AddSideWall(pCarrier, centerHole, zFlg0, zHub1, false);

        double mountBoltR = (centerPilotBoreR + hubR) * 0.5;
        var mountHoles = new List<List<Pt2>>();
        if (hubR - centerPilotBoreR >= 6.0 && zHub1 - zFlg1 > 2.5)
        {
            double zHoleBot = zFlg1 + 0.5;
            for (int k = 0; k < 4; k++)
            {
                double a = 2.0 * Math.PI * k / 4.0 + Math.PI * 0.25;
                var mh = Poly2D.Circle(mountBoltR * Math.Cos(a), mountBoltR * Math.Sin(a), 1.7, 16, false);
                mountHoles.Add(mh);
                AddSideWall(pCarrier, mh, zHoleBot, zHub1, false);
                AddCapFace(pCarrier, new Poly2D { Outer = Poly2D.EnsureWinding(new List<Pt2>(mh), true) }, zHoleBot, true);
            }
        }
        var hubTop = new Poly2D { Outer = hubOut, Holes = { centerHole } };
        hubTop.Holes.AddRange(mountHoles);
        AddCapFace(pCarrier, hubTop, zHub1, true);
        return pCarrier;
    }

    static SolidPart BuildHousingCoverPart(DesignInput inp, DesignResult r, double outerR, double boltCircleR, AxialStackup st, double explodeZ)
    {
        int boreSegs = 64, pinSegs = 24, outerSegs = 96;
        var pCover = new SolidPart
        {
            FileSlug = "08_housing_cover", DisplayName = "08 Ust Kapak (Rulman Yatagi)",
            Material = inp.DiscSteel.Name,
            DefaultR = 85, DefaultG = 110, DefaultB = 140, DefaultOpacity = 0.70,
            AssembledOffset = new Pt3(0, 0, st.CoverZ0), ExplodeZ = explodeZ, AnimationGroup = 0
        };
        double hTotal = inp.CoverThickness_mm;
        double hLip = st.CoverLipHeight;
        double bearR = inp.OutputBearing.OD * 0.5 + 0.05;
        double lipR = bearR - 1.5;
        double sockDepth = Math.Min(st.RingPinsZ1 - st.HousingTopZ, hTotal * 0.45);
        bool hasPinSockets = sockDepth > 0.3 && (r.Rw - r.rp - 0.3 > bearR + 0.3);

        var outerCircle = Poly2D.Circle(0, 0, outerR, outerSegs, true);
        var casingBolts = CasingBoltHoles(inp, boltCircleR, false);
        var lipHole = Poly2D.Circle(0, 0, lipR, boreSegs, false);
        var bearHole = Poly2D.Circle(0, 0, bearR, boreSegs, false);

        AddSideWall(pCover, outerCircle, 0.0, hTotal, true);
        foreach (var cb in casingBolts) AddSideWall(pCover, cb, 0.0, hTotal, false);

        var botPoly = new Poly2D { Outer = outerCircle, Holes = { lipHole } };
        botPoly.Holes.AddRange(casingBolts);
        if (hasPinSockets)
        {
            for (int j = 0; j < r.Zp; j++)
            {
                double a = 2.0 * Math.PI * j / r.Zp;
                var sock = Poly2D.Circle(r.Rw * Math.Cos(a), r.Rw * Math.Sin(a), r.rp + 0.05, pinSegs, false);
                botPoly.Holes.Add(sock);
                AddSideWall(pCover, sock, 0.0, sockDepth, false);
                AddCapFace(pCover, new Poly2D { Outer = Poly2D.EnsureWinding(new List<Pt2>(sock), true) }, sockDepth, false);
            }
        }
        AddCapFace(pCover, botPoly, 0.0, false);
        AddSideWall(pCover, lipHole, 0.0, hLip, false);
        AddCapFace(pCover, new Poly2D { Outer = Poly2D.EnsureWinding(new List<Pt2>(bearHole), true), Holes = { lipHole } }, hLip, true);
        AddSideWall(pCover, bearHole, hLip, hTotal, false);
        var topPoly = new Poly2D { Outer = outerCircle, Holes = { bearHole } };
        topPoly.Holes.AddRange(casingBolts);
        AddCapFace(pCover, topPoly, hTotal, true);
        return pCover;
    }

    static SolidPart BuildInterstageHousingPart(DesignInput inp, DesignResult r, DesignResult r1, DesignResult r2, AxialStackup st1, AxialStackup st2)
    {
        double outerR = r.CommonHousingOuterR, boltCircleR = r.CommonBoltCircleR;
        int boreSegs = 64, pinSegs = 24, outerSegs = 96;
        double zAdapterH = st2.HousingTopZ - st2.BaseZ0;
        double diaphragmH = st2.BaseZ1 - st2.BaseZ0;
        double interBearR = r.InterstageBearing.OD * 0.5 + 0.05;

        var pInt = new SolidPart
        {
            FileSlug = "10_interstage_housing", DisplayName = "10 Ara Kademe Govdesi",
            Material = inp.DiscSteel.Name,
            DefaultR = 63, DefaultG = 85, DefaultB = 112, DefaultOpacity = 0.80,
            AssembledOffset = new Pt3(0, 0, st2.BaseZ0), ExplodeZ = 0.0, AnimationGroup = 0
        };
        var outerCircle = Poly2D.Circle(0, 0, outerR, outerSegs, true);
        var casingBolts = CasingBoltHoles(inp, boltCircleR, false);
        var bearHole = Poly2D.Circle(0, 0, interBearR, boreSegs, false);
        var scalloped2 = ScallopedHousingCavity(r2, false);

        AddSideWall(pInt, outerCircle, 0.0, zAdapterH, true);
        foreach (var cb in casingBolts) AddSideWall(pInt, cb, 0.0, zAdapterH, false);
        AddSideWall(pInt, bearHole, 0.0, diaphragmH, false);

        double s1SockDepth = Math.Min(st1.RingPinsZ1 - st1.HousingTopZ, diaphragmH * 0.35);
        bool hasS1Sock = s1SockDepth > 0.3 && (r1.Rw - r1.rp - 0.3 > interBearR + 0.3);
        var botPoly = new Poly2D { Outer = outerCircle, Holes = { bearHole } };
        botPoly.Holes.AddRange(casingBolts);
        if (hasS1Sock)
        {
            for (int j = 0; j < r1.Zp; j++)
            {
                double a = 2.0 * Math.PI * j / r1.Zp;
                var sock = Poly2D.Circle(r1.Rw * Math.Cos(a), r1.Rw * Math.Sin(a), r1.rp + 0.05, pinSegs, false);
                botPoly.Holes.Add(sock);
                AddSideWall(pInt, sock, 0.0, s1SockDepth, false);
                AddCapFace(pInt, new Poly2D { Outer = Poly2D.EnsureWinding(new List<Pt2>(sock), true) }, s1SockDepth, false);
            }
        }
        AddCapFace(pInt, botPoly, 0.0, false);

        double s2SockDepth = Math.Min(st2.BaseZ1 - st2.RingPinsZ0, diaphragmH * 0.35);
        double zS2SockBot = diaphragmH - s2SockDepth;
        bool hasS2Sock = s2SockDepth > 0.3 && (r2.Rw - r2.rp - 0.4 > interBearR + 0.4);
        var floor2Poly = new Poly2D { Outer = Poly2D.EnsureWinding(new List<Pt2>(scalloped2), true), Holes = { bearHole } };
        if (hasS2Sock)
        {
            for (int j = 0; j < r2.Zp; j++)
            {
                double a = 2.0 * Math.PI * j / r2.Zp;
                var sock = Poly2D.Circle(r2.Rw * Math.Cos(a), r2.Rw * Math.Sin(a), r2.rp + 0.05, pinSegs, false);
                floor2Poly.Holes.Add(sock);
                AddSideWall(pInt, sock, zS2SockBot, diaphragmH, false);
                AddCapFace(pInt, new Poly2D { Outer = Poly2D.EnsureWinding(new List<Pt2>(sock), true) }, zS2SockBot, true);
            }
        }
        AddCapFace(pInt, floor2Poly, diaphragmH, true);
        AddSideWall(pInt, scalloped2, diaphragmH, zAdapterH, false);
        var topPoly = new Poly2D { Outer = outerCircle, Holes = { scalloped2 } };
        topPoly.Holes.AddRange(casingBolts);
        AddCapFace(pInt, topPoly, zAdapterH, true);
        return pInt;
    }

    static SolidPart BuildInterstageShaftPart(DesignInput inp, DesignInput inp2, DesignResult r, DesignResult r1, DesignResult r2, AxialStackup st1, AxialStackup st2)
    {
        var pIS = new SolidPart
        {
            FileSlug = "11_interstage_shaft", DisplayName = "11 Ara Kademe Tasiyici + Kam Mili",
            Material = inp.ShaftSteel.Name,
            DefaultR = 209, DefaultG = 123, DefaultB = 96, DefaultOpacity = 1.0,
            ExplodeZ = 4.0, AnimationGroup = 5
        };
        double zPin0 = st1.OutputPinsZ0, zFlg0 = st1.CarrierFlangeZ0, zFlg1 = st1.CarrierFlangeZ1;
        double zCol0 = st2.EccentricCollarZ0, zC1_0 = st2.Disc1Z0, zC1_1 = st2.Disc1Z1;
        double zC2_0 = inp2.DualDisc ? st2.Disc2Z0 : st2.Disc1Z1;
        double zC2_1 = inp2.DualDisc ? st2.Disc2Z1 : st2.Disc1Z1;
        double zTop = st2.EccentricPilotZ1;

        double pinR1 = inp.OutputPinDia_mm * 0.5;
        double rFlange = r1.CarrierFlangeR;
        double rJournal = Math.Min(rFlange - 1.0, r.InterstageBearing.Bore * 0.5);
        double rCam2 = inp2.CenterBearing.Bore * 0.5;
        double rCollar2 = Math.Max(rJournal + 1.0, rCam2 + r2.e + 1.2);
        double rNeck2 = Math.Max(3.0, rCam2 - r2.e - 0.15);
        double rPilotBore = Math.Max(3.5, Math.Min(rJournal - 3.0, inp.InputShaftDia_mm * 0.5 + r1.e + 1.2));

        var flangeOut = Poly2D.Circle(0, 0, rFlange, 72, true);
        var journalOut = Poly2D.Circle(0, 0, rJournal, 64, true);
        var centerBore = Poly2D.Circle(0, 0, rPilotBore, 36, false);
        var collar2Out = Poly2D.Circle(0, 0, rCollar2, 64, true);
        var cam1Out = Poly2D.Circle(r2.e, 0, rCam2, 48, true);
        var neckOut = Poly2D.Circle(0, 0, rNeck2, 48, true);

        var outPinLoops = new List<List<Pt2>>();
        int nOut1 = Math.Max(3, inp.OutputPinCount);
        for (int m = 0; m < nOut1; m++)
        {
            double g = 2.0 * Math.PI * m / nOut1;
            var pLoop = Poly2D.Circle(inp.OutputPitchRadius_mm * Math.Cos(g), inp.OutputPitchRadius_mm * Math.Sin(g), pinR1, 24, true);
            outPinLoops.Add(pLoop);
            AddCapFace(pIS, new Poly2D { Outer = pLoop }, zPin0, false);
            AddSideWall(pIS, pLoop, zPin0, zFlg0, true);
        }

        var flgBot = new Poly2D { Outer = flangeOut, Holes = { centerBore } };
        foreach (var pl in outPinLoops) flgBot.Holes.Add(Poly2D.EnsureWinding(new List<Pt2>(pl), false));
        AddCapFace(pIS, flgBot, zFlg0, false);
        AddSideWall(pIS, flangeOut, zFlg0, zFlg1, true);
        AddCapFace(pIS, new Poly2D { Outer = flangeOut, Holes = { Poly2D.EnsureWinding(new List<Pt2>(journalOut), false) } }, zFlg1, true);
        AddSideWall(pIS, centerBore, zFlg0, zCol0, false);
        AddCapFace(pIS, new Poly2D { Outer = Poly2D.EnsureWinding(new List<Pt2>(centerBore), true) }, zCol0, false);

        AddSideWall(pIS, journalOut, zFlg1, zCol0, true);
        AddCapFace(pIS, new Poly2D { Outer = collar2Out, Holes = { Poly2D.EnsureWinding(new List<Pt2>(journalOut), false) } }, zCol0, false);
        AddSideWall(pIS, collar2Out, zCol0, zC1_0, true);
        AddCapFace(pIS, new Poly2D { Outer = collar2Out, Holes = { Poly2D.EnsureWinding(new List<Pt2>(cam1Out), false) } }, zC1_0, true);
        AddSideWall(pIS, cam1Out, zC1_0, zC1_1, true);
        AddCapFace(pIS, new Poly2D { Outer = cam1Out, Holes = { Poly2D.EnsureWinding(new List<Pt2>(neckOut), false) } }, zC1_1, true);

        if (inp2.DualDisc)
        {
            AddSideWall(pIS, neckOut, zC1_1, zC2_0, true);
            var cam2Out = Poly2D.Circle(-r2.e, 0, rCam2, 48, true);
            AddCapFace(pIS, new Poly2D { Outer = cam2Out, Holes = { Poly2D.EnsureWinding(new List<Pt2>(neckOut), false) } }, zC2_0, false);
            AddSideWall(pIS, cam2Out, zC2_0, zC2_1, true);
            AddCapFace(pIS, new Poly2D { Outer = cam2Out, Holes = { Poly2D.EnsureWinding(new List<Pt2>(neckOut), false) } }, zC2_1, true);
            AddSideWall(pIS, neckOut, zC2_1, zTop, true);
        }
        else
        {
            AddSideWall(pIS, neckOut, zC1_1, zTop, true);
        }
        AddCapFace(pIS, new Poly2D { Outer = neckOut }, zTop, true);
        return pIS;
    }

    public static Assembly3D BuildAssembly(DesignInput inp, DesignResult r)
    {
        var asm = new Assembly3D { Input = inp, Result = r };
        if (!r.IsTandem)
        {
            var st = r.Stackup;
            asm.Parts.Add(BuildHousingBasePart(inp, r, r.HousingOuterR, r.HousingBoltCircleR, -28.0));
            asm.Parts.Add(BuildRingPinsPart("02_ring_pins", "02 Sabit Kasa Pimleri", inp, r, st.RingPinsZ0, st.RingPinsZ1, -14.0));
            asm.Parts.Add(BuildDiscPart("03_cycloidal_disc_1", "03 Sikloidal Disk 1", inp, r, false, inp.DiscWidth_mm, new Pt3(r.e, 0, st.Disc1Z0), -6.0, 2, 215, 165, 70));
            if (inp.DualDisc)
            {
                asm.Parts.Add(BuildDiscPart("04_cycloidal_disc_2", "04 Sikloidal Disk 2 (180° Faz)", inp, r, true, inp.DiscWidth_mm, new Pt3(-r.e, 0, st.Disc2Z0), 8.0, 3, 110, 175, 135));
                asm.Parts.Add(BuildSpacerPart("06_spacer_ring", "06 Ara Bilezik (Spacer)", r, inp.CenterBearing, inp.SpacerWidth_mm, st.SpacerZ0, 1.0));
            }
            asm.Parts.Add(BuildEccentricShaftPart(inp, r, -19.0));
            asm.Parts.Add(BuildOutputCarrierPart(inp, r, st, 19.0, 4));
            asm.Parts.Add(BuildHousingCoverPart(inp, r, r.HousingOuterR, r.HousingBoltCircleR, st, 34.0));

            var pBearings = new SolidPart
            {
                FileSlug = "09_bearings", DisplayName = "09 Rulmanlar (Eksantrik & Cikis)",
                Material = $"{inp.CenterBearing.Designation} + {inp.OutputBearing.Designation}",
                DefaultR = 140, DefaultG = 145, DefaultB = 155, DefaultOpacity = 0.90,
                ExplodeZ = 27.0, AnimationGroup = 0
            };
            AddPrism(pBearings, new Poly2D { Outer = Poly2D.Circle(r.e, 0, inp.CenterBearing.OD * 0.5, 48, true), Holes = { Poly2D.Circle(r.e, 0, inp.CenterBearing.Bore * 0.5, 48, false) } }, st.Disc1Z0, st.Disc1Z1);
            if (inp.DualDisc)
                AddPrism(pBearings, new Poly2D { Outer = Poly2D.Circle(-r.e, 0, inp.CenterBearing.OD * 0.5, 48, true), Holes = { Poly2D.Circle(-r.e, 0, inp.CenterBearing.Bore * 0.5, 48, false) } }, st.Disc2Z0, st.Disc2Z1);
            double obZ0 = st.CoverZ0 + st.CoverLipHeight;
            AddPrism(pBearings, new Poly2D { Outer = Poly2D.Circle(0, 0, inp.OutputBearing.OD * 0.5, 64, true), Holes = { Poly2D.Circle(0, 0, inp.OutputBearing.Bore * 0.5, 64, false) } }, obZ0, obZ0 + inp.OutputBearing.Width);
            asm.Parts.Add(pBearings);
            return asm;
        }

        // ---- TANDEM 2-STAGE ASSEMBLY ----
        var r1 = r.Stage1!; var r2 = r.Stage2!;
        var st1 = r1.Stackup; var st2 = r.Stage2Stackup!;
        var inp2 = r.Stage2Input!;

        asm.Parts.Add(BuildHousingBasePart(inp, r1, r.CommonHousingOuterR, r.CommonBoltCircleR, -45.0));
        asm.Parts.Add(BuildRingPinsPart("02_ring_pins", "02 Kademe 1 Sabit Pimleri", inp, r1, st1.RingPinsZ0, st1.RingPinsZ1, -30.0));
        asm.Parts.Add(BuildDiscPart("03_cycloidal_disc_1", "03 Kademe 1 Disk 1", inp, r1, false, inp.DiscWidth_mm, new Pt3(r1.e, 0, st1.Disc1Z0), -20.0, 2, 215, 165, 70));
        if (inp.DualDisc)
        {
            asm.Parts.Add(BuildDiscPart("04_cycloidal_disc_2", "04 Kademe 1 Disk 2 (180°)", inp, r1, true, inp.DiscWidth_mm, new Pt3(-r1.e, 0, st1.Disc2Z0), -11.0, 3, 110, 175, 135));
            asm.Parts.Add(BuildSpacerPart("06_spacer_ring", "06 Kademe 1 Ara Bilezik", r1, inp.CenterBearing, inp.SpacerWidth_mm, st1.SpacerZ0, -15.5));
        }
        asm.Parts.Add(BuildEccentricShaftPart(inp, r1, -36.0));
        asm.Parts.Add(BuildInterstageHousingPart(inp, r, r1, r2, st1, st2));
        asm.Parts.Add(BuildInterstageShaftPart(inp, inp2, r, r1, r2, st1, st2));
        asm.Parts.Add(BuildRingPinsPart("12_stage2_ring_pins", "12 Kademe 2 Sabit Pimleri", inp2, r2, st2.RingPinsZ0, st2.RingPinsZ1, 14.0));
        asm.Parts.Add(BuildDiscPart("13_stage2_disc_1", "13 Kademe 2 Disk 1", inp2, r2, false, inp2.DiscWidth_mm, new Pt3(r2.e, 0, st2.Disc1Z0), 20.0, 6, 234, 179, 8));
        if (inp2.DualDisc)
        {
            asm.Parts.Add(BuildDiscPart("14_stage2_disc_2", "14 Kademe 2 Disk 2 (180°)", inp2, r2, true, inp2.DiscWidth_mm, new Pt3(-r2.e, 0, st2.Disc2Z0), 30.0, 7, 52, 211, 153));
            asm.Parts.Add(BuildSpacerPart("15_stage2_spacer", "15 Kademe 2 Ara Bilezik", r2, inp2.CenterBearing, inp2.SpacerWidth_mm, st2.SpacerZ0, 25.0));
        }
        asm.Parts.Add(BuildOutputCarrierPart(inp2, r2, st2, 42.0, 8));
        asm.Parts.Add(BuildHousingCoverPart(inp2, r2, r.CommonHousingOuterR, r.CommonBoltCircleR, st2, 56.0));

        var pBearingsT = new SolidPart
        {
            FileSlug = "09_bearings", DisplayName = "09 Tum Rulmanlar (K1+Ara+K2+Cikis)",
            Material = $"{inp.CenterBearing.Designation} + {r.InterstageBearing.Designation} + {inp2.CenterBearing.Designation} + {inp2.OutputBearing.Designation}",
            DefaultR = 140, DefaultG = 145, DefaultB = 155, DefaultOpacity = 0.90,
            ExplodeZ = 36.0, AnimationGroup = 0
        };
        AddPrism(pBearingsT, new Poly2D { Outer = Poly2D.Circle(r1.e, 0, inp.CenterBearing.OD * 0.5, 48, true), Holes = { Poly2D.Circle(r1.e, 0, inp.CenterBearing.Bore * 0.5, 48, false) } }, st1.Disc1Z0, st1.Disc1Z1);
        if (inp.DualDisc)
            AddPrism(pBearingsT, new Poly2D { Outer = Poly2D.Circle(-r1.e, 0, inp.CenterBearing.OD * 0.5, 48, true), Holes = { Poly2D.Circle(-r1.e, 0, inp.CenterBearing.Bore * 0.5, 48, false) } }, st1.Disc2Z0, st1.Disc2Z1);
        double ibZ0 = st2.BaseZ0 + 0.5;
        AddPrism(pBearingsT, new Poly2D { Outer = Poly2D.Circle(0, 0, r.InterstageBearing.OD * 0.5, 56, true), Holes = { Poly2D.Circle(0, 0, r.InterstageBearing.Bore * 0.5, 56, false) } }, ibZ0, ibZ0 + r.InterstageBearing.Width);
        AddPrism(pBearingsT, new Poly2D { Outer = Poly2D.Circle(r2.e, 0, inp2.CenterBearing.OD * 0.5, 48, true), Holes = { Poly2D.Circle(r2.e, 0, inp2.CenterBearing.Bore * 0.5, 48, false) } }, st2.Disc1Z0, st2.Disc1Z1);
        if (inp2.DualDisc)
            AddPrism(pBearingsT, new Poly2D { Outer = Poly2D.Circle(-r2.e, 0, inp2.CenterBearing.OD * 0.5, 48, true), Holes = { Poly2D.Circle(-r2.e, 0, inp2.CenterBearing.Bore * 0.5, 48, false) } }, st2.Disc2Z0, st2.Disc2Z1);
        double obZ0T = st2.CoverZ0 + st2.CoverLipHeight;
        AddPrism(pBearingsT, new Poly2D { Outer = Poly2D.Circle(0, 0, inp2.OutputBearing.OD * 0.5, 64, true), Holes = { Poly2D.Circle(0, 0, inp2.OutputBearing.Bore * 0.5, 64, false) } }, obZ0T, obZ0T + inp2.OutputBearing.Width);
        asm.Parts.Add(pBearingsT);
        return asm;
    }
}
