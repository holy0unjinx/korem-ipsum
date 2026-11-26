"use strict";
const form = document.getElementById("generator");
const amount = document.getElementById("amount");
const result = document.getElementById("result");
const summary = document.getElementById("summary");
const feedback = document.getElementById("feedback");
const copy = document.getElementById("copy");
const download = document.getElementById("download");
const presets = document.getElementById("presets");
const submit = form.querySelector('button[type="submit"]');
const generator = globalThis.KoremGenerator;
const remembered = { sentences: "5", characters: "500" };
const language = () => form.elements.language.value;
const mode = () => form.elements.mode.value;
let lastMode = mode();
let resultLanguage = language();
let copyTimer;
let resizeFrame;
let generation = 0;
const loadCorpus = globalThis.KoremCorpus.load;
function saveSettings() {
  remembered[mode()] = amount.value;
  try {
    localStorage.setItem(
      "korem-settings",
      JSON.stringify({
        language: language(),
        mode: mode(),
        amounts: remembered,
      }),
    );
  } catch {}
}
function syncPresets() {
  for (const button of presets.children)
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.amount === amount.value),
    );
}
function syncControls() {
  const sentences = mode() === "sentences";
  amount.max = sentences ? "1000" : "50000";
  amount.setAttribute("aria-label", sentences ? "문장 수" : "글자 수");
  document.getElementById("unit").textContent = sentences ? "문장" : "글자";
  presets.replaceChildren(
    ...(sentences ? [3, 5, 10] : [200, 500, 1000]).map((n) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.amount = String(n);
      button.textContent = `${n.toLocaleString()}${sentences ? "문장" : "글자"}`;
      return button;
    }),
  );
  syncPresets();
}
function sizeResult() {
  result.style.height = "auto";
  result.style.height = `${result.scrollHeight + 2}px`;
}
async function generate() {
  const request = ++generation;
  form.removeAttribute('aria-busy');
  submit.disabled = false;
  amount.setCustomValidity("");
  if (!form.reportValidity()) return;
  const n = Number(amount.value);
  if (!Number.isSafeInteger(n)) {
    amount.setCustomValidity("1 이상의 정수를 입력해 주세요.");
    amount.reportValidity();
    return;
  }
  const selectedLanguage = language();
  const selectedMode = mode();
  form.setAttribute('aria-busy', 'true');
  submit.disabled = true;
  feedback.textContent = '자료를 불러오는 중입니다.';
  let corpus;
  try {
    corpus = await loadCorpus(selectedLanguage);
  } catch {
    if (request === generation) {
      feedback.textContent = '자료를 불러오지 못했습니다. 새로 생성을 눌러 다시 시도해 주세요.';
      form.removeAttribute('aria-busy');
      submit.disabled = false;
    }
    return;
  }
  if (request !== generation) return;
  const selected =
    selectedMode === "sentences"
      ? generator.bySentences(corpus, n)
      : generator.byCharacters(corpus, n);
  result.value = selected.join(" ");
  result.lang = selectedLanguage;
  resultLanguage = selectedLanguage;
  const length = generator.count(result.value);
  summary.textContent = `${selected.length.toLocaleString()}문장, ${length.toLocaleString()}글자`;
  feedback.textContent = "";
  copy.textContent = "복사하기";
  clearTimeout(copyTimer);
  copy.disabled = download.disabled = !result.value;
  result.scrollTop = 0;
  saveSettings();
  syncPresets();
  sizeResult();
  form.removeAttribute('aria-busy');
  submit.disabled = false;
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  generate();
});
amount.addEventListener("input", () => {
  amount.setCustomValidity("");
  syncPresets();
});
form.addEventListener("change", (event) => {
  if (event.target.name === "mode") {
    remembered[lastMode] = amount.value;
    lastMode = mode();
    amount.value = remembered[mode()];
    amount.setCustomValidity("");
    syncControls();
    generate();
  } else if (event.target.name === "language") generate();
});
presets.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-amount]");
  if (!button) return;
  amount.value = button.dataset.amount;
  generate();
});
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    generate();
  }
});
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(result.value);
    copy.textContent = "복사됨";
    feedback.textContent = "클립보드에 복사했습니다.";
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copy.textContent = "복사하기";
      feedback.textContent = "";
    }, 2200);
  } catch {
    result.focus();
    result.select();
    feedback.textContent =
      "텍스트를 선택했습니다. Ctrl+C 또는 복사 메뉴로 복사해 주세요.";
  }
});
download.addEventListener("click", () => {
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", result.value], { type: "text/plain;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `korem-ipsum-${resultLanguage}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  feedback.textContent = "TXT 파일을 저장했습니다.";
});
try {
  const saved = JSON.parse(localStorage.getItem("korem-settings"));
  if (
    saved &&
    ["ko", "en"].includes(saved.language) &&
    ["sentences", "characters"].includes(saved.mode)
  ) {
    form.elements.language.value = saved.language;
    form.elements.mode.value = saved.mode;
    for (const [key, limit] of [
      ["sentences", 1000],
      ["characters", 50000],
    ]) {
      const value = Number(saved.amounts?.[key]);
      if (Number.isSafeInteger(value) && value >= 1 && value <= limit)
        remembered[key] = String(value);
    }
    amount.value = remembered[mode()];
    lastMode = mode();
  }
} catch {}
window.addEventListener("resize", () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(sizeResult);
});
document.fonts.ready.then(sizeResult);
syncControls();
generate();
