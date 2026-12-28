/**
 * J.A.R.V.I.S. Configuration Constants
 */
export const APP_CONFIG = {
  name: 'J.A.R.V.I.S.',
  fullName: 'Just A Rather Very Intelligent System',
  version: '1.0.0',
  build: 'ANDROID-HUD-PROTO',
  storageKeys: {
    messages: 'jarvis_messages_v1',
    settings: 'jarvis_settings_v1',
    notes: 'jarvis_notes_v1',
    timers: 'jarvis_timers_v1',
  },
  defaultSettings: {
    language: 'en',          // 'en' | 'te'
    autoDetectLang: true,    // Automatically reply in the user's message language
    autoSpeak: true,         // Automatically speak assistant replies via TTS
    chimes: true,            // Subtle Web Audio UI/timer chimes
    speechRate: 0.96,        // Calm measured cadence
    speechPitch: 0.94,       // Slightly composed lower register
    voiceEnURI: '',
    voiceTeURI: '',
    glowLevel: 'high',       // 'high' | 'low'
    userName: '',
    apiEndpoint: '',         // Optional OpenAI-compatible chat completions URL
    apiKey: '',              // Stored only locally on user's device
    apiModel: 'gpt-4o-mini',
  },
  systemPrompt:
    'You are J.A.R.V.I.S., a calm, composed, intelligent personal AI assistant running on an Android device. ' +
    'Speak with quiet clarity, warmth, and precision—never robotic, never frantic. ' +
    'Keep responses concise and well-structured for mobile reading. ' +
    'If the user writes in Telugu (or asks for Telugu), reply in natural, respectful Telugu script (using మీరు). ' +
    'If the user writes in English, reply in crisp, courteous English.',
};
