const challengePool = [
  { amount: 1000, days: 3, weight: 11, message: "アイデア勝負！おいしく賢く食べきろう。" },
  { amount: 1500, days: 4, weight: 14, message: "作り置きも活用して、4日間を楽しもう！" },
  { amount: 2000, days: 5, weight: 18, message: "買い物上手になれる5日間チャレンジ！" },
  { amount: 2500, days: 6, weight: 17, message: "無駄なく使って、6日間を乗り切ろう！" },
  { amount: 3000, days: 7, weight: 16, message: "一週間、工夫しながら楽しく食べきろう！" },
  { amount: 3500, days: 7, weight: 10, message: "節約と満足を両立する一週間！" },
  { amount: 4000, days: 7, weight: 7, message: "ちょっと余裕を持って、一週間を楽しもう。" },
  { amount: 4500, days: 7, weight: 4, message: "工夫次第で毎日しっかり食べられる！" },
  { amount: 5000, days: 7, weight: 3, message: "最高予算！おいしい一週間にしよう。" }
];

const amountSamples = challengePool.map((challenge) => challenge.amount);
const daySamples = [...new Set(challengePool.map((challenge) => challenge.days))];

const heroAmount = document.querySelector("#heroAmount");
const heroDays = document.querySelector("#heroDays");
const lotteryMachine = document.querySelector("#lotteryMachine");
const drawButton = document.querySelector("#drawButton");
const resultLayer = document.querySelector("#resultLayer");
const resultCard = document.querySelector(".result-card");
const resultBall = document.querySelector("#resultBall");
const resultConfetti = document.querySelector("#resultConfetti");
const resultAmount = document.querySelector("#resultAmount");
const resultDays = document.querySelector("#resultDays");
const resultTitleAmount = document.querySelector("#resultTitleAmount");
const resultTitleDays = document.querySelector("#resultTitleDays");
const resultMessage = document.querySelector("#resultMessage");
const dailyBudget = document.querySelector("#dailyBudget");
const againButton = document.querySelector("#againButton");
const soundButton = document.querySelector("#soundButton");

let isDrawing = false;
let isSoundOn = true;
let rollingTimer = null;
let audioContext = null;

function formatAmount(value) {
  return new Intl.NumberFormat("ja-JP").format(value);
}

function animateNumber(element, value) {
  element.textContent = value;
  element.classList.remove("tick");
  void element.offsetWidth;
  element.classList.add("tick");
}

function startIdleRoll() {
  stopIdleRoll();
  rollingTimer = window.setInterval(() => {
    const amount = amountSamples[Math.floor(Math.random() * amountSamples.length)];
    const days = daySamples[Math.floor(Math.random() * daySamples.length)];
    animateNumber(heroAmount, formatAmount(amount));
    animateNumber(heroDays, days);
  }, 720);
}

function stopIdleRoll() {
  if (rollingTimer !== null) {
    window.clearInterval(rollingTimer);
    rollingTimer = null;
  }
}

function chooseChallenge() {
  const previousKey = localStorage.getItem("cookgo-budget-last-result");
  const candidates = challengePool.filter((challenge) => `${challenge.amount}-${challenge.days}` !== previousKey);
  const totalWeight = candidates.reduce((sum, challenge) => sum + challenge.weight, 0);
  let random = Math.random() * totalWeight;

  for (const challenge of candidates) {
    random -= challenge.weight;
    if (random <= 0) return challenge;
  }

  return candidates[candidates.length - 1];
}

function playTone(frequency, duration, delay = 0, type = "sine", volume = 0.055) {
  if (!isSoundOn) return;
  audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
  const startAt = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.02);
}

function playShakeSound() {
  [0, 0.1, 0.2, 0.3, 0.4].forEach((delay, index) => {
    playTone(170 + index * 22, 0.07, delay, "triangle", 0.035);
  });
}

function playResultSound() {
  playTone(392, 0.18, 0, "sine", 0.06);
  playTone(523, 0.2, 0.12, "sine", 0.06);
  playTone(659, 0.35, 0.25, "sine", 0.075);
}

function createConfetti() {
  const colors = ["#ff6536", "#ffc928", "#15945c", "#65c7e8", "#ff8bb7"];
  resultConfetti.replaceChildren();
  for (let index = 0; index < 40; index += 1) {
    const piece = document.createElement("span");
    piece.style.setProperty("--x", `${Math.random() * 100}%`);
    piece.style.setProperty("--w", `${5 + Math.random() * 8}px`);
    piece.style.setProperty("--h", `${9 + Math.random() * 14}px`);
    piece.style.setProperty("--color", colors[index % colors.length]);
    piece.style.setProperty("--duration", `${1.5 + Math.random() * 1.3}s`);
    piece.style.setProperty("--delay", `${0.55 + Math.random() * 0.5}s`);
    piece.style.setProperty("--rotate", `${Math.random() * 180}deg`);
    resultConfetti.append(piece);
  }
}

function fillResult(challenge) {
  const formattedAmount = formatAmount(challenge.amount);
  resultAmount.textContent = formattedAmount;
  resultDays.textContent = challenge.days;
  resultTitleAmount.textContent = formattedAmount;
  resultTitleDays.textContent = challenge.days;
  resultMessage.textContent = challenge.message;
  dailyBudget.textContent = formatAmount(Math.round(challenge.amount / challenge.days));
  resultBall.dataset.tier = challenge.amount;
}

function settleHero(challenge) {
  animateNumber(heroAmount, formatAmount(challenge.amount));
  animateNumber(heroDays, challenge.days);
}

function openResult(challenge) {
  fillResult(challenge);
  createConfetti();
  resultCard.scrollTop = 0;
  resultLayer.classList.remove("is-open");
  void resultLayer.offsetWidth;
  resultLayer.classList.add("is-open");
  resultLayer.setAttribute("aria-hidden", "false");
  document.body.classList.add("result-open");
  window.setTimeout(() => settleHero(challenge), 720);
  window.setTimeout(playResultSound, 670);
  window.setTimeout(() => document.querySelector(".close-button").focus({ preventScroll: true }), 1230);
}

function closeResult({ restartRoll = true } = {}) {
  if (!resultLayer.classList.contains("is-open")) return;
  resultLayer.classList.remove("is-open");
  resultLayer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("result-open");
  if (restartRoll) startIdleRoll();
  window.setTimeout(() => drawButton.focus({ preventScroll: true }), 190);
}

function rollHeroFast() {
  let counter = 0;
  return window.setInterval(() => {
    const challenge = challengePool[counter % challengePool.length];
    animateNumber(heroAmount, formatAmount(challenge.amount));
    animateNumber(heroDays, challenge.days);
    counter += 1;
  }, 70);
}

function drawChallenge() {
  if (isDrawing) return;
  isDrawing = true;
  stopIdleRoll();
  drawButton.disabled = true;
  drawButton.lastChild.textContent = " 抽選中…";
  lotteryMachine.classList.remove("is-shaking");
  void lotteryMachine.offsetWidth;
  lotteryMachine.classList.add("is-shaking");
  const fastRollTimer = rollHeroFast();
  const challenge = chooseChallenge();
  localStorage.setItem("cookgo-budget-last-result", `${challenge.amount}-${challenge.days}`);
  playShakeSound();

  window.setTimeout(() => {
    window.clearInterval(fastRollTimer);
    lotteryMachine.classList.remove("is-shaking");
    openResult(challenge);
    drawButton.disabled = false;
    drawButton.lastChild.textContent = " チャレンジを引く";
    isDrawing = false;
  }, 820);
}

drawButton.addEventListener("click", drawChallenge);
lotteryMachine.addEventListener("click", drawChallenge);

againButton.addEventListener("click", () => {
  closeResult({ restartRoll: false });
  window.setTimeout(drawChallenge, 220);
});

document.querySelectorAll("[data-close-result]").forEach((button) => {
  button.addEventListener("click", () => closeResult());
});

soundButton.addEventListener("click", () => {
  isSoundOn = !isSoundOn;
  soundButton.setAttribute("aria-pressed", String(isSoundOn));
  soundButton.setAttribute("aria-label", isSoundOn ? "サウンドをオフにする" : "サウンドをオンにする");
  soundButton.querySelector("span").textContent = isSoundOn ? "♪" : "×";
  if (isSoundOn) playTone(523, 0.15, 0, "sine", 0.05);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeResult();
  if ((event.key === "Enter" || event.key === " ") && document.activeElement === lotteryMachine) {
    event.preventDefault();
    drawChallenge();
  }
});

startIdleRoll();
