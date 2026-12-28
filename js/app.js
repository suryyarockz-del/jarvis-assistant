import { APP_CONFIG } from './config.js';
import { I18N, hasTeluguScript } from './i18n.js';
import { store } from './store.js';
import { respondToUser, formatDuration } from './brain.js';
import { SpeechManager } from './speech.js';
import { ArcReactor } from './reactor.js';

const $ = (id) => document.getElementById(id);

const state = {
  settings: store.loadSettings(),
  messages: store.loadMessages(),
  notes: store.loadNotes(),
  timers: store.loadTimers(),
  mode: 'standby', // 'standby' | 'listening' | 'thinking' | 'speaking'
  telemetry: {
    online: navigator.onLine,
    battery: null,
    charging: false,
  },
  isSending: false,
  toastTimer: null,
  timerInterval: null,
};

const speech = new SpeechManager();
let reactor = null;

function t() {
  return I18N[state.settings.language] || I18N.en;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Minimal, XSS-safe markdown formatter supporting code blocks, inline code,
 * bold, italic, bullet lists, paragraphs, and https links.
 */
function renderSafeMarkdown(rawText) {
  const escaped = escapeHtml(rawText || '');
  const codeBlocks = [];
  let text = escaped.replace(/```([\s\S]*?)```/g, (_, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(`<pre><code>${code.trim()}</code></pre>`);
    return `@@CODEBLOCK_${idx}@@`;
  });

  const formatInline = (line) =>
    line
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  const lines = text.split('\n');
  const out = [];
  let inList = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      continue;
    }
    if (/^@@CODEBLOCK_(\d+)@@$/.test(line)) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push(line);
      continue;
    }
    if (/^[-*•]\s+/.test(line)) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${formatInline(line.replace(/^[-*•]\s+/, ''))}</li>`);
    } else {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      out.push(`<p>${formatInline(line)}</p>`);
    }
  }
  if (inList) out.push('</ul>');

  return out.join('').replace(/@@CODEBLOCK_(\d+)@@/g, (_, idx) => codeBlocks[Number(idx)] || '');
}

function showToast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('is-visible');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2800);
}

function setMode(mode) {
  state.mode = mode;
  document.body.dataset.state = mode;
  if (reactor) reactor.setState(mode);
  const dict = t();

  const labelMap = {
    standby: dict.statusStandby,
    listening: dict.statusListening,
    thinking: dict.statusThinking,
    speaking: dict.statusSpeaking,
  };
  const descMap = {
    standby: dict.statusDescStandby,
    listening: dict.statusDescListening,
    thinking: dict.statusDescThinking,
    speaking: dict.statusDescSpeaking,
  };

  $('reactorModeCode').textContent = labelMap[mode] || dict.statusStandby;
  $('reactorHint').textContent = mode === 'listening' || mode === 'speaking' ? dict.tapToStop : dict.tapToSpeak;
  $('reactorStatusLabel').textContent = `${APP_CONFIG.name} · ${labelMap[mode]}`;
  $('reactorStatusDesc').textContent = descMap[mode] || dict.statusDescStandby;
  $('mobileStateTitle').textContent = labelMap[mode] || dict.statusStandby;
  $('mobileStateSub').textContent = descMap[mode] || dict.statusDescStandby;
  $('brandSubText').textContent = `${dict.brandSub.split('·')[0].trim()} · ${labelMap[mode]}`;

  const micBtn = $('micBtn');
  micBtn.classList.toggle('is-listening', mode === 'listening');
  micBtn.setAttribute('aria-pressed', String(mode === 'listening'));

  const voiceBar = $('voiceLiveBar');
  if (mode === 'listening') {
    voiceBar.hidden = false;
    $('voiceLiveText').textContent = dict.voiceListening;
  } else {
    voiceBar.hidden = true;
  }
}

function applyGlow() {
  document.body.dataset.glow = state.settings.glowLevel || 'high';
}

function applyLocalization() {
  const lang = state.settings.language;
  const dict = t();
  document.documentElement.lang = lang;
  document.body.setAttribute('lang', lang);

  // Header language toggle
  $('langEnBtn').classList.toggle('active', lang === 'en');
  $('langTeBtn').classList.toggle('active', lang === 'te');
  $('langEnBtn').setAttribute('aria-pressed', String(lang === 'en'));
  $('langTeBtn').setAttribute('aria-pressed', String(lang === 'te'));

  // Telemetry labels
  $('telTimeKey').textContent = dict.telemetry.time;
  $('telLinkKey').textContent = dict.telemetry.link;
  $('telPowerKey').textContent = dict.telemetry.power;
  $('telLangKey').textContent = dict.telemetry.lang;
  $('telLangVal').textContent = lang === 'te' ? 'తెలుగు' : 'EN / TE';
  updateTelemetryDOM();

  // Protocols & Footer
  $('protocolsTitle').textContent = dict.protocolsTitle;
  $('protoBriefLabel').textContent = dict.protocols.brief;
  $('protoTimeLabel').textContent = dict.protocols.time;
  $('protoFocusLabel').textContent = dict.protocols.focus;
  $('protoNotesLabel').textContent = dict.protocols.notes;
  $('railFooterLabel').textContent = dict.footerLabel;

  // Input placeholder & voice stop
  $('chatInput').placeholder = dict.inputPlaceholder;
  $('voiceStopPill').textContent = dict.voiceStop;

  // Composer quick pills
  const pillRow = $('composerQuickRow');
  pillRow.innerHTML = '';
  dict.composerPills.forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quick-pill';
    btn.textContent = p.label;
    btn.addEventListener('click', () => handleSend(p.text));
    pillRow.appendChild(btn);
  });

  // Sheet headings & settings labels
  $('settingsSheetTitle').textContent = dict.sheets.settingsTitle;
  $('toolsSheetTitle').textContent = dict.sheets.toolsTitle;
  $('lblLangGroup').textContent = dict.sheets.langGroup;
  $('lblUiLang').textContent = dict.sheets.uiLang;
  $('lblAutoDetect').textContent = dict.sheets.autoDetect;
  $('lblAutoDetectDesc').textContent = dict.sheets.autoDetectDesc;
  $('lblUserName').textContent = dict.sheets.userName;
  $('userNameInput').placeholder = dict.sheets.userNamePh;
  $('lblVoiceGroup').textContent = dict.sheets.voiceGroup;
  $('lblAutoSpeak').textContent = dict.sheets.autoSpeak;
  $('lblAutoSpeakDesc').textContent = dict.sheets.autoSpeakDesc;
  $('lblChimes').textContent = dict.sheets.chimes;
  $('lblChimesDesc').textContent = dict.sheets.chimesDesc;
  $('lblVoiceEn').textContent = dict.sheets.voiceEn;
  $('lblVoiceTe').textContent = dict.sheets.voiceTe;
  $('lblRate').textContent = dict.sheets.rate;
  $('lblPitch').textContent = dict.sheets.pitch;
  $('testVoiceBtn').textContent = dict.sheets.testVoice;
  $('teVoiceNotice').textContent = dict.sheets.teVoiceMissing;
  $('lblDisplayGroup').textContent = dict.sheets.displayGroup;
  $('lblGlow').textContent = dict.sheets.glowLabel;
  $('optGlowHigh').textContent = dict.sheets.glowHigh;
  $('optGlowLow').textContent = dict.sheets.glowLow;
  $('lblApiGroup').textContent = dict.sheets.apiGroup;
  $('lblApiDesc').textContent = dict.sheets.apiDesc;
  $('lblApiEndpoint').textContent = dict.sheets.apiEndpoint;
  $('lblApiKey').textContent = dict.sheets.apiKey;
  $('lblApiModel').textContent = dict.sheets.apiModel;
  $('saveSettingsBtn').textContent = dict.sheets.saveSettings;
  $('lblDataGroup').textContent = dict.sheets.dataGroup;
  $('exportChatBtn').textContent = dict.sheets.exportChat;
  $('clearChatBtn').textContent = dict.sheets.clearChat;
  $('lblNotesGroup').textContent = dict.sheets.notesGroup;
  $('newNoteInput').placeholder = dict.sheets.addNotePh;
  $('addNoteBtn').textContent = dict.sheets.addNoteBtn;
  $('lblCommandsGroup').textContent = dict.sheets.commandsGroup;

  // Rebuild dynamic sections
  setMode(state.mode);
  renderChatStream();
  renderNotesList();
  renderCommandExamples();
  populateVoiceSelectors();
}

function updateClock() {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const shortTime = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  $('telTimeVal').textContent = timeStr;
  $('mobileClock').textContent = shortTime;
}

function updateTelemetryDOM() {
  const dict = t();
  state.telemetry.online = navigator.onLine;
  const linkEl = $('telLinkVal');
  linkEl.textContent = state.telemetry.online ? dict.telemetry.online : dict.telemetry.offline;
  linkEl.style.color = state.telemetry.online ? 'var(--status-ok)' : 'var(--status-warn)';

  const powerEl = $('telPowerVal');
  if (state.telemetry.battery != null) {
    powerEl.textContent = `${state.telemetry.battery}%${state.telemetry.charging ? ' · ' + dict.telemetry.charging : ''}`;
  } else {
    powerEl.textContent = dict.telemetry.na;
  }
}

async function initBatteryTelemetry() {
  if (!navigator.getBattery) return;
  try {
    const bat = await navigator.getBattery();
    const sync = () => {
      state.telemetry.battery = Math.round(bat.level * 100);
      state.telemetry.charging = Boolean(bat.charging);
      updateTelemetryDOM();
    };
    sync();
    bat.addEventListener('levelchange', sync);
    bat.addEventListener('chargingchange', sync);
  } catch {
    // Not supported on some browsers
  }
}

function buildWelcomeElement() {
  const dict = t();
  const wrap = document.createElement('section');
  wrap.className = 'welcome-banner';
  wrap.setAttribute('aria-label', 'Welcome');

  const eyebrow = document.createElement('div');
  eyebrow.className = 'welcome-eyebrow';
  eyebrow.textContent = dict.welcomeEyebrow;

  const h1 = document.createElement('h1');
  h1.className = 'welcome-heading';
  h1.textContent = dict.welcomeTitle;

  const p = document.createElement('p');
  p.className = 'welcome-text';
  p.textContent = dict.welcomeBody;

  const chipGrid = document.createElement('div');
  chipGrid.className = 'chip-grid';
  dict.quickChips.forEach((chip) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'prompt-chip';
    btn.textContent = chip.label;
    btn.addEventListener('click', () => handleSend(chip.text));
    chipGrid.appendChild(btn);
  });

  wrap.append(eyebrow, h1, p, chipGrid);
  return wrap;
}

function formatMsgTime(ts) {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function createMessageRow(msg) {
  const dict = t();
  const row = document.createElement('article');
  row.className = `msg-row ${msg.role === 'user' ? 'is-user' : 'is-ai'}`;

  if (msg.role !== 'user') {
    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = 'JV';
    row.appendChild(avatar);
  }

  const wrap = document.createElement('div');
  wrap.className = 'msg-bubble-wrap';

  const bubble = document.createElement('div');
  const isTelugu = msg.lang === 'te' || hasTeluguScript(msg.text);
  bubble.className = `msg-bubble ${isTelugu ? 'lang-te' : ''}`;
  bubble.innerHTML = renderSafeMarkdown(msg.text);

  const meta = document.createElement('div');
  meta.className = 'msg-meta';

  const time = document.createElement('span');
  time.textContent = formatMsgTime(msg.ts);
  meta.appendChild(time);

  const langTag = document.createElement('span');
  langTag.className = 'msg-lang-tag';
  langTag.textContent = isTelugu ? 'TE' : 'EN';
  meta.appendChild(langTag);

  if (msg.role !== 'user') {
    const speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'msg-action-btn';
    speakBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>' +
      `<span>${escapeHtml(dict.speak)}</span>`;
    speakBtn.addEventListener('click', () => {
      if (state.mode === 'speaking') {
        speech.stopSpeaking();
        setMode('standby');
        return;
      }
      speakText(msg.text, isTelugu ? 'te' : 'en');
    });
    meta.appendChild(speakBtn);

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'msg-action-btn';
    copyBtn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>' +
      `<span>${escapeHtml(dict.copy)}</span>`;
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(msg.text);
        showToast(dict.copied);
      } catch {
        showToast(dict.copied);
      }
    });
    meta.appendChild(copyBtn);
  }

  wrap.append(bubble, meta);
  row.appendChild(wrap);
  return row;
}

function renderChatStream() {
  const stream = $('chatStream');
  stream.innerHTML = '';
  stream.appendChild(buildWelcomeElement());
  state.messages.forEach((m) => stream.appendChild(createMessageRow(m)));
  stream.scrollTop = stream.scrollHeight;
}

function appendThinkingBubble() {
  const stream = $('chatStream');
  const row = document.createElement('article');
  row.className = 'msg-row is-ai';
  row.id = 'thinkingRow';

  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar';
  avatar.textContent = 'JV';

  const wrap = document.createElement('div');
  wrap.className = 'msg-bubble-wrap';

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  bubble.innerHTML = '<div class="thinking-dots" aria-label="Thinking"><span></span><span></span><span></span></div>';

  wrap.appendChild(bubble);
  row.append(avatar, wrap);
  stream.appendChild(row);
  stream.scrollTop = stream.scrollHeight;
}

function removeThinkingBubble() {
  const el = $('thinkingRow');
  if (el) el.remove();
}

function speakText(text, lang) {
  speech.speak(text, lang, state.settings, {
    onStart: () => setMode('speaking'),
    onEnd: () => {
      if (state.mode === 'speaking') setMode('standby');
    },
  });
}

function addNote(text) {
  const clean = (text || '').trim();
  if (!clean) return;
  state.notes.unshift({
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text: clean,
    ts: Date.now(),
  });
  store.saveNotes(state.notes);
  renderNotesList();
  updateNotesBadge();
}

function deleteNote(id) {
  state.notes = state.notes.filter((n) => n.id !== id);
  store.saveNotes(state.notes);
  renderNotesList();
  updateNotesBadge();
  showToast(t().noteDeleted);
}

function updateNotesBadge() {
  const badge = $('notesBadge');
  const count = state.notes.length;
  badge.textContent = String(count);
  badge.hidden = count === 0;
}

function renderNotesList() {
  const container = $('notesList');
  const dict = t();
  container.innerHTML = '';
  if (!state.notes.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = dict.notesEmpty;
    container.appendChild(empty);
    return;
  }
  state.notes.forEach((n) => {
    const item = document.createElement('div');
    item.className = 'note-item';
    const info = document.createElement('div');
    const body = document.createElement('div');
    body.className = `note-item-body ${hasTeluguScript(n.text) ? 'lang-te' : ''}`;
    body.textContent = n.text;
    const ts = document.createElement('div');
    ts.className = 'note-item-time';
    ts.textContent = new Date(n.ts).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    info.append(body, ts);

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'note-del-btn';
    del.setAttribute('aria-label', 'Delete note');
    del.textContent = '✕';
    del.addEventListener('click', () => deleteNote(n.id));

    item.append(info, del);
    container.appendChild(item);
  });
}

function renderCommandExamples() {
  const list = $('commandExamples');
  list.innerHTML = '';
  t().examples.forEach((ex) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'cmd-example';
    card.innerHTML = `<span class="cmd-en">${escapeHtml(ex.en)}</span><span class="cmd-te">${escapeHtml(ex.te)}</span>`;
    card.addEventListener('click', () => {
      closeSheets();
      handleSend(ex.send);
    });
    list.appendChild(card);
  });
}

function startTimer(seconds, label) {
  const timer = {
    id: `t_${Date.now()}`,
    label,
    endsAt: Date.now() + seconds * 1000,
    lang: state.settings.language,
  };
  state.timers = [timer]; // Keep focus on the active primary timer cleanly
  store.saveTimers(state.timers);
  syncTimerUI();
}

function cancelTimers() {
  state.timers = [];
  store.saveTimers(state.timers);
  syncTimerUI();
}

function formatMMSS(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function syncTimerUI() {
  const card = $('activeTimerCard');
  if (!state.timers.length) {
    card.hidden = true;
    return;
  }
  const active = state.timers[0];
  const remaining = Math.max(0, Math.ceil((active.endsAt - Date.now()) / 1000));
  if (remaining <= 0) {
    state.timers = [];
    store.saveTimers(state.timers);
    card.hidden = true;
    onTimerComplete(active);
    return;
  }
  card.hidden = false;
  $('activeTimerLabel').textContent = active.label;
  $('activeTimerTime').textContent = formatMMSS(remaining);
  $('cancelTimerBtn').textContent = t().timerCancel;
}

function onTimerComplete(timer) {
  const lang = timer.lang || state.settings.language;
  speech.playChime('timer', state.settings.chimes);
  const doneMsg =
    lang === 'te'
      ? `**టైమర్ పూర్తయింది.** మీరు సెట్ చేసిన ${timer.label} సమయం ముగిసింది.`
      : `**Timer complete.** Your ${timer.label} countdown has concluded.`;

  const aiMsg = {
    role: 'ai',
    text: doneMsg,
    lang,
    ts: Date.now(),
  };
  state.messages.push(aiMsg);
  store.saveMessages(state.messages);
  $('chatStream').appendChild(createMessageRow(aiMsg));
  $('chatStream').scrollTop = $('chatStream').scrollHeight;
  showToast(`${t().timerDonePrefix}: ${timer.label}`);
  if (state.settings.autoSpeak) {
    speakText(doneMsg, lang);
  }
}

async function handleSend(textOverride) {
  const input = $('chatInput');
  const raw = (textOverride !== undefined ? textOverride : input.value).trim();
  if (!raw || state.isSending) return;

  if (textOverride === undefined) {
    input.value = '';
    autoResizeInput();
  }

  speech.stopSpeaking();
  speech.stopListening();

  state.isSending = true;
  const userMsg = {
    role: 'user',
    text: raw,
    lang: hasTeluguScript(raw) ? 'te' : state.settings.language,
    ts: Date.now(),
  };
  state.messages.push(userMsg);
  store.saveMessages(state.messages);

  const stream = $('chatStream');
  stream.appendChild(createMessageRow(userMsg));
  stream.scrollTop = stream.scrollHeight;

  setMode('thinking');
  appendThinkingBubble();

  try {
    const result = await respondToUser(raw, {
      settings: state.settings,
      notes: state.notes,
      telemetry: state.telemetry,
      history: state.messages.slice(-10),
    });

    removeThinkingBubble();

    if (result.action?.type === 'add_note') {
      addNote(result.action.text);
    } else if (result.action?.type === 'start_timer') {
      startTimer(result.action.seconds, result.action.label || formatDuration(result.action.seconds, result.lang));
    }

    if (result.switchUiLang && result.switchUiLang !== state.settings.language) {
      state.settings.language = result.switchUiLang;
      store.saveSettings(state.settings);
      applyLocalization();
    }

    const aiMsg = {
      role: 'ai',
      text: result.reply,
      lang: result.lang || state.settings.language,
      ts: Date.now(),
    };
    state.messages.push(aiMsg);
    store.saveMessages(state.messages);
    stream.appendChild(createMessageRow(aiMsg));
    stream.scrollTop = stream.scrollHeight;

    if (state.settings.autoSpeak) {
      speakText(aiMsg.text, aiMsg.lang);
    } else {
      speech.playChime('reply', state.settings.chimes);
      setMode('standby');
    }
  } finally {
    state.isSending = false;
  }
}

function toggleVoiceInput() {
  if (state.mode === 'speaking') {
    speech.stopSpeaking();
    setMode('standby');
    return;
  }
  if (state.mode === 'listening') {
    speech.stopListening();
    setMode('standby');
    return;
  }
  const dict = t();
  speech.playChime('listen', state.settings.chimes);
  const started = speech.startListening(state.settings.language, {
    onStart: () => setMode('listening'),
    onInterim: (transcript) => {
      $('voiceLiveText').textContent = transcript || dict.voiceListening;
    },
    onError: (errKey) => {
      setMode('standby');
      showToast(dict.voiceErrors[errKey] || dict.voiceErrors.generic);
    },
    onEnd: (finalText) => {
      setMode('standby');
      if (finalText) {
        handleSend(finalText);
      }
    },
  });
  if (!started) {
    setMode('standby');
  }
}

function autoResizeInput() {
  const input = $('chatInput');
  input.style.height = 'auto';
  input.style.height = `${Math.min(120, input.scrollHeight)}px`;
  $('sendBtn').disabled = !input.value.trim();
}

function populateVoiceSelectors() {
  const enSel = $('voiceEnSelect');
  const teSel = $('voiceTeSelect');
  const dict = t();
  const enVoices = speech.getVoicesForLang('en');
  const teVoices = speech.getVoicesForLang('te');

  enSel.innerHTML = `<option value="">${escapeHtml(dict.sheets.voiceAuto)}</option>`;
  enVoices.forEach((v) => {
    const opt = document.createElement('option');
    opt.value = v.voiceURI;
    opt.textContent = `${v.name} (${v.lang})`;
    enSel.appendChild(opt);
  });
  enSel.value = state.settings.voiceEnURI || '';

  teSel.innerHTML = `<option value="">${escapeHtml(dict.sheets.voiceAuto)}</option>`;
  teVoices.forEach((v) => {
    const opt = document.createElement('option');
    opt.value = v.voiceURI;
    opt.textContent = `${v.name} (${v.lang})`;
    teSel.appendChild(opt);
  });
  teSel.value = state.settings.voiceTeURI || '';

  $('teVoiceNotice').hidden = teVoices.length > 0;
}

function syncSettingsForm() {
  const s = state.settings;
  $('uiLangSelect').value = s.language;
  $('autoDetectToggle').checked = Boolean(s.autoDetectLang);
  $('userNameInput').value = s.userName || '';
  $('autoSpeakToggle').checked = Boolean(s.autoSpeak);
  $('chimesToggle').checked = Boolean(s.chimes);
  $('rateRange').value = String(s.speechRate);
  $('rateVal').textContent = `${Number(s.speechRate).toFixed(2)}×`;
  $('pitchRange').value = String(s.speechPitch);
  $('pitchVal').textContent = Number(s.speechPitch).toFixed(2);
  $('glowSelect').value = s.glowLevel || 'high';
  $('apiEndpointInput').value = s.apiEndpoint || '';
  $('apiKeyInput').value = s.apiKey || '';
  $('apiModelInput').value = s.apiModel || 'gpt-4o-mini';
  populateVoiceSelectors();
}

function openSheet(sheetId) {
  closeSheets();
  if (sheetId === 'settingsSheet') syncSettingsForm();
  if (sheetId === 'toolsSheet') {
    renderNotesList();
    renderCommandExamples();
  }
  $('sheetBackdrop').classList.add('is-open');
  $(sheetId).classList.add('is-open');
}

function closeSheets() {
  $('sheetBackdrop').classList.remove('is-open');
  $('settingsSheet').classList.remove('is-open');
  $('toolsSheet').classList.remove('is-open');
}

function exportChat() {
  if (!state.messages.length) return;
  const lines = [
    `J.A.R.V.I.S. Conversation Export — ${new Date().toISOString()}`,
    '------------------------------------------------------------',
    ...state.messages.map((m) => `[${new Date(m.ts).toLocaleString()}] ${m.role === 'user' ? 'YOU' : 'JARVIS'}: ${m.text}`),
  ];
  const blob = new Blob([lines.join('\n\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `jarvis-chat-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(t().exportDone);
}

function bindEvents() {
  // Language pills
  $('langEnBtn').addEventListener('click', () => {
    state.settings.language = 'en';
    store.saveSettings(state.settings);
    applyLocalization();
  });
  $('langTeBtn').addEventListener('click', () => {
    state.settings.language = 'te';
    store.saveSettings(state.settings);
    applyLocalization();
  });

  // Auto-speak quick header toggle
  const syncSpeakBtn = () => {
    $('headerSpeakBtn').classList.toggle('is-active', Boolean(state.settings.autoSpeak));
  };
  syncSpeakBtn();
  $('headerSpeakBtn').addEventListener('click', () => {
    state.settings.autoSpeak = !state.settings.autoSpeak;
    store.saveSettings(state.settings);
    syncSpeakBtn();
    if (!state.settings.autoSpeak) {
      speech.stopSpeaking();
      if (state.mode === 'speaking') setMode('standby');
    }
    showToast(
      state.settings.language === 'te'
        ? state.settings.autoSpeak ? 'వాయిస్ సమాధానాలు ఆన్' : 'వాయిస్ సమాధానాలు ఆఫ్'
        : state.settings.autoSpeak ? 'Voice replies enabled' : 'Voice replies muted'
    );
  });

  // Sheet triggers
  $('openToolsBtn').addEventListener('click', () => openSheet('toolsSheet'));
  $('openSettingsBtn').addEventListener('click', () => openSheet('settingsSheet'));
  $('closeSettingsBtn').addEventListener('click', closeSheets);
  $('closeToolsBtn').addEventListener('click', closeSheets);
  $('sheetBackdrop').addEventListener('click', closeSheets);

  // Arc Reactor tap = toggle listening / stop speaking
  $('reactorTap').addEventListener('click', toggleVoiceInput);
  $('mobileReactorTap').addEventListener('click', toggleVoiceInput);
  $('micBtn').addEventListener('click', toggleVoiceInput);
  $('voiceStopPill').addEventListener('click', () => {
    speech.stopListening();
    setMode('standby');
  });

  // Quick protocols inside left rail
  $('protoBriefBtn').addEventListener('click', () =>
    handleSend(state.settings.language === 'te' ? 'నాకు ఈరోజు బ్రీఫింగ్ ఇవ్వు' : 'Give me a calm morning briefing')
  );
  $('protoTimeBtn').addEventListener('click', () =>
    handleSend(state.settings.language === 'te' ? 'ఇప్పుడు సమయం మరియు తేదీ ఎంత?' : 'What is the time and date right now?')
  );
  $('protoFocusBtn').addEventListener('click', () =>
    handleSend(state.settings.language === 'te' ? 'నాకు ప్రశాంతంగా ఫోకస్ చేయడానికి సహాయం చేయి' : 'Help me focus calmly')
  );
  $('protoNotesBtn').addEventListener('click', () => openSheet('toolsSheet'));
  $('cancelTimerBtn').addEventListener('click', cancelTimers);

  // Composer submit
  $('composerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    handleSend();
  });
  $('chatInput').addEventListener('input', autoResizeInput);
  $('chatInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });

  // Sliders live display
  $('rateRange').addEventListener('input', (e) => {
    $('rateVal').textContent = `${Number(e.target.value).toFixed(2)}×`;
  });
  $('pitchRange').addEventListener('input', (e) => {
    $('pitchVal').textContent = Number(e.target.value).toFixed(2);
  });

  // Test voice button
  $('testVoiceBtn').addEventListener('click', () => {
    const tempSettings = {
      ...state.settings,
      speechRate: Number($('rateRange').value),
      speechPitch: Number($('pitchRange').value),
      voiceEnURI: $('voiceEnSelect').value,
      voiceTeURI: $('voiceTeSelect').value,
    };
    const lang = $('uiLangSelect').value;
    const sample =
      lang === 'te'
        ? 'నమస్కారం. నేను జార్విస్. అన్ని వ్యవస్థలు స్థిరంగా ఉన్నాయి.'
        : 'Good day. This is JARVIS. All systems are calm and ready whenever you are.';
    speech.speak(sample, lang, tempSettings, {
      onStart: () => setMode('speaking'),
      onEnd: () => setMode('standby'),
    });
  });

  // Save settings
  $('saveSettingsBtn').addEventListener('click', () => {
    state.settings = {
      ...state.settings,
      language: $('uiLangSelect').value,
      autoDetectLang: $('autoDetectToggle').checked,
      userName: $('userNameInput').value.trim(),
      autoSpeak: $('autoSpeakToggle').checked,
      chimes: $('chimesToggle').checked,
      voiceEnURI: $('voiceEnSelect').value,
      voiceTeURI: $('voiceTeSelect').value,
      speechRate: Number($('rateRange').value),
      speechPitch: Number($('pitchRange').value),
      glowLevel: $('glowSelect').value,
      apiEndpoint: $('apiEndpointInput').value.trim(),
      apiKey: $('apiKeyInput').value.trim(),
      apiModel: $('apiModelInput').value.trim() || 'gpt-4o-mini',
    };
    store.saveSettings(state.settings);
    applyGlow();
    syncSpeakBtn();
    applyLocalization();
    showToast(t().sheets.settingsSaved);
    closeSheets();
  });

  // Data actions
  $('exportChatBtn').addEventListener('click', exportChat);
  $('clearChatBtn').addEventListener('click', () => {
    state.messages = [];
    store.saveMessages(state.messages);
    renderChatStream();
    showToast(t().chatCleared);
    closeSheets();
  });

  // Notes add
  $('addNoteForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = $('newNoteInput').value.trim();
    if (!val) return;
    addNote(val);
    $('newNoteInput').value = '';
    showToast(t().noteAdded);
  });

  // Network listeners
  window.addEventListener('online', updateTelemetryDOM);
  window.addEventListener('offline', updateTelemetryDOM);

  // Escape closes drawers
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeSheets();
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function init() {
  reactor = new ArcReactor($('reactorCanvas'), () => speech.getAudioLevel());
  speech.onVoicesChanged = () => populateVoiceSelectors();

  applyGlow();
  applyLocalization();
  updateNotesBadge();
  updateClock();
  syncTimerUI();
  bindEvents();
  autoResizeInput();
  initBatteryTelemetry();
  registerServiceWorker();

  setInterval(updateClock, 1000);
  state.timerInterval = setInterval(syncTimerUI, 1000);

  // Crisp, fast boot-up dismissal
  setTimeout(() => {
    $('bootOverlay').classList.add('is-hidden');
  }, 680);
}

init();
