document.documentElement.classList.add("js");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function setupSheets() {
  document.querySelectorAll<HTMLElement>("[data-sheet]").forEach((sheet) => {
    const openers = document.querySelectorAll<HTMLElement>(`[data-sheet-open="${sheet.id}"]`);
    const setOpen = (open: boolean) => {
      sheet.hidden = !open;
      sheet.classList.toggle("hidden", !open);
      openers.forEach((btn) => {
        btn.setAttribute("aria-expanded", String(open));
        if (btn.hasAttribute("data-menu-toggle")) {
          btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        }
      });
      document.body.classList.toggle("overflow-hidden", open);
      if (open) sheet.querySelector<HTMLElement>("[data-sheet-close]")?.focus();
    };
    openers.forEach((btn) => btn.addEventListener("click", () => setOpen(sheet.hidden)));
    sheet.querySelectorAll("[data-sheet-close]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setOpen(false);
        openers[0]?.focus();
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !sheet.hidden) {
        setOpen(false);
        openers[0]?.focus();
      }
    });
  });
}

function setupTabs() {
  document.querySelectorAll<HTMLElement>("[data-tabs]").forEach((root) => {
    const tabs = [...root.querySelectorAll<HTMLButtonElement>("[data-tab]")];
    const panels = [...root.querySelectorAll<HTMLElement>("[data-tab-panel]")];
    const select = (id: string) => {
      tabs.forEach((tab) => {
        const on = tab.dataset.tab === id;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
      });
      panels.forEach((panel) => {
        panel.hidden = panel.dataset.tabPanel !== id;
      });
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => select(tab.dataset.tab ?? ""));
      tab.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const next = e.key === "ArrowRight" ? (i + 1) % tabs.length : (i - 1 + tabs.length) % tabs.length;
        tabs[next]?.focus();
        select(tabs[next]?.dataset.tab ?? "");
      });
    });
  });
}

function setupCarousels() {
  document.querySelectorAll<HTMLElement>("[data-carousel]").forEach((root) => {
    const track = root.querySelector<HTMLElement>("[data-carousel-track]");
    if (!track) return;
    const scrollByCard = (dir: number) => {
      const card = track.querySelector<HTMLElement>(":scope > *");
      const amount = (card?.getBoundingClientRect().width ?? 280) + 16;
      track.scrollBy({ left: dir * amount, behavior: reduceMotion ? "auto" : "smooth" });
    };
    root.querySelector("[data-carousel-prev]")?.addEventListener("click", () => scrollByCard(-1));
    root.querySelector("[data-carousel-next]")?.addEventListener("click", () => scrollByCard(1));
  });
}

function setupFileUploads() {
  document.querySelectorAll<HTMLInputElement>("[data-file-upload]").forEach((input) => {
    const nameEl = input.parentElement?.querySelector("[data-file-name]");
    input.addEventListener("change", () => {
      if (nameEl) nameEl.textContent = input.files?.[0]?.name ?? "";
    });
  });
}

function setupForms() {
  document.querySelectorAll<HTMLFormElement>("form[data-enhance]").forEach((form) => {
    form.addEventListener("submit", () => {
      const btn = form.querySelector<HTMLButtonElement>("button[type=submit]");
      if (!btn) return;
      btn.disabled = true;
      btn.dataset.label = btn.textContent ?? "";
      btn.textContent = "Sending…";
    });
  });

  document.querySelectorAll<HTMLInputElement>("input[type=tel][data-phone]").forEach((input) => {
    input.addEventListener("blur", () => {
      const digits = input.value.replace(/\D/g, "");
      if (digits.length === 10) {
        input.value = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
      }
    });
  });

  document.querySelectorAll<HTMLInputElement>("input[type=date][data-studio-date]").forEach((input) => {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
    input.min = today;
    input.addEventListener("change", () => {
      if (!input.value) return;
      const day = new Date(`${input.value}T12:00:00`).getDay();
      if (day === 0 || day === 1) {
        input.setCustomValidity("The studio is closed Sunday and Monday.");
      } else {
        input.setCustomValidity("");
      }
    });
  });
}

function setupStepper() {
  const form = document.querySelector<HTMLFormElement>("[data-stepper]");
  if (!form) return;
  const steps = [...form.querySelectorAll<HTMLElement>("[data-step]")];
  const navButtons = [...form.querySelectorAll<HTMLButtonElement>("[data-step-jump]")];
  const progress = form.querySelector<HTMLElement>("[data-progress-bar]");
  const progressRoot = form.querySelector<HTMLElement>("[data-progress]");
  let index = 0;

  const show = (next: number) => {
    index = Math.max(0, Math.min(steps.length - 1, next));
    steps.forEach((step, i) => {
      step.hidden = i !== index;
    });
    navButtons.forEach((btn, i) => {
      btn.setAttribute("aria-current", i === index ? "step" : "false");
      btn.classList.toggle("border-[var(--color-raspberry)]", i === index);
    });
    const pct = Math.round(((index + 1) / steps.length) * 100);
    if (progress) progress.style.width = `${pct}%`;
    if (progressRoot) progressRoot.setAttribute("aria-valuenow", String(index + 1));
    form.querySelector<HTMLButtonElement>("[data-step-back]")!.hidden = index === 0;
    form.querySelector<HTMLButtonElement>("[data-step-next]")!.hidden = index === steps.length - 1;
    form.querySelector<HTMLButtonElement>("button[type=submit]")!.hidden = index !== steps.length - 1;
  };

  const currentValid = () => {
    const fields = [...steps[index].querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea")];
    return fields.every((field) => field.reportValidity());
  };

  form.querySelector("[data-step-next]")?.addEventListener("click", () => {
    if (currentValid()) show(index + 1);
  });
  form.querySelector("[data-step-back]")?.addEventListener("click", () => show(index - 1));
  navButtons.forEach((btn, i) => {
    btn.addEventListener("click", () => {
      if (i <= index || currentValid()) show(i);
    });
  });

  form.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && index < steps.length - 1 && (e.target as HTMLElement).tagName !== "TEXTAREA") {
      e.preventDefault();
      if (currentValid()) show(index + 1);
    }
  });

  form.addEventListener("submit", (e) => {
    steps.forEach((step) => {
      step.hidden = false;
    });
    const invalid = steps.some((step) => {
      const fields = [...step.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea")];
      return fields.some((field) => !field.checkValidity());
    });
    if (invalid) {
      e.preventDefault();
      const firstBad = steps.findIndex((step) =>
        [...step.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea")].some((field) => !field.checkValidity()),
      );
      if (firstBad >= 0) show(firstBad);
      currentValid();
    }
  });

  show(0);
}

function setupJournalPager() {
  const root = document.querySelector<HTMLElement>("[data-journal-pager]");
  if (!root) return;
  const items = [...root.querySelectorAll<HTMLElement>("[data-journal-item]")];
  const pageSize = Number(root.dataset.pageSize ?? "2");
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const params = new URLSearchParams(window.location.search);
  let page = Math.min(pages, Math.max(1, Number(params.get("page") ?? "1")));

  const render = () => {
    items.forEach((item, i) => {
      item.hidden = Math.floor(i / pageSize) !== page - 1;
    });
    root.querySelectorAll<HTMLAnchorElement>("[data-page-link]").forEach((link) => {
      const n = Number(link.dataset.pageLink);
      link.setAttribute("aria-current", n === page ? "page" : "false");
      link.classList.toggle("bg-[var(--color-raspberry)]", n === page);
      link.classList.toggle("text-white", n === page);
    });
  };

  root.querySelectorAll<HTMLAnchorElement>("[data-page-link]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      page = Number(link.dataset.pageLink);
      const url = new URL(window.location.href);
      url.searchParams.set("page", String(page));
      history.replaceState({}, "", url);
      render();
    });
  });

  render();
}

setupSheets();
setupTabs();
setupCarousels();
setupFileUploads();
setupForms();
setupStepper();
setupJournalPager();
