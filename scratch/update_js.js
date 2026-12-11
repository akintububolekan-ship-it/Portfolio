const fs = require('fs');

let js = fs.readFileSync('project-back.js', 'utf8');

// Replace curved return arrow with chevron
const oldSetupBackRegex = /\/\/ Curved return arrow icon matching mobile design specification[\s\S]*?<span>Back<\/span>\s*`;/;
const newSetupBackCode = `// Left chevron icon matching reference design specification
    backLink.innerHTML = \`
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="15 18 9 12 15 6"></polyline>
      </svg>
      <span>Back</span>
    \`;`;

if (oldSetupBackRegex.test(js)) {
  js = js.replace(oldSetupBackRegex, newSetupBackCode);
  console.log('Successfully replaced curved arrow with chevron in setupBackLink');
} else {
  console.error('Could not match oldSetupBackRegex');
}

// Add < Back to case-study-nav
const oldNavRegex = /if \(sections\.length < 2\) return;[\s\S]*?const links = \[\];/;
const newNavCode = `if (sections.length < 2) return;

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

if (oldNavRegex.test(js)) {
  js = js.replace(oldNavRegex, newNavCode);
  console.log('Successfully added navBack to setupCaseStudyNav');
} else {
  console.error('Could not match oldNavRegex');
}

fs.writeFileSync('project-back.js', js, 'utf8');
