export type ThermoMode = "daylight" | "thermal";
export type Lang = "en" | "fr";
export type CameraId = 1 | 2 | 3;
export type ZoneId =
  | "zone_green_roof"
  | "zone_pocket_park"
  | "zone_ruelle_verte"
  | "zone_street_canopy";

export interface ZoneConfig {
  id: ZoneId;
  meshName: ZoneId;
  hotTempDelta: number; // +°C above ambient before intervention
  coolingImpact: number; // °C reduced when activated
  canopyGain: number; // % canopy added when activated
  pinPosition: [number, number, number];
  cameraTarget: [number, number, number];
  label: Record<Lang, string>;
  hotLabel: Record<Lang, string>;
  street: string;
  description: Record<Lang, string>;
}

export const BASELINE_TEMP_C = 38.2; // Peak summer Griffintown surface temp (°C)
export const BASELINE_CANOPY_PCT = 14; // Baseline Griffintown canopy (%)

export const ZONES: ZoneConfig[] = [
  {
    id: "zone_green_roof",
    meshName: "zone_green_roof",
    hotTempDelta: 12,
    coolingImpact: 2.2,
    canopyGain: 7,
    pinPosition: [4.2, 3.6, -2.4],
    cameraTarget: [4.2, 1.8, -2.4],
    label: { en: "Green Roof", fr: "Toit vert" },
    hotLabel: { en: "Hot Roof", fr: "Toit chaud" },
    street: "Rue Notre-Dame Ouest",
    description: {
      en: "Extensive sedum & native grass roof absorbing solar radiation and stormwater.",
      fr: "Toit végétalisé de sédums réduisant la chaleur solaire et les eaux pluviales.",
    },
  },
  {
    id: "zone_pocket_park",
    meshName: "zone_pocket_park",
    hotTempDelta: 10,
    coolingImpact: 2.0,
    canopyGain: 7,
    pinPosition: [0.4, 1.3, 1.4],
    cameraTarget: [0.4, 0.4, 1.4],
    label: { en: "Pocket Park", fr: "Parc de poche" },
    hotLabel: { en: "Hot Asphalt Lot", fr: "Îlot d'asphalte" },
    street: "Rue Peel · ÉTS",
    description: {
      en: "De-paved lot converted into shaded native trees, permeable stone, and seating.",
      fr: "Terrain déminéralisé transformé en parc ombragé avec arbres indigènes.",
    },
  },
  {
    id: "zone_ruelle_verte",
    meshName: "zone_ruelle_verte",
    hotTempDelta: 8,
    coolingImpact: 1.5,
    canopyGain: 5,
    pinPosition: [-3.2, 1.2, 3.2],
    cameraTarget: [-3.2, 0.4, 3.2],
    label: { en: "Ruelle Verte", fr: "Ruelle verte" },
    hotLabel: { en: "Dark Alleyway", fr: "Ruelle asphaltée" },
    street: "Rue William",
    description: {
      en: "Signature Montreal green alley with climbing vines, planter beds, and light pavers.",
      fr: "Ruelle verte montréalaise avec plantes grimpantes, bacs et pavés clairs.",
    },
  },
  {
    id: "zone_street_canopy",
    meshName: "zone_street_canopy",
    hotTempDelta: 12,
    coolingImpact: 2.5,
    canopyGain: 9,
    pinPosition: [-3.8, 3.4, -1.6],
    cameraTarget: [-3.8, 1.6, -1.6],
    label: { en: "Cool Roof & Canopy", fr: "Toit blanc et canopée" },
    hotLabel: { en: "Hot Roof", fr: "Toit chaud" },
    street: "Rue Notre-Dame Ouest",
    description: {
      en: "High-albedo reflective white membrane paired with street-edge maple canopy.",
      fr: "Membrane blanche réfléchissante combinée à une canopée d'érables en bordure.",
    },
  },
];

export interface CameraPreset {
  id: CameraId;
  label: Record<Lang, string>;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 1,
    label: { en: "Cam 1", fr: "Cam 1" },
    position: [13.5, 10.5, 14.2],
    target: [-0.5, 0.8, 0.2],
  },
  {
    id: 2,
    label: { en: "Cam 2", fr: "Cam 2" },
    position: [-10.2, 5.8, 9.2],
    target: [-2.2, 1.1, -0.5],
  },
  {
    id: 3,
    label: { en: "Cam 3", fr: "Cam 3" },
    position: [6.8, 17.5, -11.8],
    target: [0, 0.6, -0.8],
  },
];

export const COPY = {
  en: {
    location: "GRIFFINTOWN · ÉTS",
    daylightPill: "DAYLIGHT MODE",
    thermalPill: "THERMAL LIVE",
    blockConditions: "Block Conditions",
    surfaceTemp: "Surface Temp",
    canopy: "Canopy",
    cooled: "Cooled",
    mitigationImpact: "Mitigation Impact",
    daylight: "Daylight",
    thermal: "Thermal",
    uxProcess: "UX Process",
    thermalIndex: "Thermal Index",
    zone: "Zone",
    hint: "Drag to orbit · Click a glowing zone",
    a11yTitle: "Accessibility & Display",
    reduceMotion: "Reduce Motion",
    reduceMotionDesc: "Disable camera fly-to & glow pulse",
    thermalScale: "Thermal Color Scale",
    scaleStandard: "Coral / Mint",
    scaleColorBlind: "Color-Blind Safe",
    coolLegend: "+18°C Cool (Blue)",
    hotLegend: "+38°C Hot (Orange)",
    keyboardNav: "Keyboard Navigation",
    kbCam: "Switch Camera Views",
    kbZone: "Cycle 4 Cooling Zones",
    kbToggleZone: "Cool / Reset Active Zone",
    kbMode: "Toggle Daylight / Thermal",
    kbLang: "Switch EN / fr-CA",
    etsBadge: "ÉTS MONTRÉAL · UX DESIGN 6599",
    drawerTitle: "UX Process & Case Study",
    metricContrast: "Heat Contrast",
    metricZones: "Interventions",
    metricLang: "Bilingual UX",
    caseSteps: [
      {
        title: "01 · Urban Heat Island Research",
        body: "Mapped summer surface-temperature spikes across Griffintown (Rue Notre-Dame Ouest, Peel, William) where dark roofs and asphalt reach +12°C above shaded parks.",
      },
      {
        title: "02 · Real 3D Block Pipeline",
        body: "Structured for real Griffintown building footprints via Blender 5.3.1 + Blosm, optimized glTF geometry, and smooth thermal shader transitions in React Three Fiber.",
      },
      {
        title: "03 · Dual-Mode Spatial HUD",
        body: "Designed one frosted-glass HUD layout that adapts between Daylight (light architectural studio) and Thermal (dark infrared scanner) with zero layout shift.",
      },
      {
        title: "04 · Inclusive Accessibility",
        body: "Built full keyboard navigation (1–3 cameras, arrows for zones), Reduce Motion support, EN / fr-CA copy, and a color-blind safe Cividis thermal scale.",
      },
    ],
  },
  fr: {
    location: "GRIFFINTOWN · ÉTS",
    daylightPill: "MODE JOUR",
    thermalPill: "THERMIQUE ACTIF",
    blockConditions: "Conditions de l'îlot",
    surfaceTemp: "Temp. de surface",
    canopy: "Canopée",
    cooled: "Refroidi",
    mitigationImpact: "Impact climatique",
    daylight: "Jour",
    thermal: "Thermique",
    uxProcess: "Processus UX",
    thermalIndex: "Indice thermique",
    zone: "Zone",
    hint: "Glisser pour pivoter · Cliquer une zone",
    a11yTitle: "Accessibilité et affichage",
    reduceMotion: "Réduire les animations",
    reduceMotionDesc: "Désactiver la caméra fluide et les pulsations",
    thermalScale: "Palette thermique",
    scaleStandard: "Corail / Menthe",
    scaleColorBlind: "Daltonisme",
    coolLegend: "+18°C Frais (Bleu)",
    hotLegend: "+38°C Chaud (Orange)",
    keyboardNav: "Raccourcis clavier",
    kbCam: "Changer de caméra",
    kbZone: "Parcourir les 4 zones",
    kbToggleZone: "Refroidir / réinitialiser la zone",
    kbMode: "Basculer Jour / Thermique",
    kbLang: "Basculer EN / fr-CA",
    etsBadge: "ÉTS MONTRÉAL · DESIGN UX 6599",
    drawerTitle: "Processus UX et étude de cas",
    metricContrast: "Écart thermique",
    metricZones: "Interventions",
    metricLang: "UX bilingue",
    caseSteps: [
      {
        title: "01 · Recherche îlots de chaleur",
        body: "Cartographie des pics estivaux dans Griffintown (Notre-Dame Ouest, Peel, William) où les toits sombres dépassent de +12°C les parcs ombragés.",
      },
      {
        title: "02 · Pipeline 3D réel",
        body: "Architecture prête pour les bâtiments réels de Griffintown exportés via Blender 5.3.1 + Blosm en glTF avec shaders thermiques fluides dans React Three Fiber.",
      },
      {
        title: "03 · HUD spatial bimode",
        body: "Une seule interface en verre givré qui bascule entre Jour (studio lumineux) et Thermique (scanner infrarouge sombre) sans aucun décalage de mise en page.",
      },
      {
        title: "04 · Accessibilité inclusive",
        body: "Navigation complète au clavier (1–3 caméras, flèches pour les zones), mode Réduire les animations, bilingue EN / fr-CA et palette adaptée au daltonisme.",
      },
    ],
  },
} as const;
