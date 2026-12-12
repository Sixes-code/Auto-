import React, { useEffect, useMemo, useState } from 'react';
import {
  Bike,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Gamepad2,
  Heart,
  HelpCircle,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Timer,
  TrafficCone,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import { LESSONS, QUIZ_QUESTIONS, ROAD_SIGNS } from '../data/curriculum';
import { TRANSLATIONS } from '../i18n/translations';
import { ExamResult, Language, PlayerProfile, QuizQuestion } from '../types/app';
import { soundEngine } from '../utils/soundEngine';
import {
  CustomMcqEntry,
  loadCustomMcqs,
  loadQaThreads,
  QaThreadEntry,
  saveCustomMcqs,
  saveQaThreads,
} from '../utils/storage';
import { RoadSignGraphic } from './RoadSignGraphic';

export type ExamSeriesMode =
  | 'arcade_chrono'
  | 'all_20'
  | 'quick_10'
  | 'moto_focus'
  | 'signs_focus'
  | 'custom_mcqs'
  | 'generated_5';

interface CodeAndExamsViewProps {
  language: Language;
  initialTab: 'lessons' | 'signs' | 'exams' | 'ask';
  initialExamMode?: ExamSeriesMode;
  profile: PlayerProfile;
  onCompleteLesson: (lessonId: string) => void;
  onCompleteExam: (result: ExamResult) => void;
}

interface GeneratedMcq {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const ASK_SUGGESTIONS: Record<Language, string[]> = {
  fr: [
    'Quelle distance laisser pour dépasser une moto zémidjan ?',
    'Le casque est-il obligatoire pour le passager à moto au Bénin ?',
    'Comment aborder un rond-point à Porto-Novo en voiture ou à moto ?',
    'Quelles sont les étapes d’un créneau réussi sans toucher le trottoir ?',
    'Que faire devant un feu jaune fixe à 30 m du carrefour ?',
  ],
  en: [
    'How much clearance is required when overtaking a zémidjan motorcycle?',
    'Is a helmet mandatory for motorcycle passengers in Benin?',
    'How should I enter and exit a Porto-Novo roundabout safely?',
    'What are the steps for a clean parallel parking maneuver?',
    'What should I do at a steady amber light 30 m ahead?',
  ],
  es: [
    '¿Qué distancia lateral dejar al adelantar una moto zémidjan?',
    '¿Es obligatorio el casco para el pasajero en moto en Benín?',
    '¿Cómo entrar y salir con seguridad de una rotonda en Porto-Novo?',
    '¿Cómo realizar un estacionamiento paralelo sin golpear el bordillo?',
    '¿Qué hacer ante luz ámbar fija a 30 m del cruce?',
  ],
  pt: [
    'Que distância lateral deixar ao ultrapassar uma mota zémidjan?',
    'O capacete é obrigatório para o passageiro de mota no Benim?',
    'Como entrar e sair com segurança de uma rotunda em Porto-Novo?',
    'Quais são os passos para um estacionamento paralelo limpo?',
    'O que fazer perante um semáforo amarelo fixo a 30 m?',
  ],
};

const FAQ_ENTRIES = [
  {
    q: 'Quelle distance latérale respecter lors du dépassement d’une moto zémidjan ?',
    a: 'Laissez au minimum 1 mètre en agglomération et 1,50 mètre hors agglomération. Un deux-roues peut faire un léger écart pour éviter un nid-de-poule ou un obstacle sur la chaussée.',
  },
  {
    q: 'Le port du casque est-il obligatoire pour le passager à moto au Bénin ?',
    a: 'Oui. Dans le cadre des règles de sécurité routière applicables au Bénin (loi n° 2026-18), le port d’un casque homologué et correctement attaché concerne aussi bien le conducteur que son passager sur la voie publique.',
  },
  {
    q: 'Que signifie un feu jaune fixe à l’approche d’un carrefour à Cotonou ?',
    a: 'Le feu jaune fixe annonce le passage imminent au rouge : vous devez vous arrêter avant la ligne d’effet, sauf si votre distance d’arrêt est trop courte pour freiner sans danger pour les véhicules qui suivent.',
  },
  {
    q: 'Qui a la priorité dans un carrefour à sens giratoire (rond-point) ?',
    a: 'En présence d’un panneau « Cédez le passage » à l’entrée, les véhicules déjà engagés sur l’anneau par la gauche sont prioritaires. Activez votre clignotant droit juste après la sortie précédant celle que vous empruntez.',
  },
];

const GEN_TOPICS = [
  { id: 'Motos & Zémidjans au Bénin', label: 'Motos & Zémidjans' },
  { id: 'Feux tricolores et priorités aux carrefours de Cotonou', label: 'Feux & Carrefours' },
  { id: 'Panneaux de signalisation routière et limitations au Bénin', label: 'Panneaux Bénin' },
  { id: 'Zone scolaire, piétons et ralentisseurs à Abomey-Calavi', label: 'Zone scolaire & Piétons' },
];

export const CodeAndExamsView: React.FC<CodeAndExamsViewProps> = ({
  language,
  initialTab,
  initialExamMode = 'quick_10',
  profile,
  onCompleteLesson,
  onCompleteExam,
}) => {
  const t = TRANSLATIONS[language];
  const [tab, setTab] = useState<'lessons' | 'signs' | 'exams' | 'ask'>(initialTab);
  const [signFilter, setSignFilter] = useState<string>('all');

  // Exam & Arcade Chrono state
  const [seriesMode, setSeriesMode] = useState<ExamSeriesMode>(initialExamMode);
  const [qIndex, setQIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [examFinished, setExamFinished] = useState(false);

  // Arcade Chrono mini-game state (3 Hearts, 25s beginner Timer, Streak Multiplier, Score)
  const [arcadeSeed, setArcadeSeed] = useState(1);
  const [arcadeLives, setArcadeLives] = useState(3);
  const [arcadeTimeLeft, setArcadeTimeLeft] = useState(25);
  const [arcadeTimedOut, setArcadeTimedOut] = useState(false);
  const [arcadeStreak, setArcadeStreak] = useState(0);
  const [arcadeScore, setArcadeScore] = useState(0);

  // User-created custom MCQs (persisted in localStorage)
  const [customMcqs, setCustomMcqs] = useState<CustomMcqEntry[]>(() => loadCustomMcqs());
  const [showCreator, setShowCreator] = useState(false);
  const [newQText, setNewQText] = useState('');
  const [newOptA, setNewOptA] = useState('');
  const [newOptB, setNewOptB] = useState('');
  const [newOptC, setNewOptC] = useState('');
  const [newCorrectIdx, setNewCorrectIdx] = useState(0);
  const [newExplanation, setNewExplanation] = useState('');

  // Live extra MCQ & 5-question series generator state
  const [genTopic, setGenTopic] = useState<string>(GEN_TOPICS[0].id);
  const [genLoading, setGenLoading] = useState(false);
  const [genSeriesLoading, setGenSeriesLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [genMcq, setGenMcq] = useState<GeneratedMcq | null>(null);
  const [genPicked, setGenPicked] = useState<number | null>(null);
  const [generatedSeries, setGeneratedSeries] = useState<QuizQuestion[]>([]);

  // Live Q&A instructor state (persisted in localStorage)
  const [qaInput, setQaInput] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaError, setQaError] = useState<string | null>(null);
  const [qaHistory, setQaHistory] = useState<QaThreadEntry[]>(() => loadQaThreads());

  const customAsQuizQuestions: QuizQuestion[] = useMemo(
    () =>
      customMcqs.map((m) => ({
        id: m.id,
        topic: 'general',
        question: { fr: m.question, en: m.question, es: m.question, pt: m.question },
        options: { fr: m.options, en: m.options, es: m.options, pt: m.options },
        correctIndex: m.correctIndex,
        explanation: {
          fr: m.explanation || 'Question ajoutée manuellement pour révision.',
          en: m.explanation || 'Custom review question.',
          es: m.explanation || 'Pregunta personalizada.',
          pt: m.explanation || 'Questão personalizada.',
        },
      })),
    [customMcqs]
  );

  const activeQuestions: QuizQuestion[] = useMemo(() => {
    if (seriesMode === 'arcade_chrono') {
      const pool = [...QUIZ_QUESTIONS];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = ((i * 37 + arcadeSeed * 13) % (i + 1) + (i + 1)) % (i + 1);
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool.slice(0, 10);
    }
    if (seriesMode === 'quick_10') return QUIZ_QUESTIONS.slice(0, 10);
    if (seriesMode === 'moto_focus') {
      const motoList = QUIZ_QUESTIONS.filter(
        (q) => q.topic === 'moto' || q.topic === 'pedestrians' || q.signId === 'no_moto'
      );
      return motoList.length > 0 ? motoList : QUIZ_QUESTIONS.slice(0, 8);
    }
    if (seriesMode === 'signs_focus') {
      const signList = QUIZ_QUESTIONS.filter((q) => Boolean(q.signId) || q.topic === 'signs');
      return signList.length > 0 ? signList : QUIZ_QUESTIONS.slice(0, 10);
    }
    if (seriesMode === 'custom_mcqs') {
      return customAsQuizQuestions;
    }
    if (seriesMode === 'generated_5') {
      return generatedSeries;
    }
    return QUIZ_QUESTIONS;
  }, [seriesMode, customAsQuizQuestions, generatedSeries, arcadeSeed]);

  const safeIndex = Math.min(qIndex, Math.max(0, activeQuestions.length - 1));
  const currentQuestion = activeQuestions[safeIndex];
  const comboMultiplier = Math.min(3, 1 + Math.floor(arcadeStreak / 2));

  useEffect(() => {
    soundEngine.setEnabled(profile.soundEnabled);
  }, [profile.soundEnabled]);

  useEffect(() => {
    if (
      tab !== 'exams' ||
      seriesMode !== 'arcade_chrono' ||
      examFinished ||
      selectedIdx !== null ||
      arcadeTimedOut ||
      !currentQuestion
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setArcadeTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setArcadeTimedOut(true);
          setArcadeStreak(0);
          setArcadeLives((l) => Math.max(0, l - 1));
          soundEngine.playQuizFeedback(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [tab, seriesMode, examFinished, selectedIdx, arcadeTimedOut, currentQuestion]);

  const resetArcadeStats = () => {
    setArcadeSeed((s) => s + 1);
    setArcadeLives(3);
    setArcadeTimeLeft(25);
    setArcadeTimedOut(false);
    setArcadeStreak(0);
    setArcadeScore(0);
  };

  const switchSeries = (mode: ExamSeriesMode) => {
    setSeriesMode(mode);
    setQIndex(0);
    setSelectedIdx(null);
    setAnswers([]);
    setExamFinished(false);
    if (mode === 'arcade_chrono') {
      resetArcadeStats();
    }
  };

  const handleSelectOption = (idx: number) => {
    if (selectedIdx !== null || arcadeTimedOut || !currentQuestion) return;
    setSelectedIdx(idx);
    const isCorrect = idx === currentQuestion.correctIndex;
    soundEngine.playQuizFeedback(isCorrect);

    if (seriesMode === 'arcade_chrono') {
      if (isCorrect) {
        const nextStreak = arcadeStreak + 1;
        const mult = Math.min(3, 1 + Math.floor(arcadeStreak / 2));
        setArcadeStreak(nextStreak);
        setArcadeScore((prev) => prev + 100 * mult + arcadeTimeLeft * 5);
      } else {
        setArcadeStreak(0);
        setArcadeLives((l) => Math.max(0, l - 1));
      }
    }
  };

  const handleNextQuestion = () => {
    const canAdvance =
      selectedIdx !== null || (seriesMode === 'arcade_chrono' && arcadeTimedOut);
    if (!canAdvance || activeQuestions.length === 0) return;

    const recordedChoice = selectedIdx !== null ? selectedIdx : -1;
    const nextAnswers = [...answers, recordedChoice];
    setAnswers(nextAnswers);

    const outOfLives = seriesMode === 'arcade_chrono' && arcadeLives <= 0;
    const hasMore = safeIndex + 1 < activeQuestions.length && !outOfLives;

    if (hasMore) {
      setQIndex(safeIndex + 1);
      setSelectedIdx(null);
      setArcadeTimeLeft(25);
      setArcadeTimedOut(false);
    } else {
      let correct = 0;
      const weakSet = new Set<string>();
      activeQuestions.forEach((q, i) => {
        if (i < nextAnswers.length && nextAnswers[i] === q.correctIndex) correct++;
        else weakSet.add(q.topic);
      });
      const passed =
        seriesMode === 'arcade_chrono'
          ? arcadeLives > 0 && correct >= Math.ceil(activeQuestions.length * 0.6)
          : correct >= Math.ceil(activeQuestions.length * 0.75);

      if (passed) {
        soundEngine.playVictoryFanfare();
      }
      onCompleteExam({
        id: `exam-${Date.now()}`,
        dateIso: new Date().toISOString(),
        score: correct,
        totalQuestions: activeQuestions.length,
        passed,
        weakTopics: Array.from(weakSet),
      });
      setExamFinished(true);
    }
  };

  const resetExam = () => {
    setQIndex(0);
    setSelectedIdx(null);
    setAnswers([]);
    setExamFinished(false);
    if (seriesMode === 'arcade_chrono') {
      resetArcadeStats();
    }
  };

  const handleCreateCustomMcq = (e: React.FormEvent) => {
    e.preventDefault();
    const q = newQText.trim();
    const opts = [newOptA.trim(), newOptB.trim(), newOptC.trim()].filter(Boolean);
    if (!q || opts.length < 2) return;

    const entry: CustomMcqEntry = {
      id: `custom-${Date.now()}`,
      dateIso: new Date().toISOString(),
      topic: 'general',
      question: q,
      options: opts,
      correctIndex: Math.min(newCorrectIdx, opts.length - 1),
      explanation: newExplanation.trim(),
    };
    const nextList = [entry, ...customMcqs];
    setCustomMcqs(nextList);
    saveCustomMcqs(nextList);
    setNewQText('');
    setNewOptA('');
    setNewOptB('');
    setNewOptC('');
    setNewCorrectIdx(0);
    setNewExplanation('');
    setShowCreator(false);
    switchSeries('custom_mcqs');
  };

  const handleDeleteCustomMcq = (id: string) => {
    const nextList = customMcqs.filter((m) => m.id !== id);
    setCustomMcqs(nextList);
    saveCustomMcqs(nextList);
  };

  const handleGenerateExtraMcq = async () => {
    if (genLoading) return;
    setGenLoading(true);
    setGenError(null);
    setGenPicked(null);
    try {
      const res = await fetch('/api/generate-quiz-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: genTopic, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGenError(data.error || 'Impossible de générer une question pour le moment.');
      } else if (
        typeof data?.question === 'string' &&
        Array.isArray(data?.options) &&
        data.options.length >= 2 &&
        typeof data?.correctIndex === 'number'
      ) {
        setGenMcq({
          question: data.question,
          options: data.options,
          correctIndex: Math.max(0, Math.min(data.options.length - 1, data.correctIndex)),
          explanation: typeof data.explanation === 'string' ? data.explanation : '',
        });
      } else {
        setGenError('Format de question inattendu renvoyé par le serveur.');
      }
    } catch {
      setGenError('Impossible de joindre le serveur pédagogique.');
    } finally {
      setGenLoading(false);
    }
  };

  const handleGenerateSeries5 = async () => {
    if (genSeriesLoading) return;
    setGenSeriesLoading(true);
    setGenError(null);
    try {
      const res = await fetch('/api/generate-quiz-series', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: genTopic, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGenError(data.error || 'Impossible de générer la série QCM.');
      } else if (Array.isArray(data?.questions) && data.questions.length > 0) {
        const mapped: QuizQuestion[] = data.questions.map(
          (item: GeneratedMcq, index: number) => ({
            id: `gen-${Date.now()}-${index}`,
            topic: 'general',
            question: {
              fr: item.question,
              en: item.question,
              es: item.question,
              pt: item.question,
            },
            options: {
              fr: item.options,
              en: item.options,
              es: item.options,
              pt: item.options,
            },
            correctIndex: Math.max(0, Math.min(item.options.length - 1, item.correctIndex)),
            explanation: {
              fr: item.explanation || '',
              en: item.explanation || '',
              es: item.explanation || '',
              pt: item.explanation || '',
            },
          })
        );
        setGeneratedSeries(mapped);
        switchSeries('generated_5');
      } else {
        setGenError('Série QCM vide renvoyée par le serveur.');
      }
    } catch {
      setGenError('Impossible de joindre le serveur pédagogique.');
    } finally {
      setGenSeriesLoading(false);
    }
  };

  const handleAskInstructor = async (preset?: string) => {
    const q = (preset ?? qaInput).trim();
    if (!q || qaLoading) return;
    if (!preset) setQaInput('');
    else setQaInput(preset);

    setQaLoading(true);
    setQaError(null);
    try {
      const res = await fetch('/api/ask-instructor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQaError(data.error || 'Service de réponse indisponible.');
      } else {
        const nextHistory: QaThreadEntry[] = [
          {
            id: `qa-${Date.now()}`,
            dateIso: new Date().toISOString(),
            question: q,
            answer: data.answer,
          },
          ...qaHistory,
        ];
        setQaHistory(nextHistory);
        saveQaThreads(nextHistory);
        if (preset) setQaInput('');
      }
    } catch {
      setQaError('Impossible de joindre le serveur pédagogique.');
    } finally {
      setQaLoading(false);
    }
  };

  const handleDeleteQa = (id: string) => {
    const nextHistory = qaHistory.filter((item) => item.id !== id);
    setQaHistory(nextHistory);
    saveQaThreads(nextHistory);
  };

  const filteredSigns =
    signFilter === 'all' ? ROAD_SIGNS : ROAD_SIGNS.filter((s) => s.category === signFilter);

  const tabTitle =
    tab === 'lessons'
      ? t.subNav.lessons
      : tab === 'signs'
      ? `${t.subNav.signs} (${ROAD_SIGNS.length})`
      : tab === 'exams'
      ? `${t.subNav.exams} (${QUIZ_QUESTIONS.length} QCM)`
      : 'Questions & Réponses au moniteur';

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      {/* Sub-navigation Segmented Control with Game Icons */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5 mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-white">{tabTitle}</h1>
          <p className="text-xs text-slate-400 mt-1">
            Spécial Débutants · Voiture & Moto · Bénin (Loi n° 2026-18)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('lessons')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              tab === 'lessons' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{t.subNav.lessons}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('signs')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              tab === 'signs' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <TrafficCone className="w-3.5 h-3.5" />
            <span>{t.subNav.signs}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('exams')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              tab === 'exams' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>{t.subNav.exams}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('ask')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              tab === 'ask' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Poser une question</span>
          </button>
        </div>
      </div>

      {/* TAB 1: THEORETICAL LESSONS */}
      {tab === 'lessons' && (
        <div className="space-y-6">
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-white">Avertissement juridique et pédagogique :</strong> Les fiches ci-dessous respectent les principes établis de sécurité routière et s’inscrivent dans le cadre de la loi n° 2026-18 du 10 novembre 2026 et de ses textes d’application. Aucun article officiel ni aucune question d’examen officiel n’est inventé ; chaque module prévoit un point de validation juridique avant publication commerciale.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {LESSONS.map((lesson) => {
              const done = profile.completedLessons.includes(lesson.id);
              return (
                <article
                  key={lesson.id}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="text-xs text-slate-400 mb-2">
                      <span>{lesson.category}</span>
                      <span className="mx-2">·</span>
                      <span>{lesson.legalReference}</span>
                    </div>
                    <h2 className="text-lg font-semibold text-white">
                      {lesson.index}. {lesson.title[language]}
                    </h2>
                    <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                      {lesson.summary[language]}
                    </p>

                    <ul className="mt-4 space-y-2 text-xs text-slate-300 border-t border-slate-800 pt-4">
                      {lesson.keyRules[language].map((rule, idx) => (
                        <li key={idx} className="leading-relaxed">
                          • {rule}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-300">
                      <span className="font-semibold text-amber-400">Contexte Bénin : </span>
                      {lesson.beninContext[language]}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-400">{lesson.validationStatus}</span>
                    <button
                      type="button"
                      onClick={() => onCompleteLesson(lesson.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                        done
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                          : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{done ? 'Cours validé' : 'Marquer comme lu'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: ROAD SIGNS */}
      {tab === 'signs' && (
        <div>
          <div className="flex flex-wrap items-center gap-1.5 mb-6">
            {[
              { id: 'all', label: `Tous (${ROAD_SIGNS.length})` },
              { id: 'priority', label: 'Priorité' },
              { id: 'prohibition', label: 'Interdiction & Vitesse' },
              { id: 'danger', label: 'Danger' },
              { id: 'obligation', label: 'Obligation' },
              { id: 'indication', label: 'Indication' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSignFilter(f.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 ${
                  signFilter === f.id
                    ? 'bg-slate-100 text-slate-950 border-slate-100'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredSigns.map((sign) => (
              <div
                key={sign.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="shrink-0 bg-slate-950 border border-slate-800 rounded-xl p-3">
                    <RoadSignGraphic sign={sign} size={68} />
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 font-mono">
                      {sign.code} · {sign.category}
                    </div>
                    <h3 className="text-base font-semibold text-white mt-0.5">
                      {sign.name[language]}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{sign.meaning[language]}</p>
                <div className="text-xs text-amber-300/90 bg-slate-950 border border-slate-800 rounded-lg p-3">
                  {sign.practicalTip[language]}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MOCK EXAMS + CUSTOM MCQ CREATOR + LIVE GENERATOR */}
      {tab === 'exams' && (
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Exam Series Selector */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-300">Choisir une série QCM :</span>
              <button
                type="button"
                onClick={() => setShowCreator((v) => !v)}
                className="px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-amber-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showCreator ? 'Fermer le créateur' : 'Créer mon propre QCM'}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'quick_10', label: 'Parcours Débutant · 10 Q', icon: Zap },
                  { id: 'arcade_chrono', label: 'Défi Chrono (3 Vies · 25s)', icon: Heart },
                  { id: 'moto_focus', label: 'Moto & Zémidjan', icon: Bike },
                  { id: 'signs_focus', label: 'Panneaux', icon: TrafficCone },
                  { id: 'all_20', label: `Complet · ${QUIZ_QUESTIONS.length} Q`, icon: Trophy },
                  { id: 'custom_mcqs', label: `Mes QCM (${customMcqs.length})`, icon: Plus },
                  ...(generatedSeries.length > 0
                    ? [{ id: 'generated_5' as const, label: `Série (${generatedSeries.length})`, icon: Sparkles }]
                    : []),
                ] as { id: ExamSeriesMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map((mode) => {
                const ModeIcon = mode.icon;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => switchSeries(mode.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                      seriesMode === mode.id
                        ? mode.id === 'arcade_chrono'
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold'
                          : 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                    }`}
                  >
                    <ModeIcon className="w-3.5 h-3.5" />
                    <span>{mode.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom MCQ Creator Form */}
          {showCreator && (
            <form
              onSubmit={handleCreateCustomMcq}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-white">
                Ajouter une question à choix multiples (QCM)
              </h2>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Énoncé de la question</label>
                <input
                  type="text"
                  required
                  value={newQText}
                  onChange={(e) => setNewQText(e.target.value)}
                  placeholder="Ex : À quel moment activer le clignotant droit dans un rond-point ?"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Choix A (obligatoire)</label>
                  <input
                    type="text"
                    required
                    value={newOptA}
                    onChange={(e) => setNewOptA(e.target.value)}
                    placeholder="Réponse A"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Choix B (obligatoire)</label>
                  <input
                    type="text"
                    required
                    value={newOptB}
                    onChange={(e) => setNewOptB(e.target.value)}
                    placeholder="Réponse B"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Choix C (facultatif)</label>
                  <input
                    type="text"
                    value={newOptC}
                    onChange={(e) => setNewOptC(e.target.value)}
                    placeholder="Réponse C"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Bonne réponse</label>
                  <select
                    value={newCorrectIdx}
                    onChange={(e) => setNewCorrectIdx(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value={0}>Choix A</option>
                    <option value={1}>Choix B</option>
                    {newOptC.trim() && <option value={2}>Choix C</option>}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Explication pédagogique</label>
                  <input
                    type="text"
                    value={newExplanation}
                    onChange={(e) => setNewExplanation(e.target.value)}
                    placeholder="Pourquoi cette réponse est juste..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-semibold"
                >
                  Enregistrer ce QCM
                </button>
              </div>
            </form>
          )}

          {/* Active Quiz Card */}
          {activeQuestions.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-3">
              <p className="text-sm text-slate-300">
                Aucun QCM personnalisé enregistré pour le moment.
              </p>
              <button
                type="button"
                onClick={() => setShowCreator(true)}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-semibold"
              >
                Créer ma première question QCM
              </button>
            </div>
          ) : !examFinished && currentQuestion ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              {seriesMode === 'arcade_chrono' && (
                <div className="mb-4 bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1" aria-label="Vies restantes">
                      {[0, 1, 2].map((idx) => (
                        <Heart
                          key={idx}
                          className={`w-4 h-4 transition-colors ${
                            idx < arcadeLives
                              ? 'text-rose-500 fill-rose-500'
                              : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-mono text-amber-400">
                      <Flame className="w-4 h-4" />
                      <span>Combo x{comboMultiplier}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div
                      className={`flex items-center gap-1.5 text-xs font-mono font-semibold tabular-nums ${
                        arcadeTimeLeft <= 4
                          ? 'text-rose-400'
                          : arcadeTimeLeft <= 8
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      <Timer className="w-4 h-4" />
                      <span>{arcadeTimeLeft}s</span>
                    </div>
                    <div className="text-xs font-mono font-bold text-white tabular-nums">
                      {arcadeScore} pts
                    </div>
                  </div>

                  <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        arcadeTimeLeft <= 4
                          ? 'bg-rose-500'
                          : arcadeTimeLeft <= 8
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.round((arcadeTimeLeft / 25) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-400 pb-4 border-b border-slate-800">
                <span>
                  Question <strong className="font-mono text-white tabular-nums">{safeIndex + 1}</strong> /{' '}
                  <span className="font-mono tabular-nums">{activeQuestions.length}</span>
                  <span className="mx-2">·</span>
                  <span className="text-amber-400 uppercase font-mono">{currentQuestion.topic}</span>
                </span>
                <div className="flex items-center gap-3">
                  <span>
                    {seriesMode === 'arcade_chrono'
                      ? 'Mode Jeu Chrono'
                      : 'Entraînement pédagogique (non officiel)'}
                  </span>
                  {seriesMode === 'custom_mcqs' && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomMcq(currentQuestion.id)}
                      className="text-rose-400 hover:text-rose-300 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Supprimer</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden mt-3">
                <div
                  className="h-full bg-amber-500 transition-all"
                  style={{
                    width: `${Math.round(
                      ((safeIndex + (selectedIdx !== null || arcadeTimedOut ? 1 : 0)) /
                        activeQuestions.length) *
                        100
                    )}%`,
                  }}
                />
              </div>

              <div className="my-6 flex flex-col sm:flex-row items-start gap-5">
                {currentQuestion.imageUrl && (
                  <div className="w-full sm:w-56 aspect-[4/3] bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shrink-0">
                    <img
                      src={currentQuestion.imageUrl}
                      alt={currentQuestion.question[language]}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                {currentQuestion.signId && (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 shrink-0">
                    <RoadSignGraphic
                      sign={ROAD_SIGNS.find((s) => s.id === currentQuestion.signId) ?? ROAD_SIGNS[0]}
                      size={82}
                    />
                  </div>
                )}
                <h2 className="text-lg font-semibold text-white leading-snug">
                  {currentQuestion.question[language]}
                </h2>
              </div>

              <div className="space-y-3">
                {currentQuestion.options[language].map((opt, idx) => {
                  const answered = selectedIdx !== null || arcadeTimedOut;
                  const isCorrect = idx === currentQuestion.correctIndex;
                  const isPicked = idx === selectedIdx;
                  let style =
                    'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-600';
                  if (answered) {
                    if (isCorrect) style = 'bg-emerald-950 border-emerald-600 text-emerald-100';
                    else if (isPicked) style = 'bg-rose-950 border-rose-600 text-rose-100';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm transition-colors ${style}`}
                    >
                      <span className="font-mono text-xs text-slate-400 mr-2.5">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      {opt}
                    </button>
                  );
                })}
              </div>

              {(selectedIdx !== null || (seriesMode === 'arcade_chrono' && arcadeTimedOut)) && (
                <div className="mt-6 bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <div className="text-xs font-semibold text-amber-400 mb-1">
                    {arcadeTimedOut
                      ? 'Temps écoulé (-1 vie) — Explication du moniteur'
                      : 'Explication du moniteur'}
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {currentQuestion.explanation[language]}
                  </p>
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="px-4 py-2 bg-amber-500 text-slate-950 text-xs font-semibold rounded-lg hover:bg-amber-400"
                    >
                      {seriesMode === 'arcade_chrono' && arcadeLives <= 0
                        ? 'Voir le bilan de la partie'
                        : safeIndex + 1 < activeQuestions.length
                        ? 'Question suivante'
                        : 'Voir mon résultat'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
              {(() => {
                const answeredSlice = activeQuestions.slice(0, answers.length);
                const correctCount = answeredSlice.filter(
                  (q, i) => answers[i] === q.correctIndex
                ).length;
                const isArcade = seriesMode === 'arcade_chrono';
                const passed = isArcade
                  ? arcadeLives > 0 && correctCount >= Math.ceil(activeQuestions.length * 0.6)
                  : correctCount >= Math.ceil(activeQuestions.length * 0.75);
                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                      <div>
                        <div className="text-xs text-slate-400 flex items-center gap-1.5">
                          {isArcade && <Trophy className="w-3.5 h-3.5 text-amber-400" />}
                          <span>
                            {isArcade ? 'Fin de partie · Défi Jeu Chrono' : 'Bilan de l’examen blanc'}
                          </span>
                        </div>
                        <h2 className="text-2xl font-semibold text-white mt-1">
                          {isArcade
                            ? arcadeLives <= 0
                              ? 'Plus de vies — Partie terminée'
                              : 'Défi Chrono remporté !'
                            : passed
                            ? 'Série validée'
                            : 'Poursuivez l’entraînement'}
                        </h2>
                      </div>
                      <div className="text-right">
                        <div
                          className={`font-mono text-3xl font-bold tabular-nums ${
                            passed ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {isArcade ? `${arcadeScore} pts` : `${correctCount}/${activeQuestions.length}`}
                        </div>
                        {isArcade && (
                          <div className="text-xs font-mono text-slate-400 mt-1">
                            {correctCount}/{answers.length} justes · {arcadeLives} vie(s)
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="my-5 space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                      {answeredSlice.map((q, i) => {
                        const ok = answers[i] === q.correctIndex;
                        return (
                          <div
                            key={q.id}
                            className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-3 font-semibold">
                              <span className="text-slate-200">
                                {i + 1}. {q.question[language]}
                              </span>
                              <span className={ok ? 'text-emerald-400 shrink-0' : 'text-rose-400 shrink-0'}>
                                {ok ? 'Juste' : answers[i] === -1 ? 'Temps écoulé' : 'Erreur'}
                              </span>
                            </div>
                            <p className="text-slate-400 mt-1">{q.explanation[language]}</p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                      <span className="text-xs text-slate-400 flex items-center gap-1.5">
                        <ClipboardCheck className="w-4 h-4 text-emerald-400" />
                        Résultat et XP enregistrés dans votre profil
                      </span>
                      <button
                        type="button"
                        onClick={resetExam}
                        className="px-4 py-2 bg-amber-500 text-slate-950 rounded-lg text-xs font-semibold hover:bg-amber-400 flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isArcade ? 'Rejouer le Défi Chrono' : 'Recommencer la série'}</span>
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* Extra Live MCQ & 5-Question Series Generator */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Générer des QCM supplémentaires sur mesure</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Obtenez une question immédiate ou une série complète de 5 QCM adaptés au Bénin.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
                >
                  {GEN_TOPICS.map((tp) => (
                    <option key={tp.id} value={tp.id}>
                      {tp.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleGenerateExtraMcq}
                  disabled={genLoading || genSeriesLoading}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  {genLoading ? 'Création...' : '1 QCM rapide'}
                </button>
                <button
                  type="button"
                  onClick={handleGenerateSeries5}
                  disabled={genSeriesLoading || genLoading}
                  className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  {genSeriesLoading ? 'Série en cours...' : 'Série de 5 QCM'}
                </button>
              </div>
            </div>

            {genError && (
              <div className="mt-4 bg-rose-950/70 border border-rose-800 rounded-xl p-3.5 text-xs text-rose-200">
                {genError}
              </div>
            )}

            {genMcq && (
              <div className="mt-5 space-y-4">
                <p className="text-base font-semibold text-white">{genMcq.question}</p>
                <div className="space-y-2.5">
                  {genMcq.options.map((opt, idx) => {
                    const answered = genPicked !== null;
                    const isCorrect = idx === genMcq.correctIndex;
                    const isPicked = idx === genPicked;
                    let cls =
                      'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-600';
                    if (answered) {
                      if (isCorrect) cls = 'bg-emerald-950 border-emerald-600 text-emerald-100';
                      else if (isPicked) cls = 'bg-rose-950 border-rose-600 text-rose-100';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (genPicked === null) setGenPicked(idx);
                        }}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors ${cls}`}
                      >
                        <span className="font-mono text-xs text-slate-400 mr-2.5">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {genPicked !== null && genMcq.explanation && (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs text-slate-200 leading-relaxed">
                    <span className="font-semibold text-amber-400">Explication : </span>
                    {genMcq.explanation}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: FULL ASK INSTRUCTOR Q&A + FAQ */}
      {tab === 'ask' && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-amber-400" />
              <span>Posez vos questions au moniteur d’Auto-École 3D Bénin</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Posez librement vos questions sur les règles du Code au Bénin, la conduite de moto (zémidjan), les carrefours, les panneaux ou la préparation pratique. Les réponses respectent la loi n° 2026-18 sans inventer de faux articles ni d’épreuves officielles.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {ASK_SUGGESTIONS[language].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleAskInstructor(q)}
                  className="text-left px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs text-slate-300 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskInstructor();
              }}
              className="mt-5 flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={qaInput}
                onChange={(e) => setQaInput(e.target.value)}
                placeholder="Écrivez votre question sur la conduite ou le Code au Bénin..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                disabled={qaLoading || !qaInput.trim()}
                className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{qaLoading ? 'Réponse en cours...' : 'Envoyer la question'}</span>
              </button>
            </form>

            {qaError && (
              <div className="mt-4 bg-rose-950/70 border border-rose-800 rounded-xl p-3.5 text-xs text-rose-200">
                {qaError}
              </div>
            )}
          </div>

          {qaHistory.length > 0 && (
            <div className="space-y-4">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                Vos questions récentes ({qaHistory.length})
              </div>
              {qaHistory.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm font-semibold text-amber-400">
                      Question : {item.question}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteQa(item.id)}
                      className="text-slate-500 hover:text-rose-400 shrink-0"
                      aria-label="Supprimer cette question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-sm text-slate-200 leading-relaxed whitespace-pre-line border-t border-slate-800 pt-3">
                    {item.answer}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Essential Verified Benin Road & Moto FAQ */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-white">
              Questions fréquentes (Code béninois & Zémidjan)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FAQ_ENTRIES.map((faq) => (
                <div
                  key={faq.q}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2"
                >
                  <div className="text-xs font-semibold text-amber-400">{faq.q}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
