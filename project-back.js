(function () {
  // Clean URL rewrite: Strip .html extension from the address bar on inner pages
  (function cleanUrlBar() {
    try {
      if (
        window.history &&
        window.history.replaceState &&
        window.location.protocol.startsWith("http")
      ) {
        var p = window.location.pathname;
        if (p.endsWith(".html")) {
          var clean = p.slice(0, -5);
          if (clean.endsWith("/index")) clean = clean.slice(0, -6) || "/";
          window.history.replaceState(
            null,
            "",
            clean + window.location.search + window.location.hash
          );
        }
      }
    } catch (e) {}
  })();

  function setupBackLink() {
    const backLink = document.querySelector(".project-header__back");
    if (!backLink) return;

    let targetUrl = "index.html";
    try {
      if (
        document.referrer &&
        (document.referrer.includes("email-templates.html") ||
          document.referrer.includes("motion.html") ||
          document.referrer.includes("character-animation.html"))
      ) {
        targetUrl = document.referrer;
      } else {
        const savedTab =
          sessionStorage.getItem("portfolioActiveTab") ||
          localStorage.getItem("portfolioActiveTab");
        if (savedTab) {
          targetUrl = "index.html#" + savedTab;
        }
      }
    } catch (e) {}

    backLink.setAttribute("href", targetUrl);

    // Left chevron icon matching reference design specification
    backLink.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="15 18 9 12 15 6"></polyline>
      </svg>
      <span class="case-study-nav__label">Back</span>
    `;

    backLink.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.href = backLink.getAttribute("href") || "index.html";
    });
  }

  function setupMobileTopbar() {
    let topbar = document.querySelector(".mobile-topbar");
    if (!topbar) {
      topbar = document.createElement("div");
      topbar.className = "mobile-topbar";

      // Project info (Logo ALONE, displayed ONLY when scrolled)
      const logoImg = document.querySelector(".project-logo");
      const titleEl = document.querySelector(".project-title");
      const logoSrc = logoImg ? (logoImg.getAttribute("src") || logoImg.src) : "";
      let rawTitle = "";
      if (titleEl) {
        const clone = titleEl.cloneNode(true);
        const btns = clone.querySelectorAll("button, .section-header__action");
        btns.forEach((b) => b.remove());
        rawTitle = clone.textContent.trim().split("|")[0].trim();
      }

      const projectDiv = document.createElement("div");
      projectDiv.className = "mobile-topbar__project";
      projectDiv.setAttribute("role", "button");
      projectDiv.setAttribute("tabindex", "0");
      projectDiv.setAttribute("aria-label", "Scroll to top" + (rawTitle ? ` - ${rawTitle}` : ""));

      if (logoSrc) {
        const img = document.createElement("img");
        img.className = "mobile-topbar__logo";
        img.src = logoSrc;
        img.alt = (rawTitle || "Project") + " Logo";
        projectDiv.appendChild(img);
      }

      if (rawTitle) {
        const nameSpan = document.createElement("span");
        nameSpan.className = "mobile-topbar__name";
        nameSpan.textContent = rawTitle;
        projectDiv.appendChild(nameSpan);
      }

      projectDiv.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      projectDiv.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });

      topbar.appendChild(projectDiv);
      document.body.prepend(topbar);
    }

    let isScrolled = false;
    function onScrollTopbar() {
      if (window.innerWidth > 768) return;
      const scrollY = window.pageYOffset || document.documentElement.scrollTop;
      const shouldBeScrolled = scrollY > 50;
      if (shouldBeScrolled !== isScrolled) {
        isScrolled = shouldBeScrolled;
        if (isScrolled) {
          topbar.classList.add("mobile-topbar--visible");
        } else {
          topbar.classList.remove("mobile-topbar--visible");
        }
      }
    }

    window.addEventListener("scroll", onScrollTopbar, { passive: true });
    onScrollTopbar();
  }

  function setupCaseStudySections(main, sections) {
    sections.forEach((section, index) => {
      const heading = section.element;
      let header = heading.closest(".section-header");
      if (!header) {
        header = document.createElement("div");
        header.className = "section-header";
        heading.before(header);
        header.appendChild(heading);
      }

      let button = header.querySelector(".section-header__action");
      if (!button) {
        button = document.createElement("button");
        button.className = "section-header__action";
        header.appendChild(button);
      }
      button.type = "button";
      button.removeAttribute("onclick");

      const nextBlock = sections[index + 1]?.element.closest(".project-content");
      const content = [];
      // Include media and text after the heading block, up to the next section.
      for (let block = header; block !== main; block = block.parentElement) {
        for (let sibling = block.nextElementSibling; sibling && sibling !== nextBlock; sibling = sibling.nextElementSibling) {
          content.push(sibling);
        }
      }
      section.blocks = [heading.closest(".project-content"), ...content.filter((element) => element.parentElement === main)];

      const initiallyExpanded = button.textContent.trim() !== "View";
      const controlledIds = content.map((element, contentIndex) => {
        element.classList.add("case-study-section__content");
        if (!initiallyExpanded && element.style.display === "none") {
          element.style.removeProperty("display");
        }
        if (!element.id) element.id = `${section.id}-panel-${contentIndex + 1}`;
        return element.id;
      });
      button.setAttribute("aria-controls", controlledIds.join(" "));

      function setExpanded(expanded) {
        content.forEach((element) => { element.hidden = !expanded; });
        const action = expanded ? "Close" : "View";
        button.textContent = action;
        button.setAttribute("aria-label", `${action} ${section.text}`);
        button.setAttribute("aria-expanded", String(expanded));
      }

      button.addEventListener("click", () => {
        setExpanded(button.getAttribute("aria-expanded") !== "true");
      });
      section.expand = () => setExpanded(true);
      setExpanded(initiallyExpanded);
    });
  }

  function setupCaseStudyReveal(main, sections) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          const passedViewport = entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0);
          entry.target.classList.toggle("project-image--awaiting-reveal", !entry.isIntersecting && !passedViewport);
        }
      }, { rootMargin: "0px 0px -16px" });

      main.querySelectorAll("img.project-image").forEach((image) => {
        image.classList.add("project-image--scroll-reveal");
        observer.observe(image);
      });
    }

    const revealTargets = [];
    for (const { element: heading } of sections) {
      if (heading.childElementCount) continue;

      const label = heading.textContent.trim();
      const visual = document.createElement("span");
      visual.setAttribute("aria-hidden", "true");
      let index = 0;

      for (const word of label.split(/\s+/)) {
        if (index > 0) visual.append(" ");
        const wordSpan = document.createElement("span");
        wordSpan.className = "case-study-heading__word";

        for (const letter of word) {
          const letterSpan = document.createElement("span");
          letterSpan.className = "case-study-heading__letter";
          letterSpan.style.setProperty("--letter-delay", String((index % 9) / 8));
          letterSpan.textContent = letter;
          wordSpan.append(letterSpan);
          index++;
        }
        visual.append(wordSpan);
      }

      heading.setAttribute("aria-label", label);
      heading.replaceChildren(visual);
      revealTargets.push(heading);
    }

    const paragraphs = new Set();
    for (const section of sections) {
      for (const block of section.blocks) {
        block.querySelectorAll(".project-text p").forEach((paragraph) => paragraphs.add(paragraph));
      }
    }

    for (const paragraph of paragraphs) {
      const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);

      let index = 0;
      for (const node of nodes) {
        if (!node.data.trim()) continue;
        const fragment = document.createDocumentFragment();
        for (const token of node.data.split(/(\s+)/)) {
          if (!token) continue;
          if (/^\s+$/.test(token)) {
            fragment.append(token);
            continue;
          }
          const word = document.createElement("span");
          word.className = "case-study-copy__word";
          word.style.setProperty("--letter-delay", String((index % 9) / 8));
          word.textContent = token;
          fragment.append(word);
          index++;
        }
        node.replaceWith(fragment);
      }

      if (index > 0) revealTargets.push(paragraph);
    }

    if (!revealTargets.length) return;

    const clampProgress = (value) => Math.max(0, Math.min(1, value));
    let frame;

    function updateSectionReveal() {
      frame = undefined;
      const height = window.innerHeight;
      const exitDistance = Math.min(64, height * 0.12);
      const bounds = revealTargets.map((element) => element.getBoundingClientRect());

      revealTargets.forEach((element, index) => {
        const { top, bottom, height: elementHeight } = bounds[index];
        const entry = elementHeight > 0 && top < height ? 1 : 0;
        const exit = clampProgress((exitDistance - bottom) / exitDistance);
        element.style.setProperty("--section-entry", entry);
        element.style.setProperty("--section-exit", exit);
      });
    }

    function scheduleSectionReveal() {
      if (frame === undefined) frame = requestAnimationFrame(updateSectionReveal);
    }

    window.addEventListener("scroll", scheduleSectionReveal, { passive: true });
    window.addEventListener("resize", scheduleSectionReveal);
    if ("ResizeObserver" in window) new ResizeObserver(scheduleSectionReveal).observe(main);
    updateSectionReveal();
  }

  function openCaseStudySection(section) {
    if (section.expand) {
      section.expand();
      return;
    }

    const content = section.element.closest(".project-content");
    const collapsible = content?.querySelector('[id$="-content"]');
    if (collapsible?.style.display === "none") {
      collapsible.style.display = "";
      const button = content.querySelector(".section-header__action");
      if (button) button.textContent = "Close";
    }
  }

  function setupCaseStudyNav() {
    const main = document.querySelector(".project-page");
    if (!main) return;

    // Select all h2 section headings within the case study
    const allHeadings = Array.from(main.querySelectorAll(".project-content h2, .project-text h2, h2"));
    const headings = [];
    const seen = new Set();
    allHeadings.forEach((h2) => {
      if (!seen.has(h2) && h2.closest(".project-page")) {
        seen.add(h2);
        headings.push(h2);
      }
    });

    if (headings.length === 0) return;

    const allSections = [];
    headings.forEach((h2, index) => {
      // Clean up text: remove any "Close" or "View" button text
      const clone = h2.cloneNode(true);
      const actionBtn = clone.querySelector(".section-header__action, button");
      if (actionBtn) actionBtn.remove();
      const rawText = clone.textContent.replace(/\b(Close|View)\b/gi, "").trim();
      if (!rawText) return;

      // Assign an id if missing
      let id = h2.id;
      if (!id) {
        id = "sec-" + rawText.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        if (document.getElementById(id)) {
          id += "-" + (index + 1);
        }
        h2.id = id;
      }
      h2.style.scrollMarginTop = "84px";

      allSections.push({
        id: id,
        text: rawText,
        element: h2
      });
    });

    let sections = allSections;
    const supportsReportViews = main.classList.contains("project-page--wide-media");
    if (supportsReportViews) {
      setupCaseStudySections(main, allSections);
      setupCaseStudyReveal(main, allSections);
    }
    if (sections.length < 2) return;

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
      if (
        document.referrer &&
        (document.referrer.includes("email-templates.html") ||
          document.referrer.includes("motion.html") ||
          document.referrer.includes("character-animation.html"))
      ) {
        navBackUrl = document.referrer;
      } else {
        const savedTab =
          sessionStorage.getItem("portfolioActiveTab") ||
          localStorage.getItem("portfolioActiveTab");
        if (savedTab) {
          navBackUrl = "index.html#" + savedTab;
        }
      }
    } catch (e) {}

    const navBack = document.createElement("a");
    navBack.className = "case-study-nav__back";
    navBack.href = navBackUrl;
    navBack.setAttribute("aria-label", "Back to portfolio");
    navBack.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="15 18 9 12 15 6"></polyline>
      </svg>
    `;
    navBack.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.href = navBack.getAttribute("href") || "index.html";
    });
    nav.appendChild(navBack);

    const sectionLabel = document.createElement("span");
    sectionLabel.className = "case-study-nav__tooltip";
    sectionLabel.setAttribute("aria-hidden", "true");
    sectionLabel.hidden = true;
    nav.after(sectionLabel);

    let hoveredLink = null;
    let focusedLink = null;
    let sectionLabelTimeout;

    function updateSectionLabel() {
      const link = hoveredLink || focusedLink;
      if (!link) {
        sectionLabel.hidden = true;
        return;
      }

      const row = link.getBoundingClientRect();
      const rail = nav.getBoundingClientRect();
      const center = row.top + row.height / 2;
      sectionLabel.hidden = center <= rail.top || center >= rail.bottom;
      sectionLabel.textContent = link === navBack ? "Back" : link.textContent;
      sectionLabel.style.left = `${rail.right + 4}px`;
      sectionLabel.style.top = `${center}px`;
    }

    const links = [];
    sections.forEach((sec) => {
      const a = document.createElement("a");
      a.className = "case-study-nav__link";
      a.href = "#" + sec.id;
      a.setAttribute("data-target-id", sec.id);
      const label = document.createElement("span");
      label.className = "case-study-nav__label";
      label.textContent = sec.text;
      a.appendChild(label);

      a.addEventListener("focus", () => {
        focusedLink = a;
        updateSectionLabel();
      });
      a.addEventListener("blur", () => {
        clearTimeout(sectionLabelTimeout);
        focusedLink = null;
        updateSectionLabel();
      });

      a.addEventListener("click", (e) => {
        e.preventDefault();
        a.focus({ preventScroll: true });
        focusedLink = a;
        updateSectionLabel();
        clearTimeout(sectionLabelTimeout);
        sectionLabelTimeout = setTimeout(() => {
          if (hoveredLink === a) hoveredLink = null;
          if (focusedLink === a) focusedLink = null;
          updateSectionLabel();
        }, 2000);
        openCaseStudySection(sec);
        sec.element.scrollIntoView({ behavior: "smooth", block: "start" });
        setActive(sec.id);
      });

      nav.appendChild(a);
      sec.link = a;
      links.push(a);
    });
    for (const link of [navBack, ...links]) {
      link.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "touch") return;
        hoveredLink = link;
        updateSectionLabel();
      });
      link.addEventListener("pointerleave", () => {
        if (hoveredLink !== link) return;
        hoveredLink = null;
        updateSectionLabel();
      });
    }
    nav.addEventListener("scroll", updateSectionLabel, { passive: true });
    window.addEventListener("resize", updateSectionLabel);

    function triggerHaptic() {
      // Respect user accessibility settings if reduced motion is requested
      if (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }

      // 1. Android & devices supporting the standard Vibration API
      // (The Android OS automatically adopts the user's system "Touch feedback / Haptics" and Silent/DND profile)
      try {
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate([14]);
        }
      } catch (e) {}

      // 2. iOS 18+ Taptic Engine Workaround:
      // iOS WebKit triggers system Taptic Engine haptics when an HTML switch checkbox toggles
      try {
        const isIOS =
          /iPad|iPhone|iPod/.test(navigator.userAgent) ||
          (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

        if (isIOS || !(typeof navigator !== "undefined" && navigator.vibrate)) {
          const label = document.createElement("label");
          label.setAttribute("aria-hidden", "true");
          label.style.cssText =
            "position:fixed;top:-9999px;left:-9999px;opacity:0;pointer-events:none;width:1px;height:1px;overflow:hidden;";

          const input = document.createElement("input");
          input.type = "checkbox";
          input.setAttribute("switch", "");
          label.appendChild(input);
          document.body.appendChild(label);

          // Force the iOS WebKit switch toggle to fire system Taptic Engine
          input.click();

          setTimeout(() => {
            try {
              label.remove();
            } catch (e) {}
          }, 60);
        }
      } catch (e) {}
    }

    let lastActiveId = null;
    let isInitialLoad = true;
    let onSectionChangeCallback = null;

    function setActive(activeId, triggerFeedback) {
      if (activeId === lastActiveId) return;

      if (triggerFeedback && !isInitialLoad && lastActiveId !== null) {
        triggerHaptic();
      }

      lastActiveId = activeId;
      isInitialLoad = false;

      links.forEach((a) => {
        if (a.getAttribute("data-target-id") === activeId) {
          a.classList.add("case-study-nav__link--active");
          a.setAttribute("aria-current", "location");
        } else {
          a.classList.remove("case-study-nav__link--active");
          a.removeAttribute("aria-current");
        }
      });

      if (typeof onSectionChangeCallback === "function") {
        const secObj = sections.find((s) => s.id === activeId);
        if (secObj) onSectionChangeCallback(secObj);
      }
    }

    // Scrollspy to highlight active link
    let isTicking = false;
    function onScrollSpy() {
      if (isTicking) return;
      isTicking = true;
      requestAnimationFrame(() => {
        const scrollY = window.scrollY;
        const offset = 140;

        // If near bottom of the page, activate the last section
        if (window.innerHeight + scrollY >= document.documentElement.scrollHeight - 60) {
          setActive(sections[sections.length - 1].id, true);
          isTicking = false;
          return;
        }

        // Find which section is currently active
        let currentId = sections[0].id;
        for (let i = 0; i < sections.length; i++) {
          const rect = sections[i].element.getBoundingClientRect();
          if (rect.top <= offset) {
            currentId = sections[i].id;
          } else {
            break;
          }
        }
        setActive(currentId, true);
        isTicking = false;
      });
    }

    setActive(sections[0].id, false);
    if (supportsReportViews) setupReportView();
    window.addEventListener("scroll", onScrollSpy, { passive: true });

    // ===== MOBILE SECTION INDICATOR BUBBLE (ATTACHED TO MAIN SCROLL) =====
    let showMobileBubble = null;
    setupMobileSectionBubble();

    onSectionChangeCallback = (sec) => {
      if (window.innerWidth <= 1080 && sec && typeof showMobileBubble === "function") {
        showMobileBubble(sec, true);
      }
    };

    function setupReportView() {
      const summaryTitles = /^(?:the )?(?:overview|problem|(?:project )?goal|solution|final design|what i learnt|iterations)(?:\s*:.*)?$/i;
      const summarySections = allSections.filter((section) =>
        summaryTitles.test(section.text) || section.element.hasAttribute("data-include-in-summary")
      );
      if (!summarySections.length) return;

      const picker = document.createElement("div");
      picker.className = "case-study-view";
      picker.setAttribute("role", "group");
      picker.setAttribute("aria-label", "Case study view");
      const [summary, fullReport] = ["Summary", "Full report"].map((text) => {
        const button = document.createElement("button");
        button.className = "case-study-view__marker";
        button.type = "button";
        const label = document.createElement("span");
        label.className = "case-study-view__label";
        label.textContent = text;
        button.appendChild(label);
        return button;
      });
      picker.append(summary, fullReport);
      main.before(picker);

      function setReportView(nextSections) {
        const current = window.scrollY > 0
          ? sections.findLast((section) => section.element.getBoundingClientRect().top <= 140)
          : undefined;
        sections = nextSections;
        for (const section of allSections) {
          const filtered = !sections.includes(section);
          section.blocks.forEach((block) => block.classList.toggle("case-study-section--filtered", filtered));
        }

        nav.replaceChildren(navBack, ...sections.map((section) => section.link));
        clearTimeout(sectionLabelTimeout);
        hoveredLink = focusedLink = null;
        updateSectionLabel();
        summary.setAttribute("aria-pressed", String(sections === summarySections));
        fullReport.setAttribute("aria-pressed", String(sections === allSections));

        const destination = current && allSections.slice(0, allSections.indexOf(current) + 1)
          .findLast((section) => sections.includes(section));
        destination?.element.scrollIntoView({ behavior: "instant", block: "start" });
        setActive((destination || sections[0]).id, false);
      }

      summary.addEventListener("click", () => {
        if (sections !== summarySections) setReportView(summarySections);
      });
      fullReport.addEventListener("click", () => {
        if (sections !== allSections) setReportView(allSections);
      });
      setReportView(main.dataset.defaultReportView === "full" ? allSections : summarySections);
    }

    function setupMobileSectionBubble() {
      if (sections.length < 2) return;

      // Ensure any legacy secondary scroll wheel is removed
      const oldWheel = document.querySelector(".mobile-scroll-wheel");
      if (oldWheel) oldWheel.remove();

      // 1. Scroll Wheel Track and Thumb (The scroll wheel itself)
      let track = document.querySelector(".mobile-scroll-track");
      let thumb = document.querySelector(".mobile-scroll-thumb");
      if (!track) {
        track = document.createElement("div");
        track.className = "mobile-scroll-track";
        track.setAttribute("aria-hidden", "true");

        thumb = document.createElement("div");
        thumb.className = "mobile-scroll-thumb";
        thumb.setAttribute("role", "scrollbar");
        thumb.setAttribute("aria-label", "Case study scroll wheel");
        track.appendChild(thumb);
        document.body.appendChild(track);
      } else if (!thumb) {
        thumb = track.querySelector(".mobile-scroll-thumb");
      }

      // 2. Scroll Wheel Label Bubble
      let bubble = document.querySelector(".mobile-scroll-bubble");
      if (!bubble) {
        bubble = document.createElement("div");
        bubble.className = "mobile-scroll-bubble";
        bubble.setAttribute("role", "button");
        bubble.setAttribute("tabindex", "0");
        bubble.setAttribute("aria-label", "Scroll to next section");
        document.body.appendChild(bubble);
      }

      let titleSpan = bubble.querySelector(".mobile-scroll-bubble__title");
      let arrowSpan = bubble.querySelector(".mobile-scroll-bubble__arrow");
      if (!titleSpan) {
        bubble.innerHTML = `
          <span class="mobile-scroll-bubble__title"></span>
          <span class="mobile-scroll-bubble__arrow" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="11" height="11" fill="none">
              <path d="M3.5 6l4.5 4.5 4.5-4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
        `;
        titleSpan = bubble.querySelector(".mobile-scroll-bubble__title");
        arrowSpan = bubble.querySelector(".mobile-scroll-bubble__arrow");
      }

      let fadeTimeout = null;

      function updatePositions() {
        const scrollY = window.scrollY;
        const docHeight = document.documentElement.scrollHeight;
        const winHeight = window.innerHeight;
        const maxScroll = Math.max(1, docHeight - winHeight);
        const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));

        const thumbHeight = Math.max(38, Math.round((winHeight / docHeight) * winHeight));
        const maxTravel = winHeight - thumbHeight;
        const thumbTop = Math.min(maxTravel, Math.max(0, Math.round(ratio * maxTravel)));

        if (thumb) {
          thumb.style.height = `${thumbHeight}px`;
          thumb.style.transform = `translateY(${thumbTop}px)`;
        }

        if (bubble) {
          const thumbCenterY = thumbTop + (thumbHeight / 2);
          const clampedY = Math.min(winHeight - 28, Math.max(68, thumbCenterY));
          bubble.style.transform = `translateY(${clampedY}px) translateY(-50%)`;
        }
      }

      showMobileBubble = function (secInput, isSectionChange) {
        updatePositions();

        let text = "";
        let isLast = false;

        if (typeof secInput === "object" && secInput !== null) {
          text = secInput.text;
          isLast = secInput.id === sections[sections.length - 1].id;
        } else if (typeof secInput === "string") {
          text = secInput;
          isLast = sections[sections.length - 1].text.toLowerCase() === text.toLowerCase();
        } else {
          const curSec = sections.find((s) => s.id === lastActiveId) || sections[0];
          text = curSec.text;
          isLast = sections[sections.length - 1].id === curSec.id;
        }

        if (titleSpan) titleSpan.textContent = text;
        if (arrowSpan) {
          arrowSpan.innerHTML = isLast
            ? '<svg viewBox="0 0 16 16" width="11" height="11" fill="none"><path d="M3.5 10l4.5-4.5 4.5 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
            : '<svg viewBox="0 0 16 16" width="11" height="11" fill="none"><path d="M3.5 6l4.5 4.5 4.5-4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        }

        bubble.setAttribute(
          "aria-label",
          isLast ? "Scroll back to top" : "Scroll to next section"
        );

        bubble.classList.add("mobile-scroll-bubble--visible");
        if (thumb) thumb.classList.add("mobile-scroll-thumb--visible");

        if (isSectionChange) {
          bubble.classList.add("mobile-scroll-bubble--pulse");
          setTimeout(() => {
            bubble.classList.remove("mobile-scroll-bubble--pulse");
          }, 180);
        }

        if (fadeTimeout) clearTimeout(fadeTimeout);
        if (!isInteracting && !isWheelInteracting && !isTouching) {
          scheduleFade();
        }
      };

      function scheduleFade() {
        if (fadeTimeout) clearTimeout(fadeTimeout);
        fadeTimeout = setTimeout(() => {
          bubble.classList.remove("mobile-scroll-bubble--visible");
          if (thumb) thumb.classList.remove("mobile-scroll-thumb--visible");
        }, 2000);
      }

      // ===== SCRUBBING ON THE SCROLL WHEEL ITSELF =====
      let isWheelInteracting = false;

      function scrubWheel(clientY) {
        const winHeight = window.innerHeight;
        const docHeight = document.documentElement.scrollHeight;
        const maxScroll = Math.max(1, docHeight - winHeight);
        const thumbHeight = Math.max(38, Math.round((winHeight / docHeight) * winHeight));
        const halfThumb = thumbHeight / 2;
        const availableTravel = Math.max(1, winHeight - thumbHeight);
        const ratio = Math.min(1, Math.max(0, (clientY - halfThumb) / availableTravel));
        window.scrollTo(0, ratio * maxScroll);
      }

      track.addEventListener("pointerdown", (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        isWheelInteracting = true;
        if (thumb) {
          thumb.classList.add("mobile-scroll-thumb--active");
          thumb.classList.add("mobile-scroll-thumb--dragging");
        }
        try {
          track.setPointerCapture(e.pointerId);
        } catch (err) {}
        if (fadeTimeout) clearTimeout(fadeTimeout);
        scrubWheel(e.clientY);
        showMobileBubble(null, false);
      });

      track.addEventListener("pointermove", (e) => {
        if (!isWheelInteracting) return;
        e.preventDefault();
        scrubWheel(e.clientY);
      });

      function finishWheel(e) {
        if (!isWheelInteracting) return;
        isWheelInteracting = false;
        if (thumb) {
          thumb.classList.remove("mobile-scroll-thumb--active");
          thumb.classList.remove("mobile-scroll-thumb--dragging");
        }
        try {
          if (track.hasPointerCapture && track.hasPointerCapture(e.pointerId)) {
            track.releasePointerCapture(e.pointerId);
          }
        } catch (err) {}
        scheduleFade();
      }

      track.addEventListener("pointerup", finishWheel);
      track.addEventListener("pointercancel", finishWheel);

      // ===== CLICK & DRAG ON THE LABEL =====
      let lastAdvanceTime = 0;
      function safeAdvance() {
        const now = Date.now();
        if (now - lastAdvanceTime < 350) return;
        lastAdvanceTime = now;
        advanceToNextSection();
      }

      function advanceToNextSection() {
        const curIdx = sections.findIndex((s) => s.id === lastActiveId);
        if (curIdx >= 0 && curIdx < sections.length - 1) {
          const nextSec = sections[curIdx + 1];
          if (nextSec && nextSec.element) {
            openCaseStudySection(nextSec);
            const targetY = Math.max(0, nextSec.element.getBoundingClientRect().top + window.scrollY - 84);
            window.scrollTo({ top: targetY, behavior: "smooth" });
            setActive(nextSec.id, true);
          }
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
          setActive(sections[0].id, true);
        }
      }

      let isInteracting = false;
      let hasDragged = false;
      let dragStartY = 0;

      bubble.addEventListener("pointerdown", (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        isInteracting = true;
        hasDragged = false;
        dragStartY = e.clientY;
        bubble.classList.add("mobile-scroll-bubble--active");
        try {
          bubble.setPointerCapture(e.pointerId);
        } catch (err) {}
        if (fadeTimeout) clearTimeout(fadeTimeout);
      });

      bubble.addEventListener("pointermove", (e) => {
        if (!isInteracting) return;
        const deltaY = e.clientY - dragStartY;
        if (!hasDragged && Math.abs(deltaY) > 5) {
          hasDragged = true;
          bubble.classList.add("mobile-scroll-bubble--dragging");
        }
        if (hasDragged) {
          e.preventDefault();
          scrubWheel(e.clientY);
        }
      });

      function finishBubble(e) {
        if (!isInteracting) return;
        isInteracting = false;
        bubble.classList.remove("mobile-scroll-bubble--active");
        bubble.classList.remove("mobile-scroll-bubble--dragging");
        try {
          if (bubble.hasPointerCapture && bubble.hasPointerCapture(e.pointerId)) {
            bubble.releasePointerCapture(e.pointerId);
          }
        } catch (err) {}

        if (!hasDragged) {
          safeAdvance();
        }
        scheduleFade();
      }

      bubble.addEventListener("pointerup", finishBubble);
      bubble.addEventListener("pointercancel", finishBubble);

      bubble.addEventListener("click", (e) => {
        e.preventDefault();
        if (!hasDragged) {
          safeAdvance();
        }
        scheduleFade();
      });

      bubble.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          safeAdvance();
        }
      });

      // Window events for general scrolling & touch
      let isTouching = false;

      window.addEventListener("touchstart", () => {
        isTouching = true;
        const curSec = sections.find((s) => s.id === lastActiveId) || sections[0];
        if (curSec) {
          showMobileBubble(curSec, false);
        }
      }, { passive: true });

      window.addEventListener("touchend", () => {
        isTouching = false;
        if (!isInteracting && !isWheelInteracting) {
          scheduleFade();
        }
      }, { passive: true });

      window.addEventListener("touchcancel", () => {
        isTouching = false;
        if (!isInteracting && !isWheelInteracting) {
          scheduleFade();
        }
      }, { passive: true });

      window.addEventListener("scroll", () => {
        if (window.innerWidth > 1080) return;
        updatePositions();
        const curSec = sections.find((s) => s.id === lastActiveId) || sections[0];
        if (curSec) {
          showMobileBubble(curSec, false);
        }
      }, { passive: true });

      // Initialize bubble title and arrow on load
      showMobileBubble(sections[0], false);
    }
  }


  function setupVideoScrollPlayback() {
    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target;
          if (entry.isIntersecting) {
            // Video scrolled back into view: resume playback
            if (video.dataset.userPaused !== "true") {
              const playPromise = video.play();
              if (playPromise !== undefined) {
                playPromise.catch(() => {
                  video.muted = true;
                  video.play().catch(() => {});
                });
              }
            }
          } else {
            // Video scrolled away out of viewport: pause playing
            if (!video.paused) {
              video.pause();
            }
          }
        });
      },
      {
        threshold: 0
      }
    );

    function initVideo(video) {
      if (video.dataset.scrollObserverAttached) return;
      video.dataset.scrollObserverAttached = "true";

      video.addEventListener("click", () => {
        setTimeout(() => {
          if (video.paused) {
            video.dataset.userPaused = "true";
          } else {
            delete video.dataset.userPaused;
          }
        }, 50);
      });

      observer.observe(video);
    }

    document.querySelectorAll("video").forEach(initVideo);

    const mutObserver = new MutationObserver((mutations) => {
      mutations.forEach((mut) => {
        mut.addedNodes.forEach((node) => {
          if (node.nodeType === 1) {
            if (node.tagName === "VIDEO") initVideo(node);
            node.querySelectorAll?.("video")?.forEach(initVideo);
          }
        });
      });
    });
    if (document.body) {
      mutObserver.observe(document.body, { childList: true, subtree: true });
    }
  }

  
  function setupProjectPagination() {
    const pageMain = document.querySelector(".project-page");
    if (!pageMain) return;

    if (document.querySelector(".case-study-up-next")) return;

    const caseStudies = [
      {
        href: "rihub.html",
        altHrefs: ["rihub"],
        title: "RIHUB",
        desc: "An ai powered loan recovery financial tool",
        logoSrc: "images/RIHUB Logo.svg"
      },
      {
        href: "rovingheights.html",
        altHrefs: ["rovingheights"],
        title: "Rovingheights",
        desc: "Bookstore &amp; E-Commerce Web Experience",
        logoSrc: "images/rovingheights-logo.svg"
      },
      {
        href: "project.html",
        altHrefs: ["project", "haystack"],
        title: "Haystack",
        desc: "An ai powered CRM platform",
        logoSrc: "images/Haystack Logo.svg"
      },
      {
        href: "bron-project.html",
        altHrefs: ["bron-project", "bron.html", "bron"],
        title: "Bron Crypto",
        desc: "An Ethereum powered crypto platform",
        logoSrc: "images/Bron logo.svg"
      },
      {
        href: "articulate.html",
        altHrefs: ["articulate", "articulate-project.html", "articulate-project"],
        title: "Articulate",
        desc: "A Private Speech Rehearsal Studio",
        logoSrc: "images/Articulate Images/UI/Haystack Logo.svg"
      },
      {
        href: "ifa.html",
        altHrefs: ["ifa", "ifa-project.html", "ifa-project"],
        title: "IFA ai",
        desc: "A next-generation mobile AI assistant",
        logoSrc: "images/ifa-logo.svg"
      },
      /* Sprance is temporarily hidden from the portfolio.
      {
        href: "sprance.html",
        altHrefs: ["sprance", "sprance-project.html", "sprance-project"],
        title: "Sprance",
        desc: "A social fitness and run-tracking app.",
        logoSrc: "images/Sprance images/UI/Haystack Logo.svg"
      }
      */
    ];

    const explorationStudies = [
      {
        href: "caterpillar.html",
        altHrefs: ["caterpillar"],
        title: "Caterpilllar studios",
        desc: "Product introduction video &amp; Storyboard",
        logoSrc: "images/Caterpilllar images/caterpillar-logo.svg"
      },
      {
        href: "spendwise.html",
        altHrefs: ["spendwise"],
        title: "Spendwise",
        desc: "Humanizing personal wealth &amp; credit health",
        logoSrc: "images/Spendwise/Haystack Logo.svg"
      },
      {
        href: "no-mile.html",
        altHrefs: ["no-mile"],
        title: "No mile",
        desc: "Artisan Ice Cream &amp; Desserts (F&amp;B)",
        logoSrc: "images/No Mile/Haystack Logo.svg"
      },
      {
        href: "radiant-glow.html",
        altHrefs: ["radiant-glow"],
        title: "Radiant glow",
        desc: "Skincare &amp; Beauty",
        logoSrc: "images/Radiant glow/Haystack Logo.svg"
      },
      {
        href: "haystack-motion.html",
        altHrefs: ["haystack-motion"],
        title: "Haystack",
        desc: "Product Introduction video",
        logoSrc: "images/Haystack Logo.svg"
      },
      {
        href: "numen.html",
        altHrefs: ["numen"],
        title: "Numen",
        desc: "Ambient AI interaction &amp; expressive micro-states",
        logoSrc: "images/Numen/Haystack Logo.svg"
      },
      {
        href: "openhouse-cinemas.html",
        altHrefs: ["openhouse-cinemas"],
        title: "Openhouse cinemas",
        desc: "Entertainment &amp; Ticketing",
        logoSrc: "images/Open house/Haystack Logo.svg"
      },
      {
        href: "mkt.html",
        altHrefs: ["mkt"],
        title: "MKT",
        desc: "Social commerce narrative illustrations",
        logoSrc: "images/MKT/Haystack Logo.svg"
      },
      {
        href: "ifa-motion.html",
        altHrefs: ["ifa-motion"],
        title: "IFA ai",
        desc: "Launch teaser",
        logoSrc: "images/ifa-logo.svg"
      },
      {
        href: "baze-air.html",
        altHrefs: ["baze-air"],
        title: "Baze air",
        desc: "Airline &amp; Travel Booking",
        logoSrc: "images/Baze air/Haystack Logo.svg"
      },
      {
        href: "marigo-furnitures.html",
        altHrefs: ["marigo-furnitures"],
        title: "Marigo furnitures",
        desc: "Modern Living &amp; Home Decor",
        logoSrc: "images/Marigo/Haystack Logo.svg"
      }
    ];

    const currentPath = window.location.pathname.toLowerCase();
    const currentFile = (currentPath.split("/").pop() || "").replace(/[?#].*$/, "");
    const currentSlug = currentFile.replace(/\.html$/, "");

    function findMatch(list) {
      return list.findIndex(function (item) {
        if (item.href.toLowerCase() === currentFile) return true;
        if (item.href.toLowerCase().replace(/\.html$/, "") === currentSlug) return true;
        if (item.altHrefs && item.altHrefs.some(function (h) {
          return h.toLowerCase() === currentFile || h.toLowerCase() === currentSlug;
        })) return true;
        return false;
      });
    }

    let activeList = caseStudies;
    let idx = findMatch(caseStudies);
    if (idx === -1) {
      const expIdx = findMatch(explorationStudies);
      if (expIdx !== -1) {
        idx = expIdx;
        activeList = explorationStudies;
      }
    }

    if (idx === -1) idx = 0;

    const prevIndex = (idx - 1 + activeList.length) % activeList.length;
    const nextIndex = (idx + 1) % activeList.length;
    const prevItem = activeList[prevIndex];
    const nextItem = activeList[nextIndex];

    const isCaseStudy = activeList === caseStudies;
    const nextLabel = isCaseStudy ? "Read case study" : "View project";
    const previousLabel = isCaseStudy ? "Previous case study" : "Previous project";
    const nextProject = document.createElement("nav");
    nextProject.className = "case-study-up-next";
    nextProject.setAttribute("aria-label", isCaseStudy ? "Browse case studies" : "Browse exploration projects");
    nextProject.innerHTML = `
      <div class="case-study-up-next__inner">
        <p class="case-study-up-next__label">Up next</p>
        <h2 class="case-study-up-next__title">
          <img src="${nextItem.logoSrc}" alt="" width="37" height="37" loading="lazy" />
          ${nextItem.title}
        </h2>
        <p class="case-study-up-next__description">${nextItem.desc}</p>
        <div class="case-study-up-next__links">
          <a class="case-study-up-next__cta" href="${nextItem.href}" aria-label="${nextLabel}, ${nextItem.title}">${nextLabel}</a>
          <a class="case-study-up-next__previous" href="${prevItem.href}" aria-label="${previousLabel}, ${prevItem.title}">${previousLabel}</a>
        </div>
      </div>
    `;
    pageMain.appendChild(nextProject);
  }

  function init() {
    setupBackLink();
    setupMobileTopbar();
    setupCaseStudyNav();
    setupProjectPagination();
    setupVideoScrollPlayback();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
