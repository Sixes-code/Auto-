import React, { useState } from 'react';
import { Award, CheckCircle2, Play, RotateCcw, Sliders, Trophy } from 'lucide-react';
import { BENIN_CITIES } from '../data/beninCities';
import { MISSIONS } from '../data/curriculum';
import { TRANSLATIONS } from '../i18n/translations';
import { BeninCity, Language, PlayerProfile, ScoreBreakdown, TransmissionMode, VehicleKind } from '../types/app';
import { CATEGORY_MAX, getAdaptiveExerciseAdvice } from '../simulator/instructorEngine';

interface MissionsAndProfileViewProps {
  language: Language;
  initialTab: 'missions' | 'profile' | 'results' | 'settings';
  profile: PlayerProfile;
  onStartMission: (missionId: string, city: BeninCity, vehicle?: VehicleKind) => void;
  onUpdateProfile: (patch: Partial<PlayerProfile>) => void;
  onResetAll: () => void;
}

export const MissionsAndProfileView: React.FC<MissionsAndProfileViewProps> = ({
  language,
  initialTab,
  profile,
  onStartMission,
  onUpdateProfile,
  onResetAll,
}) => {
  const t = TRANSLATIONS[language];
  const [tab, setTab] = useState<'missions' | 'profile' | 'results' | 'settings'>(initialTab);
  const [confirmReset, setConfirmReset] = useState(false);

  const latestDrive = profile.drivingHistory[0];
  const avgScore =
    profile.drivingHistory.length > 0
      ? Math.round(
          profile.drivingHistory.reduce((acc, s) => acc + s.totalScore, 0) /
            profile.drivingHistory.length
        )
      : null;

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      {/* Header + Segmented Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5 mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            {tab === 'missions'
              ? 'Missions pratiques de conduite'
              : tab === 'profile'
              ? t.subNav.profile
              : tab === 'results'
              ? t.subNav.results
              : t.subNav.settings}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {profile.driverName} · Niveau {profile.level} ·{' '}
            <span className="font-mono tabular-nums">{profile.xp} XP</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg">
          {(
            [
              { id: 'missions', label: 'Missions' },
              { id: 'profile', label: t.subNav.profile },
              { id: 'results', label: t.subNav.results },
              { id: 'settings', label: t.subNav.settings },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: MISSIONS */}
      {tab === 'missions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {MISSIONS.map((m) => {
            const completed = profile.completedMissions.includes(m.id);
            const city = BENIN_CITIES[m.city];
            const vehicleKind = m.recommendedVehicle ?? 'car';
            return (
              <div
                key={m.id}
                className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                    <span>
                      {city.name} · {vehicleKind === 'moto' ? 'Moto 3D' : 'Voiture 3D'} · Limite {m.speedLimitKmh} km/h · Seuil {m.minScoreToPass}/100
                    </span>
                    {completed && (
                      <span className="text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Validée
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-semibold text-white">{m.title[language]}</h2>
                  <p className="text-xs text-slate-400 mt-1">{m.subtitle[language]}</p>
                  <p className="text-sm text-slate-300 mt-3 leading-relaxed">{m.objective[language]}</p>

                  <div className="mt-4 pt-3 border-t border-slate-800 text-xs text-slate-400">
                    Critères évalués :{' '}
                    <span className="text-slate-200">
                      {m.focusCategories.map((c) => t.scoring[c]).join(' · ')}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onStartMission(m.id, m.city, vehicleKind)}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{t.common.startMission}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: PROFILE */}
      {tab === 'profile' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="text-xs text-slate-400">Niveau actuel</div>
              <div className="text-xl font-semibold text-white mt-1 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-400" />
                <span>{profile.level}</span>
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="text-xs text-slate-400">Expérience accumulée</div>
              <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">
                {profile.xp} XP
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="text-xs text-slate-400">Missions validées</div>
              <div className="font-mono text-2xl font-semibold text-emerald-400 mt-1 tabular-nums">
                {profile.completedMissions.length} / {MISSIONS.length}
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="text-xs text-slate-400">Moyenne conduite</div>
              <div className="font-mono text-2xl font-semibold text-white mt-1 tabular-nums">
                {avgScore !== null ? `${avgScore}/100` : '—'}
              </div>
            </div>
          </div>

          {latestDrive ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
              <h2 className="text-base font-semibold text-white mb-4">
                Dernier bilan par compétences (Moniteur virtuel)
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                {(Object.keys(CATEGORY_MAX) as (keyof ScoreBreakdown)[]).map((cat) => (
                  <div key={cat} className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                    <div className="text-xs text-slate-400">{t.scoring[cat]}</div>
                    <div className="font-mono text-lg font-semibold text-white tabular-nums mt-1">
                      {latestDrive.breakdown[cat]}{' '}
                      <span className="text-xs text-slate-500">/ {CATEGORY_MAX[cat]}</span>
                    </div>
                  </div>
                ))}
              </div>
              {(() => {
                const advice = getAdaptiveExerciseAdvice(latestDrive.breakdown);
                const nextMission = MISSIONS.find((m) => m.id === advice.targetMissionId) ?? MISSIONS[0];
                return (
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-amber-400">
                        Exercice adaptatif recommandé
                      </div>
                      <p className="text-sm text-slate-200 mt-1">{advice.recommendation}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onStartMission(nextMission.id, nextMission.city, nextMission.recommendedVehicle)
                      }
                      className="px-4 py-2 bg-amber-500 text-slate-950 rounded-lg text-xs font-semibold hover:bg-amber-400 whitespace-nowrap shrink-0"
                    >
                      S’exercer maintenant
                    </button>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-sm text-slate-400">
              Effectuez une première session de conduite 3D pour débloquer votre profil détaillé sur 100 points et les recommandations adaptatives du moniteur virtuel.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: RESULTS */}
      {tab === 'results' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h2 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Sessions de conduite pratique</span>
            </h2>
            {profile.drivingHistory.length === 0 ? (
              <p className="text-sm text-slate-400">Aucune session enregistrée pour le moment.</p>
            ) : (
              <div className="space-y-3">
                {profile.drivingHistory.map((item) => (
                  <div
                    key={item.id}
                    className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-medium text-white">{item.missionTitle}</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {BENIN_CITIES[item.city].name} · {item.distanceMeters} m ·{' '}
                        {new Date(item.dateIso).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={`font-mono text-lg font-bold tabular-nums ${
                          item.passed ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {item.totalScore}/100
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {item.infractions.length} erreur(s)
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h2 className="text-base font-semibold text-white mb-4">Examens blancs du Code</h2>
            {profile.examHistory.length === 0 ? (
              <p className="text-sm text-slate-400">Aucun examen blanc passé pour le moment.</p>
            ) : (
              <div className="space-y-3">
                {profile.examHistory.map((ex) => (
                  <div
                    key={ex.id}
                    className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-sm font-medium text-white">
                        Série Code Bénin ({ex.totalQuestions} questions)
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {new Date(ex.dateIso).toLocaleDateString()} ·{' '}
                        {ex.passed ? t.common.passed : t.common.needsWork}
                      </div>
                    </div>
                    <div
                      className={`font-mono text-lg font-bold tabular-nums ${
                        ex.passed ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {ex.score}/{ex.totalQuestions}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SETTINGS */}
      {tab === 'settings' && (
        <div className="max-w-2xl bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2 text-base font-semibold text-white">
              <Sliders className="w-4 h-4 text-amber-400" />
              <span>{t.settings.title}</span>
            </div>
            <span className="text-xs text-emerald-400">{t.settings.saved}</span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              {t.settings.driverName}
            </label>
            <input
              type="text"
              value={profile.driverName}
              onChange={(e) => onUpdateProfile({ driverName: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              {t.settings.language}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { code: 'fr', label: 'Français' },
                  { code: 'en', label: 'English' },
                  { code: 'es', label: 'Español' },
                  { code: 'pt', label: 'Português' },
                ] as { code: Language; label: string }[]
              ).map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onUpdateProfile({ preferredLanguage: lang.code })}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border ${
                    profile.preferredLanguage === lang.code
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              {t.settings.transmission}
            </label>
            <div className="flex gap-2">
              {(['manual', 'automatic'] as TransmissionMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateProfile({ preferredTransmission: mode })}
                  className={`px-4 py-2 rounded-lg text-xs font-medium border ${
                    profile.preferredTransmission === mode
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  {mode === 'manual' ? t.simulator.manual : t.simulator.automatic}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">{t.settings.audio}</span>
            <button
              type="button"
              onClick={() => onUpdateProfile({ soundEnabled: !profile.soundEnabled })}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold border ${
                profile.soundEnabled
                  ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                  : 'bg-slate-950 text-slate-400 border-slate-800'
              }`}
            >
              {profile.soundEnabled ? 'Activé' : 'Coupé'}
            </button>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium text-slate-300 mb-2">
              <span>{t.settings.sensitivity}</span>
              <span className="font-mono tabular-nums">{profile.steeringSensitivity.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.6"
              max="1.5"
              step="0.1"
              value={profile.steeringSensitivity}
              onChange={(e) => onUpdateProfile({ steeringSensitivity: parseFloat(e.target.value) })}
              className="w-full accent-amber-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-3.5 py-2 bg-rose-950/60 border border-rose-800 text-rose-200 rounded-lg text-xs font-medium flex items-center gap-1.5 hover:bg-rose-900"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.settings.resetData}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-rose-300">Confirmer la suppression ?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetAll();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-semibold"
                >
                  Oui, effacer
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 bg-slate-800 text-slate-200 rounded-lg text-xs"
                >
                  Annuler
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
