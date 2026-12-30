import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 5050);
const MODEL = process.env.GEMINI_MODEL || 'gemini-helium';
const PUBLIC_RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_live_TfQXrLjDz1z9nO';
const WORKSPACE_DIR = path.join(__dirname, 'workspace');

if (!fs.existsSync(WORKSPACE_DIR)) {
  fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const hasApiKey = () =>
  Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here');

const getClient = () => {
  if (!hasApiKey()) return null;
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
};

const safeResolveWorkspacePath = (relPath) => {
  const cleaned = String(relPath || '').replace(/^[/\\]+/, '').replace(/\.\./g, '');
  const full = path.resolve(WORKSPACE_DIR, cleaned);
  if (!full.startsWith(path.resolve(WORKSPACE_DIR))) {
    throw new Error('Invalid workspace path');
  }
  return { full, cleaned };
};

const MODE_INSTRUCTIONS = {
  general:
    'You are VYOMA v2.0, an autonomous, futuristic, all-in-one AI Agent (like Antigravity + JARVIS) built for everyone: students, developers, job professionals, creators, and everyday mobile users. Reply clearly in the user’s language (Marathi, Hindi, or English).',
  coder:
    'You are VYOMA in Coder & Builder Mode. Write complete, clean, working code. Whenever you create a file (HTML/CSS/JS/Python/Markdown), include a `write_file` action with `value` as the filename (e.g. `app.html` or `demo.js`) and `extra` as the FULL file content so the user can save, run, download, and live-preview it in VYOMA Studio!',
  student:
    'You are VYOMA in Student Mode: a motivating tutor, exam strategist, and homework photo solver. Break hard topics into simple steps, build study plans, and create interactive goal plans when asked.',
  job:
    'You are VYOMA in Job & Office Mode: a sharp executive assistant. Write polished emails, resume bullet points, interview answers, meeting summaries, SQL/Excel formulas, and career roadmaps.',
  mobile:
    'You are VYOMA in Mobile Action Mode: a fast voice-first assistant focused on executing permission-based device actions (calling, WhatsApp, Maps, YouTube, email drafts, reminders, notes, timers, web search).'
};

const SYSTEM_BASE = `
Always respond with valid JSON ONLY (no markdown fences, no extra text outside JSON) using this exact shape:
{
  "reply": "Clear, natural, helpful answer for the user.",
  "actions": [
    {
      "type": "open_url" | "call_number" | "whatsapp" | "add_note" | "add_reminder" | "web_search" | "compose_email" | "open_maps" | "set_timer" | "write_file" | "list_files" | "create_goal" | "save_memory",
      "label": "Human readable button label",
      "value": "Primary value (URL, phone, note text, search query, filename, goal title, memory text, or seconds for timer)",
      "extra": "Optional secondary text (WhatsApp message, reminder time, email subject, FULL file content for write_file, or '|' separated steps for create_goal)"
    }
  ]
}
Rules:
- When the user asks to create/build a webpage, script, resume, or document, emit ` + '`write_file`' + ` with filename in ` + '`value`' + ` and complete code/text in ` + '`extra`' + `.
- When the user asks for a roadmap / multi-step plan / big goal (e.g. "MPSC plan", "learn Python in 30 days"), emit ` + '`create_goal`' + ` with the goal title in ` + '`value`' + ` and 4-8 concise steps separated by ` + '`|`' + ` in ` + '`extra`' + `.
- When the user shares a lasting personal fact or preference (name, college, job, exam, city), emit ` + '`save_memory`' + ` so VYOMA remembers it forever.
- Never pretend you silently accessed private OTPs, passwords, or restricted OS data.
- If no action is needed, return "actions": [].
`;

const SUBSCRIPTION_PLANS = [
  {
    id: 'free',
    name: 'Free Starter',
    price: 0,
    period: 'forever',
    dailyLimit: 20,
    badge: 'Free',
    features: [
      '20 AI agent commands / day',
      'Voice (Marathi / Hindi / English)',
      'Notes, Reminders, Goals & Streak XP',
      'VYOMA Studio + Safe JS Runner'
    ]
  },
  {
    id: 'student',
    name: 'Student Pass',
    price: 49,
    period: 'month',
    dailyLimit: 300,
    badge: 'Popular for Students',
    features: [
      '300 AI commands / day',
      'Homework Photo Solver (Vision AI)',
      'Goal Roadmap Planner & Exam Notes',
      'Personal Long-Term Memory'
    ]
  },
  {
    id: 'pro',
    name: 'VYOMA Pro',
    price: 149,
    period: 'month',
    dailyLimit: 9999,
    badge: 'Best Value',
    features: [
      'Unlimited AI Agent commands',
      'All 5 Modes + Studio Live Preview',
      'JS Code Sandbox + Web Search + URL Reader',
      'Vision AI + Memory + Priority Speed'
    ]
  },
  {
    id: 'yearly',
    name: 'Pro Annual',
    price: 999,
    period: 'year',
    dailyLimit: 9999,
    badge: 'Save 44%',
    features: [
      'Everything in VYOMA Pro',
      'Full 12 months unlimited access',
      'Early access to new autonomous tools',
      'Best value for creators & power users'
    ]
  }
];

function parseJsonReply(rawText) {
  if (!rawText) return { reply: 'Sorry, I could not generate a response.', actions: [] };
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    return {
      reply: String(parsed.reply || cleaned),
      actions: Array.isArray(parsed.actions) ? parsed.actions : []
    };
  } catch {
    return { reply: rawText.trim(), actions: [] };
  }
}

function autoPersistFiles(actions) {
  const saved = [];
  for (const act of actions || []) {
    if (act.type === 'write_file' && act.value && typeof act.extra === 'string') {
      try {
        const { full, cleaned } = safeResolveWorkspacePath(act.value);
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, act.extra, 'utf8');
        saved.push(cleaned);
      } catch (e) {
        console.error('write_file failed:', e.message);
      }
    }
  }
  return saved;
}

app.get('/api/plans', (_req, res) => {
  res.json({ razorpayKeyId: PUBLIC_RAZORPAY_KEY_ID, plans: SUBSCRIPTION_PLANS });
});

app.get('/api/status', (_req, res) => {
  res.json({
    ok: true,
    name: 'VYOMA AI Agent',
    version: '2.0.0',
    model: MODEL,
    geminiConfigured: hasApiKey(),
    razorpayConfigured: Boolean(PUBLIC_RAZORPAY_KEY_ID),
    modes: Object.keys(MODE_INSTRUCTIONS),
    tools: ['workspace', 'live_preview', 'js_sandbox', 'web_search', 'url_reader', 'vision', 'goals', 'memory']
  });
});

// Sandboxed Workspace File APIs
app.get('/api/workspace/files', (_req, res) => {
  const files = [];
  const walk = (dir, prefix = '') => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full, rel);
      else {
        const stat = fs.statSync(full);
        files.push({ name: rel, size: stat.size, modifiedAt: stat.mtime.toISOString() });
      }
    }
  };
  walk(WORKSPACE_DIR);
  res.json({ files });
});

app.get('/api/workspace/read', (req, res) => {
  try {
    const { full, cleaned } = safeResolveWorkspacePath(req.query.name);
    if (!fs.existsSync(full)) return res.status(404).json({ error: 'File not found' });
    res.json({ name: cleaned, content: fs.readFileSync(full, 'utf8') });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.post('/api/workspace/write', (req, res) => {
  try {
    const { full, cleaned } = safeResolveWorkspacePath(req.body?.name);
    if (!cleaned) return res.status(400).json({ error: 'Filename required' });
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, String(req.body?.content ?? ''), 'utf8');
    res.json({ ok: true, name: cleaned });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.delete('/api/workspace/delete', (req, res) => {
  try {
    const { full } = safeResolveWorkspacePath(req.query.name);
    if (fs.existsSync(full)) fs.unlinkSync(full);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.use('/preview', express.static(WORKSPACE_DIR));

// Safe Sandboxed JavaScript Runner (no fs/process/network access)
app.post('/api/tools/run-js', (req, res) => {
  const code = String(req.body?.code || '');
  if (!code.trim()) return res.status(400).json({ error: 'Code is required.' });
  const logs = [];
  const sandbox = {
    console: {
      log: (...args) => logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
      error: (...args) => logs.push('ERROR: ' + args.map(String).join(' '))
    },
    Math,
    Date,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean
  };
  try {
    const context = vm.createContext(sandbox);
    const result = vm.runInContext(code, context, { timeout: 1500 });
    res.json({
      ok: true,
      logs,
      result: result === undefined ? null : typeof result === 'object' ? JSON.stringify(result) : String(result)
    });
  } catch (e) {
    res.json({ ok: false, logs, error: e.message });
  }
});

// Live Web Search via DuckDuckGo Instant Answer API (free, no key needed)
app.post('/api/tools/web-search', async (req, res) => {
  try {
    const query = String(req.body?.query || '').trim();
    if (!query) return res.status(400).json({ error: 'Search query required.' });
    const resp = await fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`,
      { signal: AbortSignal.timeout(8000) }
    );
    const data = await resp.json();
    const results = [];
    if (data.AbstractText) {
      results.push({ title: data.Heading || query, snippet: data.AbstractText, url: data.AbstractURL || '' });
    }
    for (const item of data.RelatedTopics || []) {
      if (results.length >= 6) break;
      if (item.Text && item.FirstURL) {
        results.push({ title: item.Text.slice(0, 80), snippet: item.Text, url: item.FirstURL });
      }
    }
    res.json({ ok: true, query, results });
  } catch (e) {
    res.status(500).json({ error: `Search failed: ${e.message}` });
  }
});

// Public Webpage Reader / Summarizer
app.post('/api/tools/fetch-url', async (req, res) => {
  try {
    const url = String(req.body?.url || '').trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return res.status(400).json({ error: 'Only http/https URLs are supported.' });
    }
    const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const html = await resp.text();
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 6000);
    res.json({ ok: true, url, text });
  } catch (e) {
    res.status(500).json({ error: `Could not fetch URL: ${e.message}` });
  }
});

// Main AI Agent Chat (Text + Vision + Personal Long-Term Memory!)
app.post('/api/chat', async (req, res) => {
  try {
    const message = String(req.body?.message || '').trim();
    const mode = MODE_INSTRUCTIONS[req.body?.mode] ? req.body.mode : 'general';
    const previousInteractionId = req.body?.previousInteractionId || undefined;
    const imageBase64 = req.body?.imageBase64 || null;
    const imageMimeType = req.body?.imageMimeType || 'image/jpeg';
    const memory = Array.isArray(req.body?.memory) ? req.body.memory.slice(0, 20) : [];

    if (!message && !imageBase64) {
      return res.status(400).json({ error: 'Message or image is required.' });
    }

    const client = getClient();
    if (!client) {
      return res.json({
        reply: 'सध्या Demo Mode सुरू आहे. .env मध्ये GEMINI_API_KEY टाकून VYOMA v2.0 चालू करा.',
        actions: [],
        demo: true,
        interactionId: null
      });
    }

    const memoryBlock = memory.length
      ? `\nUser's saved personal memory (use naturally when helpful):\n- ${memory.join('\n- ')}\n`
      : '';

    const inputPayload = imageBase64
      ? [
          { type: 'text', text: message || 'Analyze this image and help me clearly.' },
          { type: 'image', data: imageBase64, mime_type: imageMimeType }
        ]
      : message;

    const interaction = await client.interactions.create({
      model: MODEL,
      system_instruction: `${MODE_INSTRUCTIONS[mode]}${memoryBlock}\n${SYSTEM_BASE}`,
      input: inputPayload,
      ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {})
    });

    const parsed = parseJsonReply(interaction.output_text);
    const savedFiles = autoPersistFiles(parsed.actions);

    return res.json({
      ...parsed,
      savedFiles,
      demo: false,
      model: MODEL,
      interactionId: interaction.id || null
    });
  } catch (err) {
    console.error('VYOMA /api/chat error:', err);
    return res.status(500).json({
      error: 'AI request failed. Please check your GEMINI_API_KEY and network.',
      details: err?.message || String(err)
    });
  }
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`⚡ VYOMA AI Agent v2.0 running at http://localhost:${PORT}`);
  console.log(
    hasApiKey()
      ? `✅ Gemini API connected (model: ${MODEL})`
      : '⚠️  GEMINI_API_KEY not set — running in Demo Mode'
  );
});
