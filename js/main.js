// Public contact email. Leave empty to keep the email links hidden.
const EMAIL = "";

if (EMAIL) {
  document.querySelectorAll("[data-mail]").forEach((a) => {
    a.href = "mailto:" + EMAIL;
    a.hidden = false;
  });
}

// Home page: one working day at three sample sites.
(() => {
  const day = document.getElementById("day");
  if (!day) return;

  // from, to, who, what they do, and where they stand in the drawing
  const PLAN = {
    shops: [
      [6, 8.5, "Cleaner", "washing the walkway", 128, 380],
      [10, 11, "Inspector", "checking drains and lights", 322, 380],
      [15, 16, "Supplies", "restocking the shared restroom", 224, 380],
      [21, 22, "Cleaner", "clearing rubbish after closing", 324, 380],
    ],
    office: [
      [7, 9, "Cleaner", "finishing the meeting floors", 154, 172],
      [8.5, 17.5, "Front desk", "receiving visitors", 184, 380],
      [10.5, 12, "Inspector", "checking the rooftop pumps", 232, 32],
      [14, 15, "Supplies", "topping up soap and tissue", 240, 258],
      [18.5, 20.5, "Cleaner", "working through the upper floors", 283, 129],
    ],
    factory: [
      [7, 16, "General worker", "helping at the loading bay", 116, 380],
      [9, 10, "Inspector", "checking exits and extinguishers", 317, 380],
      [13, 13.75, "Supplies", "delivering gloves and cleaner", 262, 380],
      [16.5, 18, "Cleaner", "sweeping the production floor", 206, 380],
    ],
  };
  // hour, top of sky, bottom of sky, brightness of the walls
  const SKY = [
    [6, "26305c", "5a5684", 0.5], [7.25, "7f97c6", "f8bd86", 0.88], [8.75, "8cc6ee", "e9f3ee", 1],
    [17, "84bde6", "f6e6bd", 1], [19, "6a6ea6", "f39a5c", 0.8], [20.25, "222a52", "4a4a78", 0.48], [22, "151a36", "2c3158", 0.4],
  ];

  const range = document.getElementById("time");
  const hour = document.getElementById("hour");
  const play = document.getElementById("play");
  const lights = [...day.querySelectorAll("[data-on]")].map((el) => {
    const [a, b] = el.dataset.on.split("-").map(Number);
    return { el, a, b };
  });

  const clock = (t) => {
    const h = Math.floor(t), m = Math.round((t - h) * 60);
    return ((h + 11) % 12 + 1) + ":" + String(m).padStart(2, "0") + (h < 12 ? " am" : " pm");
  };
  const mix = (a, b, k) => "#" + [0, 2, 4].map((i) => {
    const p = parseInt(a.substr(i, 2), 16), q = parseInt(b.substr(i, 2), 16);
    return Math.round(p + (q - p) * k).toString(16).padStart(2, "0");
  }).join("");

  const NS = "http://www.w3.org/2000/svg";
  const sites = [...day.querySelectorAll(".site")].map((el) => {
    const tasks = PLAN[el.dataset.site].map(([from, to, who, what, x, y]) => {
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "person");
      g.setAttribute("transform", `translate(${x} ${y})`);
      g.innerHTML = '<path class="legs" d="M-3.5-3v-7M3.5-3v-7"/><rect class="vest" x="-8" y="-26" width="16" height="17" rx="5"/><circle cy="-32" r="6.5"/>';
      el.querySelector(".crew").append(g);
      return { from, to, who, what, g };
    });
    return { tasks, now: el.querySelector(".now"), next: el.querySelector(".next"), key: "" };
  });

  const show = () => {
    const t = Number(range.value);
    hour.textContent = clock(t);
    range.setAttribute("aria-valuetext", clock(t));

    const i = Math.max(1, SKY.findIndex((s) => s[0] >= t));
    const a = SKY[i - 1], b = SKY[i], k = (t - a[0]) / (b[0] - a[0]);
    day.style.setProperty("--top", mix(a[1], b[1], k));
    day.style.setProperty("--low", mix(a[2], b[2], k));
    day.style.setProperty("--light", (a[3] + (b[3] - a[3]) * k).toFixed(2));
    lights.forEach((l) => l.el.classList.toggle("lit", t >= l.a && t < l.b));

    sites.forEach((s) => {
      const here = s.tasks.filter((j) => t >= j.from && t < j.to);
      const next = s.tasks.find((j) => j.from > t);
      s.tasks.forEach((j) => { j.g.style.opacity = here.includes(j) ? 1 : 0; });
      const key = here.map((j) => j.from).join() + "/" + (next ? next.from : "");
      if (key === s.key) return;
      s.key = key;
      s.now.replaceChildren(...(here.length ? here : [null]).map((j) => {
        const li = document.createElement("li");
        if (j) {
          const who = document.createElement("b");
          who.textContent = j.who;
          li.append(who, " " + j.what);
        } else {
          li.textContent = "Nobody needed on site right now";
        }
        return li;
      }));
      s.next.textContent = next ? `Next: ${next.who.toLowerCase()} at ${clock(next.from)}` : "Done for today";
    });
  };

  // Playing runs 16 hours in about 20 seconds and stops at the end.
  let frame = 0, last = 0, t = 0;
  const stop = () => { cancelAnimationFrame(frame); frame = 0; play.textContent = "Play the day"; };
  const tick = (ms) => {
    t += Math.min(ms - last, 60) / 1000 * 0.8;
    last = ms;
    range.value = t;
    show();
    if (t >= 22) stop(); else frame = requestAnimationFrame(tick);
  };
  play.addEventListener("click", () => {
    if (frame) return stop();
    t = Number(range.value) >= 22 ? 6 : Number(range.value);
    last = performance.now();
    play.textContent = "Pause";
    frame = requestAnimationFrame(tick);
  });
  range.addEventListener("input", () => { if (frame) stop(); show(); });

  // Keep the dark ground level with the foot of the buildings.
  const sky = day.querySelector(".sky"), report = day.querySelector(".report");
  new ResizeObserver(() => sky.style.setProperty("--ground", report.offsetHeight + "px")).observe(report);
  show();
})();

// System page: a sample inspection round that raises jobs.
(() => {
  const list = document.getElementById("checks");
  if (!list) return;
  const CHECKS = [
    ["Lift lobby lights", "Replace the lift lobby light", "Technician, today"],
    ["Water pump room", "Service the water pump", "Technician, tomorrow morning"],
    ["Roof drains", "Clear the roof drains", "General worker, before the next rain", true],
    ["Fire extinguishers", "Arrange extinguisher servicing", "Office, booked this week"],
    ["Restroom taps", "Fix the restroom tap", "Technician, today"],
  ].map(([name, job, who, bad]) => ({ name, job, who, bad: !!bad }));
  const jobs = document.getElementById("jobs"), tally = document.getElementById("tally");

  const render = () => {
    CHECKS.forEach((c) => {
      c.ok.setAttribute("aria-pressed", String(!c.bad));
      c.no.setAttribute("aria-pressed", String(c.bad));
    });
    const open = CHECKS.filter((c) => c.bad);
    tally.textContent = open.length === 0 ? "No jobs raised" : open.length === 1 ? "1 job raised" : open.length + " jobs raised";
    jobs.replaceChildren(...open.map((c) => {
      const li = document.createElement("li"), b = document.createElement("b");
      b.textContent = c.job;
      li.append(b, c.who);
      return li;
    }));
    if (!open.length) {
      const li = document.createElement("li");
      li.textContent = "The round is saved as all clear.";
      jobs.append(li);
    }
  };

  CHECKS.forEach((c) => {
    const li = document.createElement("li"), name = document.createElement("span"), pick = document.createElement("div");
    name.textContent = c.name;
    pick.className = "pick";
    pick.setAttribute("role", "group");
    pick.setAttribute("aria-label", c.name);
    const button = (text, bad) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      if (bad) b.className = "bad";
      b.addEventListener("click", () => { c.bad = bad; render(); });
      pick.append(b);
      return b;
    };
    c.ok = button("Fine", false);
    c.no = button("Needs work", true);
    li.append(name, pick);
    list.append(li);
  });
  render();
})();
