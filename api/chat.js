const ASSISTANT_API_URL = "https://lemm-ia.onrender.com/api/chat";
const WINDOW_MS = 60_000;
const REQUESTS_PER_WINDOW = 12;
const MAX_MESSAGE_LENGTH = 1200;
const MAX_ASSISTANT_LENGTH = 3000;
const requestWindows = new Map();

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function isRateLimited(ip, now = Date.now()) {
  for (const [key, window] of requestWindows) {
    if (now - window.startedAt >= WINDOW_MS) requestWindows.delete(key);
  }

  const current = requestWindows.get(ip);
  if (!current || now - current.startedAt >= WINDOW_MS) {
    requestWindows.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  current.count += 1;
  return current.count > REQUESTS_PER_WINDOW;
}

module.exports = async function chatHandler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Méthode non autorisée." });
  }

  const rawIp = req.headers["x-forwarded-for"] || "unknown";
  const ip = String(rawIp).split(",")[0].trim().slice(0, 80);
  if (isRateLimited(ip)) {
    return sendJson(res, 429, { error: "Trop de demandes. Réessayez dans une minute." });
  }

  const body = typeof req.body === "string"
    ? (() => {
        try {
          return JSON.parse(req.body);
        } catch {
          return null;
        }
      })()
    : req.body;

  if (
    !body ||
    typeof body.message !== "string" ||
    !body.message.trim() ||
    body.message.length > MAX_MESSAGE_LENGTH
  ) {
    return sendJson(res, 400, { error: "Question invalide." });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const upstream = await fetch(ASSISTANT_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({ message: body.message.trim() }),
    });

    if (!upstream.ok) {
      if (upstream.status === 429) {
        return sendJson(res, 503, { error: "L’assistante est très sollicitée. Réessayez dans un instant." });
      }
      return sendJson(res, 502, { error: "L’assistante est momentanément indisponible." });
    }

    const result = await upstream.json();
    const reply = result.reply;
    if (typeof reply !== "string" || !reply.trim() || reply.length > MAX_ASSISTANT_LENGTH) {
      return sendJson(res, 502, { error: "L’assistante n’a pas pu préparer de réponse." });
    }
    return sendJson(res, 200, { message: reply.trim() });
  } catch (error) {
    const timedOut = error && error.name === "AbortError";
    return sendJson(res, timedOut ? 504 : 502, {
      error: timedOut
        ? "La réponse prend trop de temps. Réessayez."
        : "L’assistante est momentanément indisponible.",
    });
  } finally {
    clearTimeout(timeout);
  }
};
