(function () {
  if (window.Sentry && typeof window.Sentry.init === "function") {
    window.Sentry.init({
      dsn: "https://365b1f6959532edcca683b84f2863b3c@app.clearlook.dev/10"
    });
  }
})();
