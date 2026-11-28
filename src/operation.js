const start = document.getElementById("start");
const reset = document.getElementById("reset");
const sound = document.getElementById("sound");
const signal = document.getElementById("signal");
const title = document.getElementById("signal-title");
const hint = document.getElementById("hint");
const count = document.getElementById("count");
let touches = 0;
let running = false;
let touching = false;
let audio;

function showReady() {
  touching = false;
  signal.dataset.state = "clear";
  title.textContent = "Clear";
  hint.textContent = "Lift out a piece. Watch for a rim touch.";
}

function playBuzz() {
  if (!sound.checked || audio?.state !== "running") return;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.type = "triangle";
  tone.frequency.value = 160;
  volume.gain.setValueAtTime(0.07, audio.currentTime);
  volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.15);
  tone.connect(volume).connect(audio.destination);
  tone.onended = () => { tone.disconnect(); volume.disconnect(); };
  tone.start();
  tone.stop(audio.currentTime + 0.16);
}

sound.addEventListener("change", async () => {
  if (sound.checked) {
    try {
      audio ??= new AudioContext();
      await audio.resume();
    } catch {
      sound.checked = false;
      sound.disabled = true;
    }
  }
  if (running) signal.focus();
});

start.addEventListener("click", () => {
  running = true;
  start.hidden = true;
  reset.disabled = false;
  showReady();
  signal.focus();
});
reset.addEventListener("click", () => {
  touches = 0;
  count.textContent = "0";
  showReady();
  signal.focus();
});
signal.addEventListener("keydown", event => {
  if (!running || event.code !== "Space") return;
  event.preventDefault();
  if (touching || event.repeat) return;
  touching = true;
  count.textContent = String(++touches);
  signal.dataset.state = "touch";
  title.textContent = "Rim touch!";
  hint.textContent = "Lift the tool away to try again.";
  playBuzz();
});
signal.addEventListener("keyup", event => {
  if (running && event.code === "Space") {
    event.preventDefault();
    showReady();
  }
});
signal.addEventListener("click", () => { if (running) signal.focus(); });
signal.addEventListener("blur", () => {
  if (!running) return;
  touching = false;
  signal.dataset.state = "paused";
  title.textContent = "Paused";
  hint.textContent = "Select this panel to continue playing.";
});
signal.addEventListener("focus", () => { if (running) showReady(); });
window.addEventListener("blur", () => { if (touching) showReady(); });
