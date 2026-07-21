const promptInput = document.getElementById('prompt-input');
const submitBtn = document.getElementById('submit-btn');
const btnText = document.getElementById('btn-text');
const errorMsg = document.getElementById('error-msg');
const results = document.getElementById('results');
const savings = document.getElementById('savings');
const copyBtn = document.getElementById('copy-btn');

const loadingPanel = document.getElementById('loading-panel');
const loadingStage = document.getElementById('loading-stage');
const loadingSub = document.getElementById('loading-sub');
const stepEnhance = document.getElementById('step-enhance');
const stepOptimize = document.getElementById('step-optimize');
const vidEnhance = document.getElementById('vid-enhance');
const vidOptimize = document.getElementById('vid-optimize');

const outOriginal = document.getElementById('out-original');
const outEnhanced = document.getElementById('out-enhanced');
const outOptimized = document.getElementById('out-optimized');

const tokOriginal = document.getElementById('tok-original');
const tokEnhanced = document.getElementById('tok-enhanced');
const tokOptimized = document.getElementById('tok-optimized');

const SUB_MESSAGES = {
  enhance: [
    'Warming up the model',
    'Reading between the lines',
    'Adding missing context',
    'Sharpening the instructions',
  ],
  optimize: [
    'Counting every token',
    'Cutting the filler words',
    'Compressing without losing meaning',
    'Squeezing out the last few tokens',
  ],
};

let subMessageTimer = null;

function cycleSubMessages(stage) {
  const messages = SUB_MESSAGES[stage];
  let i = 0;
  loadingSub.textContent = messages[0];
  clearInterval(subMessageTimer);
  subMessageTimer = setInterval(() => {
    i = (i + 1) % messages.length;
    loadingSub.style.animation = 'none';
    // Force reflow so the fade-in animation replays on each new message.
    void loadingSub.offsetWidth;
    loadingSub.style.animation = '';
    loadingSub.textContent = messages[i];
  }, 1400);
}

function setStage(stage) {
  if (stage === 'enhance') {
    loadingPanel.classList.remove('stage-optimize');
    loadingStage.textContent = 'Enhancing your prompt…';
    stepEnhance.classList.add('active');
    stepEnhance.classList.remove('done');
    stepOptimize.classList.remove('active', 'done');
    vidEnhance.classList.add('active');
    vidOptimize.classList.remove('active');
    vidOptimize.pause();
    vidEnhance.currentTime = 0;
    vidEnhance.play().catch(() => {});
  } else if (stage === 'optimize') {
    loadingPanel.classList.add('stage-optimize');
    loadingStage.textContent = 'Optimizing for tokens…';
    stepEnhance.classList.remove('active');
    stepEnhance.classList.add('done');
    stepOptimize.classList.add('active');
    stepOptimize.classList.remove('done');
    vidEnhance.classList.remove('active');
    vidOptimize.classList.add('active');
    vidEnhance.pause();
    vidOptimize.currentTime = 0;
    vidOptimize.play().catch(() => {});
  } else if (stage === 'done') {
    stepOptimize.classList.remove('active');
    stepOptimize.classList.add('done');
  }
  cycleSubMessages(stage === 'optimize' ? 'optimize' : 'enhance');
}

function showLoading() {
  loadingPanel.classList.remove('hidden');
  setStage('enhance');
}

function hideLoading() {
  loadingPanel.classList.add('hidden');
  clearInterval(subMessageTimer);
  vidEnhance.pause();
  vidOptimize.pause();
}

function setBusy(isBusy) {
  submitBtn.disabled = isBusy;
  btnText.textContent = isBusy ? 'Processing…' : 'Enhance & Optimize';
}

function showError(message) {
  errorMsg.textContent = message;
  errorMsg.classList.remove('hidden');
}

function clearError() {
  errorMsg.textContent = '';
  errorMsg.classList.add('hidden');
}

async function handleSubmit() {
  const prompt = promptInput.value.trim();
  clearError();
  results.classList.add('hidden');
  savings.classList.add('hidden');

  if (!prompt) {
    showError('Type a prompt first.');
    return;
  }

  setBusy(true);
  showLoading();

  try {
    // Stage 1: enhance
    const enhanceRes = await fetch('/api/enhance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    const enhanceData = await enhanceRes.json();
    if (!enhanceRes.ok) throw new Error(enhanceData.error || 'Enhancement failed.');

    // Stage 2: optimize
    setStage('optimize');
    const optimizeRes = await fetch('/api/optimize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enhanced: enhanceData.enhanced }),
    });
    const optimizeData = await optimizeRes.json();
    if (!optimizeRes.ok) throw new Error(optimizeData.error || 'Optimization failed.');

    setStage('done');

    outOriginal.textContent = enhanceData.original;
    outEnhanced.textContent = enhanceData.enhanced;
    outOptimized.textContent = optimizeData.optimized;

    tokOriginal.textContent = `~${enhanceData.tokens.original} tokens`;
    tokEnhanced.textContent = `~${enhanceData.tokens.enhanced} tokens`;
    tokOptimized.textContent = `~${optimizeData.tokens.optimized} tokens`;

    savings.textContent = `Optimized prompt is ~${optimizeData.savingsVsEnhanced}% smaller than the enhanced version.`;
    savings.classList.remove('hidden');

    results.classList.remove('hidden');
  } catch (err) {
    showError(err.message || 'Something went wrong.');
  } finally {
    setBusy(false);
    hideLoading();
  }
}

submitBtn.addEventListener('click', handleSubmit);

promptInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
    handleSubmit();
  }
});

copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(outOptimized.textContent);
    const original = copyBtn.textContent;
    copyBtn.textContent = 'Copied!';
    setTimeout(() => (copyBtn.textContent = original), 1500);
  } catch (err) {
    showError('Could not copy to clipboard.');
  }
});
