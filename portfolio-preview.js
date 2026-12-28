(function () {
  const { hostname, protocol } = window.location;
  const page = new URL(window.location.href);
  if (/^https?:$/.test(protocol) && /\/index\.html$/.test(page.pathname)) {
    page.pathname = page.pathname.slice(0, -"index.html".length);
    window.history.replaceState(window.history.state, "", page.href);
  }

  const isLocalPreview = protocol === "file:" || hostname === "localhost" ||
    hostname.endsWith(".localhost") || hostname === "127.0.0.1" || hostname === "[::1]";
  if (!isLocalPreview) return;

  // The collections have directory indexes. Individual projects still use flat files.
  const collections = new Set(["motion", "product", "character", "email"]);
  const folder = new URL("./", document.baseURI);
  function usePreviewLinks() {
    for (const link of document.querySelectorAll("a[href]")) {
      let target;
      try {
        target = new URL(link.href);
      } catch {
        continue;
      }
      if (target.protocol !== folder.protocol || target.origin !== folder.origin ||
          !target.pathname.startsWith(folder.pathname)) continue;

      const slug = target.pathname.slice(folder.pathname.length);
      if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        if (collections.has(slug)) {
          if (protocol !== "file:") continue;
          target.pathname += "/index.html";
        } else {
          target.pathname += ".html";
        }
      } else if (!slug && protocol === "file:") {
        target.pathname += "index.html";
      } else {
        continue;
      }
      link.href = target.href;
    }
  }

  usePreviewLinks();
  document.addEventListener("DOMContentLoaded", usePreviewLinks, { once: true });
})();
