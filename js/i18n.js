/**
 * Bilingual localization (English & Telugu) + language detection helpers.
 */
export const I18N = {
  en: {
    brandSub: 'Neural Interface · Standby',
    statusStandby: 'STANDBY',
    statusListening: 'LISTENING',
    statusThinking: 'PROCESSING',
    statusSpeaking: 'SPEAKING',
    statusDescStandby: 'Calm, ready, and awaiting your instruction.',
    statusDescListening: 'Receiving voice input. Speak clearly at your own pace.',
    statusDescThinking: 'Analyzing context and composing a concise response.',
    statusDescSpeaking: 'Delivering vocal response. Tap to interrupt.',
    tapToSpeak: 'Tap to speak',
    tapToStop: 'Tap to stop',
    welcomeEyebrow: 'SYSTEM INITIALIZED · MARK HUD',
    welcomeTitle: 'Good day. J.A.R.V.I.S. is at your service.',
    welcomeBody:
      'I understand both English and తెలుగు. Speak using the microphone, type a request, or choose a quick protocol below. Everything runs calmly and privately on your device.',
    inputPlaceholder: 'Ask J.A.R.V.I.S. in English or తెలుగు…',
    voiceListening: 'Listening in English…',
    voiceStop: 'Stop',
    copy: 'Copy',
    copied: 'Copied to clipboard.',
    speak: 'Speak',
    stopSpeak: 'Stop',
    exportDone: 'Conversation exported.',
    chatCleared: 'Conversation cleared.',
    timerDonePrefix: 'Timer complete',
    timerCancel: 'Cancel',
    noteAdded: 'Note saved.',
    noteDeleted: 'Note removed.',
    notesEmpty: 'No saved notes yet. Say "remember to…" or add one above.',
    telemetry: {
      time: 'Local Time',
      link: 'Network',
      power: 'Power',
      lang: 'Language',
      online: 'ONLINE',
      offline: 'OFFLINE',
      na: 'DEVICE N/A',
      charging: 'CHG',
    },
    protocolsTitle: 'Quick Protocols',
    protocols: {
      brief: 'Daily Brief',
      time: 'Time & Date',
      focus: 'Calm Focus',
      notes: 'My Notes',
    },
    quickChips: [
      { label: 'Morning briefing', text: 'Give me a calm morning briefing' },
      { label: 'తెలుగులో మాట్లాడు', text: 'తెలుగులో మాట్లాడు' },
      { label: 'Set 2 min timer', text: 'Set a timer for 2 minutes' },
      { label: 'What time is it?', text: 'What is the time and date right now?' },
      { label: 'Check battery & status', text: 'Check system status and battery' },
      { label: 'Quick math: 18% of 4500', text: 'Calculate 18% of 4500' },
    ],
    composerPills: [
      { label: 'Time', text: 'What time is it?' },
      { label: 'Briefing', text: 'Give me a quick briefing' },
      { label: 'Save note', text: 'Save a note: Review project plan at 5 PM' },
      { label: '2m Timer', text: 'Set a timer for 2 minutes' },
      { label: 'తెలుగు', text: 'నమస్కారం జార్విస్' },
      { label: 'Focus', text: 'Help me calm down and focus' },
    ],
    sheets: {
      settingsTitle: 'System Settings',
      toolsTitle: 'Notes & Commands',
      langGroup: 'Language & Persona',
      uiLang: 'Interface Language',
      autoDetect: 'Auto-Detect Reply Language',
      autoDetectDesc: 'Reply in Telugu when you write or speak Telugu',
      userName: 'How should J.A.R.V.I.S. address you?',
      userNamePh: 'e.g., Sir, Ma’am, or your name',
      voiceGroup: 'Voice & Speech',
      autoSpeak: 'Auto-Speak Replies',
      autoSpeakDesc: 'Read assistant responses aloud automatically',
      chimes: 'HUD Audio Chimes',
      chimesDesc: 'Subtle tones when listening or timers end',
      voiceEn: 'English Voice',
      voiceTe: 'Telugu Voice (తెలుగు)',
      voiceAuto: 'Auto (Recommended)',
      rate: 'Speech Rate',
      pitch: 'Speech Pitch',
      testVoice: 'Test Voice',
      teVoiceMissing:
        'No Telugu (te-IN) speech voice was detected on this browser. Voice typing works on Chrome/Android, and installing Google Text-to-Speech Telugu data enables spoken Telugu replies.',
      displayGroup: 'HUD Visuals',
      glowLabel: 'Blue Glow Intensity',
      glowHigh: 'Full HUD Glow',
      glowLow: 'Subtle (Battery Saver)',
      apiGroup: 'Optional Live AI Connection',
      apiDesc:
        'J.A.R.V.I.S. works offline out of the box. Optionally connect an OpenAI-compatible API endpoint for open-ended reasoning (stored locally only).',
      apiEndpoint: 'API Endpoint URL',
      apiKey: 'API Key',
      apiModel: 'Model',
      saveSettings: 'Save Settings',
      settingsSaved: 'Settings updated.',
      dataGroup: 'Memory & Controls',
      exportChat: 'Export Chat',
      clearChat: 'Clear Chat',
      notesGroup: 'Saved Notes',
      addNotePh: 'Write a quick note…',
      addNoteBtn: 'Save',
      commandsGroup: 'Try Saying / Typing',
    },
    voiceErrors: {
      unsupported: 'Voice input requires Chrome, Edge, or Android WebView with Speech Recognition support.',
      denied: 'Microphone permission was denied. Please allow microphone access to speak.',
      noSpeech: 'No speech detected. Tap the microphone whenever you are ready.',
      generic: 'Voice recognition paused. You can try again or type your message.',
    },
    examples: [
      { en: '“Good morning Jarvis”', te: '“శుభోదయం జార్విస్”', send: 'Good morning Jarvis' },
      { en: '“Set a timer for 5 minutes”', te: '“5 నిమిషాల టైమర్ పెట్టు”', send: 'Set a timer for 5 minutes' },
      { en: '“Remember to call Arjun”', te: '“నోట్ సేవ్ చేయి: అర్జున్‌కి కాల్ చేయాలి”', send: 'Remember to call Arjun' },
      { en: '“What is 25% of 1600?”', te: '“1600 లో 25% ఎంత?”', send: 'What is 25% of 1600?' },
      { en: '“Check battery and network status”', te: '“బ్యాటరీ మరియు సిస్టమ్ స్థితి చూపించు”', send: 'Check system status and battery' },
      { en: '“Help me focus calmly”', te: '“నాకు ప్రశాంతంగా ఫోకస్ చేయడానికి సహాయం చేయి”', send: 'Help me focus calmly' },
    ],
    footerLabel: 'OFFLINE-READY PROTOTYPE',
  },

  te: {
    brandSub: 'న్యూరల్ ఇంటర్‌ఫేస్ · సిద్ధంగా ఉంది',
    statusStandby: 'సిద్ధం',
    statusListening: 'వింటున్నాను',
    statusThinking: 'విశ్లేషణ',
    statusSpeaking: 'మాట్లాడుతున్నాను',
    statusDescStandby: 'ప్రశాంతంగా, మీ ఆదేశం కోసం సిద్ధంగా ఉన్నాను.',
    statusDescListening: 'మీ మాటలను వింటున్నాను. నిదానంగా స్పష్టంగా చెప్పండి.',
    statusDescThinking: 'సందర్భాన్ని పరిశీలించి సరైన సమాధానం సిద్ధం చేస్తున్నాను.',
    statusDescSpeaking: 'సమాధానం వినిపిస్తున్నాను. ఆపడానికి ట్యాప్ చేయండి.',
    tapToSpeak: 'మాట్లాడటానికి ట్యాప్',
    tapToStop: 'ఆపడానికి ట్యాప్',
    welcomeEyebrow: 'సిస్టమ్ ప్రారంభమైంది · మార్క్ HUD',
    welcomeTitle: 'నమస్కారం. జార్విస్ మీ సేవకు సిద్ధంగా ఉన్నాడు.',
    welcomeBody:
      'నేను తెలుగు మరియు English రెండింటినీ అర్థం చేసుకుంటాను. మైక్రోఫోన్ నొక్కి మాట్లాడండి లేదా కింది బటన్లను ఎంచుకోండి. మీ డేటా సురక్షితంగా మీ పరికరంలోనే ఉంటుంది.',
    inputPlaceholder: 'తెలుగు లేదా English లో జార్విస్‌ను అడగండి…',
    voiceListening: 'తెలుగులో వింటున్నాను…',
    voiceStop: 'ఆపు',
    copy: 'కాపీ',
    copied: 'క్లిప్‌బోర్డ్‌కు కాపీ చేయబడింది.',
    speak: 'విను',
    stopSpeak: 'ఆపు',
    exportDone: 'సంభాషణ సేవ్ చేయబడింది.',
    chatCleared: 'సంభాషణ క్లియర్ చేయబడింది.',
    timerDonePrefix: 'టైమర్ పూర్తయింది',
    timerCancel: 'రద్దు',
    noteAdded: 'నోట్ సేవ్ చేయబడింది.',
    noteDeleted: 'నోట్ తొలగించబడింది.',
    notesEmpty: 'ఇంకా నోట్స్ లేవు. “నోట్ సేవ్ చేయి: …” అని చెప్పండి లేదా పైన జతచేయండి.',
    telemetry: {
      time: 'సమయం',
      link: 'నెట్‌వర్క్',
      power: 'బ్యాటరీ',
      lang: 'భాష',
      online: 'ఆన్‌లైన్',
      offline: 'ఆఫ్‌లైన్',
      na: 'అందుబాటులో లేదు',
      charging: 'ఛార్జ్',
    },
    protocolsTitle: 'త్వరిత ఆదేశాలు',
    protocols: {
      brief: 'దినచర్య',
      time: 'సమయం & తేదీ',
      focus: 'ప్రశాంతత',
      notes: 'నా నోట్స్',
    },
    quickChips: [
      { label: 'నమస్కారం జార్విస్', text: 'నమస్కారం జార్విస్' },
      { label: 'ఈరోజు సమయం ఎంత?', text: 'ఇప్పుడు సమయం మరియు తేదీ ఎంత?' },
      { label: '2 నిమిషాల టైమర్ పెట్టు', text: '2 నిమిషాల టైమర్ పెట్టు' },
      { label: 'బ్యాటరీ స్థితి చూపించు', text: 'బ్యాటరీ మరియు సిస్టమ్ స్థితి చూపించు' },
      { label: 'ఒత్తిడిగా ఉంది', text: 'నాకు కొంచెం ఒత్తిడిగా ఉంది, సహాయం చేయి' },
      { label: 'Switch to English', text: 'Switch to English' },
    ],
    composerPills: [
      { label: 'సమయం', text: 'ఇప్పుడు సమయం ఎంత?' },
      { label: 'సూచనలు', text: 'నాకు ఈరోజు బ్రీఫింగ్ ఇవ్వు' },
      { label: 'నోట్ సేవ్', text: 'నోట్ సేవ్ చేయి: సాయంత్రం 5 గంటలకు ప్రాజెక్ట్ రివ్యూ' },
      { label: '2ని టైమర్', text: '2 నిమిషాల టైమర్ పెట్టు' },
      { label: 'English', text: 'Hello Jarvis' },
      { label: 'ఫోకస్', text: 'నాకు ప్రశాంతంగా ఫోకస్ చేయడానికి సహాయం చేయి' },
    ],
    sheets: {
      settingsTitle: 'సిస్టమ్ సెట్టింగ్‌లు',
      toolsTitle: 'నోట్స్ & ఆదేశాలు',
      langGroup: 'భాష మరియు వ్యక్తిత్వం',
      uiLang: 'యాప్ భాష',
      autoDetect: 'భాషను ఆటోమేటిక్‌గా గుర్తించు',
      autoDetectDesc: 'మీరు తెలుగులో రాస్తే తెలుగులోనే సమాధానం ఇస్తుంది',
      userName: 'జార్విస్ మిమ్మల్ని ఎలా పిలవాలి?',
      userNamePh: 'ఉదా: సర్, రావి గారు',
      voiceGroup: 'వాయిస్ & ప్రసంగం',
      autoSpeak: 'సమాధానాలు ఆటోమేటిక్‌గా చదువు',
      autoSpeakDesc: 'ప్రతి సమాధానాన్ని స్వయంగా వినిపిస్తుంది',
      chimes: 'HUD సౌండ్ టోన్స్',
      chimesDesc: 'వినేటప్పుడు మరియు టైమర్ ముగిసినప్పుడు సున్నితమైన శబ్దాలు',
      voiceEn: 'English వాయిస్',
      voiceTe: 'తెలుగు వాయిస్',
      voiceAuto: 'ఆటో (సిఫార్సు)',
      rate: 'మాటల వేగం',
      pitch: 'స్వర స్థాయి',
      testVoice: 'వాయిస్ పరీక్షించు',
      teVoiceMissing:
        'ఈ బ్రౌజర్‌లో తెలుగు (te-IN) టెక్స్ట్-టు-స్పీచ్ వాయిస్ కనిపించలేదు. Android లో Google Text-to-Speech తెలుగు డేటాను ఇన్‌స్టాల్ చేస్తే తెలుగులో స్వరంతో సమాధానం వినిపిస్తుంది.',
      displayGroup: 'HUD విజువల్స్',
      glowLabel: 'నీలిరంగు వెలుగు స్థాయి',
      glowHigh: 'పూర్తి HUD గ్లో',
      glowLow: 'తక్కువ (బ్యాటరీ సేవర్)',
      apiGroup: 'ఐచ్ఛిక లైవ్ AI కనెక్షన్',
      apiDesc:
        'జార్విస్ ఆఫ్‌లైన్‌లోనే పనిచేస్తుంది. అవసరమైతే OpenAI-అనుకూల API వివరాలను జతచేయవచ్చు (ఇవి మీ పరికరంలోనే ఉంటాయి).',
      apiEndpoint: 'API ఎండ్‌పాయింట్ URL',
      apiKey: 'API కీ',
      apiModel: 'మోడల్',
      saveSettings: 'సెట్టింగ్‌లు సేవ్ చేయి',
      settingsSaved: 'సెట్టింగ్‌లు నవీకరించబడ్డాయి.',
      dataGroup: 'మెమొరీ & నియంత్రణలు',
      exportChat: 'చాట్ ఎక్స్‌పోర్ట్',
      clearChat: 'చాట్ క్లియర్',
      notesGroup: 'సేవ్ చేసిన నోట్స్',
      addNotePh: 'కొత్త నోట్ రాయండి…',
      addNoteBtn: 'సేవ్',
      commandsGroup: 'ఇలా అడిగి చూడండి',
    },
    voiceErrors: {
      unsupported: 'వాయిస్ ఇన్‌పుట్ కోసం Chrome లేదా Android Speech Recognition మద్దతు ఉన్న బ్రౌజర్ వాడండి.',
      denied: 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి సెట్టింగ్‌లలో అనుమతించండి.',
      noSpeech: 'మాటలు వినిపించలేదు. సిద్ధంగా ఉన్నప్పుడు మైక్ మళ్లీ నొక్కండి.',
      generic: 'వాయిస్ గుర్తింపు ఆగిపోయింది. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.',
    },
    examples: [
      { en: '“Good morning Jarvis”', te: '“శుభోదయం జార్విస్”', send: 'శుభోదయం జార్విస్' },
      { en: '“Set a timer for 5 minutes”', te: '“5 నిమిషాల టైమర్ పెట్టు”', send: '5 నిమిషాల టైమర్ పెట్టు' },
      { en: '“Remember to call Arjun”', te: '“నోట్ సేవ్ చేయి: అర్జున్‌కి కాల్ చేయాలి”', send: 'నోట్ సేవ్ చేయి: అర్జున్‌కి కాల్ చేయాలి' },
      { en: '“What is 25% of 1600?”', te: '“1600 లో 25% ఎంత?”', send: '1600 లో 25% ఎంత?' },
      { en: '“Check battery and network status”', te: '“బ్యాటరీ మరియు సిస్టమ్ స్థితి చూపించు”', send: 'బ్యాటరీ మరియు సిస్టమ్ స్థితి చూపించు' },
      { en: '“Help me focus calmly”', te: '“నాకు ప్రశాంతంగా ఫోకస్ చేయడానికి సహాయం చేయి”', send: 'నాకు ప్రశాంతంగా ఫోకస్ చేయడానికి సహాయం చేయి' },
    ],
    footerLabel: 'ఆఫ్‌లైన్ సిద్ధమైన ప్రోటోటైప్',
  },
};

const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;
const TENGLISH_HINT_RE =
  /\b(namaskaram|namaste|ela unnaru|ela unnav|bagunnara|bagunnanu|samayam|gantalu|telugu lo|cheppu|cheppandi|dhanyavadalu|shubhodayam|entha|timer pettu|note save|chupinchu|em chestunnav|evaro)\b/i;

/**
 * Returns true if the text contains Telugu Unicode script.
 */
export function hasTeluguScript(text = '') {
  return TELUGU_SCRIPT_RE.test(text);
}

/**
 * Detects whether a user prompt prefers Telugu ('te') or English ('en').
 */
export function detectLanguage(text = '', fallbackLang = 'en', autoDetect = true) {
  if (!autoDetect) return fallbackLang;
  if (TELUGU_SCRIPT_RE.test(text)) return 'te';
  if (/\b(telugu|తెలుగు)\b/i.test(text) && /\b(speak|talk|reply|switch|in)\b/i.test(text)) {
    return 'te';
  }
  if (TENGLISH_HINT_RE.test(text)) return 'te';
  if (/\b(english|ఇంగ్లీష్)\b/i.test(text) && /\b(speak|talk|reply|switch|in|మాట్లాడు|చెప్పు)\b/i.test(text)) {
    return 'en';
  }
  // If user writes pure ASCII Latin sentences, prefer English unless empty
  if (/[a-zA-Z]{2,}/.test(text) && !TELUGU_SCRIPT_RE.test(text)) {
    return 'en';
  }
  return fallbackLang;
}
