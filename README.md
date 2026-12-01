# Datheon Full Stack Web Development Internship

**Intern:** Amr Hamdy Saad  
**Application ID:** `DT-2026-AG5DF` · Batch 01 (Egypt)  
**Email:** [amrhamdys54321@gmail.com](mailto:amrhamdys54321@gmail.com)  
**GitHub:** [github.com/A34mr](https://github.com/A34mr) · **LinkedIn:** [linkedin.com/in/amr-hamdy-1a387b254](https://www.linkedin.com/in/amr-hamdy-1a387b254/)

---

## Live Hosted Deployments (GitHub Pages)

| Deliverable | Status | Live URL | Source Directory |
| :--- | :---: | :--- | :--- |
| **Internship Portal Hub** | Live | [Launch Portal](https://a34mr.github.io/Datheon_Full_Stack_Web_Development_Internship/) | `./index.html` |
| **Task 1:** Personal Developer Portfolio & Showcase | Completed | [Launch Portfolio](https://a34mr.github.io/Datheon_Full_Stack_Web_Development_Internship/task-1-portfolio/) | [`./task-1-portfolio/`](./task-1-portfolio/) |
| **Task 2:** Dynamic Task Manager & Productivity Tracker (CRUD) | Completed | [Launch TaskFlow](https://a34mr.github.io/Datheon_Full_Stack_Web_Development_Internship/task-2-task-manager/) | [`./task-2-task-manager/`](./task-2-task-manager/) |
| **Task 3:** Real-Time Weather Forecast & Climate Telemetry App | Completed | [Launch SkyPulse](https://a34mr.github.io/Datheon_Full_Stack_Web_Development_Internship/task-3-weather-telemetry/) | [`./task-3-weather-telemetry/`](./task-3-weather-telemetry/) |
| **Task 4:** E-Commerce Product Catalog & Interactive Cart | Completed | [Launch NovaMart](https://a34mr.github.io/Datheon_Full_Stack_Web_Development_Internship/task-4-ecommerce-store/) | [`./task-4-ecommerce-store/`](./task-4-ecommerce-store/) |

---

## Repository Folder Structure

```text
Datheon_Full_Stack_Web_Development_Internship/
├── index.html                        # Live Internship Showcase Portal linking all tasks
├── README.md                         # Project documentation & setup instructions
├── task-1-portfolio/                 # Task 1: Personal Developer Portfolio & Project Showcase
│   ├── index.html                    # Semantic HTML5 layout (Header, Hero, About, Skills, Projects, Contact)
│   ├── css/
│   │   └── styles.css                # Mobile-first CSS Grid & Flexbox + Dark/Light custom properties
│   └── js/
│       └── main.js                   # Theme persistence, hamburger nav, scroll-spy, project & CV modals
├── task-2-task-manager/              # Task 2: Dynamic Task Manager & Productivity Tracker (CRUD)
│   ├── index.html                    # Accessible workspace layout + Edit Task modal
│   ├── css/
│   │   └── styles.css                # Completion animations, drag-over states, responsive grid
│   └── js/
│       └── app.js                    # Full CRUD, saveToLocalStorage/loadFromLocalStorage, HTML5 Drag & Drop
├── task-3-weather-telemetry/         # Task 3: Real-Time Weather Forecast & Climate Telemetry App
│   ├── index.html                    # Global city search UI, live telemetry tiles & 5-day forecast layout
│   ├── css/
│   │   └── styles.css                # Dynamic condition sky gradients, CSS Flexbox forecast cards & spinner
│   └── js/
│       └── weather.js                # Async/Await fetch(), try-catch error recovery, Array.map() 5-day forecast
└── task-4-ecommerce-store/           # Task 4: E-Commerce Product Catalog & Interactive Shopping Cart
    ├── index.html                    # Storefront UI, slide-out cart drawer, quick-view & checkout modals
    ├── css/
    │   └── styles.css                # Responsive catalog grid, skeleton loaders, slide-out drawer animations
    └── js/
        └── store.js                  # Async FakeStoreAPI fetch, category/search filters, cart math & checkout
```

---

## Completed Tasks Overview

### 1. Task 1 — Personal Developer Portfolio & Project Showcase
- **Semantic HTML5 Architecture:** Structured sections covering Hero, Engineering Summary, Categorized Technical Skills Grid, Filterable Featured Projects (including *Dent AI* MERN + Hugging Face platform), ITI/ITIDA Experience & EELU Education Timeline, Certifications, and Contact Form.
- **Responsive Mobile-First Styling:** Built with CSS Grid, Flexbox, and fluid typography across mobile, tablet, and desktop breakpoints.
- **Interactive ES6+ Features:** Persistent Dark/Light theme toggle (`localStorage` + OS `prefers-color-scheme`), accessible mobile hamburger drawer, `IntersectionObserver` scroll-spy navigation, interactive project architecture modal popups, printable Resume Summary dialog, and client-side contact form validation.

### 2. Task 2 — TaskFlow: Dynamic Task Manager & Productivity Tracker (CRUD)
- **Full CRUD Lifecycle:** Create tasks with categories (`Work`, `Study`, `Personal`, `Coding`), priority levels (`High`, `Medium`, `Low`), due dates, and notes; read live completion telemetry; update any task via an accessible Edit Modal; delete individual or completed tasks with smooth CSS exit animations.
- **Zero-Server Persistence:** State managed via `tasks = []` and persisted automatically across browser reloads with `saveToLocalStorage()` and `loadFromLocalStorage()`.
- **Filtering, Search & Drag-and-Drop:** Filter by status (`All`, `Active`, `Completed`) and category, search instantaneously by keyword, sort by due date or priority, or manually reorder tasks via native HTML5 Drag-and-Drop.

### 3. Task 3 — SkyPulse: Real-Time Weather Forecast & Climate Telemetry App
- **Asynchronous REST API Integration:** Queries live global weather observations via `async / await` `fetch()` with `try / catch` error recovery (works out-of-the-box with Open-Meteo REST API and supports optional OpenWeatherMap API keys).
- **Dynamic Sky Gradients & Custom SVG Icons:** Automatically adapts background gradients (`sunny`, `cloudy`, `rainy`, `snowy`, `night`) and renders vector condition icons alongside live temperature (`°C`/`°F`), humidity, wind speed/direction, and atmospheric pressure (`hPa`).
- **5-Day Forecast & Network States:** Renders 5-day temperature and precipitation cards using `Array.map()`, displays network loading spinners during requests, and gracefully handles unknown city queries.

### 4. Task 4 — NovaMart: E-Commerce Product Catalog & Interactive Shopping Cart
- **Asynchronous REST Integration:** Fetches live products asynchronously from [FakeStoreAPI](https://fakestoreapi.com/products) using `async/await` with shimmer skeleton cards and an offline resilient fallback catalog.
- **Catalog Discovery:** Category filter pills (`Electronics`, `Jewelry`, `Men's Clothing`, `Women's Clothing`), live search input, price/rating sorting, and Product Quick-View modals.
- **Persistent Slide-Out Cart & Checkout:** Implements `addToCart()`, `removeFromCart()`, `updateQuantity()`, and `calculateTotal()` with `localStorage` persistence, free-shipping progress meter (\$100 threshold), 8.5% estimated tax calculation, and a simulated checkout modal generating unique order confirmation IDs.

---

## Running Locally

All four applications use standard HTML5, CSS3, and vanilla ES6+ JavaScript with zero external build dependencies:

```bash
git clone https://github.com/A34mr/Datheon_Full_Stack_Web_Development_Internship.git
cd Datheon_Full_Stack_Web_Development_Internship

# Serve locally with Python (or open index.html directly in any modern browser)
python3 -m http.server 8080
```

Then visit `http://localhost:8080` in your browser.
