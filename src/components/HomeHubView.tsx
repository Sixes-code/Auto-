import React, { useMemo, useState } from 'react';
import {
  Bike,
  BookOpen,
  Car,
  Compass,
  FileCheck2,
  Flag,
  Gamepad2,
  GraduationCap,
  Heart,
  HelpCircle,
  MapPin,
  Play,
  Send,
  Settings,
  ShieldAlert,
  Star,
  Timer,
  TrafficCone,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import { BENIN_CITIES } from '../data/beninCities';
import { MISSIONS, QUIZ_QUESTIONS, ROAD_SIGNS } from '../data/curriculum';
import { TRANSLATIONS } from '../i18n/translations';
import { computeStars } from '../simulator/missionCheckpoints';
import { BeninCity, Language, PlayerProfile, VehicleKind } from '../types/app';
import { soundEngine } from '../utils/soundEngine';
import { loadQaThreads, saveQaThreads } from '../utils/storage';
import { RoadSignGraphic } from './RoadSignGraphic';

interface HomeHubViewProps {
  language: Language;
  profile: PlayerProfile;
  onLaunchDrive: (city: BeninCity, missionId?: string, vehicle?: VehicleKind) => void;
  onLaunchArcadeQuiz: () => void;
  onNavigateCode: (subTab: 'lessons' | 'signs' | 'exams' | 'ask') => void;
  onNavigateMissions: (subTab: 'missions' | 'profile' | 'results' | 'settings') => void;
  onNavigateUnity: () => void;
  onChangeLanguage: (lang: Language) => void;
}

const SUGGESTED_QUESTIONS: Record<Language, string[]> = {
  fr: [
    'Distance pour dépasser un zémidjan ?',
    'Casque obligatoire pour le passager ?',
    'Que faire au feu jaune ?',
    'Réussir un créneau facilement ?',
  ],
  en: [
    'Passing distance for a zémidjan?',
    'Helmet rule for moto passengers?',
    'What to do on an amber light?',
    'Easy parallel parking steps?',
  ],
  es: [
    '¿Distancia al adelantar una moto?',
    '¿Casco para el pasajero?',
    '¿Qué hacer ante luz ámbar?',
    '¿Pasos para estacionar fácil?',
  ],
  pt: [
    'Distância ao ultrapassar mota?',
    'Capacete para passageiro?',
    'O que fazer no sinal amarelo?',
    'Passos fáceis para estacionar?',
  ],
};

const LEVEL_ICONS = [TrafficCone, Bike, GraduationCap, Compass, Car, Flag];

export const HomeHubView: React.FC<HomeHubViewProps> = ({
  language,
  profile,
  onLaunchDrive,
  onLaunchArcadeQuiz,
  onNavigateCode,
  onNavigateMissions,
  onNavigateUnity,
  onChangeLanguage,
}) => {
  const t = TRANSLATIONS[language];
  const [hubMode, setHubMode] = useState<'mcq' | 'ask'>('mcq');
  const [questionText, setQuestionText] = useState('');
  const [askLoading, setAskLoading] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [askAnswer, setAskAnswer] = useState<string | null>(null);

  // Interactive Road Sign Mini-Game state
  const [selectedSignId, setSelectedSignId] = useState<string>(ROAD_SIGNS[0].id);
  const activeSign = ROAD_SIGNS.find((s) => s.id === selectedSignId) ?? ROAD_SIGNS[0];

  // Quick interactive MCQ game directly on homepage
  const [quickIdx, setQuickIdx] = useState(2);
  const [quickPicked, setQuickPicked] = useState<number | null>(null);
  const quickQuestion = QUIZ_QUESTIONS[quickIdx % QUIZ_QUESTIONS.length];

  // Career level progress (earned stars 0..3 per level)
  const levelStats = useMemo(() => {
    return MISSIONS.map((mission, idx) => {
      const runs = profile.drivingHistory.filter((r) => r.missionId === mission.id);
      let bestScore = 0;
      let bestStars: 0 | 1 | 2 | 3 = 0;
      for (const run of runs) {
        if (run.totalScore > bestScore) bestScore = run.totalScore;
        const st = computeStars(run.totalScore, mission.minScoreToPass, run.passed);
        if (st > bestStars) bestStars = st;
      }
      return {
        mission,
        levelNumber: idx + 1,
        bestScore,
        stars: bestStars,
      };
    });
  }, [profile.drivingHistory]);

  const totalStars = levelStats.reduce((sum, item) => sum + item.stars, 0);
  const nextLevel = levelStats.find((item) => item.stars === 0) ?? levelStats[0];

  const handleAskSubmit = async (customQ?: string) => {
    const q = (customQ ?? questionText).trim();
    if (!q || askLoading) return;
    if (customQ) setQuestionText(customQ);

    setAskLoading(true);
    setAskError(null);
    try {
      const res = await fetch('/api/ask-instructor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAskError(data.error || 'Service indisponible pour le moment.');
      } else {
        setAskAnswer(data.answer);
        const existing = loadQaThreads();
        saveQaThreads([
          {
            id: `qa-${Date.now()}`,
            dateIso: new Date().toISOString(),
            question: q,
            answer: data.answer,
          },
          ...existing,
        ]);
      }
    } catch {
      setAskError('Impossible de joindre le serveur pédagogique.');
    } finally {
      setAskLoading(false);
    }
  };

  const featuredScenes = [
    {
      title: 'Moto & Zémidjan 3D',
      tag: 'Cotonou',
      icon: Bike,
      img: '/src/assets/images/benin_moto_zemidjan_motion_1796918782050.jpg',
      onClick: () => onLaunchDrive('cotonou', 'mission-moto-cotonou', 'moto'),
    },
    {
      title: 'Rond-point 3D',
      tag: 'Porto-Novo',
      icon: Compass,
      img: '/src/assets/images/benin_roundabout_3d_scene_1796918782277.jpg',
      onClick: () => onLaunchDrive('porto_novo', 'mission-porto-roundabout', 'car'),
    },
    {
      title: 'Créneau Zone P',
      tag: 'Parking',
      icon: Car,
      img: '/src/assets/images/benin_cockpit_parking_3d_1796918783191.jpg',
      onClick: () => onLaunchDrive('cotonou', 'mission-parking-bay', 'car'),
    },
    {
      title: 'Route Nationale',
      tag: 'Parakou',
      icon: Flag,
      img: '/src/assets/images/parakou_highway_trucks_3d_1796918782578.jpg',
      onClick: () => onLaunchDrive('parakou', 'mission-parakou-national', 'car'),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-10">
      {/* HERO GAME ARCADE CONSOLE */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-7">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                <Gamepad2 className="w-4 h-4" />
                <span>JEU DÉBUTANT · BÉNIN</span>
              </div>
              <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1">
                {(['fr', 'en', 'es', 'pt'] as Language[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => onChangeLanguage(l)}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded uppercase transition-colors ${
                      language === l
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-3 leading-tight [text-wrap:balance]">
              {t.brand}
            </h1>
            <p className="text-sm text-slate-400 mt-1.5">
              Choisissez un mode et cliquez pour jouer immédiatement.
            </p>
          </div>

          {/* 4 Big Clickable Visual Game Mode Tiles */}
          <div className="grid grid-cols-2 gap-3 my-5">
            <button
              type="button"
              onClick={() =>
                onLaunchDrive(
                  nextLevel.mission.city,
                  nextLevel.mission.id,
                  nextLevel.mission.recommendedVehicle ?? 'car'
                )
              }
              className="group text-left bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl p-4 transition-colors flex flex-col justify-between min-h-[104px]"
            >
              <div className="flex items-center justify-between">
                <Car className="w-6 h-6" />
                <Play className="w-5 h-5 fill-slate-950" />
              </div>
              <div className="mt-3">
                <div className="text-sm font-bold">Voiture 3D</div>
                <div className="text-[11px] font-medium opacity-80">
                  Niveau {nextLevel.levelNumber} · Auto Facile
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onLaunchDrive('cotonou', 'mission-moto-cotonou', 'moto')}
              className="group text-left bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl p-4 transition-colors flex flex-col justify-between min-h-[104px]"
            >
              <div className="flex items-center justify-between">
                <Bike className="w-6 h-6" />
                <Play className="w-5 h-5 fill-white" />
              </div>
              <div className="mt-3">
                <div className="text-sm font-bold">Moto / Zémidjan</div>
                <div className="text-[11px] text-emerald-100">Pilotage 3D Cotonou</div>
              </div>
            </button>

            <button
              type="button"
              onClick={onLaunchArcadeQuiz}
              className="text-left bg-slate-950 hover:bg-slate-800 border border-rose-500/60 text-white rounded-xl p-4 transition-colors flex flex-col justify-between min-h-[96px]"
            >
              <div className="flex items-center justify-between">
                <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
                <Timer className="w-5 h-5 text-amber-400" />
              </div>
              <div className="mt-2">
                <div className="text-sm font-bold text-rose-200">Défi Quiz Chrono</div>
                <div className="text-[11px] text-slate-400">3 Vies · 25s</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateCode('signs')}
              className="text-left bg-slate-950 hover:bg-slate-800 border border-slate-700 text-white rounded-xl p-4 transition-colors flex flex-col justify-between min-h-[96px]"
            >
              <div className="flex items-center justify-between">
                <TrafficCone className="w-6 h-6 text-amber-400" />
                <HelpCircle className="w-5 h-5 text-sky-400" />
              </div>
              <div className="mt-2">
                <div className="text-sm font-bold">Panneaux & QCM</div>
                <div className="text-[11px] text-slate-400">
                  {ROAD_SIGNS.length} icônes · {QUIZ_QUESTIONS.length} quiz
                </div>
              </div>
            </button>
          </div>

          {/* Player Game Score Bar */}
          <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 text-slate-300 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>{profile.level}</span>
              </span>
              <span className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1 font-mono text-amber-400 tabular-nums">
                <Zap className="w-3.5 h-3.5" />
                {profile.xp} XP
              </span>
              <span className="text-slate-600">·</span>
              <span className="inline-flex items-center gap-1 font-mono text-amber-300 tabular-nums">
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                {totalStars}/{MISSIONS.length * 3}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigateCode('ask')}
              className="text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Question au moniteur</span>
            </button>
          </div>
        </div>

        {/* Clickable Hero 3D Visual Card */}
        <button
          type="button"
          onClick={() =>
            onLaunchDrive(
              nextLevel.mission.city,
              nextLevel.mission.id,
              nextLevel.mission.recommendedVehicle ?? 'car'
            )
          }
          className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-800 hover:border-amber-500/60 bg-slate-900 min-h-[300px] text-left group transition-colors"
        >
          <img
            src="/src/assets/images/hero_cotonou_3d_driving_1796918781146.jpg"
            alt="Jeu 3D Auto-École Bénin à Cotonou"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent flex flex-col justify-end p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                  <Gamepad2 className="w-4 h-4" />
                  <span>Cotonou 3D · Voiture & Moto</span>
                </div>
                <div className="text-lg font-bold text-white mt-0.5">
                  Cliquez ici pour démarrer la partie
                </div>
              </div>
              <span className="px-4 py-2.5 bg-amber-500 group-hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0">
                <Play className="w-4 h-4 fill-slate-950" />
                <span>JOUER</span>
              </span>
            </div>
          </div>
        </button>
      </section>

      {/* 6 CLICKABLE CAREER LEVELS (GAME TILES) */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span>Niveaux de jeu (1 à 6)</span>
          </h2>
          <span className="text-xs text-slate-400">Cliquez sur un niveau pour jouer</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {levelStats.map(({ mission, levelNumber, bestScore, stars }) => {
            const LevelIcon = LEVEL_ICONS[(levelNumber - 1) % LEVEL_ICONS.length];
            const isMoto = mission.recommendedVehicle === 'moto';
            return (
              <button
                key={mission.id}
                type="button"
                onClick={() =>
                  onLaunchDrive(
                    mission.city,
                    mission.id,
                    mission.recommendedVehicle ?? 'car'
                  )
                }
                className="text-left bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-amber-500 rounded-xl p-4 flex flex-col justify-between transition-all group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                        isMoto
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-700/60'
                          : 'bg-amber-950/70 text-amber-400 border border-amber-700/50'
                      }`}
                    >
                      <LevelIcon className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-0.5" aria-label={`${stars} étoiles`}>
                      {[1, 2, 3].map((idx) => (
                        <Star
                          key={idx}
                          className={`w-3.5 h-3.5 ${
                            idx <= stars
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="text-[11px] font-mono text-amber-400 mt-3 font-semibold">
                    NIV {levelNumber} · {BENIN_CITIES[mission.city].name}
                  </div>
                  <div className="text-xs font-semibold text-white mt-0.5 line-clamp-2">
                    {mission.title[language]}
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-[11px]">
                  <span className="font-mono text-slate-400 tabular-nums">
                    {bestScore > 0 ? `${bestScore}/100` : isMoto ? 'Moto' : 'Voiture'}
                  </span>
                  <span className="text-amber-400 font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    <Play className="w-3 h-3 fill-amber-400" />
                    Jouer
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4 CLICKABLE 3D VISUAL SCENES */}
      <section>
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-emerald-400" />
            <span>Circuits 3D Voiture & Moto</span>
          </h2>
          <button
            type="button"
            onClick={() => onNavigateMissions('missions')}
            className="text-xs text-amber-400 hover:text-amber-300 font-medium"
          >
            Tous les circuits →
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredScenes.map((sceneCard) => {
            const Icon = sceneCard.icon;
            return (
              <button
                key={sceneCard.title}
                type="button"
                onClick={sceneCard.onClick}
                className="text-left bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/70 rounded-xl overflow-hidden flex flex-col justify-between transition-colors group"
              >
                <div className="relative aspect-[4/3] bg-slate-950 overflow-hidden w-full">
                  <img
                    src={sceneCard.img}
                    alt={sceneCard.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="absolute bottom-2 right-2 w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center">
                    <Play className="w-4 h-4 fill-slate-950" />
                  </div>
                </div>
                <div className="p-3.5 flex items-center justify-between gap-2 w-full">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-xs font-semibold text-white truncate">
                      {sceneCard.title}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">{sceneCard.tag}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* INTERACTIVE MINI-GAMES: CLICKABLE ROAD SIGNS + EXPRESS QUIZ / QUESTION */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive Road Sign Tap Game */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <TrafficCone className="w-4 h-4 text-amber-400" />
                <span>Touchez un panneau pour apprendre</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigateCode('signs')}
                className="text-xs text-amber-400 hover:text-amber-300 font-medium"
              >
                {ROAD_SIGNS.length} panneaux →
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {ROAD_SIGNS.slice(0, 6).map((sign) => {
                const selected = sign.id === activeSign.id;
                return (
                  <button
                    key={sign.id}
                    type="button"
                    onClick={() => {
                      setSelectedSignId(sign.id);
                      soundEngine.setEnabled(profile.soundEnabled);
                      soundEngine.playIndicatorTick(true);
                    }}
                    className={`rounded-xl p-2.5 flex flex-col items-center text-center border transition-colors ${
                      selected
                        ? 'bg-slate-800 border-amber-500'
                        : 'bg-slate-950 hover:bg-slate-800/80 border-slate-800'
                    }`}
                  >
                    <RoadSignGraphic sign={sign} size={48} />
                    <span className="text-[11px] font-medium text-slate-200 mt-1.5 line-clamp-1">
                      {sign.symbol}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Instant 1-line explanation of tapped sign */}
          <div className="mt-4 bg-slate-950 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-300 min-w-0">
              <span className="font-semibold text-amber-400">{activeSign.name[language]} : </span>
              <span className="text-slate-300">{activeSign.practicalTip[language]}</span>
            </div>
          </div>
        </div>

        {/* Right: Express Clickable Quiz + Quick Question */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Mini-Quiz & Question rapide</span>
              </h2>
              <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setHubMode('mcq')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    hubMode === 'mcq'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Quiz 1 clic</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHubMode('ask')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    hubMode === 'ask'
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Question</span>
                </button>
              </div>
            </div>

            {hubMode === 'mcq' ? (
              <div className="space-y-2.5">
                <div className="text-xs text-slate-400 flex items-center justify-between">
                  <span className="font-mono">
                    Q{(quickIdx % QUIZ_QUESTIONS.length) + 1}/{QUIZ_QUESTIONS.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickIdx((n) => n + 1);
                      setQuickPicked(null);
                    }}
                    className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
                  >
                    <Play className="w-3 h-3 fill-amber-400" />
                    <span>Question suivante</span>
                  </button>
                </div>

                <div className="text-sm font-semibold text-white leading-snug">
                  {quickQuestion.question[language]}
                </div>

                <div className="space-y-2">
                  {quickQuestion.options[language].map((opt, idx) => {
                    const answered = quickPicked !== null;
                    const isCorrect = idx === quickQuestion.correctIndex;
                    const isPicked = idx === quickPicked;
                    let cls =
                      'bg-slate-950 border-slate-800 text-slate-200 hover:border-amber-500/60';
                    if (answered) {
                      if (isCorrect) cls = 'bg-emerald-950 border-emerald-500 text-emerald-100';
                      else if (isPicked) cls = 'bg-rose-950 border-rose-500 text-rose-100';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (quickPicked === null) {
                            setQuickPicked(idx);
                            soundEngine.setEnabled(profile.soundEnabled);
                            soundEngine.playQuizFeedback(idx === quickQuestion.correctIndex);
                          }
                        }}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${cls}`}
                      >
                        <span className="font-mono font-bold text-amber-400 mr-2">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {quickPicked !== null && (
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-300">
                    <span className="font-semibold text-amber-400">Bravo / Info : </span>
                    {quickQuestion.explanation[language]}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUESTIONS[language].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleAskSubmit(q)}
                      className="text-left px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs text-slate-300 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAskSubmit();
                  }}
                  className="mt-3 flex gap-2"
                >
                  <input
                    type="text"
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    placeholder="Posez votre question simple ici..."
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={askLoading || !questionText.trim()}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{askLoading ? '...' : 'Poser'}</span>
                  </button>
                </form>

                {askError && (
                  <div className="mt-3 bg-rose-950/70 border border-rose-800 rounded-xl p-3 text-xs text-rose-200">
                    {askError}
                  </div>
                )}

                {askAnswer && (
                  <div className="mt-3 bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-200 leading-relaxed whitespace-pre-line max-h-44 overflow-y-auto">
                    {askAnswer}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={onLaunchArcadeQuiz}
              className="text-rose-400 hover:text-rose-300 font-semibold flex items-center gap-1.5"
            >
              <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
              <span>Jouer au Défi Chrono →</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateCode('exams')}
              className="text-amber-400 hover:text-amber-300 font-medium"
            >
              Tous les QCM →
            </button>
          </div>
        </div>
      </section>

      {/* 4 CLICKABLE BENIN CITY GAME TILES + COMPACT SHORTCUT BAR */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {Object.values(BENIN_CITIES).map((city) => {
          const matchingMission = MISSIONS.find((m) => m.city === city.id) ?? MISSIONS[0];
          return (
            <button
              key={city.id}
              type="button"
              onClick={() => onLaunchDrive(city.id, matchingMission.id, 'car')}
              className="text-left bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/60 rounded-xl p-4 transition-colors flex items-center justify-between gap-3"
            >
              <div>
                <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{city.name}</span>
                </div>
                <div className="text-[11px] font-mono text-slate-400 mt-1">
                  Max {city.defaultSpeedLimit} km/h
                </div>
              </div>
              <Play className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
            </button>
          );
        })}
      </section>

      {/* COMPACT ICON SHORTCUT ROW */}
      <section className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: t.subNav.lessons, icon: BookOpen, action: () => onNavigateCode('lessons') },
          { label: t.subNav.signs, icon: Compass, action: () => onNavigateCode('signs') },
          { label: t.subNav.exams, icon: FileCheck2, action: () => onNavigateCode('exams') },
          { label: t.subNav.profile, icon: User, action: () => onNavigateMissions('profile') },
          { label: t.subNav.settings, icon: Settings, action: () => onNavigateMissions('settings') },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className="bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs font-semibold text-slate-200 transition-colors"
            >
              <Icon className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </section>

      {/* COMPACT EDUCATIONAL LEGAL FOOTER */}
      <section className="bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-[11px] text-slate-400">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{t.home.legalBanner}</span>
        </div>
        <button
          type="button"
          onClick={onNavigateUnity}
          className="text-slate-400 hover:text-amber-400 whitespace-nowrap shrink-0 underline underline-offset-4"
        >
          Unity C#
        </button>
      </section>
    </div>
  );
};
