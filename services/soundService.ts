const sounds = {
  click: new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAEQ='),
  delete: new Audio('data:audio/wav;base64,UklGRiIAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAAABkYXRhAAAAAIs='),
  confirm: new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAAABkYXRhBAAAAPo=')
};

const playSound = (audio: HTMLAudioElement) => {
  // Allows re-playing the sound even if it's already playing by resetting its current time
  if (!audio.paused) {
    audio.pause();
  }
  audio.currentTime = 0;
  audio.play().catch(e => console.error("Error playing sound:", e));
};

export const playClickSound = () => playSound(sounds.click);
export const playDeleteSound = () => playSound(sounds.delete);
export const playConfirmSound = () => playSound(sounds.confirm);