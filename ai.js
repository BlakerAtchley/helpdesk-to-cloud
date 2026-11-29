// Optional AI coach.
// Order of preference:
//   1. Running as a Claude artifact: ask Claude through the page's `sample` capability (no key).
//   2. A personal Anthropic API key saved in Settings (kept in this browser only).
//   3. Nothing: every AI button explains how to turn it on. The simulator works fully without AI.
(function (HTC) {
  "use strict";

  let samplePromise = null;
  function getSample() {
    if (!samplePromise) {
      samplePromise =
        window.claude && typeof window.claude.use === "function"
          ? window.claude.use("sample").catch(() => null)
          : Promise.resolve(null);
    }
    return samplePromise;
  }

  HTC.ai = {
    /** Which provider is active right now: "claude" | "key" | "none". */
    async provider() {
      if (await getSample()) return "claude";
      if (HTC.settings.aiKey) return "key";
      return "none";
    },

    /**
     * Ask for a short coaching reply. `system` sets the coach's rules; `prompt` carries the situation.
     * onText(textSoFar) is called while the answer streams in (Claude artifact only).
     */
    async ask(system, prompt, onText) {
      const sample = await getSample();
      if (sample) {
        const res = await sample(system + "\n\n" + prompt, {
          modelTier: "quick",
          cache: false,
          onText: onText ? ({ text }) => onText(text) : undefined,
        });
        return res.text;
      }
      if (HTC.settings.aiKey) {
        const r = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": HTC.settings.aiKey,
            "anthropic-version": "2023-06-01",
            "anthropic-dangerous-direct-browser-access": "true",
          },
          body: JSON.stringify({
            model: HTC.settings.aiModel || "claude-haiku-5-5",
            max_tokens: 600,
            system,
            messages: [{ role: "user", content: prompt }],
          }),
        });
        if (!r.ok) {
          const body = await r.text().catch(() => "");
          throw new Error("The AI service answered " + r.status + ". " + body.slice(0, 200));
        }
        const data = await r.json();
        return (data.content || []).map((c) => c.text || "").join("");
      }
      throw new Error("AI coach is off. Add an Anthropic API key in Settings to turn it on.");
    },
  };

  HTC.COACH_RULES =
    "You are a patient senior IT technician coaching a trainee inside a practice simulator. " +
    "Give a hint that points them toward the next step. Do not give the full answer or exact command " +
    "unless they have clearly tried and are stuck. Explain why the step matters on the job. " +
    "Keep it under 120 words, plain language, no markdown headings.";

  /** Renders a small "Ask the AI coach" box into `el`. getContext() returns the situation text. */
  HTC.aiBox = (el, getContext) => {
    el.innerHTML =
      '<div class="ai-box"><div class="row"><strong>AI coach</strong><span class="muted small" data-ai-state></span></div>' +
      '<label class="field small">Your question (optional)<input type="text" data-ai-q placeholder="What should I check first?"></label>' +
      '<div class="row"><button class="btn small" type="button" data-ai-go>Ask for a hint</button></div>' +
      '<div class="ai-out" data-ai-out aria-live="polite"></div></div>';
    const out = el.querySelector("[data-ai-out]");
    const stateEl = el.querySelector("[data-ai-state]");
    HTC.ai.provider().then((p) => {
      stateEl.textContent =
        p === "claude" ? "Uses Claude" : p === "key" ? "Uses your API key" : "Off: add a key in Settings";
    });
    el.querySelector("[data-ai-go]").addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      out.textContent = "Thinking…";
      const q = el.querySelector("[data-ai-q]").value.trim();
      try {
        const text = await HTC.ai.ask(
          HTC.COACH_RULES,
          getContext() + "\n\nTrainee's question: " + (q || "I'm stuck. What should I look at next?"),
          (t) => (out.textContent = t)
        );
        out.textContent = text;
      } catch (err) {
        out.textContent = err && err.message ? err.message : "The AI coach couldn't answer. Try again in a minute.";
      } finally {
        btn.disabled = false;
      }
    });
  };
})(window.HTC);
