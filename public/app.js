(() => {
  const THEMES = [
    { id: 'cosmic', icon: '🌌' },
    { id: 'violet', icon: '🟣' },
    { id: 'light', icon: '☀️' }
  ];

  const WELCOME =
    'नमस्कार! मी VYOMA v3.0 आहे — नवीन ऑरोरा थीम, 📄 PDF/Resume Analyzer, 💬 Multi-Chat History, ⚡ Studio + JS Sandbox, 🔍 Live Web Search, 🎯 Goals, 🧠 Memory आणि सुरक्षित Razorpay Subscriptions सह तयार!';

  const makeSession = (title = 'Main Chat') => ({
    id: `s_${Date.now()}`,
    title,
    previousInteractionId: null,
    messages: [{ role: 'assistant', text: WELCOME, actions: [] }]
  });

  const savedSessions = JSON.parse(localStorage.getItem('vyoma_sessions') || '[]');
  const state = {
    theme: localStorage.getItem('vyoma_theme') || 'cosmic',
    mode: 'general',
    lang: 'en-IN',
    ttsEnabled: true,
    sessions: savedSessions.length ? savedSessions : [makeSession()],
    activeSessionId: null,
    tasks: JSON.parse(localStorage.getItem('vyoma_tasks') || '[]'),
    notes: JSON.parse(localStorage.getItem('vyoma_notes') || '[]'),
    goals: JSON.parse(localStorage.getItem('vyoma_goals') || '[]'),
    memory: JSON.parse(localStorage.getItem('vyoma_memory') || '[]'),
    stats: JSON.parse(localStorage.getItem('vyoma_stats') || '{"xp":0,"streak":1,"lastDay":""}'),
    plan: JSON.parse(localStorage.getItem('vyoma_plan') || '{"id":"free","name":"Free Starter","dailyLimit":20}'),
    usage: JSON.parse(localStorage.getItem('vyoma_usage') || '{"date":"","count":0}'),
    plans: [],
    razorpayKeyId: 'rzp_live_TfQXrLjDz1z9nO',
    attachment: null,
    activeFile: null,
    timerInterval: null,
    timerRemaining: 0
  };
  state.activeSessionId = state.sessions[0].id;

  const getActiveSession = () =>
    state.sessions.find((s) => s.id === state.activeSessionId) || state.sessions[0];

  const els = {
    statusSubtitle: document.getElementById('statusSubtitle'),
    xpBadge: document.getElementById('xpBadge'),
    themeBtn: document.getElementById('themeBtn'),
    langSelect: document.getElementById('langSelect'),
    ttsToggle: document.getElementById('ttsToggle'),
    sessionSelect: document.getElementById('sessionSelect'),
    newChatBtn: document.getElementById('newChatBtn'),
    orbHero: document.getElementById('orbHero'),
    orbButton: document.getElementById('orbButton'),
    orbCaption: document.getElementById('orbCaption'),
    chatMessages: document.getElementById('chatMessages'),
    chatForm: document.getElementById('chatForm'),
    chatInput: document.getElementById('chatInput'),
    micBtn: document.getElementById('micBtn'),
    attachBtn: document.getElementById('attachBtn'),
    attachFileInput: document.getElementById('attachFileInput'),
    attachPreview: document.getElementById('attachPreview'),
    attachThumb: document.getElementById('attachThumb'),
    attachName: document.getElementById('attachName'),
    attachClearBtn: document.getElementById('attachClearBtn'),
    suggestions: document.getElementById('suggestions'),
    timerBanner: document.getElementById('timerBanner'),
    timerDisplay: document.getElementById('timerDisplay'),
    timerStopBtn: document.getElementById('timerStopBtn'),
    fileList: document.getElementById('fileList'),
    newFileBtn: document.getElementById('newFileBtn'),
    refreshFilesBtn: document.getElementById('refreshFilesBtn'),
    exportChatBtn: document.getElementById('exportChatBtn'),
    editorBox: document.getElementById('editorBox'),
    editorFileName: document.getElementById('editorFileName'),
    editorTextarea: document.getElementById('editorTextarea'),
    runJsBtn: document.getElementById('runJsBtn'),
    runOutput: document.getElementById('runOutput'),
    saveFileBtn: document.getElementById('saveFileBtn'),
    downloadFileBtn: document.getElementById('downloadFileBtn'),
    previewFileBtn: document.getElementById('previewFileBtn'),
    previewFrame: document.getElementById('previewFrame'),
    goalList: document.getElementById('goalList'),
    memoryForm: document.getElementById('memoryForm'),
    memoryInput: document.getElementById('memoryInput'),
    memoryList: document.getElementById('memoryList'),
    taskForm: document.getElementById('taskForm'),
    taskInput: document.getElementById('taskInput'),
    taskTimeInput: document.getElementById('taskTimeInput'),
    taskList: document.getElementById('taskList'),
    noteForm: document.getElementById('noteForm'),
    noteInput: document.getElementById('noteInput'),
    noteList: document.getElementById('noteList'),
    deleteAllDataBtn: document.getElementById('deleteAllDataBtn'),
    plansGrid: document.getElementById('plansGrid'),
    currentPlanInfo: document.getElementById('currentPlanInfo')
  };

  const todayKey = () => new Date().toISOString().slice(0, 10);
  const saveSessions = () => localStorage.setItem('vyoma_sessions', JSON.stringify(state.sessions.slice(0, 20)));
  const saveTasks = () => localStorage.setItem('vyoma_tasks', JSON.stringify(state.tasks));
  const saveNotes = () => localStorage.setItem('vyoma_notes', JSON.stringify(state.notes));
  const saveGoals = () => localStorage.setItem('vyoma_goals', JSON.stringify(state.goals));
  const saveMemory = () => localStorage.setItem('vyoma_memory', JSON.stringify(state.memory));

  const applyTheme = (themeId) => {
    const found = THEMES.find((t) => t.id === themeId) || THEMES[0];
    state.theme = found.id;
    document.body.setAttribute('data-theme', found.id);
    els.themeBtn.textContent = found.icon;
    localStorage.setItem('vyoma_theme', found.id);
  };
  applyTheme(state.theme);
  els.themeBtn.addEventListener('click', () => {
    const idx = THEMES.findIndex((t) => t.id === state.theme);
    applyTheme(THEMES[(idx + 1) % THEMES.length].id);
  });

  const awardXp = (amount = 10) => {
    const t = todayKey();
    if (state.stats.lastDay !== t) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      state.stats.streak = state.stats.lastDay === yesterday ? state.stats.streak + 1 : 1;
      state.stats.lastDay = t;
    }
    state.stats.xp += amount;
    localStorage.setItem('vyoma_stats', JSON.stringify(state.stats));
    renderXp();
  };
  const renderXp = () => (els.xpBadge.textContent = `🔥 ${state.stats.streak}d • ${state.stats.xp} XP`);

  const getTodayCount = () => (state.usage.date === todayKey() ? state.usage.count : 0);
  const incrementUsage = () => {
    const t = todayKey();
    state.usage = { date: t, count: state.usage.date === t ? state.usage.count + 1 : 1 };
    localStorage.setItem('vyoma_usage', JSON.stringify(state.usage));
    updatePlanBanner();
  };

  const formatTime = (sec) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  const updatePlanBanner = () => {
    const limitLabel = state.plan.dailyLimit >= 9999 ? 'Unlimited' : `${getTodayCount()} / ${state.plan.dailyLimit}`;
    els.currentPlanInfo.textContent = `Active Plan: ${state.plan.name} (${limitLabel} commands today)`;
  };

  fetch('/api/status')
    .then((r) => r.json())
    .then((data) => {
      els.statusSubtitle.textContent = data.geminiConfigured
        ? `Online • ${data.model}`
        : 'Demo Mode • Add GEMINI_API_KEY';
    })
    .catch(() => (els.statusSubtitle.textContent = 'Offline Mode'));

  // Multi-Chat Session Rendering
  const renderSessions = () => {
    els.sessionSelect.innerHTML = '';
    state.sessions.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = `💬 ${s.title}`;
      opt.selected = s.id === state.activeSessionId;
      els.sessionSelect.appendChild(opt);
    });
  };

  const renderActiveChat = () => {
    const session = getActiveSession();
    els.chatMessages.innerHTML = '';
    (session.messages || []).forEach((m) => appendBubble(m.role, m.text, m.actions || []));
    els.suggestions.classList.toggle('hidden', (session.messages || []).length > 1);
  };

  els.sessionSelect.addEventListener('change', (e) => {
    state.activeSessionId = e.target.value;
    renderActiveChat();
  });

  els.newChatBtn.addEventListener('click', () => {
    const s = makeSession(`Chat ${state.sessions.length + 1}`);
    state.sessions.unshift(s);
    state.activeSessionId = s.id;
    saveSessions();
    renderSessions();
    renderActiveChat();
  });

  const switchTab = (tab) => {
    document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${tab}`));
    els.chatForm.classList.toggle('hidden', tab !== 'chat');
    if (tab !== 'chat') els.attachPreview.classList.add('hidden');
    else if (state.attachment) els.attachPreview.classList.remove('hidden');
    if (tab === 'studio') loadWorkspaceFiles();
  };

  // Studio / Workspace
  const loadWorkspaceFiles = async () => {
    try {
      const res = await fetch('/api/workspace/files');
      const data = await res.json();
      els.fileList.innerHTML = '';
      if (!data.files?.length) {
        els.fileList.innerHTML = '<div class="item-card"><span style="color:var(--muted)">No files yet. Ask VYOMA in Coder Mode to build an HTML or JS file!</span></div>';
        return;
      }
      data.files.forEach((f) => {
        const row = document.createElement('div');
        row.className = 'item-card';
        row.innerHTML = `<div><strong>📄 ${f.name}</strong><small>${f.size} bytes</small></div>`;
        const btns = document.createElement('div');
        btns.style.cssText = 'display:flex;gap:6px';
        const openBtn = document.createElement('button');
        openBtn.className = 'chip-btn';
        openBtn.textContent = 'Open';
        openBtn.addEventListener('click', () => openWorkspaceFile(f.name));
        const delBtn = document.createElement('button');
        delBtn.className = 'chip-btn';
        delBtn.textContent = '🗑️';
        delBtn.addEventListener('click', async () => {
          await fetch(`/api/workspace/delete?name=${encodeURIComponent(f.name)}`, { method: 'DELETE' });
          if (state.activeFile === f.name) els.editorBox.classList.add('hidden');
          loadWorkspaceFiles();
        });
        btns.append(openBtn, delBtn);
        row.appendChild(btns);
        els.fileList.appendChild(row);
      });
    } catch {
      els.fileList.innerHTML = '<div class="item-card">Could not load workspace files.</div>';
    }
  };

  const openWorkspaceFile = async (name) => {
    const res = await fetch(`/api/workspace/read?name=${encodeURIComponent(name)}`);
    const data = await res.json();
    if (!res.ok) return;
    state.activeFile = data.name;
    els.editorFileName.textContent = data.name;
    els.editorTextarea.value = data.content;
    els.editorBox.classList.remove('hidden');
    els.previewFrame.classList.add('hidden');
    els.runOutput.classList.add('hidden');
    const lower = data.name.toLowerCase();
    els.previewFileBtn.classList.toggle('hidden', !lower.endsWith('.html'));
    els.runJsBtn.classList.toggle('hidden', !lower.endsWith('.js'));
  };

  els.newFileBtn.addEventListener('click', async () => {
    const name = prompt('Enter filename (e.g. demo.js, index.html, notes.md):');
    if (!name) return;
    await fetch('/api/workspace/write', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, content: '' })
    });
    await loadWorkspaceFiles();
    openWorkspaceFile(name);
  });

  els.refreshFilesBtn.addEventListener('click', loadWorkspaceFiles);

  els.exportChatBtn.addEventListener('click', () => {
    const session = getActiveSession();
    const md = session.messages.map((m) => `### ${m.role === 'user' ? 'You' : 'VYOMA'}\n${m.text}\n`).join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vyoma-${session.title.replace(/\s+/g, '-').toLowerCase()}.md`;
    a.click();
  });

  els.saveFileBtn.addEventListener('click', async () => {
    if (!state.activeFile) return;
    await fetch('/api/workspace/write', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: state.activeFile, content: els.editorTextarea.value })
    });
    loadWorkspaceFiles();
    els.saveFileBtn.textContent = 'Saved ✅';
    setTimeout(() => (els.saveFileBtn.textContent = 'Save'), 1200);
  });

  els.runJsBtn.addEventListener('click', async () => {
    els.runOutput.classList.remove('hidden');
    els.runOutput.textContent = 'Running in sandbox...';
    try {
      const r = await fetch('/api/tools/run-js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: els.editorTextarea.value })
      });
      const data = await r.json();
      const out = [];
      if (data.logs?.length) out.push(...data.logs);
      if (data.result !== null && data.result !== undefined) out.push(`→ ${data.result}`);
      if (data.error) out.push(`ERROR: ${data.error}`);
      els.runOutput.textContent = out.length ? out.join('\n') : '(Finished with no output)';
      awardXp(5);
    } catch (e) {
      els.runOutput.textContent = `ERROR: ${e.message}`;
    }
  });

  els.downloadFileBtn.addEventListener('click', () => {
    if (!state.activeFile) return;
    const blob = new Blob([els.editorTextarea.value], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = state.activeFile.split('/').pop();
    a.click();
  });

  els.previewFileBtn.addEventListener('click', async () => {
    if (!state.activeFile) return;
    await fetch('/api/workspace/write', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: state.activeFile, content: els.editorTextarea.value })
    });
    els.previewFrame.src = `/preview/${state.activeFile}?t=${Date.now()}`;
    els.previewFrame.classList.remove('hidden');
  });

  // Delete All Data (Play Store requirement)
  els.deleteAllDataBtn.addEventListener('click', () => {
    if (!confirm('Delete all locally saved chats, notes, goals, reminders & memories?')) return;
    ['vyoma_sessions', 'vyoma_tasks', 'vyoma_notes', 'vyoma_goals', 'vyoma_memory', 'vyoma_stats'].forEach((k) =>
      localStorage.removeItem(k)
    );
    state.sessions = [makeSession()];
    state.activeSessionId = state.sessions[0].id;
    state.tasks = [];
    state.notes = [];
    state.goals = [];
    state.memory = [];
    state.stats = { xp: 0, streak: 1, lastDay: '' };
    renderSessions();
    renderActiveChat();
    renderTasks();
    renderNotes();
    renderGoals();
    renderMemory();
    renderXp();
    alert('All local data deleted.');
  });

  // Goals & Memory
  const renderGoals = () => {
    els.goalList.innerHTML = state.goals.length
      ? ''
      : '<div class="item-card"><span style="color:var(--muted)">No goals yet. Ask VYOMA for a 30-day roadmap!</span></div>';
    state.goals.forEach((goal) => {
      const doneCount = goal.steps.filter((s) => s.done).length;
      const pct = goal.steps.length ? Math.round((doneCount / goal.steps.length) * 100) : 0;
      const card = document.createElement('div');
      card.className = 'goal-card';
      const head = document.createElement('div');
      head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px';
      head.innerHTML = `<strong>${goal.title} (${pct}%)</strong>`;
      const delBtn = document.createElement('button');
      delBtn.className = 'chip-btn';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        state.goals = state.goals.filter((g) => g.id !== goal.id);
        saveGoals();
        renderGoals();
      });
      head.appendChild(delBtn);
      card.appendChild(head);
      const bar = document.createElement('div');
      bar.className = 'goal-bar';
      bar.innerHTML = `<div class="goal-fill" style="width:${pct}%"></div>`;
      card.appendChild(bar);
      goal.steps.forEach((step, idx) => {
        const label = document.createElement('label');
        label.className = 'goal-step';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = step.done;
        cb.addEventListener('change', () => {
          goal.steps[idx].done = cb.checked;
          if (cb.checked) awardXp(15);
          saveGoals();
          renderGoals();
        });
        const span = document.createElement('span');
        span.textContent = step.text;
        if (step.done) span.style.textDecoration = 'line-through';
        label.append(cb, span);
        card.appendChild(label);
      });
      els.goalList.appendChild(card);
    });
  };

  const renderMemory = () => {
    els.memoryList.innerHTML = state.memory.length
      ? ''
      : '<div class="item-card"><span style="color:var(--muted)">No saved memories yet.</span></div>';
    state.memory.forEach((mem, idx) => {
      const row = document.createElement('div');
      row.className = 'item-card';
      row.innerHTML = `<span>🧠 ${mem}</span>`;
      const btn = document.createElement('button');
      btn.className = 'chip-btn';
      btn.textContent = 'Forget';
      btn.addEventListener('click', () => {
        state.memory.splice(idx, 1);
        saveMemory();
        renderMemory();
      });
      row.appendChild(btn);
      els.memoryList.appendChild(row);
    });
  };

  els.memoryForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = els.memoryInput.value.trim();
    if (!val) return;
    state.memory.unshift(val);
    els.memoryInput.value = '';
    saveMemory();
    renderMemory();
    awardXp(5);
  });

  // Razorpay Subscription Plans with Server-Side Order & Signature Verification
  const loadRazorpaySdk = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });

  const buyPlan = async (plan) => {
    if (plan.price <= 0) return;
    const ok = await loadRazorpaySdk();
    if (!ok || !window.Razorpay) {
      alert('Razorpay SDK could not load. Please check your internet connection.');
      return;
    }

    let orderData = null;
    try {
      const oRes = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: plan.id })
      });
      orderData = await oRes.json();
    } catch {}

    const rzp = new window.Razorpay({
      key: orderData?.keyId || state.razorpayKeyId,
      amount: orderData?.amount || Math.round(Number(plan.price) * 100),
      currency: orderData?.currency || 'INR',
      ...(orderData?.orderId ? { order_id: orderData.orderId } : {}),
      name: 'VYOMA AI Agent',
      description: `${plan.name} Subscription (${plan.period})`,
      handler: async (response) => {
        try {
          const vRes = await fetch('/api/payment/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...response, planId: plan.id })
          });
          const verified = await vRes.json();
          if (!verified.verified) {
            alert('Payment verification failed. Please contact support.');
            return;
          }
          state.plan = {
            id: plan.id,
            name: plan.name,
            dailyLimit: plan.dailyLimit,
            paymentId: response.razorpay_payment_id,
            mode: verified.mode,
            activatedAt: new Date().toISOString()
          };
          localStorage.setItem('vyoma_plan', JSON.stringify(state.plan));
          updatePlanBanner();
          renderPlans();
          addMessage('assistant', `🎉 ${plan.name} activated! Payment ID: ${response.razorpay_payment_id}`);
        } catch (e) {
          alert(`Verification error: ${e.message}`);
        }
      },
      theme: { color: '#06b6d4' }
    });
    rzp.open();
  };

  const renderPlans = () => {
    els.plansGrid.innerHTML = '';
    state.plans.forEach((plan) => {
      const isActive = state.plan.id === plan.id;
      const card = document.createElement('div');
      card.className = `plan-card${isActive ? ' active-plan' : ''}`;
      card.innerHTML = `
        <div class="plan-top">
          <strong>${plan.name}</strong>
          <span class="plan-badge">${isActive ? 'Active ✅' : plan.badge}</span>
        </div>
        <div class="plan-price">${plan.price === 0 ? 'Free' : `₹${plan.price}`} <small>${plan.price === 0 ? '' : `/ ${plan.period}`}</small></div>
        <ul class="plan-features">${plan.features.map((f) => `<li>✓ ${f}</li>`).join('')}</ul>
      `;
      if (plan.price > 0) {
        const btn = document.createElement('button');
        btn.className = 'primary-btn';
        btn.style.padding = '10px 14px';
        btn.textContent = isActive ? 'Renew with Razorpay' : `Upgrade • ₹${plan.price}`;
        btn.addEventListener('click', () => buyPlan(plan));
        card.appendChild(btn);
      }
      els.plansGrid.appendChild(card);
    });
  };

  fetch('/api/plans')
    .then((r) => r.json())
    .then((data) => {
      if (data.razorpayKeyId) state.razorpayKeyId = data.razorpayKeyId;
      state.plans = Array.isArray(data.plans) ? data.plans : [];
      updatePlanBanner();
      renderPlans();
    })
    .catch(() => {});

  // Image + PDF + Text/Code Attachment
  els.attachBtn.addEventListener('click', () => els.attachFileInput.click());
  els.attachFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf';
    if (isImage || isPdf) {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result);
        state.attachment = {
          kind: isImage ? 'image' : 'pdf',
          base64: dataUrl.split(',')[1],
          mimeType: file.type,
          name: file.name
        };
        if (isImage) {
          els.attachThumb.src = dataUrl;
          els.attachThumb.classList.remove('hidden');
        } else {
          els.attachThumb.classList.add('hidden');
        }
        els.attachName.textContent = `${isPdf ? '📄 ' : ''}${file.name}`;
        els.attachPreview.classList.remove('hidden');
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        state.attachment = {
          kind: 'text',
          textContent: String(reader.result).slice(0, 10000),
          name: file.name
        };
        els.attachThumb.classList.add('hidden');
        els.attachName.textContent = `📝 ${file.name}`;
        els.attachPreview.classList.remove('hidden');
      };
      reader.readAsText(file);
    }
  });

  els.attachClearBtn.addEventListener('click', () => {
    state.attachment = null;
    els.attachFileInput.value = '';
    els.attachPreview.classList.add('hidden');
  });

  const speak = (text) => {
    if (!state.ttsEnabled || !('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.slice(0, 260));
      utter.lang = state.lang;
      utter.rate = 1.02;
      window.speechSynthesis.speak(utter);
    } catch {}
  };

  const startTimer = (seconds) => {
    const secs = Math.max(5, Number(seconds) || 300);
    clearInterval(state.timerInterval);
    state.timerRemaining = secs;
    els.timerDisplay.textContent = formatTime(state.timerRemaining);
    els.timerBanner.classList.remove('hidden');
    state.timerInterval = setInterval(() => {
      state.timerRemaining -= 1;
      els.timerDisplay.textContent = formatTime(Math.max(0, state.timerRemaining));
      if (state.timerRemaining <= 0) {
        clearInterval(state.timerInterval);
        els.timerBanner.classList.add('hidden');
        speak('Timer finished!');
        addMessage('assistant', '⏰ Timer finished!');
      }
    }, 1000);
  };
  els.timerStopBtn.addEventListener('click', () => {
    clearInterval(state.timerInterval);
    els.timerBanner.classList.add('hidden');
  });

  const executeAction = (action) => {
    const native = window.JarvisAndroid;
    const type = action.type;
    const value = String(action.value || '').trim();
    const extra = String(action.extra || '').trim();
    if (type === 'call_number') {
      const url = `tel:${value.replace(/\s+/g, '')}`;
      if (native?.openUrl) native.openUrl(url);
      else window.location.href = url;
    } else if (type === 'whatsapp') {
      const phone = value.replace(/[^\d]/g, '');
      window.open(phone ? `https://wa.me/${phone}?text=${encodeURIComponent(extra || 'Hi!')}` : `https://wa.me/?text=${encodeURIComponent(extra || 'Hi!')}`, '_blank', 'noopener');
    } else if (type === 'open_maps') {
      window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(value || 'Pune')}`, '_blank', 'noopener');
    } else if (type === 'web_search') {
      window.open(`https://www.google.com/search?q=${encodeURIComponent(value)}`, '_blank', 'noopener');
    } else if (type === 'compose_email') {
      window.location.href = `mailto:${encodeURIComponent(value)}?subject=${encodeURIComponent(extra || 'Message from VYOMA')}`;
    } else if (type === 'open_url' && (value.startsWith('http://') || value.startsWith('https://'))) {
      window.open(value, '_blank', 'noopener');
    } else if (type === 'set_timer') startTimer(Number(value) || 300);
    else if (type === 'write_file') {
      switchTab('studio');
      openWorkspaceFile(value);
    } else if (type === 'list_files') switchTab('studio');
    else if (type === 'create_goal' || type === 'save_memory') switchTab('notes');
    else if (type === 'add_note') {
      state.notes.unshift({ id: Date.now(), text: value, createdAt: new Date().toLocaleString() });
      saveNotes();
      renderNotes();
    } else if (type === 'add_reminder') {
      state.tasks.unshift({ id: Date.now(), text: value, time: extra || 'Today', done: false });
      saveTasks();
      renderTasks();
    }
  };

  const appendBubble = (role, text, actions = []) => {
    const bubble = document.createElement('div');
    bubble.className = `msg ${role}`;
    bubble.textContent = text;
    if (Array.isArray(actions) && actions.length > 0) {
      const actionsRow = document.createElement('div');
      actionsRow.className = 'msg-actions';
      actions.forEach((act) => {
        const btn = document.createElement('button');
        btn.className = 'exec-btn';
        btn.textContent =
          act.type === 'write_file' ? `⚡ Open ${act.value}`
            : act.type === 'create_goal' ? '🎯 View Goal'
              : `▶ ${act.label || act.type}`;
        btn.addEventListener('click', () => executeAction(act));
        actionsRow.appendChild(btn);
      });
      bubble.appendChild(actionsRow);
    }
    els.chatMessages.appendChild(bubble);
    document.getElementById('view-chat').scrollTop = document.getElementById('view-chat').scrollHeight;
  };

  const addMessage = (role, text, actions = []) => {
    const session = getActiveSession();
    session.messages.push({ role, text, actions });
    if (role === 'user' && session.messages.length === 2) {
      session.title = text.slice(0, 22) + (text.length > 22 ? '…' : '');
      renderSessions();
    }
    saveSessions();
    appendBubble(role, text, actions);
  };

  const sendMessage = async (rawText) => {
    const text = String(rawText || '').trim();
    const att = state.attachment;
    if (!text && !att) return;

    if (state.plan.dailyLimit < 9999 && getTodayCount() >= state.plan.dailyLimit) {
      addMessage('assistant', `💎 तुमची आजची ${state.plan.name} मर्यादा (${state.plan.dailyLimit} कमांड्स) पूर्ण झाली आहे. Unlimited वापरण्यासाठी Plans टॅबमधून Upgrade करा!`);
      return;
    }
    incrementUsage();
    awardXp(10);

    const session = getActiveSession();
    els.suggestions.classList.add('hidden');
    addMessage('user', att ? `📎 [${att.name}] ${text || 'Analyze this file'}` : text);
    els.chatInput.value = '';
    state.attachment = null;
    els.attachFileInput.value = '';
    els.attachPreview.classList.add('hidden');
    els.orbHero.classList.add('thinking');
    els.orbCaption.textContent = 'VYOMA v3.0 is thinking & acting...';

    const finalText =
      att?.kind === 'text' ? `${text || 'Analyze this file:'}\n\n--- ${att.name} ---\n${att.textContent}` : text;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: finalText,
          mode: state.mode,
          memory: state.memory,
          previousInteractionId: session.previousInteractionId,
          ...(att && (att.kind === 'image' || att.kind === 'pdf')
            ? { attachmentBase64: att.base64, attachmentMimeType: att.mimeType }
            : {})
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');

      if (data.interactionId) {
        session.previousInteractionId = data.interactionId;
        saveSessions();
      }
      const notes = [];
      if (data.savedFiles?.length) notes.push(`⚡ Studio: ${data.savedFiles.join(', ')}`);

      (data.actions || []).forEach((act) => {
        if (act.type === 'set_timer') startTimer(Number(act.value) || 300);
        if (act.type === 'add_note') {
          state.notes.unshift({ id: Date.now(), text: act.value, createdAt: new Date().toLocaleString() });
          saveNotes();
          renderNotes();
        }
        if (act.type === 'add_reminder') {
          state.tasks.unshift({ id: Date.now(), text: act.value, time: act.extra || 'Today', done: false });
          saveTasks();
          renderTasks();
        }
        if (act.type === 'create_goal' && act.value) {
          const steps = String(act.extra || '').split('|').map((s) => s.trim()).filter(Boolean).map((t) => ({ text: t, done: false }));
          state.goals.unshift({ id: Date.now(), title: act.value, steps: steps.length ? steps : [{ text: 'Start Step 1', done: false }] });
          saveGoals();
          renderGoals();
          notes.push(`🎯 Goal saved: ${act.value}`);
        }
        if (act.type === 'save_memory' && act.value && !state.memory.includes(act.value)) {
          state.memory.unshift(act.value);
          saveMemory();
          renderMemory();
          notes.push(`🧠 Remembered: ${act.value}`);
        }
      });

      addMessage('assistant', `${data.reply}${notes.length ? `\n\n${notes.join('\n')}` : ''}`, data.actions || []);
      speak(data.reply);
    } catch (err) {
      addMessage('assistant', `⚠️ Error: ${err.message}`);
    } finally {
      els.orbHero.classList.remove('thinking');
      els.orbCaption.textContent = 'Speak, attach a Photo/PDF, build apps, or plan a goal';
    }
  };

  // Voice Input
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  const startVoice = () => {
    if (!SpeechRecognition) return addMessage('assistant', 'Voice input not supported in this browser.');
    if (recognition) { recognition.stop(); recognition = null; return; }
    recognition = new SpeechRecognition();
    recognition.lang = state.lang;
    recognition.interimResults = false;
    els.orbHero.classList.add('listening');
    els.orbCaption.textContent = `Listening (${state.lang})...`;
    recognition.onresult = (e) => {
      const spoken = e.results?.[0]?.[0]?.transcript || '';
      if (spoken) sendMessage(spoken);
    };
    recognition.onerror = () => (els.orbCaption.textContent = 'Could not hear clearly. Tap again.');
    recognition.onend = () => { els.orbHero.classList.remove('listening'); recognition = null; };
    recognition.start();
  };

  const renderTasks = () => {
    els.taskList.innerHTML = state.tasks.length ? '' : '<div class="item-card"><span style="color:var(--muted)">No reminders yet.</span></div>';
    state.tasks.forEach((t) => {
      const row = document.createElement('div');
      row.className = 'item-card';
      row.innerHTML = `<div><strong>${t.done ? '✅ ' : '⏰ '}${t.text}</strong><small>${t.time || 'Anytime'}</small></div>`;
      const btn = document.createElement('button');
      btn.className = 'chip-btn';
      btn.textContent = t.done ? 'Delete' : 'Done';
      btn.addEventListener('click', () => {
        if (t.done) state.tasks = state.tasks.filter((x) => x.id !== t.id);
        else { t.done = true; awardXp(15); }
        saveTasks();
        renderTasks();
      });
      row.appendChild(btn);
      els.taskList.appendChild(row);
    });
  };

  const renderNotes = () => {
    els.noteList.innerHTML = state.notes.length ? '' : '<div class="item-card"><span style="color:var(--muted)">No notes saved yet.</span></div>';
    state.notes.forEach((n) => {
      const row = document.createElement('div');
      row.className = 'item-card';
      row.innerHTML = `<div><span>${n.text}</span><small>${n.createdAt}</small></div>`;
      const btn = document.createElement('button');
      btn.className = 'chip-btn';
      btn.textContent = 'Delete';
      btn.addEventListener('click', () => {
        state.notes = state.notes.filter((x) => x.id !== n.id);
        saveNotes();
        renderNotes();
      });
      row.appendChild(btn);
      els.noteList.appendChild(row);
    });
  };

  els.chatForm.addEventListener('submit', (e) => { e.preventDefault(); sendMessage(els.chatInput.value); });
  els.orbButton.addEventListener('click', startVoice);
  els.micBtn.addEventListener('click', startVoice);
  els.langSelect.addEventListener('change', (e) => (state.lang = e.target.value));
  els.ttsToggle.addEventListener('click', () => {
    state.ttsEnabled = !state.ttsEnabled;
    els.ttsToggle.classList.toggle('active', state.ttsEnabled);
    els.ttsToggle.textContent = state.ttsEnabled ? '🔊' : '🔇';
    if (!state.ttsEnabled && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  });
  document.querySelectorAll('.mode-pill').forEach((p) =>
    p.addEventListener('click', () => {
      document.querySelectorAll('.mode-pill').forEach((x) => x.classList.remove('active'));
      p.classList.add('active');
      state.mode = p.dataset.mode;
    })
  );
  document.querySelectorAll('.suggest-chip').forEach((c) => c.addEventListener('click', () => sendMessage(c.dataset.prompt)));
  document.querySelectorAll('.nav-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  document.querySelectorAll('.action-card').forEach((card) =>
    card.addEventListener('click', async () => {
      const kind = card.dataset.action;
      if (kind === 'search') {
        const q = prompt('Search the web with VYOMA:');
        if (!q) return;
        switchTab('chat');
        addMessage('user', `🔍 Search: ${q}`);
        try {
          const r = await fetch('/api/tools/web-search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q }) });
          const data = await r.json();
          addMessage('assistant', data.results?.length ? data.results.map((x) => `• ${x.snippet}`).join('\n') : 'No instant results found.', [{ type: 'web_search', label: `Open Google: ${q}`, value: q }]);
          awardXp(5);
        } catch (e) { addMessage('assistant', `⚠️ ${e.message}`); }
      } else if (kind === 'summarize') {
        const url = prompt('Paste webpage URL (https://...):');
        if (!url) return;
        switchTab('chat');
        try {
          const r = await fetch('/api/tools/fetch-url', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
          const data = await r.json();
          if (!r.ok) throw new Error(data.error);
          sendMessage(`Summarize this webpage (${url}) concisely in bullet points:\n\n${data.text}`);
        } catch (e) { addMessage('assistant', `⚠️ ${e.message}`); }
      } else if (kind === 'call') {
        const phone = prompt('Enter phone number:');
        if (phone) executeAction({ type: 'call_number', value: phone });
      } else if (kind === 'whatsapp') {
        const phone = prompt('Phone with country code (or leave blank):');
        const msg = prompt('Message:');
        if (msg !== null) executeAction({ type: 'whatsapp', value: phone || '', extra: msg });
      } else if (kind === 'maps') {
        const place = prompt('Where to navigate?');
        if (place) executeAction({ type: 'open_maps', value: place });
      } else if (kind === 'youtube') {
        const q = prompt('Search YouTube:');
        if (q) executeAction({ type: 'open_url', value: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` });
      } else if (kind === 'email') {
        const to = prompt('Recipient email:');
        const subject = prompt('Subject:');
        if (to) executeAction({ type: 'compose_email', value: to, extra: subject || '' });
      } else if (kind === 'timer') {
        const mins = prompt('Timer (minutes):', '25');
        if (mins && Number(mins) > 0) startTimer(Number(mins) * 60);
      }
    })
  );

  els.taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.tasks.unshift({ id: Date.now(), text: els.taskInput.value.trim(), time: els.taskTimeInput.value.trim() || 'Today', done: false });
    els.taskInput.value = '';
    els.taskTimeInput.value = '';
    saveTasks();
    renderTasks();
  });
  els.noteForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.notes.unshift({ id: Date.now(), text: els.noteInput.value.trim(), createdAt: new Date().toLocaleString() });
    els.noteInput.value = '';
    saveNotes();
    renderNotes();
  });

  renderXp();
  renderSessions();
  renderActiveChat();
  renderGoals();
  renderMemory();
  renderTasks();
  renderNotes();
})();
