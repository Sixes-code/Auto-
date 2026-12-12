import React, { useState } from 'react';
import { Check, Copy, Download, FolderTree, Layers, Smartphone, Terminal } from 'lucide-react';
import {
  UNITY_BUILD_GUIDES,
  UNITY_FOLDER_STRUCTURE,
  UNITY_SCENES_SPEC,
  UNITY_SCRIPTS,
  UNITY_TEST_MATRIX,
} from '../data/unityProject';
import { TRANSLATIONS } from '../i18n/translations';
import { Language } from '../types/app';

export const UnityArchitectureView: React.FC<{ language: Language }> = ({ language }) => {
  const t = TRANSLATIONS[language];
  const [activeScriptId, setActiveScriptId] = useState(UNITY_SCRIPTS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const currentScript = UNITY_SCRIPTS.find((s) => s.id === activeScriptId) ?? UNITY_SCRIPTS[0];

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const handleDownload = (fileName: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-10">
      <div className="border-b border-slate-800 pb-6">
        <div className="text-xs text-amber-400 font-medium">
          Architecture complète exploitable · Unity 6 / 2022.3 LTS · C# · URP Mobile
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-white mt-1">
          Projet Unity 3D & Scripts C# — Auto-École 3D Bénin
        </h1>
        <p className="text-sm text-slate-300 mt-2 max-w-3xl leading-relaxed">
          Structure complète des dossiers, scènes Unity, scripts C# prêts à intégrer (physique automobile, boîte manuelle/embrayage, feux tricolores, trafic béninois, moniteur virtuel, notation sur 100, sauvegarde JSON, localisation 4 langues), plan de tests et procédures de compilation Android, iOS, Windows et macOS.
        </p>
      </div>

      {/* 1. Folder Structure + 2. Scenes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <FolderTree className="w-4 h-4 text-amber-400" />
              <span>01. Arborescence complète du projet Unity</span>
            </h2>
            <button
              type="button"
              onClick={() => handleCopy(UNITY_FOLDER_STRUCTURE, 'tree')}
              className="text-xs text-slate-300 hover:text-white flex items-center gap-1"
            >
              {copiedId === 'tree' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId === 'tree' ? t.common.copied : 'Copier'}</span>
            </button>
          </div>
          <pre className="bg-slate-950 border border-slate-800 rounded-lg p-4 text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed flex-1">
            {UNITY_FOLDER_STRUCTURE}
          </pre>
        </div>

        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <Layers className="w-4 h-4 text-amber-400" />
            <span>02. Scènes Unity du jeu</span>
          </h2>
          <div className="space-y-3">
            {UNITY_SCENES_SPEC.map((sc) => (
              <div key={sc.scene} className="bg-slate-950 border border-slate-800 rounded-lg p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-amber-400">{sc.scene}</span>
                  <span className="text-xs text-slate-400">{sc.role}</span>
                </div>
                <div className="text-xs text-slate-200 mt-1.5">
                  <span className="text-slate-400">Objets clés : </span>
                  {sc.objects}
                </div>
                <div className="text-xs text-slate-400 mt-1">{sc.note}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Interactive C# Scripts Explorer */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="border-b border-slate-800 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Terminal className="w-4 h-4 text-amber-400" />
            <span>03. Scripts C# complets et configuration Unity</span>
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleCopy(currentScript.code, currentScript.id)}
              className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs font-medium text-slate-200 hover:bg-slate-800 flex items-center gap-1.5"
            >
              {copiedId === currentScript.id ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedId === currentScript.id ? t.common.copied : t.common.copyCode}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownload(currentScript.fileName, currentScript.code)}
              className="px-3 py-1.5 bg-amber-500 text-slate-950 rounded-lg text-xs font-semibold hover:bg-amber-400 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.common.downloadFile}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Script list */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-800 p-3 space-y-1.5 bg-slate-950/60">
            {UNITY_SCRIPTS.map((script) => (
              <button
                key={script.id}
                type="button"
                onClick={() => setActiveScriptId(script.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg transition-colors border ${
                  activeScriptId === script.id
                    ? 'bg-slate-800 border-amber-500/60 text-white'
                    : 'bg-transparent border-transparent text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <div className="font-mono text-xs font-semibold">{script.fileName}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{script.category}</div>
              </button>
            ))}
          </div>

          {/* Script details & code */}
          <div className="lg:col-span-8 p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                <div className="text-slate-400">Emplacement du fichier</div>
                <div className="font-mono text-amber-300 mt-1 break-all">{currentScript.unityPath}</div>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
                <div className="text-slate-400">Dépendances requises</div>
                <div className="font-mono text-slate-200 mt-1">{currentScript.dependencies}</div>
              </div>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 text-xs text-slate-300 space-y-1">
              <div>
                <strong className="text-white">Rôle : </strong>
                {currentScript.summary}
              </div>
              <div>
                <strong className="text-white">Configuration Unity : </strong>
                {currentScript.unitySetup}
              </div>
            </div>

            <pre className="bg-slate-950 border border-slate-800 rounded-lg p-4 text-xs font-mono text-slate-200 overflow-x-auto max-h-[460px] leading-relaxed">
              {currentScript.code}
            </pre>
          </div>
        </div>
      </div>

      {/* 4. Build Procedures & 5. Test Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <Smartphone className="w-4 h-4 text-amber-400" />
            <span>04. Procédures de compilation (Android, iOS, Windows, macOS)</span>
          </h2>
          <div className="space-y-4">
            {UNITY_BUILD_GUIDES.map((g) => (
              <div key={g.platform} className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-white">{g.platform}</h3>
                  <span className="text-[11px] font-mono text-amber-400">{g.target}</span>
                </div>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-300">
                  {g.steps.map((st, idx) => (
                    <li key={idx}>
                      {idx + 1}. {st}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-white mb-4">
            05. Plan de tests unitaires, d’intégration et de performance
          </h2>
          <div className="space-y-3">
            {UNITY_TEST_MATRIX.map((test) => (
              <div key={test.testName} className="bg-slate-950 border border-slate-800 rounded-lg p-4">
                <div className="text-xs font-semibold text-emerald-400">{test.testName}</div>
                <div className="text-xs text-slate-300 mt-1.5">
                  <span className="text-slate-400">Condition : </span>
                  {test.condition}
                </div>
                <div className="text-xs text-slate-200 mt-1">
                  <span className="text-slate-400">Résultat attendu : </span>
                  {test.expected}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
