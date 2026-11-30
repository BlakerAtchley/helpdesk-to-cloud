// Optional AI coach and AI callers, paired with the learner's own Claude account.
// Pairing: sign in to Claude (claude.ai) in a browser tab and open the simulator there. The page
// then asks Claude through its `sample` capability, on the learner's own Claude account. No API key
// is used or stored. Without pairing, every AI button explains how to pair; the simulator works
// fully without AI (callers use scripted replies).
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
    /** Which provider is active right now: "claude" (paired) | "none". */
    async provider() {
      if (await getSample()) return "claude";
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
      throw new Error("AI isn't paired yet. Sign in to Claude in another tab and open HelpDesk to Cloud there (Settings → Pair your Claude).");
    },
  };

  /** Where to open the simulator inside Claude (the published page). */
  HTC.CLAUDE_URL = "https://claude.ai/artifact/3agpZzJ8zTtzM41CLP61Dq";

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
        p === "claude" ? "Uses your Claude" : "Off: pair your Claude in Settings";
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
