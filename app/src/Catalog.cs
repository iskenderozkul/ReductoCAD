using System;

namespace CycloReducto;

public readonly record struct Bearing(
    string Designation,
    double Bore,
    double OD,
    double Width,
    double C_kN,
    double C0_kN,
    string Series)
{
    public override string ToString() => $"{Designation}  Ø{Bore:0.#}x{OD:0.#}x{Width:0.#}  C={C_kN:0.##}kN";
}

public readonly record struct PinSpec(
    string Designation,
    double Diameter_mm,
    double TauAllow_MPa,
    double SigmaAllow_MPa)
{
    public override string ToString() => $"{Designation} (Ø{Diameter_mm:0.#} mm)";
}

public readonly record struct MotorMountSpec(
    string Name,
    double FlangeSize_mm,
    double BoltSpacing_mm,
    double BoltHoleDia_mm,
    int BoltCount,
    bool IsSquarePattern,
    double PilotDia_mm,
    double PilotDepth_mm,
    double ShaftDia_mm)
{
    public override string ToString() => Name;
}

public readonly record struct SteelMaterial(
    string Name,
    double E_MPa,
    double Nu,
    double SigmaAllow_MPa,
    double P0Allow_MPa,
    double TauAllow_MPa,
    double Density_g_cm3)
{
    public override string ToString() => Name;
}

public static class Catalog
{
    // Standard deep-groove & thin-section commercial ball bearings (67xx, 68xx, 69xx, 60xx, 62xx, 608)
    public static readonly Bearing[] BallBearings =
    {
        new Bearing("6700-2RS", 10, 15, 4, 0.85, 0.43, "67xx"),
        new Bearing("6701-2RS", 12, 18, 4, 0.93, 0.53, "67xx"),
        new Bearing("6702-2RS", 15, 21, 4, 0.94, 0.58, "67xx"),
        new Bearing("6703-2RS", 17, 23, 4, 1.00, 0.66, "67xx"),
        new Bearing("6704-2RS", 20, 27, 4, 1.04, 0.72, "67xx"),
        new Bearing("6705-2RS", 25, 32, 4, 1.09, 0.84, "67xx"),
        new Bearing("6706-2RS", 30, 37, 4, 1.14, 0.95, "67xx"),
        new Bearing("6707-2RS", 35, 44, 5, 1.85, 1.60, "67xx"),
        new Bearing("6708-2RS", 40, 50, 6, 2.51, 2.24, "67xx"),

        new Bearing("6800-2RS", 10, 19, 5, 1.72, 0.84, "68xx"),
        new Bearing("6801-2RS", 12, 21, 5, 1.92, 1.04, "68xx"),
        new Bearing("6802-2RS", 15, 24, 5, 2.08, 1.25, "68xx"),
        new Bearing("6803-2RS", 17, 26, 5, 2.24, 1.46, "68xx"),
        new Bearing("6804-2RS", 20, 32, 7, 4.02, 2.47, "68xx"),
        new Bearing("6805-2RS", 25, 37, 7, 4.30, 2.95, "68xx"),
        new Bearing("6806-2RS", 30, 42, 7, 4.54, 3.40, "68xx"),
        new Bearing("6807-2RS", 35, 47, 7, 4.75, 3.80, "68xx"),
        new Bearing("6808-2RS", 40, 52, 7, 4.92, 4.18, "68xx"),
        new Bearing("6809-2RS", 45, 58, 7, 6.20, 5.40, "68xx"),
        new Bearing("6810-2RS", 50, 65, 7, 6.60, 6.10, "68xx"),

        new Bearing("6900-2RS", 10, 22, 6, 2.70, 1.27, "69xx"),
        new Bearing("6901-2RS", 12, 24, 6, 2.89, 1.46, "69xx"),
        new Bearing("6902-2RS", 15, 28, 7, 4.32, 2.26, "69xx"),
        new Bearing("6903-2RS", 17, 30, 7, 4.60, 2.55, "69xx"),
        new Bearing("6904-2RS", 20, 37, 9, 6.38, 3.68, "69xx"),
        new Bearing("6905-2RS", 25, 42, 9, 7.02, 4.54, "69xx"),
        new Bearing("6906-2RS", 30, 47, 9, 7.25, 5.00, "69xx"),
        new Bearing("6907-2RS", 35, 55, 10, 10.9, 7.80, "69xx"),
        new Bearing("6908-2RS", 40, 62, 12, 13.7, 10.0, "69xx"),

        new Bearing("6000-2RS", 10, 26, 8, 4.55, 1.96, "60xx"),
        new Bearing("6001-2RS", 12, 28, 8, 5.07, 2.36, "60xx"),
        new Bearing("6002-2RS", 15, 32, 9, 5.59, 2.85, "60xx"),
        new Bearing("6003-2RS", 17, 35, 10, 6.05, 3.25, "60xx"),
        new Bearing("6004-2RS", 20, 42, 12, 9.36, 5.00, "60xx"),
        new Bearing("6005-2RS", 25, 47, 12, 11.2, 6.55, "60xx"),
        new Bearing("6006-2RS", 30, 55, 13, 13.3, 8.30, "60xx"),
        new Bearing("6007-2RS", 35, 62, 14, 15.9, 10.3, "60xx"),
        new Bearing("6008-2RS", 40, 68, 15, 16.8, 11.5, "60xx"),

        new Bearing("6200-2RS", 10, 30, 9, 5.07, 2.36, "62xx"),
        new Bearing("6201-2RS", 12, 32, 10, 6.89, 3.10, "62xx"),
        new Bearing("6202-2RS", 15, 35, 11, 7.80, 3.75, "62xx"),
        new Bearing("6203-2RS", 17, 40, 12, 9.56, 4.75, "62xx"),
        new Bearing("6204-2RS", 20, 47, 14, 12.7, 6.55, "62xx"),
        new Bearing("6205-2RS", 25, 52, 15, 14.0, 7.80, "62xx"),
        new Bearing("6206-2RS", 30, 62, 16, 19.5, 11.2, "62xx"),

        new Bearing("608-2RS", 8, 22, 7, 3.30, 1.37, "608"),
    };

    public static Bearing Find(string name)
    {
        var exact = Array.Find(BallBearings, b => string.Equals(b.Designation, name, StringComparison.OrdinalIgnoreCase));
        if (exact.Bore > 0) return exact;
        var prefix = Array.Find(BallBearings, b => b.Designation.StartsWith(name, StringComparison.OrdinalIgnoreCase));
        return prefix.Bore > 0 ? prefix : BallBearings[11]; // fallback 6802-2RS
    }

    // Hardened dowel pins DIN 6325 / ISO 8734 (100Cr6 / GCr15 hardened 60 HRC)
    public static readonly PinSpec[] DowelPins =
    {
        new PinSpec("DIN 6325 Ø3", 3.0, 420, 720),
        new PinSpec("DIN 6325 Ø4", 4.0, 420, 720),
        new PinSpec("DIN 6325 Ø5", 5.0, 420, 720),
        new PinSpec("DIN 6325 Ø6", 6.0, 420, 720),
        new PinSpec("DIN 6325 Ø8", 8.0, 420, 720),
        new PinSpec("DIN 6325 Ø10", 10.0, 420, 720),
        new PinSpec("DIN 6325 Ø12", 12.0, 420, 720),
    };

    public static readonly MotorMountSpec[] MotorMounts =
    {
        new MotorMountSpec("NEMA 17", 42.3, 31.0, 3.4, 4, true, 22.2, 2.5, 5.0),
        new MotorMountSpec("NEMA 23", 57.2, 47.14, 5.5, 4, true, 38.1, 2.5, 6.35),
        new MotorMountSpec("NEMA 34", 86.0, 69.6, 6.6, 4, true, 73.0, 3.0, 14.0),
        new MotorMountSpec("Custom / Round Flange", 50.0, 42.0, 4.5, 4, false, 24.0, 2.5, 8.0),
    };

    public static MotorMountSpec FindMotorMount(string name)
    {
        var m = Array.Find(MotorMounts, x => string.Equals(x.Name, name, StringComparison.OrdinalIgnoreCase));
        return string.IsNullOrEmpty(m.Name) ? MotorMounts[0] : m;
    }
}

public static class Materials
{
    public static readonly SteelMaterial[] List =
    {
        new SteelMaterial("100Cr6 (Rulman Celigi, 60 HRC)", 206000, 0.30, 600, 1600, 350, 7.85),
        new SteelMaterial("42CrMo4 (Induksiyon Sert, 58 HRC)", 206000, 0.30, 450, 1400, 280, 7.85),
        new SteelMaterial("16MnCr5 (Sementasyon Celigi)", 206000, 0.30, 350, 1200, 210, 7.85),
        new SteelMaterial("Ck45 (Iyilestirilmis Celik)", 205000, 0.30, 240, 900, 150, 7.85),
        new SteelMaterial("Al 7075-T6 (Aluminyum Alasimi)", 71700, 0.33, 210, 520, 125, 2.81),
        new SteelMaterial("PETG / Karbon-Naylon (3B Baskı)", 3200, 0.38, 38, 85, 22, 1.25),
    };

    public static SteelMaterial Find(string prefix)
    {
        var m = Array.Find(List, x => x.Name.StartsWith(prefix, StringComparison.OrdinalIgnoreCase));
        return string.IsNullOrEmpty(m.Name) ? List[1] : m;
    }
}
