#nullable enable
using System;
using System.Collections.Generic;

namespace CycloReducto;

public static class LegalNotice
{
    public const string ShortTr =
        "SORUMLULUK REDDI: Bu yazilim/simulasyon ve uretilen CAD/muhendislik ciktilari yalnizca egitim ve on tasarim amaclidir; uretim, kullanim veya dogabilecek hicbir hasar/kayiptan sorumluluk kabul edilmez.";

    public const string FullTr =
        "YASAL UYARI VE SORUMLULUK REDDI (DISCLAIMER)\n" +
        "1. Bu yazilim, simulasyon, hesaplamalar, 2B/3B goruntuler ve disa aktarilan tum CAD dosyalari (STL, STEP, DXF, BOM, rapor) yalnizca egitim, arastirma ve on tasarim amacli saglanmaktadir.\n" +
        "2. Uretilen geometriler ve mukavemet/rulman omru tahminleri analitik yaklasimlara dayanir; gercek uretim toleranslari, isil islem, yaglama, montaj hatalari, dinamik darbe yukleri ve malzeme kusurlarini kapsamaz.\n" +
        "3. Bu yazilimin veya ciktilarinin kullanilmasi sonucu olusabilecek mekanik ariza, is kazasi, maddi zarar veya veri kaybindan yazar ve katki saglayanlar hicbir sekilde sorumlu tutulamaz. Tum sorumluluk kullaniciya aittir.";
}

public class DesignInput
{
    public string PresetName = "NEMA 17 29:1 (Referans)";

    // Performance & operating conditions
    public double TorqueOut_Nm = 12.0;        // Nominal output torque T2 [Nm]
    public double N1_rpm = 300.0;             // Input motor speed [rpm]
    public double LifeHours = 10000.0;        // Target bearing L10 life [h]
    public double Safety = 1.5;               // Structural safety factor SF
    public double AppFactor = 1.5;            // Application / shock factor KA

    // Cycloidal stage geometry (Rw is independent!)
    public int Pins = 30;                     // Fixed ring pins Zp
    public int ToothDiff = 1;                 // Lobe difference k: 1=single, 2=dual-lobe (Zc = Zp - k)
    public double RingPitchRadius_mm = 35.0;  // Ring pin pitch circle radius Rw [mm]
    public double Eccentricity_mm = 1.0;      // Eccentricity e [mm]
    public bool UseBearingRollers = false;    // false: hardened dowel pins; true: RollerBearing OD
    public double RingPinDia_mm = 5.0;        // Hardened ring pin diameter [mm] (when UseBearingRollers=false)
    public double ProfileClearance_mm = 0.05; // Manufacturing flank backlash dr [mm]

    // Discs & output pin holes
    public bool DualDisc = true;              // Dual 180-deg phased discs for dynamic balance
    public double DiscWidth_mm = 5.0;         // Thickness of each cycloidal disc [mm]
    public double SpacerWidth_mm = 1.5;       // Axial spacer thickness between Disc 1 and Disc 2 [mm]
    public int OutputPinCount = 6;            // Number of output carrier pins N_out
    public double OutputPinDia_mm = 8.0;      // Output drive pin diameter [mm]
    public double OutputPitchRadius_mm = 22.0;// Output pin pitch circle radius R_out [mm]
    public double OutputHoleClearance_mm = 0.05; // Radial clearance in disc output holes [mm]
    public bool AutoOutputLayout = false;     // Auto-fit R_out & hole size when enabled

    // Housing, cover & motor interface
    public MotorMountSpec MotorMount = Catalog.MotorMounts[0]; // NEMA 17 default
    public double InputShaftDia_mm = 5.0;     // Motor input shaft diameter [mm]
    public double HousingWall_mm = 6.0;       // Radial wall outside pin pockets [mm]
    public double BaseThickness_mm = 8.0;     // Housing base plate thickness [mm]
    public double CoverThickness_mm = 9.0;    // Upper cover total thickness [mm]
    public int HousingBoltCount = 6;          // M3/M4 perimeter bolts uniting base and cover
    public double HousingBoltDia_mm = 3.4;    // Bolt clearance hole diameter [mm]

    // Materials & bearings
    public SteelMaterial DiscSteel = Materials.List[1];  // 42CrMo4
    public SteelMaterial ShaftSteel = Materials.List[1]; // 42CrMo4
    public bool AutoBearings = false;
    public Bearing RollerBearing = Catalog.Find("6802-2RS");
    public Bearing CenterBearing = Catalog.Find("6802-2RS"); // 15x24x5
    public Bearing OutputBearing = Catalog.Find("6807-2RS"); // 35x47x7
    public int ProfileSegments = 720;

    // Two-stage (Tandem) mode parameters
    public bool TandemMode = false;
    public int Stage2Pins = 16;
    public int Stage2ToothDiff = 1;
    public double Stage2Rw = 48.0;
    public double Stage2Ecc = 1.5;
    public double Stage2RingPinDia = 8.0;
    public bool Stage2DualDisc = true;
    public double Stage2DiscWidth = 7.0;
    public double Stage2SpacerWidth = 2.0;
    public int Stage2OutPinCount = 6;
    public double Stage2OutPinDia = 10.0;
    public double Stage2OutPitchR = 29.0;
    public Bearing Stage2CenterBearing = Catalog.Find("6804-2RS");
    public Bearing InterstageBearing = Catalog.Find("6806-2RS");

    public DesignInput Clone() => (DesignInput)MemberwiseClone();
}

public static class Presets
{
    public static DesignInput Nema17_29to1() => new()
    {
        PresetName = "NEMA 17 29:1 (Referans)",
        TorqueOut_Nm = 12.0,
        N1_rpm = 300.0,
        LifeHours = 10000.0,
        Safety = 1.5,
        AppFactor = 1.5,
        Pins = 30,
        ToothDiff = 1,
        RingPitchRadius_mm = 35.0,
        Eccentricity_mm = 1.0,
        UseBearingRollers = false,
        RingPinDia_mm = 5.0,
        ProfileClearance_mm = 0.05,
        DualDisc = true,
        DiscWidth_mm = 5.0,
        SpacerWidth_mm = 1.5,
        OutputPinCount = 6,
        OutputPinDia_mm = 8.0,
        OutputPitchRadius_mm = 22.0,
        OutputHoleClearance_mm = 0.05,
        MotorMount = Catalog.FindMotorMount("NEMA 17"),
        InputShaftDia_mm = 5.0,
        HousingWall_mm = 6.0,
        BaseThickness_mm = 8.0,
        CoverThickness_mm = 9.0,
        HousingBoltCount = 6,
        HousingBoltDia_mm = 3.4,
        DiscSteel = Materials.Find("42CrMo4"),
        ShaftSteel = Materials.Find("42CrMo4"),
        AutoBearings = false,
        RollerBearing = Catalog.Find("6802-2RS"),
        CenterBearing = Catalog.Find("6802-2RS"),
        OutputBearing = Catalog.Find("6807-2RS"),
    };

    public static DesignInput Nema23_19to1() => new()
    {
        PresetName = "NEMA 23 19:1 (Orta Tork)",
        TorqueOut_Nm = 35.0,
        N1_rpm = 400.0,
        LifeHours = 12000.0,
        Safety = 1.5,
        AppFactor = 1.6,
        Pins = 20,
        ToothDiff = 1,
        RingPitchRadius_mm = 48.0,
        Eccentricity_mm = 1.5,
        UseBearingRollers = false,
        RingPinDia_mm = 8.0,
        ProfileClearance_mm = 0.05,
        DualDisc = true,
        DiscWidth_mm = 7.0,
        SpacerWidth_mm = 2.0,
        OutputPinCount = 6,
        OutputPinDia_mm = 10.0,
        OutputPitchRadius_mm = 29.0,
        OutputHoleClearance_mm = 0.05,
        MotorMount = Catalog.FindMotorMount("NEMA 23"),
        InputShaftDia_mm = 6.35,
        HousingWall_mm = 7.0,
        BaseThickness_mm = 10.0,
        CoverThickness_mm = 11.0,
        HousingBoltCount = 8,
        HousingBoltDia_mm = 4.5,
        DiscSteel = Materials.Find("42CrMo4"),
        ShaftSteel = Materials.Find("42CrMo4"),
        AutoBearings = false,
        RollerBearing = Catalog.Find("6802-2RS"),
        CenterBearing = Catalog.Find("6904-2RS"),
        OutputBearing = Catalog.Find("6809-2RS"),
    };

    public static DesignInput IndustrialBearing_11to1() => new()
    {
        PresetName = "Endustriyel Rulmanli 11:1",
        TorqueOut_Nm = 50.0,
        N1_rpm = 600.0,
        LifeHours = 15000.0,
        Safety = 1.5,
        AppFactor = 1.75,
        Pins = 12,
        ToothDiff = 1,
        RingPitchRadius_mm = 58.0,
        Eccentricity_mm = 2.5,
        UseBearingRollers = true,
        RingPinDia_mm = 24.0,
        ProfileClearance_mm = 0.05,
        DualDisc = true,
        DiscWidth_mm = 8.0,
        SpacerWidth_mm = 2.0,
        OutputPinCount = 6,
        OutputPinDia_mm = 10.0,
        OutputPitchRadius_mm = 33.5,
        OutputHoleClearance_mm = 0.05,
        MotorMount = Catalog.FindMotorMount("NEMA 34"),
        InputShaftDia_mm = 14.0,
        HousingWall_mm = 8.0,
        BaseThickness_mm = 12.0,
        CoverThickness_mm = 13.0,
        HousingBoltCount = 8,
        HousingBoltDia_mm = 5.5,
        DiscSteel = Materials.Find("100Cr6"),
        ShaftSteel = Materials.Find("42CrMo4"),
        AutoBearings = false,
        RollerBearing = Catalog.Find("6802-2RS"),
        CenterBearing = Catalog.Find("6005-2RS"),
        OutputBearing = Catalog.Find("6008-2RS"),
    };

    public static DesignInput DualLobe_12to1() => new()
    {
        PresetName = "Ikili Lob 12:1 (k=2)",
        TorqueOut_Nm = 25.0,
        N1_rpm = 300.0,
        LifeHours = 10000.0,
        Safety = 1.5,
        AppFactor = 1.5,
        Pins = 26,
        ToothDiff = 2,
        RingPitchRadius_mm = 46.0,
        Eccentricity_mm = 1.2,
        UseBearingRollers = false,
        RingPinDia_mm = 6.0,
        ProfileClearance_mm = 0.05,
        DualDisc = true,
        DiscWidth_mm = 6.0,
        SpacerWidth_mm = 1.5,
        OutputPinCount = 6,
        OutputPinDia_mm = 8.0,
        OutputPitchRadius_mm = 28.0,
        OutputHoleClearance_mm = 0.05,
        MotorMount = Catalog.FindMotorMount("NEMA 23"),
        InputShaftDia_mm = 6.35,
        HousingWall_mm = 7.0,
        BaseThickness_mm = 9.0,
        CoverThickness_mm = 10.0,
        HousingBoltCount = 8,
        HousingBoltDia_mm = 4.5,
        DiscSteel = Materials.Find("42CrMo4"),
        ShaftSteel = Materials.Find("42CrMo4"),
        AutoBearings = false,
        RollerBearing = Catalog.Find("6802-2RS"),
        CenterBearing = Catalog.Find("6903-2RS"),
        OutputBearing = Catalog.Find("6808-2RS"),
    };

    public static DesignInput OddPin_12to1() => new()
    {
        PresetName = "Tek Pim Testi 12:1 (Zp=13)",
        TorqueOut_Nm = 18.0,
        N1_rpm = 300.0,
        LifeHours = 10000.0,
        Safety = 1.5,
        AppFactor = 1.5,
        Pins = 13,
        ToothDiff = 1,
        RingPitchRadius_mm = 46.0,
        Eccentricity_mm = 1.8,
        UseBearingRollers = false,
        RingPinDia_mm = 10.0,
        ProfileClearance_mm = 0.05,
        DualDisc = true,
        DiscWidth_mm = 6.0,
        SpacerWidth_mm = 1.5,
        OutputPinCount = 6,
        OutputPinDia_mm = 8.0,
        OutputPitchRadius_mm = 26.0,
        OutputHoleClearance_mm = 0.05,
        MotorMount = Catalog.FindMotorMount("NEMA 23"),
        InputShaftDia_mm = 6.35,
        HousingWall_mm = 7.0,
        BaseThickness_mm = 9.0,
        CoverThickness_mm = 10.0,
        HousingBoltCount = 6,
        HousingBoltDia_mm = 4.5,
        DiscSteel = Materials.Find("42CrMo4"),
        ShaftSteel = Materials.Find("42CrMo4"),
        AutoBearings = false,
        RollerBearing = Catalog.Find("6802-2RS"),
        CenterBearing = Catalog.Find("6903-2RS"),
        OutputBearing = Catalog.Find("6808-2RS"),
    };

    public static DesignInput Tandem_165to1() => new()
    {
        PresetName = "Tandem 2-Kademe 165:1 (11x15)",
        TandemMode = true,
        TorqueOut_Nm = 45.0,
        N1_rpm = 600.0,
        LifeHours = 10000.0,
        Safety = 1.5,
        AppFactor = 1.5,
        Pins = 12,
        ToothDiff = 1,
        RingPitchRadius_mm = 38.0,
        Eccentricity_mm = 1.2,
        UseBearingRollers = false,
        RingPinDia_mm = 6.0,
        ProfileClearance_mm = 0.05,
        DualDisc = true,
        DiscWidth_mm = 5.0,
        SpacerWidth_mm = 1.5,
        OutputPinCount = 6,
        OutputPinDia_mm = 6.0,
        OutputPitchRadius_mm = 23.0,
        OutputHoleClearance_mm = 0.05,
        MotorMount = Catalog.FindMotorMount("NEMA 17"),
        InputShaftDia_mm = 5.0,
        HousingWall_mm = 6.0,
        BaseThickness_mm = 8.0,
        CoverThickness_mm = 10.0,
        HousingBoltCount = 8,
        HousingBoltDia_mm = 4.5,
        DiscSteel = Materials.Find("42CrMo4"),
        ShaftSteel = Materials.Find("42CrMo4"),
        AutoBearings = false,
        RollerBearing = Catalog.Find("6802-2RS"),
        CenterBearing = Catalog.Find("6802-2RS"),
        OutputBearing = Catalog.Find("6809-2RS"),
        Stage2Pins = 16,
        Stage2ToothDiff = 1,
        Stage2Rw = 48.0,
        Stage2Ecc = 1.5,
        Stage2RingPinDia = 8.0,
        Stage2DualDisc = true,
        Stage2DiscWidth = 7.0,
        Stage2SpacerWidth = 2.0,
        Stage2OutPinCount = 6,
        Stage2OutPinDia = 10.0,
        Stage2OutPitchR = 29.0,
        Stage2CenterBearing = Catalog.Find("6804-2RS"),
        InterstageBearing = Catalog.Find("6806-2RS"),
    };

    public static DesignInput[] AllPresets() => new[]
    {
        Nema17_29to1(),
        Nema23_19to1(),
        IndustrialBearing_11to1(),
        DualLobe_12to1(),
        OddPin_12to1(),
        Tandem_165to1(),
    };
}

public class AxialStackup
{
    public double BaseZ0, BaseZ1;
    public double BaseClearance = 0.4;
    public double Disc1Z0, Disc1Z1;
    public double SpacerZ0, SpacerZ1;
    public double Disc2Z0, Disc2Z1;
    public double TopClearance = 0.4;
    public double RingPinsZ0, RingPinsZ1;
    public double HousingTopZ;
    public double CarrierFlangeZ0, CarrierFlangeZ1;
    public double OutputPinsZ0, OutputPinsZ1;
    public double CoverZ0, CoverZ1;
    public double CoverLipHeight;
    public double OutputHubZ0, OutputHubZ1;
    public double EccentricCollarZ0, EccentricCollarZ1;
    public double EccentricPilotZ0, EccentricPilotZ1;
    public double TotalHeight => Math.Max(CoverZ1, OutputHubZ1);
}

public readonly record struct OutputHoleSpec(double CenterX, double CenterY, double Radius);

public readonly record struct BomItem(
    int ItemNo,
    string PartName,
    int Qty,
    string StandardOrMaterial,
    string Dimensions);

public class CheckResult
{
    public string Name = "";
    public string Detail = "";
    public double Value;
    public double Limit;
    public bool Ok;
    public string Unit = "";

    public override string ToString() =>
        $"[{(Ok ? "OK  " : "HATA")}] {Name}: {Value:0.###}{Unit} (limit {Limit:0.###}{Unit}) - {Detail}";
}

public class DesignResult
{
    public int Zp, Zc;
    public int ToothDiff = 1;
    public double StageRatio;
    public double Rw;
    public double e, rp, dr;
    public double contactWidth;
    public double ShorteningRatio_K1;
    public double REN;
    public double MaxAllowedRollerRadius;

    public double[] ProfileR = Array.Empty<double>();
    public double[] ProfileX = Array.Empty<double>();
    public double[] ProfileY = Array.Empty<double>();
    public double[] Disc2ProfileX = Array.Empty<double>();
    public double[] Disc2ProfileY = Array.Empty<double>();

    public double TipRadius, RootRadius, MinCurvRadius;
    public double BoreRadius;
    public double OutputHoleDia_mm;
    public double InnerWeb_mm, OuterWeb_mm, AdjacentHoleWeb_mm;
    public double PinChordGap_mm, CamMinWall_mm;
    public List<OutputHoleSpec> Disc1Holes = new();
    public List<OutputHoleSpec> Disc2Holes = new();

    public double Disc1MinPinClearance_mm;
    public double Disc2MinPinClearance_mm;
    public double OutputPinMinClearance_mm;
    public bool KinematicVerified;

    public double HousingInnerR, HousingOuterR, HousingBoltCircleR, CarrierFlangeR;
    public double TotalHeight_mm;
    public AxialStackup Stackup = new();

    public double DiscMass_g, TotalEstimatedMass_g;
    public double Fmax_N, FoutPin_N, T2_Nmm, T1_Nmm;
    public double Hertz_p0, Hertz_a_mm, Hertz_outPin_p0;
    public double PinShear_MPa, PinBending_MPa;
    public double OutPinShear_MPa, OutPinBending_MPa;
    public double RollerL10h, CenterL10h, OutputL10h;
    public double ShaftVonMises_MPa, OutputShaftTau_MPa, OutputShaftMinD;

    public List<BomItem> BomItems = new();
    public List<CheckResult> Checks = new();
    public string Report = "";

    // Tandem (2-stage) fields
    public bool IsTandem;
    public double TotalRatio;
    public double CommonHousingOuterR, CommonBoltCircleR;
    public DesignResult? Stage1;
    public DesignResult? Stage2;
    public DesignInput? Stage2Input;
    public AxialStackup? Stage2Stackup;
    public Bearing InterstageBearing;
}
