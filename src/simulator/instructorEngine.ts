import { DrivingInfraction, ScoreBreakdown, ScoringCategory } from '../types/app';

export const INITIAL_SCORE_BREAKDOWN: ScoreBreakdown = {
  signs: 12,
  lights: 16,
  speed: 12,
  signals: 10,
  priority: 14,
  control: 12,
  pedestrians: 14,
  parking: 10,
};

export const CATEGORY_MAX: ScoreBreakdown = { ...INITIAL_SCORE_BREAKDOWN };

export function computeTotalScore(breakdown: ScoreBreakdown): number {
  const sum =
    breakdown.signs +
    breakdown.lights +
    breakdown.speed +
    breakdown.signals +
    breakdown.priority +
    breakdown.control +
    breakdown.pedestrians +
    breakdown.parking;
  return Math.max(0, Math.min(100, Math.round(sum)));
}

export function createInfraction(
  category: ScoringCategory,
  severity: DrivingInfraction['severity'],
  penalty: number,
  title: string,
  ruleExplanation: string,
  instructorAdvice: string,
  legalRef = 'Loi n° 2026-18 du 10 novembre 2026'
): DrivingInfraction {
  return {
    id: `${category}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    category,
    severity,
    penalty,
    title,
    ruleExplanation,
    instructorAdvice,
    legalRef,
  };
}

export function getWeakestCategory(breakdown: ScoreBreakdown): ScoringCategory {
  let weakest: ScoringCategory = 'control';
  let minRatio = 2;
  (Object.keys(CATEGORY_MAX) as ScoringCategory[]).forEach((cat) => {
    const ratio = breakdown[cat] / CATEGORY_MAX[cat];
    if (ratio < minRatio) {
      minRatio = ratio;
      weakest = cat;
    }
  });
  return weakest;
}

export function getAdaptiveExerciseAdvice(breakdown: ScoreBreakdown): {
  weakest: ScoringCategory;
  recommendation: string;
  targetMissionId: string;
} {
  const weakest = getWeakestCategory(breakdown);
  switch (weakest) {
    case 'lights':
      return {
        weakest,
        recommendation:
          'Priorité : travaillez l’anticipation du feu jaune et l’arrêt avant la ligne blanche au carrefour de Cotonou.',
        targetMissionId: 'mission-cotonou-lights',
      };
    case 'speed':
      return {
        weakest,
        recommendation:
          'Priorité : régulez votre allure en 2e vitesse dans la zone scolaire 30 km/h d’Abomey-Calavi.',
        targetMissionId: 'mission-calavi-school',
      };
    case 'pedestrians':
      return {
        weakest,
        recommendation:
          'Priorité : ralentissez dès l’approche des passages piétons d’Abomey-Calavi pour céder le passage.',
        targetMissionId: 'mission-calavi-school',
      };
    case 'priority':
    case 'signals':
      return {
        weakest,
        recommendation:
          'Priorité : exercez-vous aux priorités à l’anneau et au clignotant de sortie au rond-point de Porto-Novo.',
        targetMissionId: 'mission-porto-roundabout',
      };
    case 'parking':
      return {
        weakest,
        recommendation:
          'Priorité : répétez la manœuvre de créneau en vue rétroviseurs dans l’atelier de stationnement.',
        targetMissionId: 'mission-parking-bay',
      };
    default:
      return {
        weakest,
        recommendation:
          'Priorité : perfectionnez le dosage embrayage/rapports sur la route nationale de Parakou.',
        targetMissionId: 'mission-parakou-national',
      };
  }
}
