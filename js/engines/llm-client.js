// PanelPrep AI — Optional Live LLM Integration (Gemini / OpenAI-Compatible)
// Works cleanly offline when no API key is configured.

const STORAGE_KEY = "panelprep_llm_config_v1";

export function loadLLMConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { provider: "gemini", apiKey: "", model: "gemini-2.0-flash", enabled: false };
    return JSON.parse(raw);
  } catch {
    return { provider: "gemini", apiKey: "", model: "gemini-2.0-flash", enabled: false };
  }
}

export function saveLLMConfig(cfg) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

export async function generateLLMConversationReply({
  config,
  panelists,
  company,
  role,
  roundType,
  history,
  resumeSummary,
  turnCount,
  maxTurns,
  liveTelemetry
}) {
  if (!config || !config.enabled || !config.apiKey) return null;

  const roster = panelists
    .map((p) => `- ${p.id}: ${p.name} (${p.role}, style: ${p.personality}, focus: ${p.specialty})`)
    .join("\n");

  const systemPrompt = `You are simulating a REAL, natural spoken ${roundType === "hr" ? "HR & Culture-Fit" : "Technical"} panel interview at ${company.name} for ${role.title}.
Panelists in the room:
${roster}

Candidate resume snapshot: ${resumeSummary || "Not provided."}
Live body-language/voice signal: eye contact ${liveTelemetry?.eyeContact ?? 75}%, tone ${liveTelemetry?.tone ?? 75}%.
Conversation turn ${turnCount + 1} of ~${maxTurns}.

Rules for natural spoken dialogue:
- Reply like a real human on a Zoom call: short, conversational, reactive (2–3 spoken sentences max, NO markdown, NO bullet points!).
- Actually respond to what the candidate just said (probe deeper, challenge a weak claim, ask for numbers, or naturally hand the mic to another panelist by name).
- If turnCount + 1 >= maxTurns, wrap up warmly and set "done": true.
- Output STRICT JSON only: {"speakerId":"<one id from roster>","emotion":"approving|thinking|skeptical|speaking","reply":"<spoken words>","done":false}`;

  const transcript = (history || [])
    .slice(-10)
    .map((m) => `${m.role === "candidate" ? "CANDIDATE" : m.speakerName}: ${m.text}`)
    .join("\n");

  const userMsg = `Live interview transcript so far:\n${transcript}\n\nGenerate the next natural spoken panelist response as JSON.`;

  try {
    let raw = null;
    if (config.provider === "gemini") {
      const model = config.model || "gemini-2.0-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\n${userMsg}` }] }],
          generationConfig: { temperature: 0.78, maxOutputTokens: 200, responseMimeType: "application/json" }
        })
      });
      if (!res.ok) return null;
      const data = await res.json();
      raw = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
    } else if (config.provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`
        },
        body: JSON.stringify({
          model: config.model || "gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userMsg }
          ],
          max_tokens: 200,
          temperature: 0.78
        })
      });
      if (!res.ok) return null;
      const data = await res.json();
      raw = data?.choices?.[0]?.message?.content?.trim() || null;
    }

    if (!raw) return null;
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
    const speaker = panelists.find((p) => p.id === parsed.speakerId) || panelists[0];
    if (!parsed.reply) return null;
    return {
      speaker,
      emotion: parsed.emotion || "speaking",
      reply: String(parsed.reply).trim(),
      done: Boolean(parsed.done)
    };
  } catch {
    return null;
  }
}
