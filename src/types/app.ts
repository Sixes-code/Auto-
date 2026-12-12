export type Language = 'fr' | 'en' | 'es' | 'pt';

export type NavSection =
  | 'home'
  | 'simulator'
  | 'code'
  | 'missions'
  | 'exams'
  | 'profile'
  | 'unity'
  | 'settings';

export type BeninCity = 'cotonou' | 'porto_novo' | 'abomey_calavi' | 'parakou';

export type VehicleKind = 'car' | 'moto';

export type TransmissionMode = 'manual' | 'automatic';

export type CameraMode = 'chase' | 'cockpit' | 'parking';

export type ScoringCategory =
  | 'signs'
  | 'lights'
  | 'speed'
  | 'signals'
  | 'priority'
  | 'control'
  | 'pedestrians'
  | 'parking';

export type ScoreBreakdown = Record<ScoringCategory, number>;

export interface DrivingInfraction {
  id: string;
  timestamp: number;
  category: ScoringCategory;
  severity: 'minor' | 'major' | 'dangerous';
  penalty: number;
  title: string;
  ruleExplanation: string;
  instructorAdvice: string;
  legalRef: string;
}

export interface DrivingSessionResult {
  id: string;
  dateIso: string;
  city: BeninCity;
  vehicleKind?: VehicleKind;
  missionId: string;
  missionTitle: string;
  transmission: TransmissionMode;
  durationSec: number;
  distanceMeters: number;
  totalScore: number;
  breakdown: ScoreBreakdown;
  infractions: DrivingInfraction[];
  passed: boolean;
}

export interface ExamResult {
  id: string;
  dateIso: string;
  score: number;
  totalQuestions: number;
  passed: boolean;
  weakTopics: string[];
}

export interface PlayerProfile {
  driverName: string;
  level: 'Débutant' | 'Intermédiaire' | 'Confirmé' | 'Candidat Prêt';
  xp: number;
  completedLessons: string[];
  completedMissions: string[];
  drivingHistory: DrivingSessionResult[];
  examHistory: ExamResult[];
  preferredLanguage: Language;
  preferredTransmission: TransmissionMode;
  soundEnabled: boolean;
  steeringSensitivity: number;
}

export interface MissionDefinition {
  id: string;
  city: BeninCity;
  difficulty: 1 | 2 | 3;
  recommendedVehicle?: VehicleKind;
  title: Record<Language, string>;
  subtitle: Record<Language, string>;
  objective: Record<Language, string>;
  targetZone: 'intersection' | 'school' | 'roundabout' | 'parking' | 'highway';
  speedLimitKmh: number;
  minScoreToPass: number;
  focusCategories: ScoringCategory[];
}

export interface RoadSignData {
  id: string;
  code: string;
  category: 'danger' | 'prohibition' | 'obligation' | 'indication' | 'priority';
  shape: 'triangle' | 'circle_red' | 'circle_blue' | 'octagon' | 'square_blue' | 'no_entry';
  symbol: string;
  name: Record<Language, string>;
  meaning: Record<Language, string>;
  practicalTip: Record<Language, string>;
}

export interface LessonModule {
  id: string;
  index: string;
  category: string;
  title: Record<Language, string>;
  summary: Record<Language, string>;
  keyRules: Record<Language, string[]>;
  beninContext: Record<Language, string>;
  legalReference: string;
  validationStatus: string;
}

export interface QuizQuestion {
  id: string;
  topic: ScoringCategory | 'moto' | 'general';
  question: Record<Language, string>;
  options: Record<Language, string[]>;
  correctIndex: number;
  explanation: Record<Language, string>;
  signId?: string;
  imageUrl?: string;
}
