// Router and frame. Views are named by plain #hash so each can be bookmarked.
(function (HTC) {
  "use strict";
  const ROUTES = ["career", "helpdesk", "tracks", "profile", "help", "options"];
  const main = document.getElementById("main");

  HTC.renderWho = () => {
    const st = HTC.hdStats();
    document.getElementById("who").innerHTML =
      '<span class="name">' + HTC.esc(HTC.state.name || "Technician") + "</span>" +
      '<span class="rank">' + HTC.esc(st.rank) + "</span>";
  };

  function route() {
    const name = (location.hash || "").replace("#", "");
    const view = ROUTES.includes(name) ? name : "career";
    document.querySelectorAll(".rail a").forEach((a) => {
      if (a.dataset.view === view) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    try {
      HTC.views[view](main);
    } catch (e) {
      main.innerHTML = '<h1>Something broke on this screen</h1><p>' + HTC.esc(e.message) + '</p><p><a class="btn" href="#career">Back to the career map</a></p>';
      console.error(e);
    }
  }

  window.addEventListener("hashchange", () => { route(); main.focus(); });
  HTC.on("state", () => { HTC.renderWho(); route(); });
  HTC.on("sync", () => HTC.renderWho());

  HTC.renderWho();
  route();
  HTC.connectRemote();
})(window.HTC);
