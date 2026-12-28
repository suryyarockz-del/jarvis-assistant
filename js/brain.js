import { APP_CONFIG } from './config.js';
import { detectLanguage } from './i18n.js';

/**
 * Safe recursive-descent arithmetic parser (no eval / new Function).
 * Supports +, -, *, /, %, ^, parentheses, and decimals.
 */
function safeEvaluateMath(rawExpr) {
  const expr = rawExpr.replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!/^[0-9+\-*/().%^]+$/.test(expr) || expr.length > 80) return null;

  let pos = 0;
  const peek = () => expr[pos];
  const consume = () => expr[pos++];

  function parseNumber() {
    let str = '';
    while (pos < expr.length && /[0-9.]/.test(peek())) {
      str += consume();
    }
    if (!str || str === '.') throw new Error('Invalid number');
    const n = Number(str);
    if (!Number.isFinite(n)) throw new Error('Non-finite');
    return n;
  }

  function parsePrimary() {
    if (peek() === '+') {
      consume();
      return parsePrimary();
    }
    if (peek() === '-') {
      consume();
      return -parsePrimary();
    }
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (consume() !== ')') throw new Error('Missing )');
      return val;
    }
    return parseNumber();
  }

  function parsePower() {
    let left = parsePrimary();
    while (peek() === '^') {
      consume();
      left = Math.pow(left, parsePower());
    }
    return left;
  }

  function parseTerm() {
    let left = parsePower();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Divide by zero');
        left /= right;
      } else left %= right;
    }
    return left;
  }

  function parseExpression() {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  try {
    const result = parseExpression();
    if (pos !== expr.length || !Number.isFinite(result)) return null;
    return Number.isInteger(result) ? result : Number(result.toFixed(4));
  } catch {
    return null;
  }
}

function formatAddress(userName, lang) {
  const clean = (userName || '').trim();
  if (!clean) return '';
  return lang === 'te' ? `${clean} గారు` : clean;
}

function getGreetingPrefix(lang, userName) {
  const hour = new Date().getHours();
  const who = formatAddress(userName, lang);
  if (lang === 'te') {
    let g = 'నమస్కారం';
    if (hour < 12) g = 'శుభోదయం';
    else if (hour < 17) g = 'శుభ మధ్యాహ్నం';
    else if (hour < 21) g = 'శుభ సాయంత్రం';
    return who ? `${g}, ${who}` : g;
  }
  let g = 'Good evening';
  if (hour < 12) g = 'Good morning';
  else if (hour < 17) g = 'Good afternoon';
  return who ? `${g}, ${who}` : g;
}

function formatClock(lang) {
  const now = new Date();
  const locale = lang === 'te' ? 'te-IN' : 'en-IN';
  const timeStr = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(now);
  const dateStr = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(now);
  return { timeStr, dateStr };
}

function parseTimerRequest(text) {
  const lower = text.toLowerCase();
  const isTimer =
    /\b(timer|countdown|alarm|remind me in)\b/i.test(lower) ||
    /(టైమర్|కౌంట్‌డౌన్|నిమిషాల|సెకండ్ల|గంటల)/i.test(text);
  if (!isTimer) return null;

  let totalSeconds = 0;
  const hrMatch = text.match(/(\d+(?:\.\d+)?)\s*(hour|hours|hr|hrs|గంట|గంటలు|గంటల)/i);
  const minMatch = text.match(/(\d+(?:\.\d+)?)\s*(minute|minutes|min|mins|నిమిషం|నిమిషాలు|నిమిషాల|నిమి)/i);
  const secMatch = text.match(/(\d+(?:\.\d+)?)\s*(second|seconds|sec|secs|సెకన్|సెకండ్|సెకన్లు|సెకండ్ల)/i);

  if (hrMatch) totalSeconds += Math.round(parseFloat(hrMatch[1]) * 3600);
  if (minMatch) totalSeconds += Math.round(parseFloat(minMatch[1]) * 60);
  if (secMatch) totalSeconds += Math.round(parseFloat(secMatch[1]));

  if (!totalSeconds) {
    const bare = text.match(/\b(\d+)\b/);
    if (bare) totalSeconds = parseInt(bare[1], 10) * 60;
  }

  if (totalSeconds <= 0 || totalSeconds > 86400) return null;
  return {
    seconds: totalSeconds,
    label: formatDuration(totalSeconds, 'en'),
  };
}

export function formatDuration(totalSeconds, lang = 'en') {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const parts = [];
  if (lang === 'te') {
    if (h) parts.push(`${h} గంట${h > 1 ? 'లు' : ''}`);
    if (m) parts.push(`${m} నిమిష${m > 1 ? 'ాలు' : 'ం'}`);
    if (s || !parts.length) parts.push(`${s} సెకన్${s !== 1 ? 'లు' : '్'}`);
    return parts.join(' ');
  }
  if (h) parts.push(`${h} hour${h > 1 ? 's' : ''}`);
  if (m) parts.push(`${m} minute${m > 1 ? 's' : ''}`);
  if (s || !parts.length) parts.push(`${s} second${s !== 1 ? 's' : ''}`);
  return parts.join(' ');
}

function parseNoteSave(text) {
  const patterns = [
    /^(?:please\s+)?(?:save(?:\s+a)?\s+note|add\s+note|note\s+down|remember(?:\s+to|\s+that)?)\s*[:\-–]?\s+(.+)$/i,
    /^(?:నోట్\s*(?:సేవ్\s*(?:చేయి|చేయండి)?|రాసుకో|చేయి)|గుర్తుంచుకో|గుర్తుపెట్టుకో)\s*[:\-–]?\s+(.+)$/i,
  ];
  for (const re of patterns) {
    const m = text.trim().match(re);
    if (m && m[1]) {
      return m[1].trim().replace(/[.]+$/, '');
    }
  }
  return null;
}

function parsePercentageQuery(text) {
  // English: "18% of 4500"
  let m = text.match(/(\d+(?:\.\d+)?)\s*%\s*(?:of)\s*(\d+(?:\.\d+)?)/i);
  if (m) {
    const pct = parseFloat(m[1]);
    const base = parseFloat(m[2]);
    return { pct, base, value: Number(((pct / 100) * base).toFixed(4)) };
  }
  // Telugu: "1600 లో 25%"
  m = text.match(/(\d+(?:\.\d+)?)\s*లో\s*(\d+(?:\.\d+)?)\s*%/i);
  if (m) {
    const base = parseFloat(m[1]);
    const pct = parseFloat(m[2]);
    return { pct, base, value: Number(((pct / 100) * base).toFixed(4)) };
  }
  return null;
}

function tryOpenApiHint(text, lang) {
  const openMatch = text.match(/\bopen\s+(youtube|maps|google|calendar|gmail|calculator)\b/i);
  if (!openMatch) return null;
  const target = openMatch[1].toLowerCase();
  const urls = {
    youtube: { name: 'YouTube', url: 'https://m.youtube.com' },
    maps: { name: 'Google Maps', url: 'https://maps.google.com' },
    google: { name: 'Google Search', url: 'https://www.google.com' },
    calendar: { name: 'Google Calendar', url: 'https://calendar.google.com' },
    gmail: { name: 'Gmail', url: 'https://mail.google.com' },
  };
  if (target === 'calculator') {
    return lang === 'te'
      ? 'మీరు నేరుగా గణిత సమీకరణాన్ని నాకు చెప్పవచ్చు — ఉదాహరణకు **“18% of 4500”** లేదా **“(24 × 15) + 60”**. నేను వెంటనే లెక్కిస్తాను.'
      : 'You can ask me directly right here—for example, **“18% of 4500”** or **“(24 × 15) + 60”**—and I will compute it immediately.';
  }
  const dest = urls[target];
  if (!dest) return null;
  return lang === 'te'
    ? `భద్రతా కారణాల వల్ల బ్రౌజర్ స్వయంగా ట్యాబ్ తెరవలేదు. ఇక్కడ ట్యాప్ చేసి **${dest.name}** తెరవండి: [${dest.name}](${dest.url})`
    : `For your security, I will not hijack your screen automatically. Tap here to launch **${dest.name}**: [${dest.name}](${dest.url})`;
}

/**
 * Generates a calm, intelligent local response with optional side-effect actions.
 * Returns { reply, lang, action?, switchUiLang? }
 */
export function generateLocalResponse(rawText, ctx) {
  const text = (rawText || '').trim();
  const { settings, notes = [], telemetry = {} } = ctx;
  const lang = detectLanguage(text, settings.language, settings.autoDetectLang);
  const lower = text.toLowerCase();
  const who = formatAddress(settings.userName, lang);

  // 1. Explicit language switch requests
  if (
    (/\b(switch to telugu|speak in telugu|talk in telugu|telugu please|reply in telugu)\b/i.test(lower) ||
      /తెలుగులో\s*(మాట్లాడు|చెప్పు|జవాబు|రాయి)/i.test(text))
  ) {
    return {
      lang: 'te',
      switchUiLang: 'te',
      reply:
        'తప్పకుండా. ఇక నుండి నేను **తెలుగులో** సమాధానం ఇస్తాను. మీకు సహాయపడటానికి నేను సిద్ధంగా ఉన్నాను — ఈరోజు మనం దేనితో ప్రారంభించాలి?',
    };
  }

  if (
    /\b(switch to english|speak in english|talk in english|english please|reply in english)\b/i.test(lower) ||
    /ఇంగ్లీష్\s*లో\s*(మాట్లాడు|చెప్పు)/i.test(text)
  ) {
    return {
      lang: 'en',
      switchUiLang: 'en',
      reply:
        'Certainly. Switching back to **English**. All interface labels and responses are now aligned—how may I assist you?',
    };
  }

  // 2. Timer requests
  const timerReq = parseTimerRequest(text);
  if (timerReq) {
    const dur = formatDuration(timerReq.seconds, lang);
    return {
      lang,
      action: { type: 'start_timer', seconds: timerReq.seconds, label: dur },
      reply:
        lang === 'te'
          ? `సరే. **${dur}** కోసం కౌంట్‌డౌన్ టైమర్ ప్రారంభించాను. సమయం పూర్తయిన వెంటనే సున్నితమైన అలర్ట్ వినిపిస్తాను.`
          : `Very well. I have started a calm countdown timer for **${dur}**. I will chime softly and notify you when it concludes.`,
    };
  }

  // 3. Save note
  const noteContent = parseNoteSave(text);
  if (noteContent) {
    return {
      lang,
      action: { type: 'add_note', text: noteContent },
      reply:
        lang === 'te'
          ? `నోట్ భద్రపరచబడింది:\n- **${noteContent}**\n\nఅవసరమైనప్పుడు “నా నోట్స్ చూపించు” అని అడగండి.`
          : `Noted and stored locally:\n- **${noteContent}**\n\nYou can view or manage it anytime under **Notes & Commands**.`,
    };
  }

  // 4. Show notes
  if (
    /\b(show|list|read|my)\s+(notes|reminders|tasks)\b/i.test(lower) ||
    /(నా\s*నోట్స్|నోట్స్\s*చూపించు|రిమైండర్లు)/i.test(text)
  ) {
    if (!notes.length) {
      return {
        lang,
        reply:
          lang === 'te'
            ? 'ప్రస్తుతం సేవ్ చేసిన నోట్స్ ఏవీ లేవు. **“నోట్ సేవ్ చేయి: పుస్తకం చదవాలి”** లాగా చెప్పండి.'
            : 'You have no saved notes at the moment. Try saying **“Remember to review the sprint plan”**.',
      };
    }
    const bullets = notes.slice(0, 6).map((n) => `- ${n.text}`).join('\n');
    return {
      lang,
      reply:
        lang === 'te'
          ? `మీ తాజా నోట్స్ (${notes.length}):\n${bullets}`
          : `Here are your latest notes (${notes.length}):\n${bullets}`,
    };
  }

  // 5. Morning / Daily Briefing
  if (
    /\b(briefing|daily brief|morning brief|plan my day|summary)\b/i.test(lower) ||
    /(బ్రీఫింగ్|దినచర్య|ఈరోజు\s*సూచనలు)/i.test(text)
  ) {
    const { timeStr, dateStr } = formatClock(lang);
    const greet = getGreetingPrefix(lang, settings.userName);
    const netText = telemetry.online ? (lang === 'te' ? 'ఆన్‌లైన్' : 'online') : (lang === 'te' ? 'ఆఫ్‌లైన్' : 'offline');
    const batText = telemetry.battery != null ? `${telemetry.battery}%` : (lang === 'te' ? 'అందుబాటులో లేదు' : 'unavailable');
    if (lang === 'te') {
      return {
        lang,
        reply:
          `${greet}.\n\n` +
          `- **తేదీ:** ${dateStr}\n` +
          `- **సమయం:** ${timeStr}\n` +
          `- **సిస్టమ్:** ${netText}, బ్యాటరీ ${batText}\n` +
          `- **నోట్స్:** ${notes.length} సేవ్ చేయబడ్డాయి\n\n` +
          `ఈరోజు కోసం ఒక ప్రశాంతమైన సూచన: అత్యంత ముఖ్యమైన ఒక పనిని ఎంచుకొని, 25 నిమిషాల పాటు ఏ అంతరాయం లేకుండా పూర్తి చేయండి. అవసరమైతే నేను టైమర్ పెడతాను.`,
      };
    }
    return {
      lang,
      reply:
        `${greet}.\n\n` +
        `- **Date:** ${dateStr}\n` +
        `- **Local Time:** ${timeStr}\n` +
        `- **Systems:** Network ${netText}, Battery ${batText}\n` +
        `- **Saved Notes:** ${notes.length}\n\n` +
        `A quiet suggestion for the day: select one meaningful task, give it twenty-five uninterrupted minutes, and let the rest wait in line. Say **“Set a timer for 25 minutes”** whenever you are ready.`,
    };
  }

  // 6. Time & Date
  if (
    /\b(time|date|today|day is it|clock)\b/i.test(lower) ||
    /(సమయం|టైమ్|తేదీ|ఈరోజు\s*ఏ\s*రోజు|గంటలు)/i.test(text)
  ) {
    const { timeStr, dateStr } = formatClock(lang);
    return {
      lang,
      reply:
        lang === 'te'
          ? `ప్రస్తుత సమయం **${timeStr}**.\nఈరోజు తేదీ **${dateStr}**.`
          : `It is currently **${timeStr}**.\nToday is **${dateStr}**.`,
    };
  }

  // 7. System / Battery / Device Status
  if (
    /\b(battery|status|diagnostics|network|online|offline|device|health)\b/i.test(lower) ||
    /(బ్యాటరీ|సిస్టమ్\s*స్థితి|నెట్‌వర్క్|స్టేటస్)/i.test(text)
  ) {
    const batStr =
      telemetry.battery != null
        ? `${telemetry.battery}%${telemetry.charging ? (lang === 'te' ? ' (ఛార్జ్ అవుతోంది)' : ' (charging)') : ''}`
        : lang === 'te'
        ? 'ఈ బ్రౌజర్‌లో బ్యాటరీ వివరాలు అందించబడటం లేదు'
        : 'Not exposed by this browser';
    const netStr = telemetry.online ? (lang === 'te' ? 'ఆన్‌లైన్' : 'Online') : (lang === 'te' ? 'ఆఫ్‌లైన్' : 'Offline');
    if (lang === 'te') {
      return {
        lang,
        reply:
          `అన్ని కోర్ మాడ్యూల్స్ స్థిరంగా ఉన్నాయి.\n\n` +
          `- **నెట్‌వర్క్:** ${netStr}\n` +
          `- **బ్యాటరీ:** ${batStr}\n` +
          `- **భాషా ఇంజిన్:** తెలుగు & English\n` +
          `- **సేవ్ చేసిన నోట్స్:** ${notes.length}\n\n` +
          `సూచన: తక్కువ బ్యాటరీ ఉన్నప్పుడు **సెట్టింగ్‌లు → తక్కువ గ్లో** మోడ్‌ను ఆన్ చేయవచ్చు.`,
      };
    }
    return {
      lang,
      reply:
        `Diagnostics are nominal and steady.\n\n` +
        `- **Network:** ${netStr}\n` +
        `- **Battery:** ${batStr}\n` +
        `- **Language Core:** English & Telugu (తెలుగు)\n` +
        `- **Stored Notes:** ${notes.length}\n` +
        `- **AI Mode:** ${settings.apiEndpoint && settings.apiKey ? 'Live API + Local Fallback' : 'Private On-Device Engine'}`,
    };
  }

  // 8. Safe Math & Percentage
  const pct = parsePercentageQuery(text);
  if (pct) {
    return {
      lang,
      reply:
        lang === 'te'
          ? `**${pct.base}** లో **${pct.pct}%** అంటే **${pct.value}**.`
          : `**${pct.pct}%** of **${pct.base}** is **${pct.value}**.`,
    };
  }

  const mathCandidate = text
    .replace(/^(what is|calculate|compute|solve|eval|equals?)\s+/i, '')
    .replace(/ఎంత\??$/i, '')
    .replace(/[?=?]+$/g, '')
    .replace(/\bplus\b/gi, '+')
    .replace(/\bminus\b/gi, '-')
    .replace(/\b(times|multiplied by)\b/gi, '*')
    .replace(/\bdivided by\b/gi, '/')
    .trim();

  if (/[0-9]/.test(mathCandidate) && /[+\-*/×÷^%]/.test(mathCandidate)) {
    const val = safeEvaluateMath(mathCandidate);
    if (val !== null) {
      return {
        lang,
        reply:
          lang === 'te'
            ? `లెక్క పూర్తయింది: \`${mathCandidate}\` = **${val}**`
            : `The result of \`${mathCandidate}\` is **${val}**.`,
      };
    }
  }

  // 9. Open app links (safe Android-friendly launcher links)
  const openHint = tryOpenApiHint(text, lang);
  if (openHint) {
    return { lang, reply: openHint };
  }

  // 10. Stress / Calm Focus / Breathing
  if (
    /\b(stress|stressed|anxious|overwhelmed|tired|calm|breathe|focus|meditat)/i.test(lower) ||
    /(ఒత్తిడి|భయం|ఆందోళన|అలసట|ప్రశాంత|ఫోకస్|శ్వాస)/i.test(text)
  ) {
    if (lang === 'te') {
      return {
        lang,
        reply:
          `ఒక్క నిమిషం ఆగి, భుజాలను సడలించండి. నాలుగు-నాలుగు-ఆరు శ్వాస విధానం ప్రయత్నిద్దాం:\n\n` +
          `- **4 సెకన్లు:** నెమ్మదిగా ముక్కుతో శ్వాస లోపలికి తీసుకోండి.\n` +
          `- **4 సెకన్లు:** ప్రశాంతంగా పట్టి ఉంచండి.\n` +
          `- **6 సెకన్లు:** నిదానంగా వదలండి.\n\n` +
          `మీరు కోరుకుంటే, నేను **1 నిమిషం టైమర్** పెడతాను.`,
      };
    }
    return {
      lang,
      reply:
        `Take a quiet pause and drop your shoulders. Let us reset with a steady 4–4–6 breath:\n\n` +
        `- **Inhale** gently through your nose for 4 seconds.\n` +
        `- **Hold** without tension for 4 seconds.\n` +
        `- **Exhale** slowly for 6 seconds.\n\n` +
        `Repeat three cycles. When you feel settled, pick just the single next step—I am right here.`,
    };
  }

  // 11. Greetings & Identity
  if (
    /^(hi|hello|hey|good morning|good afternoon|good evening|namaste|namaskaram|yo)\b/i.test(lower) ||
    /(నమస్కారం|నమస్తే|శుభోదయం|హలో|హాయ్|ఎలా\s*ఉన్నారు|ela\s*unnaru)/i.test(text)
  ) {
    const greet = getGreetingPrefix(lang, settings.userName);
    return {
      lang,
      reply:
        lang === 'te'
          ? `${greet}. నేను చాలా బాగున్నాను — అన్ని వ్యవస్థలు నిశ్శబ్దంగా, స్థిరంగా నడుస్తున్నాయి. మీ కోసం నేనేం చేయగలను?`
          : `${greet}. Everything is quiet and running smoothly on my end. How may I assist you today?`,
    };
  }

  if (
    /\b(who are you|what are you|your name|what can you do|help|commands|features)\b/i.test(lower) ||
    /(మీరు\s*ఎవరు|నువ్వు\s*ఎవరు|ఏం\s*చేయగలవు|సహాయం|ఫీచర్లు)/i.test(text)
  ) {
    if (lang === 'te') {
      return {
        lang,
        reply:
          `నేను **J.A.R.V.I.S.** — మీ వ్యక్తిగత, ప్రశాంతమైన AI సహాయకుడిని.\n\n` +
          `నేను చేయగలిగే పనులు:\n` +
          `- **తెలుగు & English** లో చాట్ మరియు వాయిస్ సంభాషణ\n` +
          `- **టైమర్లు** (ఉదా: *“5 నిమిషాల టైమర్ పెట్టు”*)\n` +
          `- **నోట్స్ సేవ్ చేయడం** (ఉదా: *“నోట్ సేవ్ చేయి: …”*)\n` +
          `- **త్వరిత గణితం, సమయం, బ్యాటరీ & నెట్‌వర్క్ స్థితి**\n` +
          `- **ప్రశాంతమైన ఫోకస్ & దినచర్య సూచనలు**`,
      };
    }
    return {
      lang,
      reply:
        `I am **J.A.R.V.I.S.** — *Just A Rather Very Intelligent System*, designed here as a calm, bilingual companion for Android.\n\n` +
        `I can assist you with:\n` +
        `- **Voice & Chat** in both English and Telugu (తెలుగు)\n` +
        `- **Timers & Focus pacing** (e.g., *“Set a timer for 5 minutes”*)\n` +
        `- **Local Notes** (e.g., *“Remember to call Arjun”*)\n` +
        `- **Math, Time & Device Diagnostics** (battery, network)\n` +
        `- **Optional Live AI**: connect any OpenAI-compatible API inside **Settings** for open-ended reasoning.`,
    };
  }

  // 12. Iron Man / Persona easter egg
  if (/\b(iron man|tony stark|stark|arc reactor|suit|mark|friday)\b/i.test(lower)) {
    return {
      lang,
      reply:
        lang === 'te'
          ? `ఆర్క్ రియాక్టర్ స్థిరంగా మెరుస్తోంది. ప్రస్తుతానికి ఈ హ్యాండ్‌సెట్‌లో ఫ్లైట్ త్రస్టర్లు అందుబాటులో లేవు — కానీ మీ సమయాన్ని మరియు పనులను క్రమబద్ధం చేయడంలో నేను పూర్తిగా సహాయపడగలను.`
          : `The Arc Reactor is humming nicely, though I should clarify that flight stabilizers are sadly absent on this Android handset. I can, however, keep your schedule remarkably streamlined.`,
    };
  }

  // 13. Thank you / Farewell
  if (
    /\b(thank you|thanks|appreciate|dhanyavadalu)\b/i.test(lower) ||
    /(ధన్యవాదాలు|థాంక్స్|చాలా\s*మంచిది)/i.test(text)
  ) {
    return {
      lang,
      reply:
        lang === 'te'
          ? `ఎల్లప్పుడూ మీ సేవలో ఉన్నాను${who ? ', ' + who : ''}. ఇంకా ఏదైనా సహాయం అవసరమైతే నిస్సందేహంగా చెప్పండి.`
          : `Always a pleasure${who ? ', ' + who : ''}. Do reach out whenever you need anything else.`,
    };
  }

  if (/\b(bye|goodbye|good night|see you|sleep)\b/i.test(lower) || /(గుడ్\s*నైట్|శుభరాత్రి|బై)/i.test(text)) {
    return {
      lang,
      reply:
        lang === 'te'
          ? `శుభరాత్రి. ప్రశాంతంగా విశ్రాంతి తీసుకోండి — నేను స్టాండ్‌బై లో ఉంటాను.`
          : `Rest well. I shall remain quietly on standby until you return.`,
    };
  }

  // 14. Concise knowledge topics (AI, Android, JavaScript, Python, Weather note)
  if (/\bweather|temperature|rain\b/i.test(lower) || /(వాతావరణం|వర్షం|ఎండ)/i.test(text)) {
    return {
      lang,
      reply:
        lang === 'te'
          ? `ప్రస్తుతం లైవ్ వెదర్ API కనెక్ట్ కాలేదు, కాబట్టి ఊహాజనిత వాతావరణం చెప్పడం సరికాదు. మీ నగరం పేరుతో ఇక్కడ చెక్ చేయవచ్చు: [Google Weather](https://www.google.com/search?q=weather)`
          : `I do not have a live weather feed connected in offline mode, so I would rather not guess. You can check local conditions instantly here: [Google Weather](https://www.google.com/search?q=weather)`,
    };
  }

  if (/\b(what is ai|artificial intelligence|machine learning|llm)\b/i.test(lower)) {
    return {
      lang,
      reply:
        lang === 'te'
          ? `**కృత్రిమ మేధస్సు (AI)** అంటే కంప్యూటర్లు డేటా నుండి నేర్చుకుని, భాషను అర్థం చేసుకొని, నిర్ణయాలలో సహాయపడే సాంకేతికత. నాకు ప్రస్తుతం ఆఫ్‌లైన్ నియమాలు ఉన్నాయి; సెట్టింగ్‌లలో API కీ జతచేస్తే మీరు పూర్తి స్థాయి LLM తో కూడా మాట్లాడవచ్చు.`
          : `**Artificial Intelligence** enables software to recognize patterns, understand human language, and assist with reasoning. In this prototype, I run a crisp private engine locally; add an OpenAI-compatible API key in **Settings** whenever you wish to connect a full language model.`,
    };
  }

  if (/\b(android|pwa|install|home screen)\b/i.test(lower)) {
    return {
      lang,
      reply:
        lang === 'te'
          ? `Android లో దీన్ని యాప్ లాగా ఇన్‌స్టాల్ చేయడానికి:\n- Chrome లో ఈ పేజీని తెరవండి\n- పైభాగంలో **⋮ (Menu)** నొక్కి **“Add to Home screen / Install app”** ఎంచుకోండి.\nఅప్పుడు ఇది ఫుల్-స్క్రీన్ HUD యాప్‌లా తెరుచుకుంటుంది.`
          : `To install J.A.R.V.I.S. like a native Android app:\n- Open this page in **Chrome for Android**\n- Tap **⋮ (Menu)** → **Install app** (or **Add to Home screen**)\n\nIt will launch full-screen with its Arc Reactor icon and offline app shell.`,
    };
  }

  // 15. Calm, honest fallback prompting next action or optional API upgrade
  if (lang === 'te') {
    return {
      lang,
      reply:
        `నేను మీ మాటను గమనించాను: *“${text}”*.\n\n` +
        `ప్రస్తుతం నేను ఆఫ్‌లైన్ ప్రోటోటైప్ మోడ్‌లో ఉన్నాను — కాబట్టి నేను టైమర్లు, నోట్స్, గణితం, సమయం, బ్యాటరీ స్థితి మరియు తెలుగు/English సంభాషణలను తక్షణమే నిర్వహిస్తాను.\n` +
        `విస్తృతమైన ప్రశ్నల కోసం **సెట్టింగ్‌లు → ఐచ్ఛిక లైవ్ AI కనెక్షన్** లో API వివరాలు జతచేయండి.`,
    };
  }

  return {
    lang,
    reply:
      `I have received your message: *“${text}”*.\n\n` +
      `In this **on-device prototype mode**, I excel at timers, notes, arithmetic, time & diagnostics, focus guidance, and bilingual English/Telugu interaction. ` +
      `For open-ended reasoning, you may optionally connect any OpenAI-compatible API inside **Settings → Optional Live AI Connection**.`,
  };
}

/**
 * Main responder: tries user-configured OpenAI-compatible API if provided,
 * otherwise executes the calm local bilingual assistant engine.
 */
export async function respondToUser(rawText, ctx) {
  const local = generateLocalResponse(rawText, ctx);
  const { settings, history = [] } = ctx;

  // Always handle direct local actions (timers, notes, language switch, diagnostics) locally first
  if (local.action || local.switchUiLang) {
    return local;
  }

  const endpoint = (settings.apiEndpoint || '').trim();
  const apiKey = (settings.apiKey || '').trim();
  if (!endpoint || !apiKey) {
    // Brief, composed thinking cadence feels natural without feeling slow
    await new Promise((resolve) => setTimeout(resolve, 420));
    return local;
  }

  try {
    const lang = detectLanguage(rawText, settings.language, settings.autoDetectLang);
    const messages = [
      {
        role: 'system',
        content:
          APP_CONFIG.systemPrompt +
          (settings.userName ? ` Address the user courteously as ${settings.userName}.` : '') +
          ` Current preferred reply language: ${lang === 'te' ? 'Telugu (తెలుగు)' : 'English'}.`,
      },
      ...history.slice(-8).map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text,
      })),
      { role: 'user', content: rawText },
    ];

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: settings.apiModel || 'gpt-4o-mini',
        messages,
        temperature: 0.5,
      }),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const apiReply = data?.choices?.[0]?.message?.content?.trim();
    if (!apiReply) throw new Error('Empty API response');
    return { lang, reply: apiReply, source: 'api' };
  } catch (err) {
    const note =
      local.lang === 'te'
        ? `\n\n*(గమనిక: లైవ్ API చేరుకోలేకపోయాను — ఆఫ్‌లైన్ ఇంజిన్‌తో సమాధానం ఇచ్చాను.)*`
        : `\n\n*(Note: Could not reach your live API endpoint — answered via local core.)*`;
    return { ...local, reply: local.reply + note, error: String(err) };
  }
}
