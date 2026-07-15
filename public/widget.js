(function () {
  "use strict";

  var scriptEl = document.currentScript;
  if (!scriptEl) return;

  var token = scriptEl.getAttribute("data-token");
  if (!token) {
    console.error("[CodeReferee] widget.js is missing a data-token attribute.");
    return;
  }

  var apiBase = new URL(scriptEl.src).origin;
  var annotateMode = false;
  var panel = null;

  function buildSelector(el) {
    if (el.id) return "#" + el.id;
    var path = [];
    var node = el;
    while (node && node.nodeType === 1 && path.length < 6) {
      var part = node.tagName.toLowerCase();
      if (node.classList.length) {
        part += "." + Array.from(node.classList).slice(0, 2).join(".");
      } else {
        var parent = node.parentElement;
        if (parent) {
          var siblings = Array.from(parent.children).filter(
            function (c) { return c.tagName === node.tagName; }
          );
          if (siblings.length > 1) {
            part += ":nth-of-type(" + (siblings.indexOf(node) + 1) + ")";
          }
        }
      }
      path.unshift(part);
      node = node.parentElement;
    }
    return path.join(" > ");
  }

  function injectStyles() {
    var style = document.createElement("style");
    style.textContent =
      "#cr-launcher{position:fixed;bottom:20px;right:20px;z-index:2147483000;" +
      "background:#111;color:#fff;border:none;border-radius:999px;padding:12px 18px;" +
      "font:600 14px/1 -apple-system,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}" +
      "#cr-launcher.cr-active{background:#dc2626}" +
      "#cr-panel{position:fixed;z-index:2147483001;background:#fff;color:#111;" +
      "border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.25);padding:14px;width:280px;" +
      "font:14px/1.4 -apple-system,sans-serif}" +
      "#cr-panel textarea{width:100%;box-sizing:border-box;border:1px solid #ddd;" +
      "border-radius:6px;padding:8px;font:inherit;resize:vertical;min-height:70px;margin-top:6px}" +
      "#cr-panel input{width:100%;box-sizing:border-box;border:1px solid #ddd;border-radius:6px;" +
      "padding:6px 8px;font:inherit;margin-top:6px}" +
      "#cr-panel button.cr-submit{margin-top:10px;background:#111;color:#fff;border:none;" +
      "border-radius:6px;padding:8px 12px;font:600 13px/1 inherit;cursor:pointer;width:100%}" +
      "#cr-panel .cr-hint{font-size:12px;color:#666;margin-bottom:2px}" +
      ".cr-target-highlight{outline:2px solid #dc2626 !important;outline-offset:2px !important}";
    document.head.appendChild(style);
  }

  function toast(message) {
    var t = document.createElement("div");
    t.textContent = message;
    t.style.cssText =
      "position:fixed;bottom:80px;right:20px;z-index:2147483002;background:#111;" +
      "color:#fff;padding:10px 14px;border-radius:8px;font:14px -apple-system,sans-serif;" +
      "box-shadow:0 4px 14px rgba(0,0,0,.25)";
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3500);
  }

  function closePanel() {
    if (panel) {
      panel.remove();
      panel = null;
    }
  }

  function openPanel(target, clickX, clickY) {
    closePanel();
    var rect = target.getBoundingClientRect();
    var xPercent = ((clickX - rect.left) / rect.width) * 100;
    var yPercent = ((clickY - rect.top) / rect.height) * 100;

    target.classList.add("cr-target-highlight");

    panel = document.createElement("div");
    panel.id = "cr-panel";
    var top = Math.min(clickY + 10, window.innerHeight - 260);
    var left = Math.min(clickX + 10, window.innerWidth - 300);
    panel.style.top = Math.max(10, top) + "px";
    panel.style.left = Math.max(10, left) + "px";

    panel.innerHTML =
      '<div class="cr-hint">What should change here?</div>' +
      "<textarea placeholder=\"e.g. Make this button bigger and blue\"></textarea>" +
      '<input type="text" placeholder="Your name (optional)" class="cr-name" />' +
      '<input type="email" placeholder="Your email (optional)" class="cr-email" />' +
      '<button class="cr-submit">Send feedback</button>';

    document.body.appendChild(panel);

    var textarea = panel.querySelector("textarea");
    textarea.focus();

    panel.querySelector(".cr-submit").addEventListener("click", function () {
      var comment = textarea.value.trim();
      if (!comment) {
        textarea.focus();
        return;
      }
      submitFeedback({
        widgetToken: token,
        pageUrl: window.location.href,
        selector: buildSelector(target),
        xPercent: isFinite(xPercent) ? xPercent : undefined,
        yPercent: isFinite(yPercent) ? yPercent : undefined,
        comment: comment,
        submitterName: panel.querySelector(".cr-name").value.trim() || undefined,
        submitterEmail: panel.querySelector(".cr-email").value.trim() || undefined,
      });
      target.classList.remove("cr-target-highlight");
      closePanel();
      toast("Feedback sent — the team will take a look.");
    });
  }

  function submitFeedback(payload) {
    fetch(apiBase + "/api/public/change-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(function (err) {
      console.error("[CodeReferee] failed to send feedback", err);
    });
  }

  function onDocumentClick(e) {
    if (!annotateMode) return;
    if (e.target.closest("#cr-panel") || e.target.id === "cr-launcher") return;
    e.preventDefault();
    e.stopPropagation();
    openPanel(e.target, e.clientX, e.clientY);
    setAnnotateMode(false);
  }

  function setAnnotateMode(on) {
    annotateMode = on;
    var launcher = document.getElementById("cr-launcher");
    if (launcher) {
      launcher.classList.toggle("cr-active", on);
      launcher.textContent = on ? "Click anything to comment…" : "💬 Leave Feedback";
    }
    document.body.style.cursor = on ? "crosshair" : "";
  }

  function init() {
    injectStyles();

    var launcher = document.createElement("button");
    launcher.id = "cr-launcher";
    launcher.textContent = "💬 Leave Feedback";
    launcher.addEventListener("click", function () {
      setAnnotateMode(!annotateMode);
      closePanel();
    });
    document.body.appendChild(launcher);

    document.addEventListener("click", onDocumentClick, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
