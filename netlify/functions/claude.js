export async function handler(event) {
  try {
    const body = JSON.parse(event.body);

    // 🔥 ADD RATE LIMIT HERE
    const now = Date.now();

    if (!global.lastCall) global.lastCall = 0;

    if (now - global.lastCall < 3000) {
      return {
        statusCode: 200,
        body: JSON.stringify({
          fallback: true,
          text: "Please wait a few seconds before sending another request."
        }),
      };
    }

    global.lastCall = now;

    // 👇 EXISTING CODE CONTINUES
    const keys = (process.env.GEMINI_API_KEYS || "")
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);

    let data = null;
    let success = false;

    // ... your API loop continues
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];

      try {
        const res = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": key,
            },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: body.system || "" }],
              },
              contents: (body.messages || []).map((m) => ({
                role: m.role === "assistant" ? "model" : "user",
                parts: [{ text: m.content }],
              })),
              generationConfig: {
                maxOutputTokens: body.max_tokens || 2000,
                temperature: 0.9,
              },
            }),
          }
        );

        data = await res.json();

        if (res.ok) {
          success = true;
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (!success) {
      return {
        statusCode: 200,
        body: JSON.stringify({
          fallback: true,
          text: "Honourable Speaker, I rise to place before this House a considered and constructive position. Our approach must be principled, practical, and people-centred, balancing reform with accountability, national interest, and institutional integrity.",
        }),
      };
    }

    return {
      statusCode: 200,
      body: JSON.stringify(data),
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: { message: err.message },
      }),
    };
  }
}