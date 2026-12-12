import { BeninCity, Language } from '../types/app';

export interface CityEnvironmentConfig {
  id: BeninCity;
  name: string;
  region: string;
  roadType: Record<Language, string>;
  description: Record<Language, string>;
  defaultSpeedLimit: number;
  skyHex: number;
  fogHex: number;
  shoulderHex: number;
  buildingPalette: number[];
  trafficDensity: number;
  motoRatio: number;
  taxiRatio: number;
}

export const BENIN_CITIES: Record<BeninCity, CityEnvironmentConfig> = {
  cotonou: {
    id: 'cotonou',
    name: 'Cotonou',
    region: 'Littoral · Boulevard & Carrefours',
    roadType: {
      fr: 'Boulevard urbain à feux tricolores et voies de taxis',
      en: 'Urban boulevard with traffic lights and taxi lanes',
      es: 'Bulevar urbano con semáforos y carriles de taxis',
      pt: 'Avenida urbana com semáforos e faixas de táxis',
    },
    description: {
      fr: 'Artères denses inspirées des grands axes de Cotonou avec taxis jaunes, motos zémidjans, passages piétons et carrefour régulé.',
      en: 'Busy avenues inspired by Cotonou arteries with yellow taxis, zémidjan motorcycles, crosswalks and signalized intersections.',
      es: 'Avenidas densas inspiradas en Cotonú con taxis amarillos, motos zémidjan, pasos peatonales y cruces con semáforo.',
      pt: 'Avenidas movimentadas inspiradas em Cotonou com táxis amarelos, motos zémidjan, passadeiras e cruzamentos semaforizados.',
    },
    defaultSpeedLimit: 50,
    skyHex: 0x9ec7e6,
    fogHex: 0xb7d4ea,
    shoulderHex: 0xc2935b,
    buildingPalette: [0xe6d5b8, 0xd4a373, 0xcbd5e1, 0xdfb88c],
    trafficDensity: 1.0,
    motoRatio: 0.45,
    taxiRatio: 0.35,
  },
  porto_novo: {
    id: 'porto_novo',
    name: 'Porto-Novo',
    region: 'Ouémé · Quartiers & Ronds-points',
    roadType: {
      fr: 'Rues résidentielles, zones administratives et rond-point',
      en: 'Residential streets, administrative zones and roundabout',
      es: 'Calles residenciales, zonas administrativas y rotonda',
      pt: 'Ruas residenciais, zonas administrativas e rotunda',
    },
    description: {
      fr: 'Circulation calme et technique entre quartiers résidentiels, priorité à l’anneau giratoire et vigilance piétonne.',
      en: 'Calm, technical driving through residential quarters, roundabout priority and heightened pedestrian vigilance.',
      es: 'Conducción técnica por barrios residenciales, prioridad en rotonda y vigilancia peatonal.',
      pt: 'Condução técnica em bairros residenciais, prioridade na rotunda e atenção aos peões.',
    },
    defaultSpeedLimit: 40,
    skyHex: 0xa3cde8,
    fogHex: 0xc0dced,
    shoulderHex: 0xb98552,
    buildingPalette: [0xe9d8c3, 0xd99b72, 0xe2e8f0, 0xc7a27c],
    trafficDensity: 0.75,
    motoRatio: 0.4,
    taxiRatio: 0.25,
  },
  abomey_calavi: {
    id: 'abomey_calavi',
    name: 'Abomey-Calavi',
    region: 'Atlantique · Zone Scolaire & RNIE2',
    roadType: {
      fr: 'Axe universitaire, zone scolaire 30 km/h et carrefour mixte',
      en: 'University corridor, 30 km/h school zone and mixed junction',
      es: 'Corredor universitario, zona escolar 30 km/h y cruce mixto',
      pt: 'Corredor universitário, zona escolar 30 km/h e cruzamento misto',
    },
    description: {
      fr: 'Forte mixité entre piétons étudiants, deux-roues, poids lourds et ralentissements obligatoires en zone scolaire.',
      en: 'Heavy mix of student pedestrians, two-wheelers, trucks and mandatory school zone speed reductions.',
      es: 'Gran mezcla de peatones, motos, camiones y reducciones obligatorias en zona escolar.',
      pt: 'Forte presença de peões, motos, camiões e reduções obrigatórias em zona escolar.',
    },
    defaultSpeedLimit: 30,
    skyHex: 0x99c4e2,
    fogHex: 0xb6d2e6,
    shoulderHex: 0xb37b47,
    buildingPalette: [0xded2bd, 0xc89666, 0xdbe2ea, 0xd4b483],
    trafficDensity: 1.15,
    motoRatio: 0.55,
    taxiRatio: 0.2,
  },
  parakou: {
    id: 'parakou',
    name: 'Parakou',
    region: 'Borgou · Route Nationale & Poids Lourds',
    roadType: {
      fr: 'Grande route nationale, bas-côtés latérite et trafic de camions',
      en: 'National highway, laterite shoulders and heavy truck traffic',
      es: 'Carretera nacional, arcenes de laterita y tráfico pesado',
      pt: 'Estrada nacional, bermas de laterite e tráfego de camiões',
    },
    description: {
      fr: 'Grandes lignes droites et carrefours de transit du Nord-Bénin avec dépassements maîtrisés et distances de sécurité.',
      en: 'Long stretches and transit junctions in northern Benin requiring disciplined overtaking and following distances.',
      es: 'Tramos largos y cruces de tránsito del norte de Benín con distancias de seguridad exigentes.',
      pt: 'Longos troços e cruzamentos no norte do Benim exigindo distâncias de segurança rigorosas.',
    },
    defaultSpeedLimit: 50,
    skyHex: 0xb5d6eb,
    fogHex: 0xd3e2eb,
    shoulderHex: 0xb86d3b,
    buildingPalette: [0xe3cba8, 0xc98a5b, 0xd6d3d1, 0xb88b61],
    trafficDensity: 0.85,
    motoRatio: 0.3,
    taxiRatio: 0.2,
  },
};
