# Prompt Optimizer

A tiny full-stack app: paste a rough prompt, and it runs through two Gemini calls —

1. **Enhance** — the LLM rewrites your prompt to be clearer, more specific, and better structured.
2. **Optimize** — a second call compresses that enhanced prompt to use fewer tokens, without losing meaning or instructions.

While it works, the UI shows a real two-stage loading animation (orbiting dots + cycling status text) that switches color and message as each stage completes — it's not a fake timer, it reflects which API call is actually in flight.

You get all three versions (original / enhanced / optimized) plus estimated token counts and the % saved.

## Stack

- **Frontend**: plain HTML + CSS + vanilla JS (`public/`)
- **Backend**: Node.js + Express (`server.js`), calling the Gemini API

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy the env file and add your API key:
   ```bash
   cp .env.example .env
   ```
   Then edit `.env` and set:
   ```
   GEMINI_API_KEY=your_key_here
   ```
   Get a free key at https://aistudio.google.com/apikey

3. Run the server:
   ```bash
   npm start
   ```

4. Open http://localhost:3000

## How it works

- `POST /api/enhance` takes `{ prompt: "..." }`, calls Gemini with a "prompt engineer" system instruction, and returns the enhanced prompt + token estimates.
- `POST /api/optimize` takes `{ enhanced: "..." }`, calls Gemini with a "token optimization" system instruction, and returns the optimized prompt + token estimates + % saved.
- The frontend calls these one after another (not in parallel), which is what lets the loading UI show a genuine "Enhancing…" → "Optimizing…" progression instead of one generic spinner.
- Token counts are estimates (~4 characters ≈ 1 token), not an exact tokenizer count.

## Customizing

- Change the model via `MODEL` in `.env` (defaults to `gemini-2.0-flash`; `gemini-1.5-pro` also works if you want higher quality over speed)
- Adjust the two system prompts in `server.js` (`enhancePrompt` / `optimizePrompt`) to change how aggressive the rewriting or compression is
- Edit `SUB_MESSAGES` in `public/script.js` to change the cycling loading flavor text per stage
- Swap in a real tokenizer in `estimateTokens()` (server.js) if you want exact counts instead of the character-based estimate

## Project structure

```
prompt-optimizer/
├── package.json
├── server.js          # Express backend + Gemini calls (two staged endpoints)
├── .env.example
└── public/
    ├── index.html
    ├── style.css       # includes the loading animation
    ├── script.js       # drives the two-stage loading UI
    └── videos/
        ├── token_enhancing.mp4   # plays during the Enhance stage
        └── token_saving.mp4      # plays during the Optimize stage
```
