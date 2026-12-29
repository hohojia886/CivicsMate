interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
  resultIndex: number;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function isSttSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function getEnglishVoices(): SpeechSynthesisVoice[] {
  if (!isTtsSupported()) return [];
  const voices = window.speechSynthesis.getVoices();
  return voices
    .filter((v) => v.lang.toLowerCase().startsWith('en'))
    .sort((a, b) => {
      const aUs = a.lang.toLowerCase() === 'en-us' ? 0 : 1;
      const bUs = b.lang.toLowerCase() === 'en-us' ? 0 : 1;
      if (aUs !== bUs) return aUs - bUs;
      return a.name.localeCompare(b.name);
    });
}

export function stopSpeaking(): void {
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore environments where cancel throws
  }
}

export interface SpeakOptions {
  rate?: number;
  voiceURI?: string;
  lang?: string;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export function speakText(text: string, options: SpeakOptions = {}): boolean {
  if (!isTtsSupported() || !text.trim()) {
    options.onError?.();
    return false;
  }
  stopSpeaking();
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options.lang ?? 'en-US';
    utterance.rate = options.rate ?? 1;
    if (options.voiceURI) {
      const voice = window.speechSynthesis.getVoices().find((v) => v.voiceURI === options.voiceURI);
      if (voice) utterance.voice = voice;
    } else {
      const usVoice = getEnglishVoices().find((v) => v.lang.toLowerCase() === 'en-us');
      if (usVoice) utterance.voice = usVoice;
    }
    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => options.onEnd?.();
    utterance.onerror = () => options.onError?.();
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options.onError?.();
    return false;
  }
}

export interface SpeechSessionCallbacks {
  onTranscript: (text: string, isFinal: boolean) => void;
  onError: (code: 'not-allowed' | 'no-speech' | 'network' | 'unsupported' | 'unknown') => void;
  onEnd: () => void;
}

export function createSpeechRecognizer(callbacks: SpeechSessionCallbacks): SpeechRecognitionLike | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError('unsupported');
    return null;
  }
  const recognizer = new Ctor();
  recognizer.lang = 'en-US';
  recognizer.continuous = false;
  recognizer.interimResults = true;
  recognizer.maxAlternatives = 1;

  recognizer.onresult = (event: SpeechRecognitionEventLike) => {
    let interim = '';
    let finalStr = '';
    for (let i = 0; i < event.results.length; i++) {
      const res = event.results[i];
      const text = res[0]?.transcript ?? '';
      if (res.isFinal) finalStr += (finalStr ? ' ' : '') + text.trim();
      else interim += text;
    }
    if (finalStr) callbacks.onTranscript(finalStr, true);
    else if (interim) callbacks.onTranscript(interim.trim(), false);
  };

  recognizer.onerror = (event: SpeechRecognitionErrorEventLike) => {
    const err = event.error;
    if (err === 'not-allowed' || err === 'service-not-allowed') callbacks.onError('not-allowed');
    else if (err === 'no-speech') callbacks.onError('no-speech');
    else if (err === 'network') callbacks.onError('network');
    else callbacks.onError('unknown');
  };

  recognizer.onend = () => callbacks.onEnd();
  return recognizer;
}
