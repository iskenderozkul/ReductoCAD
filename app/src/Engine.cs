using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace CycloReducto;

public static class Engine
{
    static double Sqrt(double x) => x <= 0 ? 0 : Math.Sqrt(x);

    public static double EffectiveRollerRadius(DesignInput inp)
    {
        double nominal = inp.UseBearingRollers ? inp.RollerBearing.OD / 2.0 : inp.RingPinDia_mm / 2.0;
        return Math.Max(0.2, nominal);
    }

    /// <summary>
    /// Builds the cycloidal disc outer profile in the disc's local coordinate frame.
    /// For k=1: exact analytical shortened epitrochoid + inward normal offset, plus analytical undercut limit.
    /// For k=2: exact kinematic envelope over the full closure period with independent Rw.
    /// </summary>
    static void BuildProfile(
        DesignInput inp,
        int N,
        out double[] profX,
        out double[] profY,
        out double[] profR,
        out double maxAllowedRollerR,
        out bool anyGap)
    {
        int zp = Math.Max(6, inp.Pins);
        int td = Math.Clamp(inp.ToothDiff, 1, 2);
        int zc = zp - td;
        double e = Math.Max(0.05, inp.Eccentricity_mm);
        double rw = Math.Max(e * zp / td + 0.05, inp.RingPitchRadius_mm);
        double rrNominal = EffectiveRollerRadius(inp);
        double rrEff = rrNominal + Math.Max(0.0, inp.ProfileClearance_mm);

        profX = new double[N];
        profY = new double[N];
        profR = new double[N];
        anyGap = false;

        if (td == 1)
        {
            int mFine = Math.Max(4096, zp * 180);
            var rawX = new List<double>(mFine);
            var rawY = new List<double>(mFine);
            var rawAng = new List<double>(mFine);
            double maxPosKappa = 0.0;

            for (int i = 0; i < mFine; i++)
            {
                double t = 2.0 * Math.PI * i / mFine;
                double ct = Math.Cos(t), st = Math.Sin(t);
                double czt = Math.Cos(zp * t), szt = Math.Sin(zp * t);

                double x0 = rw * ct - e * czt;
                double y0 = rw * st - e * szt;

                double dx = -rw * st + e * zp * szt;
                double dy = rw * ct - e * zp * czt;
                double ddx = -rw * ct + e * zp * zp * czt;
                double ddy = -rw * st + e * zp * zp * szt;

                double norm2 = dx * dx + dy * dy;
                double norm = Math.Sqrt(Math.Max(norm2, 1e-18));
                double kappa = (dx * ddy - dy * ddx) / Math.Pow(Math.Max(norm2, 1e-18), 1.5);
                if (kappa > maxPosKappa) maxPosKappa = kappa;

                double nx = -dy / norm;
                double ny = dx / norm;

                rawX.Add(x0 + rrEff * nx);
                rawY.Add(y0 + rrEff * ny);
                rawAng.Add(Math.Atan2(ny, nx));
            }

            // Adaptive resampling: preserves tight root valleys with <0.01 mm chord error
            var keptX = new List<double>(1200) { rawX[0] };
            var keptY = new List<double>(1200) { rawY[0] };
            double lastA = rawAng[0];
            double maxAngStep = 3.5 * Math.PI / 180.0;

            for (int i = 1; i < mFine; i++)
            {
                double dx = rawX[i] - keptX[^1];
                double dy = rawY[i] - keptY[^1];
                double dist = Math.Sqrt(dx * dx + dy * dy);
                double da = rawAng[i] - lastA;
                while (da > Math.PI) da -= 2.0 * Math.PI;
                while (da < -Math.PI) da += 2.0 * Math.PI;
                if (dist >= 0.30 || Math.Abs(da) >= maxAngStep)
                {
                    keptX.Add(rawX[i]);
                    keptY.Add(rawY[i]);
                    lastA = rawAng[i];
                }
            }

            profX = keptX.ToArray();
            profY = keptY.ToArray();
            profR = new double[profX.Length];
            for (int i = 0; i < profX.Length; i++)
                profR[i] = Math.Sqrt(profX[i] * profX[i] + profY[i] * profY[i]);

            maxAllowedRollerR = maxPosKappa > 1e-9 ? 1.0 / maxPosKappa : double.PositiveInfinity;
            EnsureCcw(profX, profY, profR);
            return;
        }

        // k = 2 (dual-lobe): exact kinematic envelope with independent Rw
        int g = (zc % 2 == 0) ? 2 : 1;
        double phiMax = 2.0 * Math.PI * zc / g;
        int M = Math.Max(zp * zc * 8, 900);

        for (int i = 0; i < N; i++)
        {
            double beta = 2.0 * Math.PI * i / N;
            double ux = Math.Cos(beta), uy = Math.Sin(beta);
            double best = double.MaxValue;
            for (int k = 0; k <= M; k++)
            {
                double phi = phiMax * k / M;
                double rot = td * phi / zc;
                double cr = Math.Cos(rot), sr = Math.Sin(rot);
                double cx = e * Math.Cos(phi), cy = e * Math.Sin(phi);
                for (int j = 0; j < zp; j++)
                {
                    double a = 2.0 * Math.PI * j / zp;
                    double pxw = rw * Math.Cos(a) - cx;
                    double pyw = rw * Math.Sin(a) - cy;
                    double px = cr * pxw - sr * pyw;
                    double py = sr * pxw + cr * pyw;
                    double along = px * ux + py * uy;
                    if (along <= 0) continue;
                    double perp2 = px * px + py * py - along * along;
                    if (perp2 >= rrEff * rrEff) continue;
                    double entry = along - Math.Sqrt(rrEff * rrEff - perp2);
                    if (entry < best) best = entry;
                }
            }
            if (best == double.MaxValue) { best = 0.5; anyGap = true; }
            double rad = Math.Max(best, 0.5);
            profR[i] = rad;
            profX[i] = rad * ux;
            profY[i] = rad * uy;
        }

        // Estimate max curvature from profile for k=2 undercut guard
        double maxK2 = EstimateMaxPositiveCurvature(profX, profY);
        maxAllowedRollerR = maxK2 > 1e-9 ? rrEff + 1.0 / maxK2 : rw * 0.45;
        EnsureCcw(profX, profY, profR);
    }

    static void EnsureCcw(double[] x, double[] y, double[] r)
    {
        double area2 = 0;
        int n = x.Length;
        for (int i = 0; i < n; i++)
        {
            int k = (i + 1) % n;
            area2 += x[i] * y[k] - x[k] * y[i];
        }
        if (area2 < 0)
        {
            Array.Reverse(x);
            Array.Reverse(y);
            Array.Reverse(r);
        }
    }

    static double EstimateMaxPositiveCurvature(double[] x, double[] y)
    {
        int n = x.Length;
        double maxK = 0;
        for (int i = 0; i < n; i++)
        {
            int i0 = (i - 1 + n) % n;
            int i2 = (i + 1) % n;
            double ax = x[i] - x[i0], ay = y[i] - y[i0];
            double bx = x[i2] - x[i], by = y[i2] - y[i];
            double la = Math.Sqrt(ax * ax + ay * ay);
            double lb = Math.Sqrt(bx * bx + by * by);
            double lc = Math.Sqrt((x[i2] - x[i0]) * (x[i2] - x[i0]) + (y[i2] - y[i0]) * (y[i2] - y[i0]));
            double cross = ax * by - ay * bx;
            if (cross <= 0 || la < 1e-9 || lb < 1e-9 || lc < 1e-9) continue;
            double k = 2.0 * cross / (la * lb * lc);
            if (k > maxK) maxK = k;
        }
        return maxK;
    }

    static double MinFlankCurvatureRadius(double[] x, double[] y)
    {
        int n = x.Length;
        double minRho = double.MaxValue;
        for (int i = 0; i < n; i++)
        {
            var (x1, y1) = (x[i], y[i]);
            var (x2, y2) = (x[(i + 1) % n], y[(i + 1) % n]);
            var (x3, y3) = (x[(i + 2) % n], y[(i + 2) % n]);
            double la = Math.Sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
            double lb = Math.Sqrt((x3 - x2) * (x3 - x2) + (y3 - y2) * (y3 - y2));
            double lc = Math.Sqrt((x3 - x1) * (x3 - x1) + (y3 - y1) * (y3 - y1));
            double area2 = Math.Abs((x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1));
            if (area2 < 1e-8) continue;
            double rho = la * lb * lc / area2;
            if (rho < minRho) minRho = rho;
        }
        return minRho == double.MaxValue ? 5.0 : minRho;
    }

    /// <summary>
    /// Signed distance from point (px, py) to closed polygon (CCW):
    /// positive = outside polygon, negative = inside polygon.
    /// </summary>
    static double SignedDistanceToPolygon(double px, double py, double[] vx, double[] vy)
    {
        int n = vx.Length;
        double minDist2 = double.MaxValue;
        bool inside = false;
        for (int i = 0, j = n - 1; i < n; j = i++)
        {
            double xi = vx[i], yi = vy[i];
            double xj = vx[j], yj = vy[j];

            // Ray casting for inside test
            if (((yi > py) != (yj > py)) &&
                (px < (xj - xi) * (py - yi) / (yj - yi + 1e-30) + xi))
            {
                inside = !inside;
            }

            // Distance squared to segment [j, i]
            double dx = xi - xj, dy = yi - yj;
            double len2 = dx * dx + dy * dy;
            double t = len2 > 1e-24 ? Math.Clamp(((px - xj) * dx + (py - yj) * dy) / len2, 0.0, 1.0) : 0.0;
            double cx = xj + t * dx, cy = yj + t * dy;
            double d2 = (px - cx) * (px - cx) + (py - cy) * (py - cy);
            if (d2 < minDist2) minDist2 = d2;
        }
        double dist = Math.Sqrt(minDist2);
        return inside ? -dist : dist;
    }

    /// <summary>
    /// Independent full-cycle kinematic verifier: steps crank angle phi across [0, 2pi)
    /// and verifies ring-pin clearance on Disc 1 and Disc 2 plus output-pin hole clearance.
    /// </summary>
    static void VerifyKinematics(DesignInput inp, DesignResult r)
    {
        int steps = 72;
        int n = r.ProfileX.Length;
        var wx = new double[n];
        var wy = new double[n];

        double minClr1 = double.MaxValue;
        double minClr2 = double.MaxValue;
        double minOutClr = double.MaxValue;

        double holeR = r.OutputHoleDia_mm / 2.0;
        double outPinR = inp.OutputPinDia_mm / 2.0;

        for (int s = 0; s < steps; s++)
        {
            double phi = 2.0 * Math.PI * s / steps;
            double rot = -r.ToothDiff * phi / r.Zc;
            double cr = Math.Cos(rot), sr = Math.Sin(rot);
            double camx = r.e * Math.Cos(phi), camy = r.e * Math.Sin(phi);

            // Disc 1 at (+camx, +camy)
            for (int i = 0; i < n; i++)
            {
                wx[i] = cr * r.ProfileX[i] - sr * r.ProfileY[i] + camx;
                wy[i] = sr * r.ProfileX[i] + cr * r.ProfileY[i] + camy;
            }
            for (int j = 0; j < r.Zp; j++)
            {
                double a = 2.0 * Math.PI * j / r.Zp;
                double sd = SignedDistanceToPolygon(r.Rw * Math.Cos(a), r.Rw * Math.Sin(a), wx, wy);
                double clr = sd - r.rp;
                if (clr < minClr1) minClr1 = clr;
            }

            // Disc 2 at (-camx, -camy)
            if (inp.DualDisc)
            {
                for (int i = 0; i < n; i++)
                {
                    wx[i] = cr * r.Disc2ProfileX[i] - sr * r.Disc2ProfileY[i] - camx;
                    wy[i] = sr * r.Disc2ProfileX[i] + cr * r.Disc2ProfileY[i] - camy;
                }
                for (int j = 0; j < r.Zp; j++)
                {
                    double a = 2.0 * Math.PI * j / r.Zp;
                    double sd = SignedDistanceToPolygon(r.Rw * Math.Cos(a), r.Rw * Math.Sin(a), wx, wy);
                    double clr = sd - r.rp;
                    if (clr < minClr2) minClr2 = clr;
                }
            }

            // Output pin clearance inside Disc 1 and Disc 2 output holes
            double outRot = rot; // output carrier rotates at theta_d = -k*phi/Zc
            for (int m = 0; m < inp.OutputPinCount; m++)
            {
                double g = 2.0 * Math.PI * m / inp.OutputPinCount;
                double px = inp.OutputPitchRadius_mm * Math.Cos(g + outRot);
                double py = inp.OutputPitchRadius_mm * Math.Sin(g + outRot);

                var h1 = r.Disc1Holes[m];
                double hx1 = cr * h1.CenterX - sr * h1.CenterY + camx;
                double hy1 = sr * h1.CenterX + cr * h1.CenterY + camy;
                double clrOut1 = holeR - outPinR - Math.Sqrt((px - hx1) * (px - hx1) + (py - hy1) * (py - hy1));
                if (clrOut1 < minOutClr) minOutClr = clrOut1;

                if (inp.DualDisc)
                {
                    var h2 = r.Disc2Holes[m];
                    double hx2 = cr * h2.CenterX - sr * h2.CenterY - camx;
                    double hy2 = sr * h2.CenterX + cr * h2.CenterY - camy;
                    double clrOut2 = holeR - outPinR - Math.Sqrt((px - hx2) * (px - hx2) + (py - hy2) * (py - hy2));
                    if (clrOut2 < minOutClr) minOutClr = clrOut2;
                }
            }
        }

        r.Disc1MinPinClearance_mm = minClr1;
        r.Disc2MinPinClearance_mm = inp.DualDisc ? minClr2 : minClr1;
        r.OutputPinMinClearance_mm = minOutClr;
        r.KinematicVerified =
            r.Disc1MinPinClearance_mm >= -0.008 &&
            (!inp.DualDisc || r.Disc2MinPinClearance_mm >= -0.008) &&
            r.OutputPinMinClearance_mm >= -0.005;
    }

    public static DesignResult Compute(DesignInput inp)
    {
        if (inp.AutoBearings) AutoSelectBearings(inp);
        if (!inp.TandemMode)
        {
            var single = ComputeStageCore(inp, "", true);
            single.IsTandem = false;
            single.TotalRatio = single.StageRatio;
            single.CommonHousingOuterR = single.HousingOuterR;
            single.CommonBoltCircleR = single.HousingBoltCircleR;
            BuildBom(inp, single);
            single.Report = BuildReport(inp, single);
            return single;
        }

        // ---- TWO-STAGE (TANDEM) SOLVER ----
        int zp1 = Math.Max(6, inp.Pins);
        int td1 = Math.Clamp(inp.ToothDiff, 1, 2);
        double i1 = (double)(zp1 - td1) / td1;
        int zp2 = Math.Max(6, inp.Stage2Pins);
        int td2 = Math.Clamp(inp.Stage2ToothDiff, 1, 2);
        double i2 = (double)(zp2 - td2) / td2;
        double totalRatio = i1 * i2;

        var interBearing = inp.InterstageBearing.Bore > 0 ? inp.InterstageBearing : Catalog.Find("6806-2RS");
        double eta = 0.86;
        double torqueMid_Nm = inp.TorqueOut_Nm / (i2 * eta);
        double nMid_rpm = inp.N1_rpm / i1;

        var inp1 = inp.Clone();
        inp1.TorqueOut_Nm = torqueMid_Nm;
        inp1.OutputBearing = interBearing;
        var r1 = ComputeStageCore(inp1, "[K1]", true);

        var inp2 = inp.Clone();
        inp2.TorqueOut_Nm = inp.TorqueOut_Nm;
        inp2.N1_rpm = nMid_rpm;
        inp2.Pins = zp2;
        inp2.ToothDiff = td2;
        inp2.RingPitchRadius_mm = inp.Stage2Rw;
        inp2.Eccentricity_mm = inp.Stage2Ecc;
        inp2.UseBearingRollers = false;
        inp2.RingPinDia_mm = inp.Stage2RingPinDia;
        inp2.DualDisc = inp.Stage2DualDisc;
        inp2.DiscWidth_mm = inp.Stage2DiscWidth;
        inp2.SpacerWidth_mm = inp.Stage2SpacerWidth;
        inp2.OutputPinCount = inp.Stage2OutPinCount;
        inp2.OutputPinDia_mm = inp.Stage2OutPinDia;
        inp2.OutputPitchRadius_mm = inp.Stage2OutPitchR;
        inp2.CenterBearing = inp.Stage2CenterBearing.Bore > 0 ? inp.Stage2CenterBearing : Catalog.Find("6804-2RS");
        inp2.InputShaftDia_mm = interBearing.Bore;
        inp2.BaseThickness_mm = Math.Max(9.0, interBearing.Width + 2.5);
        inp2.AutoOutputLayout = false;
        var r2 = ComputeStageCore(inp2, "[K2]", false);

        double commonOuter = Math.Max(r1.HousingOuterR, r2.HousingOuterR);
        double commonBolt = Math.Max(r1.HousingBoltCircleR, r2.HousingBoltCircleR);

        var st1 = r1.Stackup;
        double diaphragmThick = Math.Max(8.5, interBearing.Width + 2.0);
        double adapterBaseZ = st1.HousingTopZ;
        double off2 = adapterBaseZ + diaphragmThick - r2.Stackup.BaseZ1;

        var st2 = new AxialStackup
        {
            BaseZ0 = adapterBaseZ,
            BaseZ1 = adapterBaseZ + diaphragmThick,
            Disc1Z0 = r2.Stackup.Disc1Z0 + off2,
            Disc1Z1 = r2.Stackup.Disc1Z1 + off2,
            SpacerZ0 = r2.Stackup.SpacerZ0 + off2,
            SpacerZ1 = r2.Stackup.SpacerZ1 + off2,
            Disc2Z0 = r2.Stackup.Disc2Z0 + off2,
            Disc2Z1 = r2.Stackup.Disc2Z1 + off2,
            HousingTopZ = r2.Stackup.HousingTopZ + off2,
            RingPinsZ0 = r2.Stackup.RingPinsZ0 + off2,
            RingPinsZ1 = r2.Stackup.RingPinsZ1 + off2,
            CoverZ0 = r2.Stackup.CoverZ0 + off2,
            CoverZ1 = r2.Stackup.CoverZ1 + off2,
            CoverLipHeight = r2.Stackup.CoverLipHeight,
            OutputPinsZ0 = r2.Stackup.OutputPinsZ0 + off2,
            CarrierFlangeZ0 = r2.Stackup.CarrierFlangeZ0 + off2,
            CarrierFlangeZ1 = r2.Stackup.CarrierFlangeZ1 + off2,
            OutputPinsZ1 = r2.Stackup.OutputPinsZ1 + off2,
            OutputHubZ0 = r2.Stackup.OutputHubZ0 + off2,
            OutputHubZ1 = r2.Stackup.OutputHubZ1 + off2,
            EccentricCollarZ0 = r2.Stackup.EccentricCollarZ0 + off2,
            EccentricCollarZ1 = r2.Stackup.EccentricCollarZ1 + off2,
            EccentricPilotZ0 = r2.Stackup.EccentricPilotZ0 + off2,
            EccentricPilotZ1 = r2.Stackup.EccentricPilotZ1 + off2,
        };

        var r = ComputeStageCore(inp1, "[K1]", true);
        r.IsTandem = true;
        r.Stage1 = r1;
        r.Stage2 = r2;
        r.Stage2Input = inp2;
        r.Stage2Stackup = st2;
        r.InterstageBearing = interBearing;
        r.TotalRatio = totalRatio;
        r.CommonHousingOuterR = commonOuter;
        r.CommonBoltCircleR = commonBolt;
        r.HousingOuterR = commonOuter;
        r.HousingBoltCircleR = commonBolt;
        r.TotalHeight_mm = st2.TotalHeight;
        r.KinematicVerified = r1.KinematicVerified && r2.KinematicVerified;
        r.Checks = new List<CheckResult>(r1.Checks.Count + r2.Checks.Count);
        r.Checks.AddRange(r1.Checks);
        r.Checks.AddRange(r2.Checks);

        BuildTandemBom(inp, r);
        r.Report = BuildTandemReport(inp, r, torqueMid_Nm);
        return r;
    }

    static DesignResult ComputeStageCore(DesignInput inp, string stageLabel, bool checkCamWall)
    {
        var r = new DesignResult();
        string pfx = string.IsNullOrEmpty(stageLabel) ? "" : stageLabel + " ";
        r.Zp = Math.Max(6, inp.Pins);
        int td = Math.Clamp(inp.ToothDiff, 1, 2);
        r.ToothDiff = td;
        r.Zc = r.Zp - td;
        r.e = Math.Max(0.05, inp.Eccentricity_mm);
        r.Rw = Math.Max(1.0, inp.RingPitchRadius_mm);
        r.rp = EffectiveRollerRadius(inp);
        r.dr = Math.Max(0.0, inp.ProfileClearance_mm);
        r.contactWidth = inp.UseBearingRollers
            ? Math.Min(inp.DiscWidth_mm, inp.RollerBearing.Width)
            : inp.DiscWidth_mm;
        r.StageRatio = (double)r.Zc / td;
        r.ShorteningRatio_K1 = (r.e * r.Zp) / (td * r.Rw);
        r.REN = r.Rw * td / (r.e * r.Zp);
        r.BoreRadius = inp.CenterBearing.OD / 2.0;

        int N = Math.Clamp(inp.ProfileSegments, 180, 1440);
        BuildProfile(inp, N, out r.ProfileX, out r.ProfileY, out r.ProfileR, out r.MaxAllowedRollerRadius, out bool anyGap);

        r.TipRadius = r.ProfileR.Max();
        r.RootRadius = r.ProfileR.Min();
        r.MinCurvRadius = MinFlankCurvatureRadius(r.ProfileX, r.ProfileY);

        // Disc 2 outer profile: phase shifted by -k*pi/Zc so output holes stay at identical gamma_m
        int nProf = r.ProfileX.Length;
        double phaseShift = -td * Math.PI / r.Zc;
        double cp = Math.Cos(phaseShift), sp = Math.Sin(phaseShift);
        r.Disc2ProfileX = new double[nProf];
        r.Disc2ProfileY = new double[nProf];
        for (int i = 0; i < nProf; i++)
        {
            r.Disc2ProfileX[i] = cp * r.ProfileX[i] - sp * r.ProfileY[i];
            r.Disc2ProfileY[i] = sp * r.ProfileX[i] + cp * r.ProfileY[i];
        }

        // Output holes (D_hole = D_out_pin + 2*e + 2*c_out)
        if (inp.AutoOutputLayout)
        {
            double autoHoleDia = inp.OutputPinDia_mm + 2.0 * r.e + 2.0 * inp.OutputHoleClearance_mm;
            double rMin = r.BoreRadius + autoHoleDia / 2.0 + 2.5;
            double rMax = r.RootRadius - autoHoleDia / 2.0 - 2.5;
            if (rMax > rMin)
                inp.OutputPitchRadius_mm = Math.Round((rMin + rMax) * 0.5, 1);
        }

        r.OutputHoleDia_mm = inp.OutputPinDia_mm + 2.0 * r.e + 2.0 * inp.OutputHoleClearance_mm;
        double outHoleR = r.OutputHoleDia_mm / 2.0;
        r.Disc1Holes.Clear();
        r.Disc2Holes.Clear();
        int nOut = Math.Max(3, inp.OutputPinCount);
        for (int m = 0; m < nOut; m++)
        {
            double g = 2.0 * Math.PI * m / nOut;
            double hx = inp.OutputPitchRadius_mm * Math.Cos(g);
            double hy = inp.OutputPitchRadius_mm * Math.Sin(g);
            var h = new OutputHoleSpec(hx, hy, outHoleR);
            r.Disc1Holes.Add(h);
            r.Disc2Holes.Add(h);
        }

        // Web thickness checks inside cycloidal discs
        r.InnerWeb_mm = inp.OutputPitchRadius_mm - outHoleR - r.BoreRadius;
        r.OuterWeb_mm = r.RootRadius - (inp.OutputPitchRadius_mm + outHoleR);
        double holeChord = 2.0 * inp.OutputPitchRadius_mm * Math.Sin(Math.PI / nOut);
        r.AdjacentHoleWeb_mm = holeChord - r.OutputHoleDia_mm;
        double pinChord = 2.0 * r.Rw * Math.Sin(Math.PI / r.Zp);
        r.PinChordGap_mm = pinChord - 2.0 * r.rp;
        r.CamMinWall_mm = inp.CenterBearing.Bore / 2.0 - r.e - inp.InputShaftDia_mm / 2.0;

        // Independent full-cycle kinematic verification
        VerifyKinematics(inp, r);

        // Housing & axial stackup geometry
        double housingMinInner = r.TipRadius + r.e + 1.0;
        r.HousingInnerR = Math.Max(housingMinInner, r.Rw + r.rp + 0.5);
        r.HousingBoltCircleR = r.Rw + r.rp + Math.Max(3.0, inp.HousingBoltDia_mm * 0.9);
        r.HousingOuterR = Math.Max(
            r.HousingBoltCircleR + inp.HousingBoltDia_mm * 0.9 + 2.5,
            r.Rw + r.rp + inp.HousingWall_mm);
        // Ensure NEMA motor flange fits within base plate outer diameter if needed
        double motorCornerR = inp.MotorMount.IsSquarePattern
            ? inp.MotorMount.BoltSpacing_mm * Math.Sqrt(2) * 0.5 + inp.MotorMount.BoltHoleDia_mm
            : inp.MotorMount.FlangeSize_mm * 0.5;
        if (r.HousingOuterR < motorCornerR + 2.0)
            r.HousingOuterR = Math.Ceiling(motorCornerR + 2.0);
        r.HousingBoltCircleR = Math.Max(r.Rw + r.rp + inp.HousingBoltDia_mm * 0.8 + 1.8, r.HousingOuterR - inp.HousingBoltDia_mm - 2.0);
        r.CarrierFlangeR = Math.Min(r.HousingInnerR - 1.5, inp.OutputPitchRadius_mm + inp.OutputPinDia_mm / 2.0 + 3.0);

        // Exact Z axial stackup
        var st = new AxialStackup();
        st.BaseZ0 = 0.0;
        st.BaseZ1 = inp.BaseThickness_mm;
        st.Disc1Z0 = st.BaseZ1 + st.BaseClearance;
        st.Disc1Z1 = st.Disc1Z0 + inp.DiscWidth_mm;
        if (inp.DualDisc)
        {
            st.SpacerZ0 = st.Disc1Z1;
            st.SpacerZ1 = st.SpacerZ0 + inp.SpacerWidth_mm;
            st.Disc2Z0 = st.SpacerZ1;
            st.Disc2Z1 = st.Disc2Z0 + inp.DiscWidth_mm;
        }
        else
        {
            st.SpacerZ0 = st.Disc1Z1;
            st.SpacerZ1 = st.Disc1Z1;
            st.Disc2Z0 = st.Disc1Z1;
            st.Disc2Z1 = st.Disc1Z1;
        }
        double discsTopZ = inp.DualDisc ? st.Disc2Z1 : st.Disc1Z1;
        st.HousingTopZ = discsTopZ + st.TopClearance;

        double pinSeatDepth = Math.Min(3.0, inp.BaseThickness_mm * 0.4);
        st.RingPinsZ0 = st.BaseZ1 - pinSeatDepth;
        st.RingPinsZ1 = st.HousingTopZ + Math.Min(2.5, inp.CoverThickness_mm * 0.35);

        st.CoverZ0 = st.HousingTopZ;
        st.CoverZ1 = st.CoverZ0 + inp.CoverThickness_mm;
        st.CoverLipHeight = Math.Max(1.5, inp.CoverThickness_mm - inp.OutputBearing.Width);

        st.OutputPinsZ0 = st.Disc1Z0 + 0.5;
        double carrierFlangeThick = Math.Max(3.5, Math.Min(5.0, st.CoverLipHeight + 2.0));
        st.CarrierFlangeZ0 = st.HousingTopZ + 0.5;
        st.CarrierFlangeZ1 = st.CarrierFlangeZ0 + carrierFlangeThick;
        st.OutputPinsZ1 = st.CarrierFlangeZ0;

        st.OutputHubZ0 = st.CarrierFlangeZ1;
        st.OutputHubZ1 = st.CoverZ1 + 4.0;

        st.EccentricCollarZ0 = st.BaseZ1 - 0.5;
        st.EccentricCollarZ1 = st.Disc1Z0;
        st.EccentricPilotZ0 = discsTopZ;
        st.EccentricPilotZ1 = st.CarrierFlangeZ0 - 0.5;

        r.Stackup = st;
        r.TotalHeight_mm = st.TotalHeight;

        // Disc mass calculation (outer polygon area - center bore - output holes)
        double polyArea = 0;
        for (int i = 0; i < nProf; i++)
        {
            int k = (i + 1) % nProf;
            polyArea += r.ProfileX[i] * r.ProfileY[k] - r.ProfileX[k] * r.ProfileY[i];
        }
        double netDiscArea = Math.Abs(polyArea) * 0.5
            - Math.PI * r.BoreRadius * r.BoreRadius
            - nOut * Math.PI * outHoleR * outHoleR;
        r.DiscMass_g = Math.Max(0, netDiscArea) * inp.DiscWidth_mm * (inp.DiscSteel.Density_g_cm3 / 1000.0);

        // Rough total assembly mass estimate
        double housingVol = Math.PI * r.HousingOuterR * r.HousingOuterR * inp.BaseThickness_mm
            + Math.PI * (r.HousingOuterR * r.HousingOuterR - r.HousingInnerR * r.HousingInnerR) * (st.HousingTopZ - st.BaseZ1)
            + Math.PI * (r.HousingOuterR * r.HousingOuterR - Math.Pow(inp.OutputBearing.OD / 2.0, 2)) * inp.CoverThickness_mm;
        double pinVol = r.Zp * Math.PI * r.rp * r.rp * (st.RingPinsZ1 - st.RingPinsZ0);
        r.TotalEstimatedMass_g = r.DiscMass_g * (inp.DualDisc ? 2 : 1)
            + housingVol * (inp.DiscSteel.Density_g_cm3 / 1000.0)
            + pinVol * (7.85 / 1000.0);

        // ---- Forces & torques ----
        r.T2_Nmm = inp.TorqueOut_Nm * 1000.0 * inp.AppFactor;
        double eta = 0.86;
        r.T1_Nmm = r.T2_Nmm / (r.StageRatio * eta);
        double tPerDisc = inp.DualDisc ? 0.55 * r.T2_Nmm : r.T2_Nmm;

        // Ring pin contact force Fmax (approx 45% effective cosine-distributed load)
        r.Fmax_N = tPerDisc / (0.45 * r.Zp * r.Rw);
        // Output carrier pin force (approx 45% pins sharing torque per disc)
        r.FoutPin_N = tPerDisc / (0.45 * nOut * inp.OutputPitchRadius_mm);

        // ---- Hertz contact stresses ----
        double E1 = inp.DiscSteel.E_MPa, E2 = 206000.0, nu1 = inp.DiscSteel.Nu, nu2 = 0.30;
        double Estar = 2.0 / ((1.0 - nu1 * nu1) / E1 + (1.0 - nu2 * nu2) / E2);

        double sumRhoRing = 1.0 / r.rp + 1.0 / Math.Max(r.MinCurvRadius, 0.3);
        r.Hertz_p0 = 0.418 * Sqrt(r.Fmax_N / Math.Max(r.contactWidth, 0.5) * Estar * sumRhoRing);
        r.Hertz_a_mm = 2.0 * r.Fmax_N / (Math.PI * Math.Max(r.Hertz_p0, 1.0) * Math.Max(r.contactWidth, 0.5));

        // Conforming cylinder-in-hole contact for output pins: sumRho = 1/R_pin - 1/R_hole
        double rOutPin = inp.OutputPinDia_mm / 2.0;
        double sumRhoOut = Math.Max(0.005, 1.0 / rOutPin - 1.0 / outHoleR);
        r.Hertz_outPin_p0 = 0.418 * Sqrt(r.FoutPin_N / Math.Max(inp.DiscWidth_mm, 0.5) * Estar * sumRhoOut);

        // ---- Ring pin & Output pin shear / bending ----
        double dPin = 2.0 * r.rp;
        double areaPin = Math.PI * r.rp * r.rp;
        r.PinShear_MPa = inp.UseBearingRollers ? 0.0 : r.Fmax_N / areaPin;
        double pinSpan = (st.HousingTopZ - st.BaseZ1) * 0.5;
        r.PinBending_MPa = inp.UseBearingRollers
            ? 0.0
            : (r.Fmax_N * pinSpan * 0.25) / (Math.PI * Math.Pow(dPin, 3) / 32.0);

        double areaOutPin = Math.PI * rOutPin * rOutPin;
        r.OutPinShear_MPa = (r.FoutPin_N * (inp.DualDisc ? 1.8 : 1.0)) / areaOutPin;
        double outArm = inp.DualDisc ? (st.CarrierFlangeZ0 - st.Disc1Z0) * 0.55 : inp.DiscWidth_mm * 0.5 + 1.0;
        r.OutPinBending_MPa = (r.FoutPin_N * outArm) / (Math.PI * Math.Pow(inp.OutputPinDia_mm, 3) / 32.0);

        // ---- Bearing L10 lives ----
        double n2 = inp.N1_rpm / r.StageRatio;
        double nRelDisc = inp.N1_rpm / r.Zc;
        double nEcc = Math.Max(inp.N1_rpm + n2, 0.1);
        r.RollerL10h = inp.UseBearingRollers
            ? 1e6 / (60.0 * Math.Max(nRelDisc, 0.1)) * Math.Pow(inp.RollerBearing.C_kN * 1000.0 / Math.Max(r.Fmax_N, 1.0), 3.0)
            : double.PositiveInfinity;
        double pCenter = Math.Max(1.0, 1.25 * tPerDisc / r.Rw);
        r.CenterL10h = 1e6 / (60.0 * nEcc) * Math.Pow(inp.CenterBearing.C_kN * 1000.0 / pCenter, 3.0);
        double pOut = Math.Max(1.0, r.Fmax_N * 0.75);
        r.OutputL10h = 1e6 / (60.0 * Math.Max(n2, 0.1)) * Math.Pow(inp.OutputBearing.C_kN * 1000.0 / pOut, 3.0);

        // ---- Eccentric shaft & output shaft ----
        double dCam = Math.Max(inp.CenterBearing.Bore, 4.0);
        double lc = inp.DiscWidth_mm + 4.0;
        double sigB = 32.0 * pCenter * lc * 0.5 / (Math.PI * Math.Pow(dCam, 3));
        double tauT = 16.0 * r.T1_Nmm / (Math.PI * Math.Pow(Math.Max(inp.InputShaftDia_mm, 3.0), 3));
        r.ShaftVonMises_MPa = Math.Sqrt(sigB * sigB + 3.0 * tauT * tauT);

        double outWallD = Math.Max(4.0, inp.OutputBearing.Bore);
        r.OutputShaftTau_MPa = 16.0 * r.T2_Nmm / (Math.PI * Math.Pow(outWallD, 3));
        r.OutputShaftMinD = Math.Cbrt(16.0 * r.T2_Nmm * inp.Safety / (Math.PI * inp.ShaftSteel.TauAllow_MPa));

        // ---- Engineering & Geometric Verification Checklist ----
        void ChkLe(string name, double val, double lim, string unit, string detail)
            => r.Checks.Add(new CheckResult { Name = pfx + name, Value = val, Limit = lim, Unit = unit, Ok = val <= lim, Detail = detail });
        void ChkGe(string name, double val, double lim, string unit, string detail)
            => r.Checks.Add(new CheckResult { Name = pfx + name, Value = val, Limit = lim, Unit = unit, Ok = val >= lim, Detail = detail });

        // Kinematics & geometry
        ChkLe("Geometri: Kisaltma orani K1 = e*Zp/(k*Rw)", r.ShorteningRatio_K1, 0.92, "",
            $"REN = {r.REN:0.###} (K1 < 0.92 onerilir)");
        ChkLe("Geometri: Alttan kesme (Undercut)", r.rp + r.dr, r.MaxAllowedRollerRadius, "mm",
            $"Efektif pim r={r.rp + r.dr:0.##} < max={r.MaxAllowedRollerRadius:0.##} mm");
        ChkGe("Kinematik: Disk 1 pim boslugu", r.Disc1MinPinClearance_mm, -0.008, "mm",
            "360° tam devir pim-lob cakisma testi (Disk 1)");
        if (inp.DualDisc)
        {
            ChkGe("Kinematik: Disk 2 (180°) pim boslugu", r.Disc2MinPinClearance_mm, -0.008, "mm",
                "360° tam devir pim-lob cakisma testi (Disk 2)");
        }
        ChkGe("Kinematik: Cikis pimi delik boslugu", r.OutputPinMinClearance_mm, -0.005, "mm",
            "Cikis pimleri delik cidarina carpmamali");
        ChkGe("Geometri: Ic et (merkez - cikis deligi)", r.InnerWeb_mm, 1.8, "mm",
            "Merkez rulman yatagi ile cikis deligi arasi minimum et");
        ChkGe("Geometri: Dis et (cikis deligi - dis dibi)", r.OuterWeb_mm, 1.8, "mm",
            "Cikis deligi ile sikloid dis dibi arasi minimum et");
        ChkGe("Geometri: Cikis delikleri arasi et", r.AdjacentHoleWeb_mm, 1.8, "mm",
            "Komsu cikis delikleri arasi kopru et kalinligi");
        ChkGe("Geometri: Sabit pimler arasi bosluk", r.PinChordGap_mm, 0.5, "mm",
            "Kasa cevresindeki komsu sabit pimler arasi aciklik");
        if (checkCamWall)
        {
            ChkGe("Geometri: Eksantrik kam et kalinligi", r.CamMinWall_mm, 1.2, "mm",
                $"(R_rulman={inp.CenterBearing.Bore / 2:0.#} - e={r.e:0.#} - R_mil={inp.InputShaftDia_mm / 2:0.#})");
        }

        if (anyGap)
        {
            r.Checks.Add(new CheckResult
            {
                Name = pfx + "Geometri: Zarf kapanisi",
                Value = 1,
                Limit = 0,
                Unit = "",
                Ok = false,
                Detail = "k=2 zarf profili olusturulamadi; Rw/e/Zp oranini kontrol edin"
            });
        }

        // Strength & bearing checks
        ChkLe("Mukavemet: Hertz dis temasi p0", r.Hertz_p0, inp.DiscSteel.P0Allow_MPa, "MPa",
            $"{inp.DiscSteel.Name}");
        ChkLe("Mukavemet: Cikis pimi Hertz temasi", r.Hertz_outPin_p0, inp.DiscSteel.P0Allow_MPa, "MPa",
            $"F_out={r.FoutPin_N:0} N / pim");
        if (!inp.UseBearingRollers)
        {
            ChkLe("Mukavemet: Sabit pim kesme+egilme", r.PinBending_MPa, 720.0 / inp.Safety, "MPa",
                $"DIN 6325 Ø{dPin:0.#} sert pim");
        }
        else
        {
            ChkGe("Rulman: Pim rulmani L10 omru", Math.Min(r.RollerL10h, 1e8), inp.LifeHours, "h",
                $"{inp.RollerBearing.Designation}");
        }
        ChkLe("Mukavemet: Cikis pimi egilme", r.OutPinBending_MPa, 720.0 / inp.Safety, "MPa",
            $"{nOut} adet Ø{inp.OutputPinDia_mm:0.#} mm cikis pimi");
        ChkLe("Mukavemet: Eksantrik mil von Mises", r.ShaftVonMises_MPa, inp.ShaftSteel.SigmaAllow_MPa / inp.Safety, "MPa",
            $"{inp.ShaftSteel.Name}");
        ChkGe("Rulman: Eksantrik rulman L10", Math.Min(r.CenterL10h, 1e8), inp.LifeHours, "h",
            $"{inp.CenterBearing.Designation}");
        ChkGe("Rulman: Cikis ana rulman L10", Math.Min(r.OutputL10h, 1e8), inp.LifeHours, "h",
            $"{inp.OutputBearing.Designation}");
        ChkLe("Mukavemet: Cikis tasiyici kesme", r.OutputShaftTau_MPa, inp.ShaftSteel.TauAllow_MPa / inp.Safety, "MPa",
            $"Min mil capi Ø{r.OutputShaftMinD:0.#} mm");

        return r;
    }

    static void BuildTandemBom(DesignInput inp, DesignResult r)
    {
        var r1 = r.Stage1!; var r2 = r.Stage2!;
        var st1 = r1.Stackup; var st2 = r.Stage2Stackup!;
        r.BomItems.Clear();
        int idx = 1;
        r.BomItems.Add(new BomItem(idx++, "01 Alt Govde (Kademe 1 + Motor)", 1, inp.DiscSteel.Name,
            $"OD Ø{2 * r.CommonHousingOuterR:0.#} x H{st1.HousingTopZ:0.#} mm ({inp.MotorMount.Name})"));
        r.BomItems.Add(new BomItem(idx++, "02 Kademe 1 Sabit Pimleri", r1.Zp, "DIN 6325 Celik",
            $"Ø{2 * r1.rp:0.#} x L{st1.RingPinsZ1 - st1.RingPinsZ0:0.#} mm, Rw1={r1.Rw:0.#}"));
        r.BomItems.Add(new BomItem(idx++, "03 Kademe 1 Disk 1", 1, inp.DiscSteel.Name,
            $"Zc1={r1.Zc}, Tepe Ø{2 * r1.TipRadius:0.#} x {inp.DiscWidth_mm:0.#} mm"));
        if (inp.DualDisc)
        {
            r.BomItems.Add(new BomItem(idx++, "04 Kademe 1 Disk 2 (180°)", 1, inp.DiscSteel.Name,
                $"Zc1={r1.Zc}, Faz {-r1.ToothDiff * 180.0 / r1.Zc:0.#}°"));
            r.BomItems.Add(new BomItem(idx++, "06 Kademe 1 Ara Bilezik", 1, "Ck45 / Paslanmaz", $"{inp.SpacerWidth_mm:0.#} mm"));
        }
        r.BomItems.Add(new BomItem(idx++, "05 Giris Eksantrik Mili", 1, inp.ShaftSteel.Name,
            $"Mil Ø{inp.InputShaftDia_mm:0.#}, e1={r1.e:0.##} mm"));
        r.BomItems.Add(new BomItem(idx++, "10 Ara Kademe Govdesi", 1, inp.DiscSteel.Name,
            $"OD Ø{2 * r.CommonHousingOuterR:0.#}, Diyafram {st2.BaseZ1 - st2.BaseZ0:0.#} mm"));
        r.BomItems.Add(new BomItem(idx++, "11 Ara Kademe Tasiyici + Kam Mili", 1, inp.ShaftSteel.Name,
            $"{inp.OutputPinCount}x Ø{inp.OutputPinDia_mm:0.#} pim + e2={r2.e:0.##} mm kam"));
        r.BomItems.Add(new BomItem(idx++, "12 Kademe 2 Sabit Pimleri", r2.Zp, "DIN 6325 Celik",
            $"Ø{2 * r2.rp:0.#} x L{st2.RingPinsZ1 - st2.RingPinsZ0:0.#} mm, Rw2={r2.Rw:0.#}"));
        r.BomItems.Add(new BomItem(idx++, "13 Kademe 2 Disk 1", 1, inp.DiscSteel.Name,
            $"Zc2={r2.Zc}, Tepe Ø{2 * r2.TipRadius:0.#} x {inp.Stage2DiscWidth:0.#} mm"));
        if (inp.Stage2DualDisc)
        {
            r.BomItems.Add(new BomItem(idx++, "14 Kademe 2 Disk 2 (180°)", 1, inp.DiscSteel.Name,
                $"Zc2={r2.Zc}, Faz {-r2.ToothDiff * 180.0 / r2.Zc:0.#}°"));
            r.BomItems.Add(new BomItem(idx++, "15 Kademe 2 Ara Bilezik", 1, "Ck45 / Paslanmaz", $"{inp.Stage2SpacerWidth:0.#} mm"));
        }
        r.BomItems.Add(new BomItem(idx++, "07 Nihai Cikis Tasiyici & Pimler", 1, inp.ShaftSteel.Name,
            $"{inp.Stage2OutPinCount}x Ø{inp.Stage2OutPinDia:0.#} pim @ R={inp.Stage2OutPitchR:0.#} mm"));
        r.BomItems.Add(new BomItem(idx++, "08 Ust Kapak (Kademe 2)", 1, inp.DiscSteel.Name,
            $"OD Ø{2 * r.CommonHousingOuterR:0.#} x {inp.CoverThickness_mm:0.#} mm"));
        r.BomItems.Add(new BomItem(idx++, "09 Rulman Seti (K1 + Ara + K2 + Cikis)",
            (inp.DualDisc ? 2 : 1) + 1 + (inp.Stage2DualDisc ? 2 : 1) + 1,
            $"{inp.CenterBearing.Designation} / {r.InterstageBearing.Designation} / {inp.Stage2CenterBearing.Designation} / {inp.OutputBearing.Designation}",
            "Tam rulman seti"));
    }

    static string BuildTandemReport(DesignInput inp, DesignResult r, double torqueMid_Nm)
    {
        string F(string s, params object[] a) => string.Format(CultureInfo.InvariantCulture, s, a);
        var r1 = r.Stage1!; var r2 = r.Stage2!;
        var st2 = r.Stage2Stackup!;
        var sb = new StringBuilder();
        sb.AppendLine("CYCLOREDUCTO 2.0 - TANDEM (2 KADEMELI) SIKLOIDAL REDUKTOR RAPORU");
        sb.AppendLine("Tasarim: Dr. Iskender OZKUL (2026)");
        sb.AppendLine("-----------------------------------------------------------------");
        sb.AppendLine(LegalNotice.ShortTr);
        sb.AppendLine("=================================================================");
        sb.AppendLine(F("Preset / Tasarim : {0}", inp.PresetName));
        sb.AppendLine(F("Toplam Tahvil    : i1 ({0:0.##}:1) x i2 ({1:0.##}:1) = {2:0.##}:1", r1.StageRatio, r2.StageRatio, r.TotalRatio));
        sb.AppendLine(F("Calisma          : T_cikis={0:0.##} Nm @ {1:0.##} rpm | Giris n1={2:0.#} rpm | T_ara={3:0.##} Nm",
            inp.TorqueOut_Nm, inp.N1_rpm / r.TotalRatio, inp.N1_rpm, torqueMid_Nm));
        sb.AppendLine(F("Ortak Kasa OD    : Ø{0:0.#} mm | Toplam Yukseklik: {1:0.#} mm", 2 * r.CommonHousingOuterR, st2.TotalHeight));
        sb.AppendLine(F("KADEME 1: Zp1={0}, Zc1={1}, Rw1={2:0.#}, e1={3:0.##}, Disk1/2 bosluk={4:0.####}/{5:0.####} mm",
            r1.Zp, r1.Zc, r1.Rw, r1.e, r1.Disc1MinPinClearance_mm, r1.Disc2MinPinClearance_mm));
        sb.AppendLine(F("KADEME 2: Zp2={0}, Zc2={1}, Rw2={2:0.#}, e2={3:0.##}, Disk1/2 bosluk={4:0.####}/{5:0.####} mm",
            r2.Zp, r2.Zc, r2.Rw, r2.e, r2.Disc1MinPinClearance_mm, r2.Disc2MinPinClearance_mm));
        sb.AppendLine();
        sb.AppendLine("KONTROL LISTESI (K1 + K2):");
        foreach (var c in r.Checks) sb.AppendLine("  " + c);
        int bad = r.Checks.Count(c => !c.Ok);
        sb.AppendLine();
        sb.AppendLine(bad == 0 ? "SONUC: TUM TANDEM (K1 + K2) KONTROLLERI ONAYLANDI." : $"SONUC: {bad} ADET HATA/UYARI VAR.");
        sb.AppendLine();
        sb.AppendLine(LegalNotice.FullTr);
        return sb.ToString();
    }

    static void BuildBom(DesignInput inp, DesignResult r)
    {
        r.BomItems.Clear();
        int idx = 1;
        r.BomItems.Add(new BomItem(idx++, "01 Alt Govde (Motor & Pim Kasasi)", 1, inp.DiscSteel.Name,
            $"OD Ø{2 * r.HousingOuterR:0.#} x H{r.Stackup.HousingTopZ:0.#} mm ({inp.MotorMount.Name})"));
        r.BomItems.Add(new BomItem(idx++, "02 Sabit Kasa Pimleri", r.Zp,
            inp.UseBearingRollers ? inp.RollerBearing.Designation : "DIN 6325 Sertlestirilmis Celik",
            $"Ø{2 * r.rp:0.#} x L{r.Stackup.RingPinsZ1 - r.Stackup.RingPinsZ0:0.#} mm, Rw={r.Rw:0.#}"));
        r.BomItems.Add(new BomItem(idx++, "03 Sikloidal Disk 1", 1, inp.DiscSteel.Name,
            $"Zc={r.Zc}, Tepe Ø{2 * r.TipRadius:0.#}, Kalinlik {inp.DiscWidth_mm:0.#} mm, {inp.OutputPinCount} delik"));
        if (inp.DualDisc)
        {
            r.BomItems.Add(new BomItem(idx++, "04 Sikloidal Disk 2 (180° Faz)", 1, inp.DiscSteel.Name,
                $"Zc={r.Zc}, Faz kayik {-r.ToothDiff * 180.0 / r.Zc:0.##}°, Kalinlik {inp.DiscWidth_mm:0.#} mm"));
            r.BomItems.Add(new BomItem(idx++, "06 Ara Bilezik (Spacer)", 1, "Ck45 / Paslanmaz",
                $"ID Ø{inp.CenterBearing.Bore + 1:0.#} x OD Ø{inp.CenterBearing.OD + 4:0.#} x {inp.SpacerWidth_mm:0.#} mm"));
        }
        r.BomItems.Add(new BomItem(idx++, "05 Eksantrik Giris Mili", 1, inp.ShaftSteel.Name,
            $"Mil Ø{inp.InputShaftDia_mm:0.#}, e={r.e:0.##} mm, Kam Ø{inp.CenterBearing.Bore:0.#}"));
        r.BomItems.Add(new BomItem(idx++, "07 Cikis Tasiyici & Pimler", 1, inp.ShaftSteel.Name,
            $"{inp.OutputPinCount}x Ø{inp.OutputPinDia_mm:0.#} pim @ R={inp.OutputPitchRadius_mm:0.#} mm"));
        r.BomItems.Add(new BomItem(idx++, "08 Ust Kapak (Rulman Yatagi)", 1, inp.DiscSteel.Name,
            $"OD Ø{2 * r.HousingOuterR:0.#} x {inp.CoverThickness_mm:0.#} mm"));
        r.BomItems.Add(new BomItem(idx++, "09a Eksantrik Disk Rulmani", inp.DualDisc ? 2 : 1,
            inp.CenterBearing.Designation,
            $"Ø{inp.CenterBearing.Bore:0.#}x{inp.CenterBearing.OD:0.#}x{inp.CenterBearing.Width:0.#} mm"));
        r.BomItems.Add(new BomItem(idx++, "09b Cikis Ana Rulmani", 1,
            inp.OutputBearing.Designation,
            $"Ø{inp.OutputBearing.Bore:0.#}x{inp.OutputBearing.OD:0.#}x{inp.OutputBearing.Width:0.#} mm"));
    }

    static string BuildReport(DesignInput inp, DesignResult r)
    {
        string F(string s, params object[] a) => string.Format(CultureInfo.InvariantCulture, s, a);
        double tPerDisc = inp.DualDisc ? 0.55 * r.T2_Nmm : r.T2_Nmm;
        double pCenter = Math.Max(1.0, 1.25 * tPerDisc / r.Rw);
        double pOut = Math.Max(1.0, r.Fmax_N * 0.75);
        var sb = new StringBuilder();
        sb.AppendLine("CYCLOREDUCTO 2.0 - SIKLOIDAL REDUKTOR MUHENDISLIK VE CAD RAPORU");
        sb.AppendLine("Tasarim: Dr. Iskender OZKUL (2026)");
        sb.AppendLine("-----------------------------------------------------------------");
        sb.AppendLine(LegalNotice.ShortTr);
        sb.AppendLine("=================================================================");
        sb.AppendLine(F("Profil / Preset : {0}", inp.PresetName));
        sb.AppendLine(F("Calisma         : T2 = {0:0.##} Nm, n1 = {1:0.#} rpm, KA = {2:0.##}, SF = {3:0.##}, Omur = {4:0} h",
            inp.TorqueOut_Nm, inp.N1_rpm, inp.AppFactor, inp.Safety, inp.LifeHours));
        sb.AppendLine();
        sb.AppendLine("1. SIKLOIDAL GEOMETRI VE DELIK ANALIZI");
        sb.AppendLine(F("  Zp = {0} sabit pim | Zc = {1} lob | k = {2} | Tahvil i = {3:0.###}:1 | Cift Disk = {4}",
            r.Zp, r.Zc, r.ToothDiff, r.StageRatio, inp.DualDisc ? "EVET (180°)" : "HAYIR"));
        sb.AppendLine(F("  Rw = {0:0.###} mm | e = {1:0.###} mm | K1 = {2:0.###} | REN = {3:0.###}",
            r.Rw, r.e, r.ShorteningRatio_K1, r.REN));
        sb.AppendLine(F("  Sabit pim Ø{0:0.###} mm ({1}) | dr = {2:0.###} mm | Max izinli r_pim = {3:0.###} mm",
            2 * r.rp, inp.UseBearingRollers ? inp.RollerBearing.Designation : "DIN 6325", r.dr, r.MaxAllowedRollerRadius));
        sb.AppendLine(F("  Disk tepe R = {0:0.###} mm | Dis dibi R = {1:0.###} mm | Min egrilik R = {2:0.###} mm",
            r.TipRadius, r.RootRadius, r.MinCurvRadius));
        sb.AppendLine(F("  Merkez rulman deligi Ø{0:0.###} mm ({1}) | Cikis delikleri: {2}x Ø{3:0.###} mm @ R_out={4:0.##} mm",
            2 * r.BoreRadius, inp.CenterBearing.Designation, inp.OutputPinCount, r.OutputHoleDia_mm, inp.OutputPitchRadius_mm));
        sb.AppendLine(F("  Et kalinliklari -> Ic et: {0:0.##} mm | Dis et: {1:0.##} mm | Delikler arasi: {2:0.##} mm | Pim araligi: {3:0.##} mm",
            r.InnerWeb_mm, r.OuterWeb_mm, r.AdjacentHoleWeb_mm, r.PinChordGap_mm));
        sb.AppendLine(F("  360° Kinematik Dogrulama -> Disk1 min bosluk: {0:0.####} mm | Disk2 min bosluk: {1:0.####} mm | Cikis pimi: {2:0.####} mm",
            r.Disc1MinPinClearance_mm, r.Disc2MinPinClearance_mm, r.OutputPinMinClearance_mm));
        sb.AppendLine();
        sb.AppendLine("2. KASA VE EKSENEL YIGILMA (STACKUP)");
        sb.AppendLine(F("  Motor arayuzu : {0} (Mil Ø{1:0.##} mm)", inp.MotorMount.Name, inp.InputShaftDia_mm));
        sb.AppendLine(F("  Kasa dis capi : Ø{0:0.##} mm | Ic oyuk Ø{1:0.##} mm | Civata dairesi Ø{2:0.##} mm ({3}x Ø{4:0.#})",
            2 * r.HousingOuterR, 2 * r.HousingInnerR, 2 * r.HousingBoltCircleR, inp.HousingBoltCount, inp.HousingBoltDia_mm));
        sb.AppendLine(F("  Toplam yukseklik: {0:0.##} mm (Alt:{1:0.#}, Disk1:{2:0.#}, Ara:{3:0.#}, Disk2:{4:0.#}, Kapak:{5:0.#})",
            r.TotalHeight_mm, inp.BaseThickness_mm, inp.DiscWidth_mm, inp.DualDisc ? inp.SpacerWidth_mm : 0, inp.DualDisc ? inp.DiscWidth_mm : 0, inp.CoverThickness_mm));
        sb.AppendLine(F("  Disk kutlesi   : {0:0.#} g/adet | Tahmini toplam kutle: {1:0.#} g", r.DiscMass_g, r.TotalEstimatedMass_g));
        sb.AppendLine();
        sb.AppendLine("3. KUVVETLER, MUKAVEMET VE RULMAN OMURLERI");
        sb.AppendLine(F("  T2_tasarim = {0:0} Nmm | T1 = {1:0} Nmm | Fmax_pim = {2:0.#} N | F_cikis_pim = {3:0.#} N",
            r.T2_Nmm, r.T1_Nmm, r.Fmax_N, r.FoutPin_N));
        sb.AppendLine(F("  Hertz p0 (disk-pim) = {0:0} MPa | Hertz p0 (cikis pimi) = {1:0} MPa | 2a = {2:0.###} mm",
            r.Hertz_p0, r.Hertz_outPin_p0, 2 * r.Hertz_a_mm));
        sb.AppendLine(F("  Cikis pimi egilme = {0:0.#} MPa | Eksantrik mil vM = {1:0.#} MPa | Cikis tasiyici tau = {2:0.#} MPa",
            r.OutPinBending_MPa, r.ShaftVonMises_MPa, r.OutputShaftTau_MPa));
        sb.AppendLine(F("  Eksantrik rulman ({0}) L10 = {1:0} h (P={2:0} N)", inp.CenterBearing.Designation, r.CenterL10h, pCenter));
        sb.AppendLine(F("  Cikis rulmani    ({0}) L10 = {1:0} h (P={2:0} N)", inp.OutputBearing.Designation, r.OutputL10h, pOut));
        sb.AppendLine();
        sb.AppendLine("4. MUHENDISLIK KONTROL LISTESI");
        foreach (var c in r.Checks) sb.AppendLine("  " + c);
        int bad = r.Checks.Count(c => !c.Ok);
        sb.AppendLine();
        sb.AppendLine(bad == 0
            ? "SONUC: TUM KINEMATIK, GEOMETRIK VE MUKAVEMET KONTROLLERI ONAYLANDI."
            : $"SONUC: {bad} ADET HATA/UYARI VAR - Lutfen yukaridaki limitleri kontrol edin.");
        sb.AppendLine();
        sb.AppendLine(LegalNotice.FullTr);
        return sb.ToString();
    }

    public static void AutoSelectBearings(DesignInput inp)
    {
        double e = Math.Max(0.2, inp.Eccentricity_mm);
        int zp = Math.Max(6, inp.Pins);
        int td = Math.Clamp(inp.ToothDiff, 1, 2);
        double rw = Math.Max(e * zp / td + 1.0, inp.RingPitchRadius_mm);

        if (inp.UseBearingRollers)
        {
            double chord = 2.0 * rw * Math.Sin(Math.PI / zp);
            var roller = Catalog.BallBearings
                .Where(b => b.OD + 1.5 <= chord && b.Width <= inp.DiscWidth_mm + 0.1)
                .OrderByDescending(b => b.OD).FirstOrDefault();
            if (roller.Bore > 0) inp.RollerBearing = roller;
        }

        double rr = EffectiveRollerRadius(inp);
        double rootApprox = rw - e - rr;
        double minCenterBore = inp.InputShaftDia_mm + 2.0 * e + 2.5;
        double maxCenterOD = Math.Max(12.0, (rootApprox - 6.0) * 1.15);

        var center = Catalog.BallBearings
            .Where(b => b.Bore >= minCenterBore && b.OD <= maxCenterOD && b.Width <= inp.DiscWidth_mm + 0.1)
            .OrderByDescending(b => b.C_kN)
            .FirstOrDefault();
        if (center.Bore > 0) inp.CenterBearing = center;

        double targetOutBore = Math.Max(inp.OutputPitchRadius_mm * 1.1, inp.CenterBearing.Bore + 10.0);
        var output = Catalog.BallBearings
            .Where(b => b.Bore >= targetOutBore && b.OD / 2.0 <= rw + rr + 6.0)
            .OrderBy(b => Math.Abs(b.Bore - targetOutBore))
            .ThenByDescending(b => b.C_kN)
            .FirstOrDefault();
        if (output.Bore > 0) inp.OutputBearing = output;
    }

    public static void Recommend(DesignInput inp, out Bearing roller, out Bearing center, out Bearing output)
    {
        var clone = inp.Clone();
        AutoSelectBearings(clone);
        roller = clone.RollerBearing;
        center = clone.CenterBearing;
        output = clone.OutputBearing;
    }

    public static bool RollerFits(DesignInput inp, Bearing b)
    {
        double chord = 2.0 * inp.RingPitchRadius_mm * Math.Sin(Math.PI / Math.Max(6, inp.Pins));
        return b.OD + 1.0 <= chord && b.Width <= inp.DiscWidth_mm + 0.5;
    }

    public static bool CenterFits(DesignInput inp, Bearing b)
    {
        double rr = EffectiveRollerRadius(inp);
        double rootApprox = inp.RingPitchRadius_mm - inp.Eccentricity_mm - rr;
        return b.Bore >= inp.InputShaftDia_mm + 2.0 * inp.Eccentricity_mm + 2.0
            && b.OD / 2.0 + 3.0 < rootApprox
            && b.Width <= inp.DiscWidth_mm + 0.5;
    }

    public static bool OutputFits(DesignInput inp, Bearing b)
    {
        return b.Bore >= inp.CenterBearing.Bore && b.C_kN >= 1.5;
    }
}
