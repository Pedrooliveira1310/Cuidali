(() => {
  const mobile = matchMedia("(pointer: coarse) and (max-width: 950px)").matches;
  const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if ((!mobile && !installed) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (typeof HTMLDialogElement === "undefined" || typeof HTMLDialogElement.prototype.showModal !== "function") return;

  try {
    const key = "cuidali.intro.seen";
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch { /* Playback still works when storage is unavailable. */ }

  const dialog = document.createElement("dialog");
  dialog.className = "cuidali-intro";
  dialog.setAttribute("aria-label", "Abertura do Cuidali");
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.setAttribute("aria-hidden", "true");
  const skip = document.createElement("button");
  skip.type = "button";
  skip.textContent = "Pular abertura";
  dialog.append(video, skip);
  document.body.append(dialog);

  const deadline = setTimeout(finish, 6500);
  function finish() {
    clearTimeout(deadline);
    video.pause();
    dialog.remove();
  }
  skip.addEventListener("click", finish);
  dialog.addEventListener("close", finish);
  video.addEventListener("ended", finish);
  video.addEventListener("error", finish);
  dialog.showModal();
  video.src = "/cuidali-intro.mp4";
  video.play().catch(finish);
})();
