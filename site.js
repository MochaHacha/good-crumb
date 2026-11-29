const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#site-nav");
const compactLayout = window.matchMedia("(max-width: 760px)");

function setMenu(open) {
  navigation.hidden = !open;
  menuButton.setAttribute("aria-expanded", String(open));
}

function updateMenu() {
  menuButton.hidden = !compactLayout.matches;
  setMenu(!compactLayout.matches);
}

updateMenu();
compactLayout.addEventListener("change", updateMenu);
menuButton.addEventListener("click", () => setMenu(navigation.hidden));

navigation.addEventListener("click", (event) => {
  if (compactLayout.matches && event.target.closest("a")) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && compactLayout.matches && !navigation.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});

const { phone, email, telegram, location: address } = window.goodCrumbContacts;
const contactList = document.querySelector("#contact-list");
const telegramName = telegram.trim().replace(/^@/, "");
const contacts = [
  { label: "Телефон", value: phone.trim(), href: `tel:${phone.replace(/[^+\d]/g, "")}` },
  { label: "Почта", value: email.trim(), href: `mailto:${email.trim()}` },
  { label: "Telegram", value: telegramName && `@${telegramName}`, href: `https://t.me/${encodeURIComponent(telegramName)}` },
  { label: "Адрес", value: address.trim() },
];

for (const { label, value, href } of contacts) {
  if (!value) continue;

  const item = document.createElement("li");
  const title = document.createElement("span");
  const detail = document.createElement(href ? "a" : "span");
  title.textContent = label;
  detail.textContent = value;
  if (href) detail.href = href;
  item.append(title, detail);
  contactList.append(item);
}

if (contactList.children.length) {
  contactList.hidden = false;
  document.querySelector("#contacts-placeholder").hidden = true;
}

function lightMound(hero) {
  const canvas = hero.querySelector(".mound-surface");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const photo = new Image();
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let pointerX = .5, pointerY = .5, x = .5, y = .5;
  let strength = 0, active = false, phase = 0;
  let frame = 0, previousTime = 0;

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    active = false;
    strength = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function render(time) {
    frame = 0;
    const dt = Math.min((time - previousTime) / 1000, .06);
    previousTime = time;
    const ease = 1 - Math.exp(-dt * 7);
    strength += ((active ? 1 : 0) - strength) * ease;
    x += (pointerX - x) * ease;
    y += (pointerY - y) * ease;
    phase += dt * .85;
    if (!active && strength < .004) {
      reset();
      return;
    }

    // Match the resting photograph's cover crop and 45% vertical alignment.
    const w = canvas.width, h = canvas.height;
    const cover = Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
    const scale = cover * (1 + strength * .025);
    const srcW = w / scale, srcH = h / scale;
    const left = (photo.naturalWidth - srcW) / 2;
    const top = (photo.naturalHeight - srcH) * .45;
    const band = Math.max(4, Math.round(w / 144));

    // Bend the surface in adjoining strips, then relight the whole texture.
    const offset = phase - x * 7.4 + (y - .5) * 2.2;
    for (let column = 0; column < w; column += band) {
      const width = Math.min(band, w - column);
      const u = (column + width / 2) / w;
      const rise = Math.sin(u * 7.4 + offset) * strength * srcH * .005;
      const sy = Math.max(0, Math.min(photo.naturalHeight - srcH, top + rise));
      const sx = left + column / scale;
      ctx.drawImage(photo, sx, sy, width / scale, srcH, column, 0, width, h);
    }
    const light = ctx.createLinearGradient(0, h * y * .3, w, h * (1 - y) * .3);
    for (let step = 0; step <= 24; step++) {
      const u = step / 24;
      const shade = Math.round(145 + 105 * Math.cos(u * 7.4 + offset));
      light.addColorStop(u, `rgb(${shade}, ${shade}, ${shade})`);
    }
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = strength * .85;
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    frame = requestAnimationFrame(render);
  }

  function start() {
    if (frame || !active || reduceMotion.matches || !photo.complete || !photo.naturalWidth) return;
    previousTime = performance.now();
    frame = requestAnimationFrame(render);
  }

  function track(event) {
    if (!event.isPrimary || reduceMotion.matches) return;
    const area = hero.getBoundingClientRect();
    pointerX = (event.clientX - area.left) / area.width;
    pointerY = (event.clientY - area.top) / area.height;
    active = true;
    start();
  }

  function release() { active = false; }
  new ResizeObserver(() => {
    const density = Math.min(devicePixelRatio, 1.5, 1920 / hero.clientWidth);
    canvas.width = Math.max(1, Math.round(hero.clientWidth * density));
    canvas.height = Math.max(1, Math.round(hero.clientHeight * density));
  }).observe(hero);
  photo.onload = start;
  photo.src = "assets/granules-hero.webp";
  hero.addEventListener("pointerenter", track);
  hero.addEventListener("pointermove", track, { passive: true });
  hero.addEventListener("pointerdown", track, { passive: true });
  hero.addEventListener("pointerleave", release);
  hero.addEventListener("pointercancel", release);
  hero.addEventListener("pointerup", event => { if (event.pointerType !== "mouse") release(); });
  reduceMotion.addEventListener("change", reset);
  document.addEventListener("visibilitychange", reset);
}

lightMound(document.querySelector(".hero"));
