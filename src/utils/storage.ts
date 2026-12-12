import { DrivingSessionResult, ExamResult, PlayerProfile } from '../types/app';

const STORAGE_KEY = 'auto_ecole_3d_benin_profile_v1';

export const DEFAULT_PROFILE: PlayerProfile = {
  driverName: 'Apprenant Bénin',
  level: 'Débutant',
  xp: 0,
  completedLessons: [],
  completedMissions: [],
  drivingHistory: [],
  examHistory: [],
  preferredLanguage: 'fr',
  preferredTransmission: 'automatic',
  soundEnabled: true,
  steeringSensitivity: 1.0,
};

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : [],
      drivingHistory: Array.isArray(parsed.drivingHistory) ? parsed.drivingHistory : [],
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function computeLevel(xp: number): PlayerProfile['level'] {
  if (xp >= 1200) return 'Candidat Prêt';
  if (xp >= 600) return 'Confirmé';
  if (xp >= 250) return 'Intermédiaire';
  return 'Débutant';
}

export function recordDrivingSession(
  profile: PlayerProfile,
  session: DrivingSessionResult
): PlayerProfile {
  const earnedXp = Math.max(20, Math.round(session.totalScore * 1.4));
  const nextXp = profile.xp + earnedXp;
  const completedMissions =
    session.passed && !profile.completedMissions.includes(session.missionId)
      ? [...profile.completedMissions, session.missionId]
      : profile.completedMissions;

  const updated: PlayerProfile = {
    ...profile,
    xp: nextXp,
    level: computeLevel(nextXp),
    completedMissions,
    drivingHistory: [session, ...profile.drivingHistory].slice(0, 25),
  };
  saveProfile(updated);
  return updated;
}

export function recordExamSession(profile: PlayerProfile, exam: ExamResult): PlayerProfile {
  const earnedXp = exam.score * 20;
  const nextXp = profile.xp + earnedXp;
  const updated: PlayerProfile = {
    ...profile,
    xp: nextXp,
    level: computeLevel(nextXp),
    examHistory: [exam, ...profile.examHistory].slice(0, 25),
  };
  saveProfile(updated);
  return updated;
}

export interface QaThreadEntry {
  id: string;
  dateIso: string;
  question: string;
  answer: string;
}

export interface CustomMcqEntry {
  id: string;
  dateIso: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QA_STORAGE_KEY = 'auto_ecole_3d_benin_qa_v1';
const CUSTOM_MCQ_STORAGE_KEY = 'auto_ecole_3d_benin_custom_mcq_v1';

export function loadQaThreads(): QaThreadEntry[] {
  try {
    const raw = localStorage.getItem(QA_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveQaThreads(items: QaThreadEntry[]): void {
  try {
    localStorage.setItem(QA_STORAGE_KEY, JSON.stringify(items.slice(0, 40)));
  } catch {
    // Ignore quota errors
  }
}

export function loadCustomMcqs(): CustomMcqEntry[] {
  try {
    const raw = localStorage.getItem(CUSTOM_MCQ_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomMcqs(items: CustomMcqEntry[]): void {
  try {
    localStorage.setItem(CUSTOM_MCQ_STORAGE_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // Ignore quota errors
  }
}

