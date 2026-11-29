type RecognitionEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
  error?: string;
};

type RecognitionInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type RecognitionCtor = new () => RecognitionInstance;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const host = window as Window & {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

export function recognitionSupported() {
  return recognitionCtor() !== null;
}

export function speakSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function pickChineseVoice() {
  const voices = window.speechSynthesis.getVoices();
  const matches = voices.filter((voice) => /zh([-_]CN)?|Chinese|中文|普通话|Ting/i.test(`${voice.lang} ${voice.name}`));
  return matches.find((voice) => /zh[-_]CN/i.test(voice.lang)) ?? matches[0] ?? null;
}

/** Must be called from a tap. iOS Safari drops speech that waits on a promise. */
export function speakChinese(text: string, muted = false, rate = 0.86) {
  if (muted || !speakSupported() || !text.trim()) return false;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  utterance.rate = rate;
  const voice = pickChineseVoice();
  if (voice) utterance.voice = voice;
  if (window.speechSynthesis.paused) window.speechSynthesis.resume();
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking() {
  if (speakSupported()) window.speechSynthesis.cancel();
}

let audioCtx: AudioContext | null = null;

export function primeSpeech() {
  if (!speakSupported()) return;
  window.speechSynthesis.getVoices();
}

export function primeAudio() {
  primeSpeech();
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  void audioCtx.resume().catch(() => undefined);
}

export function playChime(kind: "ok" | "bad" | "xp", muted: boolean) {
  if (muted || !audioCtx) return;
  const notes = kind === "bad" ? [196] : kind === "xp" ? [523, 659, 784] : [494, 659];
  notes.forEach((freq, index) => {
    const osc = audioCtx!.createOscillator();
    const gain = audioCtx!.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(audioCtx!.destination);
    const start = audioCtx!.currentTime + index * 0.07;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.05, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    osc.start(start);
    osc.stop(start + 0.18);
  });
}

export function listenOnce(timeoutMs = 8000) {
  const Ctor = recognitionCtor();
  if (!Ctor) return Promise.reject(new Error("unsupported"));
  return new Promise<string>((resolve, reject) => {
    const recognition = new Ctor();
    let settled = false;
    const finish = (action: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      action();
    };
    const timer = window.setTimeout(() => {
      recognition.abort();
      finish(() => reject(new Error("timeout")));
    }, timeoutMs);
    recognition.lang = "zh-CN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      finish(() => resolve(transcript));
    };
    recognition.onerror = (event) => {
      finish(() => reject(new Error(event.error || "speech-error")));
    };
    recognition.onend = () => {
      finish(() => reject(new Error("no-speech")));
    };
    try {
      recognition.start();
    } catch (error) {
      finish(() => reject(error instanceof Error ? error : new Error("speech-error")));
    }
  });
}

export async function startRecording(onLevel?: (level: number) => void) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
    ? "audio/webm;codecs=opus"
    : MediaRecorder.isTypeSupported("audio/mp4")
      ? "audio/mp4"
      : "";
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const chunks: Blob[] = [];
  recorder.addEventListener("dataavailable", (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  });

  const audio = new AudioContext();
  const source = audio.createMediaStreamSource(stream);
  const analyser = audio.createAnalyser();
  analyser.fftSize = 256;
  source.connect(analyser);
  const bins = new Uint8Array(analyser.frequencyBinCount);
  let frame = 0;
  const watch = () => {
    analyser.getByteFrequencyData(bins);
    const average = bins.reduce((sum, value) => sum + value, 0) / bins.length / 255;
    onLevel?.(average);
    frame = window.requestAnimationFrame(watch);
  };
  frame = window.requestAnimationFrame(watch);
  recorder.start();

  return {
    stop: () =>
      new Promise<Blob>((resolve) => {
        recorder.addEventListener("stop", () => {
          window.cancelAnimationFrame(frame);
          stream.getTracks().forEach((track) => track.stop());
          void audio.close();
          resolve(new Blob(chunks, { type: recorder.mimeType || "audio/mp4" }));
        }, { once: true });
        if (recorder.state !== "inactive") recorder.stop();
        else resolve(new Blob(chunks, { type: recorder.mimeType || "audio/mp4" }));
      }),
  };
}
