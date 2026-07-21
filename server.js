require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.MODEL || 'gemini-3.5-flash';

if (!process.env.GEMINI_API_KEY) {
  console.warn('[warn] GEMINI_API_KEY is not set. Requests to /api/enhance and /api/optimize will fail until you add it to a .env file.');
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Rough token estimate (no tokenizer dependency needed).
// ~4 characters per token is a standard rule-of-thumb for English text.
function estimateTokens(text) {
  if (!text) return 0;
  return Math.ceil(text.trim().length / 4);
}

async function callGemini(systemPrompt, userText) {
  const model = genAI.getGenerativeModel({
    model: MODEL,
    systemInstruction: systemPrompt,
  });

  const result = await model.generateContent(userText);
  return result.response.text().trim();
}

// Step 1: Enhance the raw prompt — add clarity, structure, and missing context.
async function enhancePrompt(rawPrompt) {
  const system = `You are a senior prompt engineer. Rewrite the user's prompt so it is clearer, more specific, and better structured for an LLM to act on.
Add missing context, constraints, and formatting instructions where useful. Do not answer the prompt yourself.
Return ONLY the rewritten prompt text, with no preamble, no explanation, and no surrounding quotes.`;
  return callGemini(system, rawPrompt);
}

// Step 2: Optimize the enhanced prompt to reduce tokens while preserving all meaning.
async function optimizePrompt(enhancedPrompt) {
  const system = `You are a token-optimization specialist. Rewrite the given prompt to use as few tokens as possible
while preserving every instruction, constraint, and nuance of the original. Cut filler words, redundancy, and
unnecessary politeness. Prefer compact phrasing and lists over prose where it saves tokens, but never drop information.
Return ONLY the optimized prompt text, with no preamble, no explanation, and no surrounding quotes.`;
  return callGemini(system, enhancedPrompt);
}

function checkApiKey(res) {
  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({ error: 'Server is missing GEMINI_API_KEY. Add it to your .env file.' });
    return false;
  }
  return true;
}

// Stage 1: enhance
app.post('/api/enhance', async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Please provide a non-empty "prompt" string.' });
    }
    if (!checkApiKey(res)) return;

    const original = prompt.trim();
    const enhanced = await enhancePrompt(original);

    res.json({
      original,
      enhanced,
      tokens: {
        original: estimateTokens(original),
        enhanced: estimateTokens(enhanced),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong while enhancing your prompt.' });
  }
});

// Stage 2: optimize (takes the enhanced prompt from stage 1)
app.post('/api/optimize', async (req, res) => {
  try {
    const { enhanced } = req.body;

    if (!enhanced || typeof enhanced !== 'string' || !enhanced.trim()) {
      return res.status(400).json({ error: 'Please provide a non-empty "enhanced" string.' });
    }
    if (!checkApiKey(res)) return;

    const optimized = await optimizePrompt(enhanced.trim());
    const tokensEnhanced = estimateTokens(enhanced);
    const tokensOptimized = estimateTokens(optimized);

    res.json({
      optimized,
      tokens: { optimized: tokensOptimized },
      savingsVsEnhanced: tokensEnhanced > 0
        ? Math.round((1 - tokensOptimized / tokensEnhanced) * 100)
        : 0,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong while optimizing your prompt.' });
  }
});

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Prompt Optimizer running at http://localhost:${PORT}`);
});



// Changes
app.get('/', (req, res) => {
  res.send('Server is running!');
});


const express = require('express');
const path = require('path');
const app = express();

// Parse JSON request bodies (needed for API requests)
app.use(express.json());

// 1. Serve static files (HTML, CSS, JS) from the 'public' folder
app.use(express.static(path.join(__dirname, 'public')));

// 2. Your API Endpoints / Backend Routes
app.post('/api/data', (req, res) => {
  // Your backend logic here
  res.json({ message: 'Success' });
});

// 3. Serve main HTML file on root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 4. Local server listener (for running locally with `node server.js`)
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// 5. Export for Vercel Serverless Functions
module.exports = app;