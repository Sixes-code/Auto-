import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const LANGUAGE_NAMES: Record<string, string> = {
  fr: 'français',
  en: 'English',
  es: 'español',
  pt: 'português',
};

function isRetryableStatusError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('high demand') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ETIMEDOUT')
  );
}

async function generateWithRetry(
  ai: GoogleGenAI,
  buildParams: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  const attempts: { model: string; delayMs: number }[] = [
    { model: 'gemini-4-hydrogen', delayMs: 0 },
    { model: 'gemini-4-hydrogen', delayMs: 700 },
    { model: 'gemini-3.5-flash-lite', delayMs: 1200 },
  ];

  let lastError: unknown;
  for (const step of attempts) {
    if (step.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, step.delayMs));
    }
    try {
      return await ai.models.generateContent(buildParams(step.model));
    } catch (err) {
      lastError = err;
      if (!isRetryableStatusError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Endpoint for visitors to ask questions to the Virtual Benin Driving Instructor
  app.post('/api/ask-instructor', async (req, res) => {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const language = typeof req.body?.language === 'string' ? req.body.language : 'fr';

    if (!question || question.length > 1000) {
      return res
        .status(400)
        .json({ error: 'Veuillez saisir une question valide (1 à 1000 caractères).' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          'Clé API Gemini non configurée côté serveur. Configurez GEMINI_API_KEY dans les secrets.',
      });
    }

    try {
      const langName = LANGUAGE_NAMES[language] || 'français';
      const response = await generateWithRetry(ai, (model) => ({
        model,
        contents: question,
        config: {
          systemInstruction: `Tu es le moniteur virtuel bienveillant d'Auto-École 3D Bénin, conçu UNIQUEMENT pour des grands débutants qui apprennent depuis zéro.
Réponds en ${langName}, avec des mots simples, accessibles, rassurants et sans jargon juridique ou technique compliqué (maximum 180 mots).
Contexte : apprentissage pas à pas du Code de la route et de la conduite facile (voiture et moto zémidjan) au Bénin (Cotonou, Porto-Novo, Abomey-Calavi, Parakou).
Règles strictes :
1. Respecte les principes établis de sécurité routière et cite simplement le cadre général de la loi n° 2026-18 du 10 novembre 2026 au Bénin si utile.
2. N'INVENTE JAMAIS de numéros d'articles juridiques, de montants d'amendes précis non vérifiés ou de questions officielles d'examen.
3. Rappelle que l'application est un outil éducatif pour débutants et ne délivre pas de permis officiel.
4. Donne toujours un conseil concret, facile à appliquer dès le premier essai (voiture ou moto).`,
        },
      }));

      const answer = response.text?.trim();
      if (!answer) {
        return res.status(502).json({ error: 'Réponse vide reçue du service pédagogique.' });
      }
      return res.json({ answer });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      console.error('Gemini ask-instructor error:', message);
      return res.status(500).json({ error: `Erreur du service de réponse : ${message}` });
    }
  });

  // Endpoint to generate 1 extra practice MCQ on a specific Benin driving topic
  app.post('/api/generate-quiz-question', async (req, res) => {
    const topic =
      typeof req.body?.topic === 'string'
        ? req.body.topic.trim()
        : 'Code de la route au Bénin et motos zémidjans';
    const language = typeof req.body?.language === 'string' ? req.body.language : 'fr';

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Clé API Gemini non configurée côté serveur.',
      });
    }

    try {
      const langName = LANGUAGE_NAMES[language] || 'français';
      const response = await generateWithRetry(ai, (model) => ({
        model,
        contents: `Crée 1 question d'entraînement QCM simple et claire pour un grand débutant en ${langName} sur le thème : "${topic}" (voiture ou moto au Bénin). Propose 3 ou 4 choix de réponses faciles à comprendre.`,
        config: {
          systemInstruction:
            'Tu es moniteur pédagogique pour grands débutants sur Auto-École 3D Bénin. Utilise un vocabulaire simple et clair. N’invente aucun numéro d’article de loi ni aucune question officielle d’examen ; base-toi sur des règles de sécurité routière établies au Bénin.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              correctIndex: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
            },
            required: ['question', 'options', 'correctIndex', 'explanation'],
          },
        },
      }));

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      return res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      console.error('Gemini quiz-gen error:', message);
      return res.status(500).json({ error: `Impossible de générer la question : ${message}` });
    }
  });

  // Endpoint to generate a full 5-question custom MCQ series on demand
  app.post('/api/generate-quiz-series', async (req, res) => {
    const topic =
      typeof req.body?.topic === 'string'
        ? req.body.topic.trim()
        : 'Code de la route au Bénin (Voiture et Moto Zémidjan)';
    const language = typeof req.body?.language === 'string' ? req.body.language : 'fr';

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Clé API Gemini non configurée côté serveur.',
      });
    }

    try {
      const langName = LANGUAGE_NAMES[language] || 'français';
      const response = await generateWithRetry(ai, (model) => ({
        model,
        contents: `Crée une mini-série de 5 questions QCM simples et progressives pour un grand débutant en ${langName} sur le thème : "${topic}" adaptée à la conduite au Bénin (Cotonou, Porto-Novo, Abomey-Calavi, Parakou). Chaque question doit avoir 3 choix clairs et une explication courte et rassurante.`,
        config: {
          systemInstruction:
            'Tu es moniteur pédagogique pour grands débutants sur Auto-École 3D Bénin. Emploie un langage simple sans jargon. N’invente aucun numéro d’article de loi ni aucune question officielle d’examen ; base-toi sur des principes de sécurité routière établis.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      }));

      const raw = (response.text ?? '{"questions":[]}').trim();
      const parsed = JSON.parse(raw);
      return res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      console.error('Gemini quiz-series error:', message);
      return res.status(500).json({ error: `Impossible de générer la série QCM : ${message}` });
    }
  });

  // Vite dev middleware or static production serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Auto-École 3D Bénin server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
