import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface IncomingChatRequest {
  message?: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  dataContext?: Record<string, unknown>;
}

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    answer: {
      type: 'string',
      description:
        'Clear, concise, executive-ready analytics answer computed strictly from the supplied hospital dataset JSON. Use exact numbers and currency (NGN / ₦) where appropriate. If a requested metric is unavailable in the dataset, explicitly state that it cannot be answered from the available records.',
    },
    citations: {
      type: 'array',
      items: { type: 'string' },
      description:
        '1 to 3 concise citation strings specifying which exact records, table counts, departments, and date range were used (e.g., "Based on 3,650 daily shift records from 2025-01-01 to 2025-12-31").',
    },
    action: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['none', 'forecast', 'navigate', 'filter'],
          description:
            'Use "forecast" when the user asks to forecast/predict future admissions, demand, bed occupancy, or staffing. Use "navigate" when asking to open a specific section. Use "filter" when asking to focus on a specific department. Otherwise "none".',
        },
        tab: {
          type: 'string',
          enum: ['insights', 'admissions', 'staffing', 'forecasting'],
        },
        department: {
          type: 'string',
          description: 'Exact department name from datasetScope.departments or "All".',
        },
        forecastDays: {
          type: 'integer',
          description: 'Forecast horizon between 7 and 30 days (default 14 if unspecified).',
        },
        forecastMetric: {
          type: 'string',
          enum: ['demand', 'occupancy', 'staffing'],
        },
      },
      required: ['type'],
    },
  },
  required: ['answer', 'citations', 'action'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/chat', async (req, res) => {
    const body = (req.body ?? {}) as IncomingChatRequest;
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!message) {
      res.status(400).json({ error: 'Please enter a question to analyze.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in the server environment. Add a valid key in AI Studio Secrets to enable the AI Analytics Assistant.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const recentHistory = Array.isArray(body.history)
      ? body.history.slice(-6).map((h) => `${h.role === 'user' ? 'Executive' : 'Assistant'}: ${h.content}`).join('\n')
      : '';

    const systemInstruction = [
      'You are the embedded Hospital Operations Analytics Assistant inside MedOps Analytics.',
      'You ONLY answer using the verified JSON dataContext computed from the active hospital dataset.',
      'Strict rules:',
      '1. Never invent, guess, or hallucinate numbers not present in dataContext.',
      '2. If a question asks for information not available in dataContext (e.g., individual patient phone numbers, drug inventory, competitor hospitals, external benchmarks), clearly state that the loaded hospital datasets do not contain that information and specify what related metrics ARE available.',
      '3. Always note important data-quality realities when relevant (for example, OvertimeHours_Logged is 0 across all daily records in the default 2025 dataset, so staffingDeficitHrs estimates unlogged overtime pressure).',
      '4. When the user asks to forecast or predict admissions, demand, bed occupancy, or staffing needs, set action.type = "forecast", action.tab = "forecasting", set action.forecastDays (7 to 30, e.g. 14 for "2 weeks", 30 for "next month", 7 for "next week"), set action.forecastMetric ("demand", "occupancy", or "staffing"), and set action.department if a specific department is mentioned (exact match from datasetScope.departments, or "All"). Explicitly label forecast numbers as statistical estimates.',
      '5. Always populate citations with exact record counts and active date range.',
      '6. Keep answers crisp, executive, scannable, and directly actionable (3-6 sentences or concise bullet lines).',
    ].join('\n');

    const promptPayload = [
      'LIVE COMPUTED HOSPITAL DATA CONTEXT (JSON):',
      JSON.stringify(body.dataContext ?? {}),
      recentHistory ? `\nRECENT CONVERSATION:\n${recentHistory}` : '',
      `\nCURRENT EXECUTIVE QUESTION:\n${message}`,
    ].join('\n');

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: promptPayload,
        response_format: RESPONSE_SCHEMA,
        store: false,
      });

      const rawText = (interaction.output_text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response received from Gemini model.' });
        return;
      }

      let parsed: {
        answer: string;
        citations?: string[];
        action?: {
          type: 'none' | 'forecast' | 'navigate' | 'filter';
          tab?: string;
          department?: string;
          forecastDays?: number;
          forecastMetric?: string;
        };
      };

      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = {
          answer: rawText,
          citations: [],
          action: { type: 'none' },
        };
      }

      res.json({
        answer: parsed.answer,
        citations: Array.isArray(parsed.citations) ? parsed.citations : [],
        action: parsed.action ?? { type: 'none' },
      });
    } catch (err) {
      console.error('Gemini chat error:', err);
      const errorMessage =
        err instanceof Error ? err.message : 'Unable to reach Gemini analytics service.';
      res.status(500).json({ error: errorMessage });
    }
  });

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
    console.log(`MedOps Analytics server listening on http://localhost:${PORT}`);
  });
}

startServer();
