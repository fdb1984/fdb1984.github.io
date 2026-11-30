"use strict";
for (const button of document.querySelectorAll("[data-copy-app-link]")) {
  button.addEventListener("click", async () => {
    const status = button.closest(".drone-share-action").querySelector("[role=status]");
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText("https://debruinstudio.nl/droneatlas/");
      status.textContent = button.dataset.copySuccess;
    } catch {
      status.textContent = button.dataset.copyFailure;
    }
  });
}
