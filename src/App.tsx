import React, { useState } from 'react';
import { TRANSLATIONS } from './i18n/translations';
import {
  BeninCity,
  DrivingSessionResult,
  ExamResult,
  Language,
  NavSection,
  PlayerProfile,
  VehicleKind,
} from './types/app';
import {
  DEFAULT_PROFILE,
  loadProfile,
  recordDrivingSession,
  recordExamSession,
  saveProfile,
} from './utils/storage';
import { HomeHubView } from './components/HomeHubView';
import { DrivingSimulator3D } from './components/DrivingSimulator3D';
import { CodeAndExamsView, ExamSeriesMode } from './components/CodeAndExamsView';
import { MissionsAndProfileView } from './components/MissionsAndProfileView';
import { UnityArchitectureView } from './components/UnityArchitectureView';

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [section, setSection] = useState<NavSection>('home');
  const [codeSubTab, setCodeSubTab] = useState<'lessons' | 'signs' | 'exams' | 'ask'>('lessons');
  const [examStartMode, setExamStartMode] = useState<ExamSeriesMode>('quick_10');
  const [missionsSubTab, setMissionsSubTab] = useState<
    'missions' | 'profile' | 'results' | 'settings'
  >('missions');

  const [simCity, setSimCity] = useState<BeninCity>('cotonou');
  const [simMissionId, setSimMissionId] = useState<string>('mission-cotonou-lights');
  const [simVehicle, setSimVehicle] = useState<VehicleKind>('car');

  const language: Language = profile.preferredLanguage;
  const t = TRANSLATIONS[language];

  const handleUpdateProfile = (patch: Partial<PlayerProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      saveProfile(next);
      return next;
    });
  };

  const handleCompleteLesson = (lessonId: string) => {
    setProfile((prev) => {
      if (prev.completedLessons.includes(lessonId)) return prev;
      const next: PlayerProfile = {
        ...prev,
        xp: prev.xp + 40,
        completedLessons: [...prev.completedLessons, lessonId],
      };
      saveProfile(next);
      return next;
    });
  };

  const handleCompleteExam = (result: ExamResult) => {
    setProfile((prev) => recordExamSession(prev, result));
  };

  const handleSessionComplete = (result: DrivingSessionResult) => {
    setProfile((prev) => recordDrivingSession(prev, result));
  };

  const handleResetAll = () => {
    saveProfile(DEFAULT_PROFILE);
    setProfile(DEFAULT_PROFILE);
  };

  const launchDrive = (
    city: BeninCity,
    missionId = 'mission-cotonou-lights',
    vehicle: VehicleKind = 'car'
  ) => {
    setSimCity(city);
    setSimMissionId(missionId);
    setSimVehicle(vehicle);
    setSection('simulator');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-slate-950/95 border-b border-slate-800 px-6 py-3.5 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element Brand wordmark */}
        <button
          type="button"
          onClick={() => setSection('home')}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-amber-400 transition-colors"
        >
          {t.brand}
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => setSection('home')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              section === 'home' ? 'text-amber-400 underline underline-offset-8' : ''
            }`}
          >
            {t.nav.home}
          </button>
          <button
            type="button"
            onClick={() => setSection('simulator')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              section === 'simulator' ? 'text-amber-400 underline underline-offset-8' : ''
            }`}
          >
            {t.nav.simulator}
          </button>
          <button
            type="button"
            onClick={() => {
              setExamStartMode('quick_10');
              setCodeSubTab('lessons');
              setSection('code');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              section === 'code' ? 'text-amber-400 underline underline-offset-8' : ''
            }`}
          >
            {t.nav.code}
          </button>
          <button
            type="button"
            onClick={() => {
              setMissionsSubTab('missions');
              setSection('missions');
            }}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              section === 'missions' ? 'text-amber-400 underline underline-offset-8' : ''
            }`}
          >
            {t.nav.missions}
          </button>
          <button
            type="button"
            onClick={() => setSection('unity')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              section === 'unity' ? 'text-amber-400 underline underline-offset-8' : ''
            }`}
          >
            {t.nav.unity}
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => launchDrive(simCity, simMissionId)}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.launchDrive}
          </button>
        </div>
      </header>

      {/* Mobile Compact Navigation Bar */}
      <div className="flex md:hidden items-center gap-2 overflow-x-auto px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs">
        {(
          [
            { id: 'home', label: t.nav.home },
            { id: 'simulator', label: t.nav.simulator },
            { id: 'code', label: t.nav.code },
            { id: 'missions', label: t.nav.missions },
            { id: 'unity', label: t.nav.unity },
          ] as { id: NavSection; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id)}
            className={`px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 ${
              section === item.id ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <main className="flex-1">
        {section === 'home' && (
          <HomeHubView
            language={language}
            profile={profile}
            onLaunchDrive={launchDrive}
            onLaunchArcadeQuiz={() => {
              setExamStartMode('arcade_chrono');
              setCodeSubTab('exams');
              setSection('code');
            }}
            onNavigateCode={(sub) => {
              setExamStartMode('quick_10');
              setCodeSubTab(sub);
              setSection('code');
            }}
            onNavigateMissions={(sub) => {
              setMissionsSubTab(sub);
              setSection('missions');
            }}
            onNavigateUnity={() => setSection('unity')}
            onChangeLanguage={(lang) => handleUpdateProfile({ preferredLanguage: lang })}
          />
        )}

        {section === 'simulator' && (
          <DrivingSimulator3D
            language={language}
            initialCity={simCity}
            initialMissionId={simMissionId}
            initialVehicle={simVehicle}
            defaultTransmission={profile.preferredTransmission}
            soundEnabled={profile.soundEnabled}
            steeringSensitivity={profile.steeringSensitivity}
            onToggleSound={() => handleUpdateProfile({ soundEnabled: !profile.soundEnabled })}
            onSessionComplete={handleSessionComplete}
            onLaunchMission={(mId, cId, vKind) => launchDrive(cId, mId, vKind ?? 'car')}
          />
        )}

        {section === 'code' && (
          <CodeAndExamsView
            key={`${codeSubTab}-${examStartMode}`}
            language={language}
            initialTab={codeSubTab}
            initialExamMode={examStartMode}
            profile={profile}
            onCompleteLesson={handleCompleteLesson}
            onCompleteExam={handleCompleteExam}
          />
        )}

        {section === 'missions' && (
          <MissionsAndProfileView
            key={missionsSubTab}
            language={language}
            initialTab={missionsSubTab}
            profile={profile}
            onStartMission={(mId, cId, vKind) => launchDrive(cId, mId, vKind ?? 'car')}
            onUpdateProfile={handleUpdateProfile}
            onResetAll={handleResetAll}
          />
        )}

        {section === 'unity' && <UnityArchitectureView language={language} />}
      </main>
    </div>
  );
}
