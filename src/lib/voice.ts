import * as Speech from 'expo-speech';

/** Español latinoamericano general; si el dispositivo no lo tiene usa su voz en español. */
const LANGUAGE = 'es-US';

export function speak(text: string, rate = 1) {
  Speech.stop();
  Speech.speak(text, { language: LANGUAGE, rate });
}

export function stopSpeaking() {
  Speech.stop();
}
