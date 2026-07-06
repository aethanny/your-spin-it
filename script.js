/* ==========================================================
   SPIN IT! — Wheel Spinner Logic
   ========================================================== */

(() => {
  'use strict';

  // ── Color Palette (matches CSS accents) ─────────────────
  const COLORS = [
    '#FF6B6B', // Coral
    '#4ECDC4', // Teal
    '#FFE66D', // Yellow
    '#A8E6CF', // Mint
    '#FF9FF3', // Pink
    '#54A0FF', // Blue
    '#F8B500', // Amber
    '#C44DFF', // Purple
    '#FF8A5C', // Orange
    '#2ED573', // Green
    '#FFA502', // Gold
    '#70A1FF', // Periwinkle
    '#FF6348', // Tomato
    '#7BED9F', // Light green
    '#ECCC68', // Pale gold
    '#A29BFE', // Lavender
  ];

  const BORDER_COLOR = '#1A1A1A';
  const TEXT_COLOR = '#1A1A1A';
  const WHITE = '#FFFFFF';

  // ── DOM Elements ────────────────────────────────────────
  const canvas = document.getElementById('wheel-canvas');
  const ctx = canvas.getContext('2d');
  const confettiCanvas = document.getElementById('confetti-canvas');
  const confettiCtx = confettiCanvas.getContext('2d');
  const itemInput = document.getElementById('new-item-input');
  const addBtn = document.getElementById('add-item-btn');
  const itemsList = document.getElementById('items-list');
  const spinBtn = document.getElementById('spin-btn');
  const shuffleBtn = document.getElementById('shuffle-btn');
  const clearBtn = document.getElementById('clear-btn');
  const clearHistoryBtn = document.getElementById('clear-history-btn');
  const historyList = document.getElementById('history-list');
  const winnerModal = document.getElementById('winner-modal');
  const winnerName = document.getElementById('winner-name');
  const modalCloseBtn = document.getElementById('modal-close-btn');

  // ── State ───────────────────────────────────────────────
  let items = [];
  let history = [];
  let spinCount = 0;
  let currentAngle = 0;
  let isSpinning = false;
  let animationId = null;

  // ── Audio (Web Audio API for tick & win sounds) ─────────
  let audioCtx = null;

  function getAudioCtx() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
  }

  function playTick() {
    try {
      const ctx = getAudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'square';
      osc.frequency.value = 800 + Math.random() * 400;
      gain.gain.value = 0.06;
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.05);
    } catch (e) { /* silent fail */ }
  }

  function playWin() {
    try {
      const ctx = getAudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'square';
        osc.frequency.value = freq;
        gain.gain.value = 0.08;
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15 * (i + 1) + 0.15);
        osc.start(ctx.currentTime + 0.15 * i);
        osc.stop(ctx.currentTime + 0.15 * (i + 1) + 0.15);
      });
    } catch (e) { /* silent fail */ }
  }

  // ── Items Management ────────────────────────────────────
  function addItem(text) {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > 30) return false;
    items.push(trimmed);
    renderItemsList();
    drawWheel();
    return true;
  }

  function removeItem(index) {
    items.splice(index, 1);
    renderItemsList();
    drawWheel();
  }

  function clearItems() {
    items = [];
    renderItemsList();
    drawWheel();
  }

  function shuffleItems() {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    renderItemsList();
    drawWheel();
  }

  function getColorForIndex(i) {
    return COLORS[i % COLORS.length];
  }

  function renderItemsList() {
    itemsList.innerHTML = '';

    if (items.length === 0) {
      const li = document.createElement('li');
      li.className = 'history-empty';
      li.textContent = 'Add some options to get started!';
      itemsList.appendChild(li);
      return;
    }

    items.forEach((item, i) => {
      const li = document.createElement('li');
      li.className = 'item-entry';

      const dot = document.createElement('span');
      dot.className = 'item-color-dot';
      dot.style.backgroundColor = getColorForIndex(i);

      const label = document.createElement('span');
      label.className = 'item-label';
      label.textContent = item;

      const removeBtn = document.createElement('button');
      removeBtn.className = 'item-remove';
      removeBtn.textContent = '×';
      removeBtn.title = 'Remove';
      removeBtn.addEventListener('click', () => {
        if (!isSpinning) removeItem(i);
      });

      li.appendChild(dot);
      li.appendChild(label);
      li.appendChild(removeBtn);
      itemsList.appendChild(li);
    });
  }

  // ── Wheel Drawing ──────────────────────────────────────
  function drawWheel() {
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(cx, cy) - 6;

    ctx.clearRect(0, 0, w, h);

    if (items.length === 0) {
      drawEmptyWheel(cx, cy, r);
      return;
    }

    const sliceAngle = (2 * Math.PI) / items.length;

    items.forEach((item, i) => {
      const startAngle = currentAngle + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      // Draw slice
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = getColorForIndex(i);
      ctx.fill();

      // Slice border
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = BORDER_COLOR;
      ctx.stroke();

      // Draw text
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(startAngle + sliceAngle / 2);

      const textRadius = r * 0.62;
      const fontSize = items.length <= 6 ? 15 : items.length <= 12 ? 12 : 10;
      ctx.font = `bold ${fontSize}px 'Space Mono', monospace`;
      ctx.fillStyle = TEXT_COLOR;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Truncate long text
      let displayText = item;
      const maxTextWidth = r * 0.45;
      while (ctx.measureText(displayText).width > maxTextWidth && displayText.length > 1) {
        displayText = displayText.slice(0, -1);
      }
      if (displayText !== item) displayText += '…';

      ctx.fillText(displayText, textRadius, 0);
      ctx.restore();
    });

    // Center circle
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, 2 * Math.PI);
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = BORDER_COLOR;
    ctx.stroke();

    // Center dot
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, 2 * Math.PI);
    ctx.fillStyle = BORDER_COLOR;
    ctx.fill();

    // Outer ring
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.lineWidth = 4;
    ctx.strokeStyle = BORDER_COLOR;
    ctx.stroke();
  }

  function drawEmptyWheel(cx, cy, r) {
    // Draw placeholder wheel
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.fillStyle = '#F0ECE3';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = BORDER_COLOR;
    ctx.stroke();

    // Dashed lines
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#CCC';
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI * 2) / 8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Center text
    ctx.font = "bold 16px 'Space Mono', monospace";
    ctx.fillStyle = '#AAA';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Add options', cx, cy - 10);
    ctx.fillText('to begin!', cx, cy + 10);

    // Center circle
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, 2 * Math.PI);
    ctx.fillStyle = WHITE;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = BORDER_COLOR;
    ctx.stroke();
  }

  // ── Spin Logic ─────────────────────────────────────────
  function spin() {
    if (isSpinning || items.length < 2) return;

    isSpinning = true;
    spinBtn.classList.add('spinning');
    spinBtn.disabled = true;

    // Random spin: 5 to 10 full rotations + random offset
    const totalRotation = (5 + Math.random() * 5) * 2 * Math.PI + Math.random() * 2 * Math.PI;
    const duration = 4000 + Math.random() * 2000; // 4–6 seconds
    const startAngle = currentAngle;
    const startTime = performance.now();

    let lastTickSegment = -1;

    function animate(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Easing: cubic ease-out for natural deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      currentAngle = startAngle + totalRotation * eased;

      // Normalize angle
      currentAngle = currentAngle % (2 * Math.PI);

      drawWheel();

      // Tick sound on segment change
      const sliceAngle = (2 * Math.PI) / items.length;
      const normalizedAngle = ((2 * Math.PI - currentAngle) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
      const currentSegment = Math.floor(normalizedAngle / sliceAngle) % items.length;

      if (currentSegment !== lastTickSegment) {
        playTick();
        lastTickSegment = currentSegment;
      }

      if (progress < 1) {
        animationId = requestAnimationFrame(animate);
      } else {
        finishSpin();
      }
    }

    animationId = requestAnimationFrame(animate);
  }

  function finishSpin() {
    isSpinning = false;
    spinBtn.classList.remove('spinning');
    spinBtn.disabled = false;

    // Determine winner: the pointer is at the top (angle = -π/2 or 3π/2)
    const sliceAngle = (2 * Math.PI) / items.length;
    // Pointer is at top = -Math.PI / 2
    const pointerAngle = -Math.PI / 2;
    // Normalize: find which segment the pointer lands on
    const normalizedAngle = ((pointerAngle - currentAngle) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    const winnerIndex = Math.floor(normalizedAngle / sliceAngle) % items.length;
    const winner = items[winnerIndex];

    // Add to history
    spinCount++;
    history.unshift({ number: spinCount, name: winner });
    if (history.length > 50) history.pop();
    renderHistory();

    // Show modal with delay for dramatic effect
    setTimeout(() => {
      showWinner(winner);
      playWin();
      launchConfetti();
    }, 300);
  }

  // ── History ────────────────────────────────────────────
  function renderHistory() {
    historyList.innerHTML = '';

    if (history.length === 0) {
      const li = document.createElement('li');
      li.className = 'history-empty';
      li.textContent = 'No spins yet. Give it a whirl!';
      historyList.appendChild(li);
      return;
    }

    history.forEach((entry) => {
      const li = document.createElement('li');
      li.className = 'history-entry';

      const num = document.createElement('span');
      num.className = 'history-number';
      num.textContent = `#${entry.number}`;

      const name = document.createElement('span');
      name.className = 'history-name';
      name.textContent = entry.name;

      li.appendChild(num);
      li.appendChild(name);
      historyList.appendChild(li);
    });
  }

  function clearHistory() {
    history = [];
    spinCount = 0;
    renderHistory();
  }

  // ── Winner Modal ───────────────────────────────────────
  function showWinner(name) {
    winnerName.textContent = name;
    winnerModal.classList.add('active');
    winnerModal.setAttribute('aria-hidden', 'false');
  }

  function hideWinner() {
    winnerModal.classList.remove('active');
    winnerModal.setAttribute('aria-hidden', 'true');
  }

  // ── Confetti ───────────────────────────────────────────
  let confettiParticles = [];
  let confettiAnimId = null;

  function resizeConfettiCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }

  function launchConfetti() {
    resizeConfettiCanvas();
    confettiParticles = [];

    const particleCount = 150;
    for (let i = 0; i < particleCount; i++) {
      confettiParticles.push({
        x: confettiCanvas.width / 2 + (Math.random() - 0.5) * 200,
        y: confettiCanvas.height / 2,
        vx: (Math.random() - 0.5) * 16,
        vy: -Math.random() * 18 - 4,
        w: Math.random() * 10 + 5,
        h: Math.random() * 6 + 3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 12,
        gravity: 0.35 + Math.random() * 0.15,
        opacity: 1,
      });
    }

    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);
    animateConfetti();
  }

  function animateConfetti() {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    let alive = false;
    confettiParticles.forEach((p) => {
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.98;
      p.rotation += p.rotSpeed;

      if (p.y > confettiCanvas.height + 20) {
        p.opacity -= 0.05;
      }

      if (p.opacity <= 0) return;
      alive = true;

      confettiCtx.save();
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate((p.rotation * Math.PI) / 180);
      confettiCtx.globalAlpha = Math.max(0, p.opacity);
      confettiCtx.fillStyle = p.color;
      confettiCtx.strokeStyle = BORDER_COLOR;
      confettiCtx.lineWidth = 1.5;
      confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      confettiCtx.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
      confettiCtx.restore();
    });

    if (alive) {
      confettiAnimId = requestAnimationFrame(animateConfetti);
    } else {
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      confettiAnimId = null;
    }
  }

  // ── Event Listeners ────────────────────────────────────
  addBtn.addEventListener('click', () => {
    if (addItem(itemInput.value)) {
      itemInput.value = '';
      itemInput.focus();
    }
  });

  itemInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      if (addItem(itemInput.value)) {
        itemInput.value = '';
      }
    }
  });

  spinBtn.addEventListener('click', spin);

  shuffleBtn.addEventListener('click', () => {
    if (!isSpinning && items.length > 1) shuffleItems();
  });

  clearBtn.addEventListener('click', () => {
    if (!isSpinning) clearItems();
  });

  clearHistoryBtn.addEventListener('click', clearHistory);

  modalCloseBtn.addEventListener('click', hideWinner);

  winnerModal.addEventListener('click', (e) => {
    if (e.target === winnerModal) hideWinner();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideWinner();
    if (e.key === ' ' && !e.target.matches('input, textarea, button')) {
      e.preventDefault();
      spin();
    }
  });


  // ── Handle Canvas Resize ──────────────────────────────
  function handleResize() {
    // Keep canvas crisp on high-DPI displays
    const container = canvas.parentElement;
    const displaySize = Math.min(container.clientWidth - 10, 500);
    const dpr = window.devicePixelRatio || 1;

    canvas.style.width = displaySize + 'px';
    canvas.style.height = displaySize + 'px';
    canvas.width = displaySize * dpr;
    canvas.height = displaySize * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Redraw with logical coordinates based on displaySize
    // Since we use canvas.width/height in drawWheel, we need to adjust
    // Actually let's keep it simple and use the display size as logical size
    canvas.width = displaySize;
    canvas.height = displaySize;

    drawWheel();
  }

  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(handleResize, 100);
  });

  // ── Initialize ─────────────────────────────────────────
  function init() {
    // Start with a fun default set
    items = ['Pizza', 'Sushi', 'Burger', 'Tacos', 'Ramen', 'Pasta'];
    renderItemsList();
    handleResize();
    renderHistory();
  }

  init();
})();
