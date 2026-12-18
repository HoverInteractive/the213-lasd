/* LASD on THE 213 — site script (home + careers) */

// ▶ Is the LASD taking applications? true = open, false = closed (the form is hidden).
//   Keep this in step with lasdOpen in the bot's config.js and the LASD card on the213.org/apply.html (data-open).
const HIRING = false;

// ▶ Same Discord invite as the main site.
const DISCORD_INVITE = "https://discord.gg/the213";

const LOCAL = location.hostname === "localhost" || location.hostname === "127.0.0.1";
const APPLY_ENDPOINT = LOCAL ? "http://localhost:8213/apply" : "https://apply.the213.org/apply";

document.querySelectorAll("[data-discord]").forEach((a) => {
  a.href = DISCORD_INVITE;
  a.target = "_blank";
  a.rel = "noopener";
});

// When testing on this PC, links to the main site go to its local copy.
if (LOCAL) {
  document.querySelectorAll("a[href^='https://the213.org']").forEach((a) => {
    a.href = "http://localhost:5213" + a.href.slice("https://the213.org".length);
  });
}

// Closed: swap the hiring texts and hide the form.
const form = document.getElementById("lasd-form");
if (!HIRING) {
  document.querySelectorAll("[data-closed]").forEach((el) => (el.textContent = el.dataset.closed));
  const heroLink = document.querySelector(".c-hero-text a");
  if (heroLink) heroLink.href = "#process";
  const closed = document.querySelector(".apply-closed");
  if (closed) closed.hidden = false;
  if (form) form.hidden = true;
}

// Header shrinks once you scroll.
const header = document.querySelector(".header");
const onScroll = () => header.classList.toggle("is-stuck", window.scrollY > 60);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

// Mobile menu
const btn = document.querySelector(".menu-btn");
const menu = document.querySelector(".menu");
btn.addEventListener("click", () => {
  const open = menu.classList.toggle("is-open");
  btn.setAttribute("aria-expanded", String(open));
});
menu.addEventListener("click", (e) => {
  if (e.target.closest("a")) {
    menu.classList.remove("is-open");
    btn.setAttribute("aria-expanded", "false");
  }
});

document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

// ---------- careers page: the application ----------
if (form) {
  // "Why the LASD?" counter
  document.querySelectorAll("[data-count-for]").forEach((out) => {
    const field = form.elements[out.dataset.countFor];
    const min = Number(field.minLength) || 0;
    const draw = () => {
      out.textContent = `${field.value.length} / ${min} characters minimum`;
      out.classList.toggle("is-ok", field.value.length >= min);
    };
    field.addEventListener("input", draw);
    draw();
  });

  const ERRORS = {
    not_in_server: "We couldn't find that Discord username in our server. Join the Discord first, check the spelling (your username, not your display name) and send it again.",
    not_civilian: "You need to be accepted as a civilian on THE 213 before you can apply to the LASD.",
    pending: "You already have an LASD application waiting for review. You'll hear back on Discord.",
    already_accepted: "You're already in the LASD.",
    closed: "Applications are closed right now.",
    rate_limited: "Too many attempts. Try again in an hour.",
    length: "One of your answers is too long or too short.",
  };
  const msg = form.querySelector(".msg");
  const say = (text, kind) => { msg.textContent = text; msg.dataset.kind = kind || ""; };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    form.classList.add("was-checked");
    const bad = [...form.elements].find((el) => el.willValidate && !el.checkValidity());
    if (bad) {
      say("Some answers are missing or too short. Check the highlighted fields.", "error");
      bad.focus();
      return;
    }

    const data = Object.fromEntries(new FormData(form));
    data.rules = form.elements.rules.checked;
    data.type = "lasd";
    const button = form.querySelector(".btn");
    button.disabled = true;
    say("Sending…");
    try {
      const res = await fetch(APPLY_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) {
        say(ERRORS[out.error] || "Something went wrong on our side. Try again in a few minutes.", "error");
        if (out.error === "not_in_server") form.elements.discord.focus();
        return;
      }
      form.innerHTML = `<div class="done"><h3>Application received.</h3><p>Staff will review it and the bot will message you on Discord with the result.</p></div>`;
    } catch {
      say("Couldn't reach our server. Try again in a few minutes.", "error");
    } finally {
      button.disabled = false;
    }
  });
}
