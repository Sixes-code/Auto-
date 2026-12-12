import { Language } from '../types/app';

export interface MissionCheckpoint {
  id: string;
  x: number;
  z: number;
  radius: number;
  requiresStop?: boolean;
  label: Record<Language, string>;
}

export const MISSION_CHECKPOINTS: Record<string, MissionCheckpoint[]> = {
  'mission-cotonou-lights': [
    {
      id: 'cp-1',
      x: 3.2,
      z: 42,
      radius: 4.5,
      label: {
        fr: 'Franchissez le panneau 50 km/h en maintenant votre voie de droite',
        en: 'Pass the 50 km/h sign while keeping in your right lane',
        es: 'Pase la señal de 50 km/h manteniendo su carril derecho',
        pt: 'Passe o sinal de 50 km/h mantendo-se na faixa da direita',
      },
    },
    {
      id: 'cp-2',
      x: 3.2,
      z: 14,
      radius: 4.5,
      label: {
        fr: 'Approchez du feu tricolore et cédez aux piétons si le feu est rouge',
        en: 'Approach the traffic light and stop at red or for crossing pedestrians',
        es: 'Acérquese al semáforo y deténgase si está en rojo o hay peatones',
        pt: 'Aproxime-se do semáforo e pare no vermelho ou perante peões',
      },
    },
    {
      id: 'cp-3',
      x: 3.2,
      z: -22,
      radius: 4.8,
      label: {
        fr: 'Traversez le carrefour au feu vert sans excès de vitesse',
        en: 'Clear the intersection on green within the speed limit',
        es: 'Cruce la intersección en verde dentro del límite',
        pt: 'Atravesse o cruzamento no verde dentro do limite',
      },
    },
    {
      id: 'cp-4',
      x: 3.2,
      z: -62,
      radius: 5.0,
      label: {
        fr: 'Ralliez la ligne d’arrivée de Cotonou',
        en: 'Reach the Cotonou mission finish gate',
        es: 'Llegue a la meta final de Cotonú',
        pt: 'Alcance a meta final de Cotonou',
      },
    },
  ],
  'mission-moto-cotonou': [
    {
      id: 'cp-1',
      x: 3.2,
      z: 42,
      radius: 4.5,
      label: {
        fr: 'Lancez la Moto 3D en restant stable sur la droite de la chaussée',
        en: 'Accelerate the 3D motorcycle steadily on the right side',
        es: 'Acelere la moto 3D estable por la derecha',
        pt: 'Acelere a mota 3D estável pela direita',
      },
    },
    {
      id: 'cp-2',
      x: 3.2,
      z: -16,
      radius: 4.5,
      label: {
        fr: 'Franchissez le carrefour de Cotonou au feu vert',
        en: 'Cross the Cotonou junction on green light',
        es: 'Cruce el semáforo de Cotonú en verde',
        pt: 'Atravesse o cruzamento de Cotonou no verde',
      },
    },
    {
      id: 'cp-3',
      x: 3.2,
      z: -52,
      radius: 4.8,
      label: {
        fr: 'Respectez la zone scolaire 30 km/h et les piétons',
        en: 'Obey the 30 km/h school zone and pedestrian crosswalk',
        es: 'Respete la zona escolar de 30 km/h y los peatones',
        pt: 'Respeite a zona escolar de 30 km/h e os peões',
      },
    },
    {
      id: 'cp-4',
      x: 0,
      z: -84,
      radius: 5.5,
      label: {
        fr: 'Activez le clignotant et rejoignez l’entrée du rond-point',
        en: 'Signal and reach the roundabout entrance',
        es: 'Use el intermitente y llegue a la rotonda',
        pt: 'Ligue o pisca e alcance a entrada da rotunda',
      },
    },
  ],
  'mission-calavi-school': [
    {
      id: 'cp-1',
      x: 3.2,
      z: 24,
      radius: 4.5,
      label: {
        fr: 'Passez le premier passage piéton en surveillant les traversées',
        en: 'Pass the first crosswalk watching for pedestrians',
        es: 'Pase el primer paso peatonal vigilando cruces',
        pt: 'Passe a primeira passadeira vigiando peões',
      },
    },
    {
      id: 'cp-2',
      x: 3.2,
      z: -36,
      radius: 4.5,
      label: {
        fr: 'Ralentissez sous 30 km/h devant le panneau d’école',
        en: 'Slow below 30 km/h at the school zone sign',
        es: 'Reduzca bajo 30 km/h ante la señal escolar',
        pt: 'Reduza abaixo de 30 km/h no sinal escolar',
      },
    },
    {
      id: 'cp-3',
      x: 3.2,
      z: -58,
      radius: 4.8,
      label: {
        fr: 'Cédez le passage aux écoliers devant l’établissement',
        en: 'Yield safely to pedestrians crossing at the school',
        es: 'Ceda el paso en el cruce escolar',
        pt: 'Ceda passagem na passadeira escolar',
      },
    },
    {
      id: 'cp-4',
      x: 3.2,
      z: -82,
      radius: 5.0,
      label: {
        fr: 'Terminez la traversée de la zone scolaire',
        en: 'Complete the school zone corridor',
        es: 'Complete el tramo escolar',
        pt: 'Conclua o corredor da zona escolar',
      },
    },
  ],
  'mission-porto-roundabout': [
    {
      id: 'cp-1',
      x: 3.2,
      z: 20,
      radius: 4.8,
      label: {
        fr: 'Franchissez le carrefour principal vers le rond-point',
        en: 'Head north past the main intersection toward the roundabout',
        es: 'Avance hacia el norte rumbo a la rotonda',
        pt: 'Avance para norte rumo à rotunda',
      },
    },
    {
      id: 'cp-2',
      x: 3.0,
      z: -82,
      radius: 5.2,
      label: {
        fr: 'Entrez dans l’anneau giratoire par la droite',
        en: 'Enter the roundabout keeping right around the island',
        es: 'Entre en la rotonda manteniéndose por la derecha',
        pt: 'Entre na rotunda contornando pela direita',
      },
    },
    {
      id: 'cp-3',
      x: 8.4,
      z: -95,
      radius: 5.2,
      label: {
        fr: 'Contournez l’îlot central et préparez votre clignotant droit [E]',
        en: 'Circle the island and prepare your right exit indicator [E]',
        es: 'Rodee la isla y prepare el intermitente derecho [E]',
        pt: 'Contorne a ilha e prepare o pisca direito [E]',
      },
    },
    {
      id: 'cp-4',
      x: -2.2,
      z: -108,
      radius: 5.5,
      label: {
        fr: 'Sortez du rond-point de Porto-Novo en sécurité',
        en: 'Exit the Porto-Novo roundabout safely',
        es: 'Salga de la rotonda con seguridad',
        pt: 'Saia da rotunda em segurança',
      },
    },
  ],
  'mission-parking-bay': [
    {
      id: 'cp-1',
      x: 3.2,
      z: 50,
      radius: 4.8,
      label: {
        fr: 'Approchez doucement du panneau P et activez le clignotant droit [E]',
        en: 'Approach the P sign slowly and activate your right blinker [E]',
        es: 'Acérquese a la señal P con el intermitente derecho [E]',
        pt: 'Aproxime-se do sinal P com o pisca direito [E]',
      },
    },
    {
      id: 'cp-2',
      x: 3.2,
      z: 41,
      radius: 4.5,
      label: {
        fr: 'Passez en vue Créneau [V] et alignez-vous devant la zone bleue',
        en: 'Switch to Parking view [V] and align alongside the blue bay',
        es: 'Cambie a vista Aparcamiento [V] y alinéese ante la zona azul',
        pt: 'Mude para vista Estacionamento [V] e alinhe junto à zona azul',
      },
    },
    {
      id: 'cp-3',
      x: 4.8,
      z: 36,
      radius: 3.6,
      requiresStop: true,
      label: {
        fr: 'Stationnez dans la zone bleue P puis serrez le frein à main [Espace]',
        en: 'Park inside the blue P bay and engage handbrake [Space]',
        es: 'Aparque dentro de la zona P azul y ponga el freno de mano [Espacio]',
        pt: 'Estacione na zona P azul e puxe o travão de mão [Espaço]',
      },
    },
  ],
  'mission-parakou-national': [
    {
      id: 'cp-1',
      x: 3.2,
      z: 38,
      radius: 4.8,
      label: {
        fr: 'Engagez la 2e ou 3e vitesse et maintenez le cap sur la nationale',
        en: 'Shift smoothly to 2nd/3rd gear and hold lane discipline',
        es: 'Cambie suavemente de marcha manteniendo el carril',
        pt: 'Engrene mudanças suaves mantendo a faixa',
      },
    },
    {
      id: 'cp-2',
      x: 3.2,
      z: -20,
      radius: 5.0,
      label: {
        fr: 'Franchissez le grand axe en surveillant les poids lourds',
        en: 'Cross the junction while watching for heavy trucks',
        es: 'Cruce la vía vigilando los camiones pesados',
        pt: 'Atravesse o cruzamento vigiando os camiões pesados',
      },
    },
    {
      id: 'cp-3',
      x: 3.2,
      z: -75,
      radius: 5.0,
      label: {
        fr: 'Restez sur le bitume sans mordre la latérite (max 50 km/h)',
        en: 'Stay on asphalt away from the laterite shoulder (50 km/h max)',
        es: 'Manténgase sobre el asfalto lejos del arcén de laterita',
        pt: 'Mantenha-se no alcatrão longe da berma de laterite',
      },
    },
    {
      id: 'cp-4',
      x: 3.2,
      z: -116,
      radius: 5.5,
      label: {
        fr: 'Rejoignez le point d’arrivée de Parakou',
        en: 'Reach the Parakou route finish point',
        es: 'Alcance la meta de Parakou',
        pt: 'Alcance o ponto de chegada de Parakou',
      },
    },
  ],
};

export function computeStars(score: number, minScore: number, passed: boolean): 0 | 1 | 2 | 3 {
  if (!passed || score < minScore) return 0;
  if (score >= 92) return 3;
  if (score >= 82) return 2;
  return 1;
}
