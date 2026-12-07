(function () {
  const mount = document.getElementById("folder-root");
  if (!mount) return;

  const REACT =
    "https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js";
  const REACT_DOM =
    "https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js";
  const FOLDER = "js/folder.js";

  let started = false;

  function load(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Failed to load " + src));
      document.head.appendChild(s);
    });
  }

  function start() {
    if (started) return;
    started = true;
    load(REACT)
      .then(() => load(REACT_DOM))
      .then(() => load(FOLDER))
      .catch((err) => {
        started = false;
        console.warn("Folder could not load:", err);
      });
  }

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          start();
        }
      },
      { rootMargin: "900px 0px" },
    );
    io.observe(mount);
  } else {
    start();
  }

  window.addEventListener("load", () => setTimeout(start, 4000));
})();
