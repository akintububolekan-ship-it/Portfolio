const fs = require('fs');

// 1. Update project-back.js
let js = fs.readFileSync('project-back.js', 'utf8');
const jsIsCrlf = js.includes('\r\n');
const jsToEol = (str) => jsIsCrlf ? str.replace(/\r?\n/g, '\r\n') : str.replace(/\r?\g/g, '\n');

// Replace setupBackLink SVG with chevron
const oldSetupBackLink = `    // Curved return arrow icon matching mobile design specification
    backLink.innerHTML = \`
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="9 14 4 9 9 4"></polyline>
        <path d="M20 20v-7a4 4 0 0 0-4-4H4"></path>
      </svg>
      <span>Back</span>
    \`;`;

const newSetupBackLink = `    // Left chevron icon matching reference design specification
    backLink.innerHTML = \`
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="15 18 9 12 15 6"></polyline>
      </svg>
      <span>Back</span>
    \`;`;

if (js.includes(jsToEol(oldSetupBackLink))) {
  js = js.replace(jsToEol(oldSetupBackLink), jsToEol(newSetupBackLink));
  console.log('Updated setupBackLink in project-back.js');
} else {
  console.error('Could not find oldSetupBackLink');
}

// Add < Back to case-study-nav and body class
const oldNavInit = `    if (sections.length < 2) return;

    // Check if nav already exists
    let nav = document.querySelector(".case-study-nav");
    if (!nav) {
      nav = document.createElement("nav");
      nav.className = "case-study-nav";
      nav.setAttribute("aria-label", "Case study navigation");
      document.body.appendChild(nav);
    } else {
      nav.innerHTML = "";
    }

    const links = [];`;

const newNavInit = `    if (sections.length < 2) return;

    document.body.classList.add("has-case-study-nav");

    // Check if nav already exists
    let nav = document.querySelector(".case-study-nav");
    if (!nav) {
      nav = document.createElement("nav");
      nav.className = "case-study-nav";
      nav.setAttribute("aria-label", "Case study navigation");
      document.body.appendChild(nav);
    } else {
      nav.innerHTML = "";
    }

    // Top "< Back" link inside sidebar navigation
    let navBackUrl = "index.html";
    try {
      const savedTab =
        sessionStorage.getItem("portfolioActiveTab") ||
        localStorage.getItem("portfolioActiveTab");
      if (savedTab) {
        navBackUrl = "index.html#" + savedTab;
      }
    } catch (e) {}

    const navBack = document.createElement("a");
    navBack.className = "case-study-nav__back";
    navBack.href = navBackUrl;
    navBack.setAttribute("aria-label", "Back to portfolio");
    navBack.innerHTML = \`
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="15 18 9 12 15 6"></polyline>
      </svg>
      <span>Back</span>
    \`;
    navBack.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.href = navBack.getAttribute("href") || "index.html";
    });
    nav.appendChild(navBack);

    const links = [];`;

if (js.includes(jsToEol(oldNavInit))) {
  js = js.replace(jsToEol(oldNavInit), jsToEol(newNavInit));
  console.log('Updated setupCaseStudyNav in project-back.js');
} else {
  console.error('Could not find oldNavInit');
}

fs.writeFileSync('project-back.js', js, 'utf8');

// 2. Update index.css
let css = fs.readFileSync('index.css', 'utf8');
const cssIsCrlf = css.includes('\r\n');
const cssToEol = (str) => cssIsCrlf ? str.replace(/\r?\n/g, '\r\n') : str.replace(/\r?\n/g, '\n');

const oldHeaderBackSvg = `.project-header__back svg {
  display: block;
  width: 20px;
  height: 20px;
  transition: transform 0.2s ease;
}`;

const newHeaderBackSvg = `.project-header__back svg {
  display: block;
  width: 15px;
  height: 15px;
  stroke-width: 2.2;
  transition: transform 0.15s ease;
}

@media (min-width: 1081px) {
  body.has-case-study-nav .project-header {
    display: none !important;
  }
}`;

if (css.includes(cssToEol(oldHeaderBackSvg))) {
  css = css.replace(cssToEol(oldHeaderBackSvg), cssToEol(newHeaderBackSvg));
  console.log('Updated .project-header__back svg in index.css');
} else {
  console.error('Could not find oldHeaderBackSvg');
}

const oldNavSection = `/* ===== CASE STUDY SIDEBAR NAVIGATION (LEFT RAIL) ===== */
.case-study-nav {`;

const newNavSection = `/* ===== CASE STUDY SIDEBAR NAVIGATION (LEFT RAIL) ===== */
.case-study-nav__back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13.5px;
  font-weight: 500;
  color: #737373;
  text-decoration: none;
  margin-bottom: 20px;
  cursor: pointer;
  user-select: none;
  transition: color 0.15s ease;
}

.case-study-nav__back:hover {
  color: #111111;
}

.case-study-nav__back svg {
  width: 14px;
  height: 14px;
  stroke-width: 2.2;
  transition: transform 0.15s ease;
  flex-shrink: 0;
}

.case-study-nav__back:hover svg {
  transform: translateX(-2px);
}

.case-study-nav {`;

if (css.includes(cssToEol(oldNavSection))) {
  css = css.replace(cssToEol(oldNavSection), cssToEol(newNavSection));
  console.log('Updated .case-study-nav section in index.css');
} else {
  console.error('Could not find oldNavSection');
}

fs.writeFileSync('index.css', css, 'utf8');
