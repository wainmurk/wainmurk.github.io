const form = document.getElementById("checklistForm");
const captureRoot = document.getElementById("captureRoot");
const screenshotButton = document.getElementById("screenshotButton");
const completedCount = document.getElementById("completedCount");
const totalCount = document.getElementById("totalCount");
const boardNumberInput = document.getElementById("boardNumber");
const baseNumberInput = document.getElementById("baseNumber");
const checkboxes = Array.from(document.querySelectorAll(".check-input"));

function updateProgress() {
  const completed = checkboxes.filter((item) => item.checked).length;
  completedCount.textContent = String(completed);
  totalCount.textContent = String(checkboxes.length);

  if (completed === 0) {
    captureRoot.style.boxShadow = "";
    return;
  }

  if (completed === checkboxes.length) {
    captureRoot.style.boxShadow = "0 28px 90px rgba(240, 179, 77, 0.24)";
    return;
  }

  captureRoot.style.boxShadow = "0 28px 80px rgba(0, 0, 0, 0.38)";
}

function slugify(value, fallback) {
  const normalized = value
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

  return normalized || fallback;
}

async function createChecklistScreenshot() {
  if (typeof window.html2canvas !== "function") {
    window.alert("Бібліотека для скриншота не завантажилась. Оновіть сторінку і спробуйте ще раз.");
    return;
  }

  const originalLabel = screenshotButton.textContent;
  screenshotButton.disabled = true;
  screenshotButton.textContent = "Створюю...";

  try {
    const canvas = await window.html2canvas(captureRoot, {
      backgroundColor: "#1f231c",
      scale: Math.min(window.devicePixelRatio || 1, 2),
      useCORS: true,
      scrollX: 0,
      scrollY: -window.scrollY,
      windowWidth: document.documentElement.scrollWidth,
      windowHeight: document.documentElement.scrollHeight,
    });

    const link = document.createElement("a");
    const board = slugify(boardNumberInput.value, "bort");
    const base = slugify(baseNumberInput.value, "baza");
    const dateStamp = new Date().toISOString().slice(0, 10);

    link.href = canvas.toDataURL("image/png");
    link.download = `checklist-${board}-${base}-${dateStamp}.png`;
    link.click();
  } catch (error) {
    console.error(error);
    window.alert("Не вдалося створити скриншот. Спробуйте ще раз.");
  } finally {
    screenshotButton.disabled = false;
    screenshotButton.textContent = originalLabel;
  }
}

form.addEventListener("change", (event) => {
  if (event.target instanceof HTMLInputElement && event.target.type === "checkbox") {
    updateProgress();
  }
});

form.addEventListener("reset", () => {
  window.requestAnimationFrame(() => {
    updateProgress();
    boardNumberInput.focus();
  });
});

screenshotButton.addEventListener("click", createChecklistScreenshot);

updateProgress();
