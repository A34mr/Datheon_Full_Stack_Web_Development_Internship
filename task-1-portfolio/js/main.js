/**
 * Amr Hamdy Saad — Developer Portfolio Interactive Controller (Task 1)
 * Features:
 *  1. Dark/Light Theme Persistence (localStorage + prefers-color-scheme)
 *  2. Accessible Mobile Hamburger Menu
 *  3. Scroll-Spy Active Navigation Highlighting (IntersectionObserver)
 *  4. Filterable Project Showcase + Modal Detail Popups + Resume Summary Modal
 *  5. Validated Contact Form with Mailto Dispatch
 */

const PROJECTS_DATA = [
  {
    id: "dent-ai",
    title: "Dent AI — Smart Dental Clinic Platform",
    year: "2026",
    category: "fullstack",
    badge: "Full-Stack MERN + AI",
    summary:
      "End-to-end dental platform connecting patients, dentists, and clinic admins with geospatial search, real-time Socket.IO chat, and Hugging Face X-ray diagnostics.",
    highlights: [
      "Built multi-role workflows for patients, dentists, and clinic administrators with slot-based appointment booking and real-time messaging via Socket.IO.",
      "Integrated a Hugging Face AI vision model for automated dental cavity detection from uploaded X-rays, complete with confidence scoring and doctor-review overrides.",
      "Designed MongoDB schemas (users, appointments, clinical reports, X-ray images) utilizing geospatial queries ($geoNear) for proximity clinic discovery.",
      "Implemented defense-in-depth authentication with short-lived JWT access tokens, refresh-token rotation, rate limiting, and strict CORS isolation.",
      "Automated clinical PDF report generation (treatment plans, prescriptions, cost estimates) using PDFKit."
    ],
    tech: ["React", "Node.js", "Express", "MongoDB", "Socket.IO", "Hugging Face API", "JWT", "PDFKit"],
    repoUrl: "https://github.com/A34mr",
    liveUrl: null
  },
  {
    id: "taskflow-crud",
    title: "TaskFlow — Dynamic CRUD Productivity Tracker",
    year: "2026",
    category: "frontend",
    badge: "Interactive Web App",
    summary:
      "Zero-dependency task management suite supporting full CRUD operations, HTML5 drag-and-drop reordering, category/priority filters, and instant localStorage persistence.",
    highlights: [
      "Implemented complete Create, Read, Update, and Delete (CRUD) state management backed by browser localStorage.",
      "Added multi-dimensional filtering (All/Active/Completed status, Work/Personal/Study categories, and live keyword search).",
      "Engineered native HTML5 drag-and-drop task reordering with smooth CSS completion transitions and live completion telemetry."
    ],
    tech: ["HTML5 Drag & Drop", "CSS3 Grid", "JavaScript (ES6+)", "localStorage API"],
    repoUrl: "https://github.com/A34mr/Datheon_Full_Stack_Web_Development_Internship",
    liveUrl: "../task-2-task-manager/index.html"
  },
  {
    id: "skypulse-weather",
    title: "SkyPulse — Real-Time Weather & Climate Telemetry",
    year: "2026",
    category: "frontend",
    badge: "Async REST Telemetry",
    summary:
      "Global city weather dashboard retrieving live temperature, humidity, wind, pressure, and a 5-day forecast with dynamic sky gradients and error recovery.",
    highlights: [
      "Integrated Open-Meteo and OpenWeatherMap REST APIs asynchronously using async/await with AbortController timeouts and try-catch error handling.",
      "Engineered dynamic CSS background gradients that adapt automatically to live daylight, nighttime, sunny, overcast, rainy, or snowy conditions.",
      "Rendered 5-day temperature and precipitation forecast cards via ES6 Array.map() alongside instant Celsius/Fahrenheit unit switching."
    ],
    tech: ["Fetch API", "Async / Await", "Open-Meteo & OWM", "CSS Flexbox", "SVG Icons"],
    repoUrl: "https://github.com/A34mr/Datheon_Full_Stack_Web_Development_Internship",
    liveUrl: "../task-3-weather-telemetry/index.html"
  },
  {
    id: "novamart-store",
    title: "NovaMart — E-Commerce Catalog & Cart Drawer",
    year: "2026",
    category: "frontend",
    badge: "Async REST + State",
    summary:
      "Modern storefront consuming FakeStoreAPI asynchronously with category filtering, product quick-view modals, and a persistent slide-out cart drawer with tax/shipping math.",
    highlights: [
      "Fetched live catalog data asynchronously from FakeStoreAPI with skeleton loading states and resilient fallback recovery.",
      "Built dynamic category filtering, real-time search, and multi-criteria sorting (price & customer rating).",
      "Created a persistent slide-out shopping cart drawer computing subtotals, free-shipping thresholds, 8.5% estimated tax, and simulated order checkout."
    ],
    tech: ["JavaScript (ES6+)", "Fetch API", "FakeStoreAPI", "CSS3 Animations", "State Management"],
    repoUrl: "https://github.com/A34mr/Datheon_Full_Stack_Web_Development_Internship",
    liveUrl: "../task-4-ecommerce-store/index.html"
  },
  {
    id: "cisco-network-lab",
    title: "Enterprise Network Configuration & Security Lab",
    year: "2024",
    category: "networking",
    badge: "Cisco IOS · CCNAv7",
    summary:
      "Simulated multi-subnet enterprise network architecture implementing VLAN segmentation, dual-stack IPv4/IPv6 addressing, ACLs, port security, and SSH hardening.",
    highlights: [
      "Configured enterprise switches and routers using Cisco IOS CLI for reliable end-to-end inter-VLAN connectivity.",
      "Designed hierarchical IPv4 and IPv6 subnetting schemes and verified packet routing across subnets using ping and traceroute.",
      "Hardened network perimeter and access layer with Access Control Lists (ACLs), MAC port security, and encrypted SSH remote management."
    ],
    tech: ["Cisco IOS", "VLANs", "IPv4 / IPv6", "ACLs", "Port Security", "SSH"],
    repoUrl: "https://github.com/A34mr",
    liveUrl: null
  }
];

document.addEventListener("DOMContentLoaded", () => {
  initThemeToggle();
  initMobileNav();
  initScrollSpy();
  initProjectsShowcase();
  initResumeModal();
  initContactForm();

  const yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});

/* --------------------------------------------------------------------------
   1. Dark / Light Theme Toggle
   -------------------------------------------------------------------------- */
function initThemeToggle() {
  const root = document.documentElement;
  const toggleBtn = document.getElementById("theme-toggle");
  const savedTheme = localStorage.getItem("ahs_portfolio_theme");

  if (savedTheme === "light" || savedTheme === "dark") {
    root.setAttribute("data-theme", savedTheme);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
    root.setAttribute("data-theme", "light");
  }

  toggleBtn?.addEventListener("click", () => {
    const current = root.getAttribute("data-theme") === "light" ? "light" : "dark";
    const next = current === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("ahs_portfolio_theme", next);
  });
}

/* --------------------------------------------------------------------------
   2. Mobile Hamburger Navigation
   -------------------------------------------------------------------------- */
function initMobileNav() {
  const hamburgerBtn = document.getElementById("hamburger-btn");
  const primaryNav = document.getElementById("primary-nav");
  if (!hamburgerBtn || !primaryNav) return;

  const closeMenu = () => {
    hamburgerBtn.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("is-open");
  };

  hamburgerBtn.addEventListener("click", () => {
    const expanded = hamburgerBtn.getAttribute("aria-expanded") === "true";
    hamburgerBtn.setAttribute("aria-expanded", String(!expanded));
    primaryNav.classList.toggle("is-open", !expanded);
  });

  primaryNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
}

/* --------------------------------------------------------------------------
   3. Scroll-Spy Navigation Highlighting
   -------------------------------------------------------------------------- */
function initScrollSpy() {
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll('.nav-link[href^="#"]');
  if (!sections.length || !navLinks.length || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const activeId = `#${entry.target.id}`;
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === activeId);
        });
      });
    },
    { rootMargin: "-35% 0px -55% 0px" }
  );

  sections.forEach((section) => observer.observe(section));
}

/* --------------------------------------------------------------------------
   4. Filterable Projects Grid & Accessible Modal Popup
   -------------------------------------------------------------------------- */
function initProjectsShowcase() {
  const grid = document.getElementById("projects-grid");
  const filterBtns = document.querySelectorAll(".filter-btn");
  if (!grid) return;

  const renderProjects = (category = "all") => {
    const filtered =
      category === "all"
        ? PROJECTS_DATA
        : PROJECTS_DATA.filter((project) => project.category === category);

    grid.innerHTML = filtered
      .map(
        (project) => `
        <article class="project-card" data-project-id="${project.id}" tabindex="0" role="button" aria-label="Inspect ${escapeHtml(project.title)} details">
          <div>
            <div class="project-top-meta">
              <span class="project-badge">${escapeHtml(project.badge)}</span>
              <span class="project-year">${escapeHtml(project.year)}</span>
            </div>
            <h3>${escapeHtml(project.title)}</h3>
            <p class="project-summary">${escapeHtml(project.summary)}</p>
            <div class="tag-list">
              ${project.tech.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join("")}
            </div>
          </div>
          <div class="project-card-footer">
            <span class="project-detail-trigger">Architecture &amp; Details →</span>
            <div class="project-links-inline" onclick="event.stopPropagation()">
              ${
                project.liveUrl
                  ? `<a href="${project.liveUrl}">Live App ↗</a>`
                  : ""
              }
              <a href="${project.repoUrl}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
            </div>
          </div>
        </article>
      `
      )
      .join("");

    grid.querySelectorAll(".project-card").forEach((card) => {
      const openCardModal = () => {
        const project = PROJECTS_DATA.find((p) => p.id === card.dataset.projectId);
        if (project) openProjectModal(project);
      };

      card.addEventListener("click", openCardModal);
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openCardModal();
        }
      });
    });
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderProjects(btn.dataset.filter);
    });
  });

  renderProjects("all");
  setupModalDismissHandlers();
}

function openProjectModal(project) {
  const modal = document.getElementById("project-modal");
  const content = document.getElementById("modal-body-content");
  if (!modal || !content) return;

  content.innerHTML = `
    <p class="modal-subtitle">${escapeHtml(project.badge)} · ${escapeHtml(project.year)}</p>
    <h2 class="modal-heading" id="modal-title">${escapeHtml(project.title)}</h2>
    <p class="modal-desc">${escapeHtml(project.summary)}</p>
    <h3 style="font-size: 0.95rem; margin-bottom: 0.55rem;">Key Engineering Highlights</h3>
    <ul class="modal-highlights">
      ${project.highlights.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
    </ul>
    <div class="tag-list">
      ${project.tech.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join("")}
    </div>
    <div class="modal-actions">
      ${
        project.liveUrl
          ? `<a href="${project.liveUrl}" class="btn btn-primary">Launch Live Demo ↗</a>`
          : ""
      }
      <a href="${project.repoUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">View Source on GitHub ↗</a>
    </div>
  `;

  modal.hidden = false;
  document.body.style.overflow = "hidden";
  document.getElementById("modal-close-btn")?.focus();
}

function initResumeModal() {
  const resumeBtn = document.getElementById("open-resume-btn");
  const modal = document.getElementById("project-modal");
  const content = document.getElementById("modal-body-content");
  if (!resumeBtn || !modal || !content) return;

  resumeBtn.addEventListener("click", () => {
    content.innerHTML = `
      <p class="modal-subtitle">Curriculum Vitae Snapshot</p>
      <h2 class="modal-heading" id="modal-title">Amr Hamdy Saad — Junior Software Developer</h2>
      <p class="modal-desc">
        Cairo, Egypt · <a href="mailto:amrhamdys54321@gmail.com" style="text-decoration:underline;">amrhamdys54321@gmail.com</a> · +20 115 342 7931
      </p>
      <ul class="modal-highlights">
        <li><strong>Education:</strong> B.Sc. in Computing &amp; Information Technology, Egyptian E-Learning University (Sep 2022 – Jul 2026).</li>
        <li><strong>Training:</strong> Software Engineering Trainee at ITI (Jul 2023 – Sep 2024) &amp; ITIDA Professional Certificate (Apr 2023 – May 2024).</li>
        <li><strong>Core Stack:</strong> JavaScript (ES6+), React, Node.js, Express, MongoDB, MySQL, Java, C++, Socket.IO, JWT.</li>
        <li><strong>Flagship Project:</strong> Dent AI — Full-stack MERN clinic platform with Hugging Face X-ray cavity detection, geospatial clinic search, and PDFKit clinical reports.</li>
        <li><strong>Certifications:</strong> Cisco CCNAv7 (2024), Huawei HCIA-AI (2025), Data Pill Advanced Data Analysis (2025).</li>
      </ul>
      <div class="modal-actions">
        <button type="button" class="btn btn-primary" onclick="window.print()">Print / Save Page as PDF</button>
        <a href="https://github.com/A34mr" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">GitHub Profile ↗</a>
      </div>
    `;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("modal-close-btn")?.focus();
  });
}

function setupModalDismissHandlers() {
  const modal = document.getElementById("project-modal");
  const closeBtn = document.getElementById("modal-close-btn");
  if (!modal) return;

  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = "";
  };

  closeBtn?.addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });
}

/* --------------------------------------------------------------------------
   5. Contact Form Validation & Dispatch
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById("contact-form");
  const feedback = document.getElementById("form-feedback");
  if (!form || !feedback) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("sender-name").value.trim();
    const email = document.getElementById("sender-email").value.trim();
    const subject = document.getElementById("sender-subject").value.trim();
    const message = document.getElementById("sender-message").value.trim();

    if (!name || !email || !subject || !message) {
      feedback.textContent = "Please complete all fields before sending.";
      feedback.className = "form-feedback error";
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      feedback.textContent = "Please enter a valid email address.";
      feedback.className = "form-feedback error";
      return;
    }

    const mailtoHref = `mailto:amrhamdys54321@gmail.com?subject=${encodeURIComponent(
      `[Portfolio] ${subject}`
    )}&body=${encodeURIComponent(`From: ${name} (${email})\n\n${message}`)}`;

    feedback.textContent = "Opening your email client with your message pre-filled. Thank you for reaching out!";
    feedback.className = "form-feedback success";
    window.location.href = mailtoHref;
    form.reset();
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
