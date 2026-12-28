/**
 * Voice Input (Web Speech API), Text-to-Speech (speechSynthesis),
 * Microphone Audio Level Analyzer, and Calm HUD Chime Synthesizer.
 */
import { hasTeluguScript } from './i18n.js';

export class SpeechManager {
  constructor() {
    this.Recognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    this.recognition = null;
    this.isListening = false;
    this.isSpeaking = false;
    this.voices = [];

    // Web Audio mic analyzer for reactor pulse
    this.audioCtx = null;
    this.analyser = null;
    this.micStream = null;
    this.freqData = null;

    this.onVoicesChanged = null;
    this._bindVoices();
  }

  get recognitionSupported() {
    return Boolean(this.Recognition);
  }

  get synthesisSupported() {
    return 'speechSynthesis' in window;
  }

  _bindVoices() {
    if (!this.synthesisSupported) return;
    const load = () => {
      this.voices = window.speechSynthesis.getVoices() || [];
      if (typeof this.onVoicesChanged === 'function') {
        this.onVoicesChanged(this.voices);
      }
    };
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
  }

  getVoices() {
    if (this.synthesisSupported && !this.voices.length) {
      this.voices = window.speechSynthesis.getVoices() || [];
    }
    return this.voices;
  }

  getVoicesForLang(langCode) {
    const all = this.getVoices();
    const prefix = langCode.toLowerCase();
    return all.filter((v) => (v.lang || '').toLowerCase().startsWith(prefix));
  }

  hasTeluguVoice() {
    return this.getVoicesForLang('te').length > 0;
  }

  _pickBestVoice(lang, settings) {
    const all = this.getVoices();
    if (!all.length) return null;

    if (lang === 'te') {
      if (settings.voiceTeURI) {
        const chosen = all.find((v) => v.voiceURI === settings.voiceTeURI);
        if (chosen) return chosen;
      }
      const teVoices = this.getVoicesForLang('te');
      return teVoices[0] || null;
    }

    if (settings.voiceEnURI) {
      const chosen = all.find((v) => v.voiceURI === settings.voiceEnURI);
      if (chosen) return chosen;
    }
    const enVoices = this.getVoicesForLang('en');
    // Prefer calm British/Indian English neural voices if available (JARVIS persona)
    return (
      enVoices.find((v) => /en-gb/i.test(v.lang) && /natural|neural|google|daniel|oliver/i.test(v.name)) ||
      enVoices.find((v) => /en-in/i.test(v.lang) && /natural|google|ravi|prabhat/i.test(v.name)) ||
      enVoices.find((v) => /en-gb/i.test(v.lang)) ||
      enVoices.find((v) => /en-in/i.test(v.lang)) ||
      enVoices[0] ||
      all[0]
    );
  }

  _cleanForSpeech(markdownText) {
    return String(markdownText || '')
      .replace(/```[\s\S]*?```/g, ' Code snippet omitted. ')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*_`>#~]/g, '')
      .replace(/\s*\n+\s*/g, '. ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  speak(rawText, lang = 'en', settings = {}, callbacks = {}) {
    if (!this.synthesisSupported) {
      callbacks.onEnd?.();
      return false;
    }
    this.stopSpeaking();

    const clean = this._cleanForSpeech(rawText);
    if (!clean) {
      callbacks.onEnd?.();
      return false;
    }

    const effectiveLang = hasTeluguScript(clean) ? 'te' : lang;
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = effectiveLang === 'te' ? 'te-IN' : 'en-IN';
    utterance.rate = Number(settings.speechRate ?? 0.96);
    utterance.pitch = Number(settings.speechPitch ?? 0.94);

    const voice = this._pickBestVoice(effectiveLang, settings);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang || utterance.lang;
    }

    utterance.onstart = () => {
      this.isSpeaking = true;
      callbacks.onStart?.();
    };
    utterance.onend = () => {
      this.isSpeaking = false;
      callbacks.onEnd?.();
    };
    utterance.onerror = () => {
      this.isSpeaking = false;
      callbacks.onEnd?.();
    };

    try {
      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      this.isSpeaking = false;
      callbacks.onEnd?.();
      return false;
    }
  }

  stopSpeaking() {
    if (this.synthesisSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser quirks
      }
    }
    this.isSpeaking = false;
  }

  async _startMicMeter() {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioCtx = this.audioCtx || new AC();
      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }
      const source = this.audioCtx.createMediaStreamSource(this.micStream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 128;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      source.connect(this.analyser);
    } catch {
      // Fallback gracefully to synthetic wave in ReactorCanvas
    }
  }

  _stopMicMeter() {
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    this.analyser = null;
    this.freqData = null;
  }

  /**
   * Returns a normalized audio level [0..1] for the Arc Reactor visualizer.
   */
  getAudioLevel() {
    if (this.analyser && this.freqData) {
      this.analyser.getByteFrequencyData(this.freqData);
      let sum = 0;
      for (let i = 0; i < this.freqData.length; i++) sum += this.freqData[i];
      return Math.min(1, sum / (this.freqData.length * 145));
    }
    return 0;
  }

  startListening(lang = 'en', callbacks = {}) {
    if (!this.recognitionSupported) {
      callbacks.onError?.('unsupported');
      return false;
    }
    this.stopSpeaking();
    this.stopListening();

    const rec = new this.Recognition();
    this.recognition = rec;
    rec.lang = lang === 'te' ? 'te-IN' : 'en-IN';
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let finalTranscript = '';

    rec.onstart = () => {
      this.isListening = true;
      this._startMicMeter();
      callbacks.onStart?.();
    };

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalTranscript += chunk;
        else interim += chunk;
      }
      callbacks.onInterim?.((finalTranscript + ' ' + interim).trim());
    };

    rec.onerror = (event) => {
      const code = event?.error || 'generic';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        callbacks.onError?.('denied');
      } else if (code === 'no-speech') {
        callbacks.onError?.('noSpeech');
      } else if (code !== 'aborted') {
        callbacks.onError?.('generic');
      }
    };

    rec.onend = () => {
      this.isListening = false;
      this._stopMicMeter();
      const text = finalTranscript.trim();
      callbacks.onEnd?.(text);
      this.recognition = null;
    };

    try {
      rec.start();
      return true;
    } catch {
      this.isListening = false;
      callbacks.onError?.('generic');
      return false;
    }
  }

  stopListening() {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore stop race
      }
      this.recognition = null;
    }
    this.isListening = false;
    this._stopMicMeter();
  }

  /**
   * Subtle, calm holographic chimes synthesized via Web Audio API.
   */
  playChime(type = 'listen', enabled = true) {
    if (!enabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.audioCtx = this.audioCtx || new AC();
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      const now = this.audioCtx.currentTime;
      const notes =
        type === 'timer'
          ? [523.25, 659.25, 783.99, 1046.5]
          : type === 'reply'
          ? [440, 587.33]
          : [493.88, 659.25];

      notes.forEach((freq, idx) => {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(type === 'timer' ? 0.09 : 0.045, now + idx * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + (type === 'timer' ? 0.48 : 0.24));
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + (type === 'timer' ? 0.5 : 0.28));
      });
    } catch {
      // AudioContext blocked until gesture
    }
  }
}
