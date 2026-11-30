// Claire+ : outils supplémentaires de l'assistante d'Ahmed (à côté de claire-google, sans la modifier).
// - /claire-plus/tool/agenda_chercher   : trouve des rendez-vous (avec leur id)
// - /claire-plus/tool/agenda_modifier   : déplace / renomme un rendez-vous
// - /claire-plus/tool/agenda_annuler    : supprime un rendez-vous
// - /claire-plus/tool/rappel_whatsapp   : programme un rappel envoyé sur WhatsApp (même téléphone éteint)
// - /claire-plus/tool/rappels_whatsapp_lister, rappel_whatsapp_annuler
// - /claire-plus/cron/rappels           : appelé chaque minute par pg_cron
// - /claire-plus/app/<action>           : outils de l'appli Claire, protégés en plus par le code personnel
//                                         (en-tête x-claire-app) ; les actions de claire-google y sont relayées
// - /claire-plus/web/reglages           : pour l'appli et la page Réglages, avec le seul code personnel
// - /claire-plus/hook/appel             : nouvel appel noté par Claire -> résumé sur Telegram
// - /claire-plus/hook/tg                : messages reçus par le robot Telegram -> discussion écrite avec Claire
// - prière : rappel Telegram avant chaque prière (cron), outil « priere » pour les horaires et réglages
// - /claire-plus/hook/init              : début d'un appel téléphonique -> voix et prénom choisis dans l'appli
// Telegram : liaison par code temporaire à usage unique, généré depuis les réglages.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const TZ = "Europe/Brussels";
const CAL = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

async function cfg(k: string) {
  const { data, error } = await db.from("claire_cfg").select("v").eq("k", k).maybeSingle();
  if (error) throw new Error("lecture de configuration impossible (" + k + "): " + error.message.slice(0, 120));
  return data?.v ?? null;
}
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8" } });
function same(a: string, b: string) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
async function appSessionToken() {
  const secret = await cfg("app_key");
  if (!secret) return "";
  const issued = Date.now(), expires = issued + 5 * 60000, nonce = crypto.randomUUID();
  const payload = `${issued}.${expires}.${nonce}`;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
  const sig = btoa(String.fromCharCode(...signature)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return payload + "." + sig;
}
async function appSessionValide(token: string) {
  const parts = token.split(".");
  if (parts.length !== 4) return false;
  const [issuedText, expiresText, nonce, signature] = parts;
  const issued = Number(issuedText), expires = Number(expiresText), now = Date.now();
  if (!Number.isSafeInteger(issued) || !Number.isSafeInteger(expires) || !/^[0-9a-f-]{36}$/i.test(nonce) || expires - issued !== 5 * 60000 || issued > now || expires <= now || now - issued > 5 * 60000) return false;
  const secret = await cfg("app_key");
  if (!secret) return false;
  const payload = `${issued}.${expires}.${nonce}`;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const expected = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
  const sig = btoa(String.fromCharCode(...expected)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return same(signature, sig);
}


/* ---------- heure de Bruxelles, pour parler naturellement ---------- */
const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
function dit(d: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "numeric", hour: "numeric", minute: "2-digit", hour12: false }).formatToParts(d).map((x) => [x.type, x.value]));
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return `${JOURS[wd]} ${p.day} ${MOIS[Number(p.month) - 1]} à ${Number(p.hour)}h${p.minute}`;
}
const quandDit = (e: any) => e.start?.dateTime ? dit(new Date(e.start.dateTime)) : `${e.start?.date} (toute la journée)`;
function date(s: unknown) { const d = new Date(String(s ?? "")); return isNaN(+d) ? null : d; }

/* ---------- Google (même jeton que claire-google) ---------- */
let cached: { t: string; exp: number; scope?: string } | null = null;
async function token() {
  if (cached && cached.exp > Date.now() + 60000) return cached.t;
  const rt = await cfg("refresh_token"); if (!rt) throw new Error("not_linked");
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ client_id: (await cfg("client_id"))!, client_secret: (await cfg("client_secret"))!, refresh_token: rt, grant_type: "refresh_token" }) });
  const j = await r.json(); if (!j.access_token) throw new Error("refresh_failed");
  cached = { t: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000, scope: String(j.scope || "") };
  return cached.t;
}
async function g(url: string, init: RequestInit = {}) {
  const r = await fetch(url, { ...init, headers: { ...(init.headers || {}), authorization: "Bearer " + (await token()), "content-type": "application/json" } });
  if (r.status === 204) return {};
  if (!r.ok) throw new Error("google_" + r.status + ": " + (await r.text()).slice(0, 200));
  return r.json();
}

/* ---------- WhatsApp vers Ahmed (CallMeBot, réglé dans la page des réglages) ---------- */
async function whatsapp(text: string) {
  const ph = await cfg("wa_phone"), key = await cfg("wa_key");
  if (!ph || !key) return { ok: false, erreur: "WhatsApp n'est pas encore configuré dans les réglages de Claire." };
  try {
    const r = await fetch("https://api.callmebot.com/whatsapp.php?phone=" + encodeURIComponent(ph) + "&apikey=" + encodeURIComponent(key) + "&text=" + encodeURIComponent(text.slice(0, 3500)));
    const b = await r.text();
    return r.ok && !/error|invalid|not/i.test(b.slice(0, 300)) ? { ok: true } : { ok: false, erreur: "WhatsApp a refusé : " + b.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 160) };
  } catch (e) { return { ok: false, erreur: "WhatsApp injoignable : " + String((e as Error).message).slice(0, 100) }; }
}

/* ---------- Telegram (prioritaire sur WhatsApp quand il est relié) ---------- */
async function telegram(text: string, chat?: string) {
  const tk = await cfg("tg_token"), c = chat || await cfg("tg_chat");
  if (!tk || !c) return { ok: false, erreur: "Telegram n'est pas relié." };
  try {
    const r = await fetch(`https://api.telegram.org/bot${tk}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: c, text: text.slice(0, 4000), disable_web_page_preview: true }) });
    const j = await r.json().catch(() => ({}));
    return j.ok ? { ok: true } : { ok: false, erreur: "Telegram a refusé : " + String(j.description || r.status).slice(0, 120) };
  } catch (e) { return { ok: false, erreur: "Telegram injoignable : " + String((e as Error).message).slice(0, 100) }; }
}
async function telegramObligatoire(text: string, chat?: string) {
  const result = await telegram(text, chat);
  if (!result.ok) throw new Error(result.erreur || "envoi Telegram impossible");
  return result;
}
/** envoie un message à Ahmed : Telegram s'il est relié, sinon WhatsApp (CallMeBot) */
async function prevenir(text: string) {
  if ((await cfg("tg_token")) && (await cfg("tg_chat"))) return await telegram(text.replace(/\*/g, ""));
  return await whatsapp(text);
}

/* ---------- voix et prénom choisis dans l'appli ---------- */
const VOIX_CLAIRE = "NEjemlRxgWmL5ZGJetsB";
const VOIX: Record<string, string> = { [VOIX_CLAIRE]: "Claire", gP52hjM48hyNoVCbizxO: "Sam", n24Kl6ZWrQlkVB6peOGu: "Adam", sCxRkJWiniGABTB4AaNW: "Noah" };
async function voixChoisie() {
  const v = (await cfg("voix_id")) || VOIX_CLAIRE, id = VOIX[v] ? v : VOIX_CLAIRE;
  return { id, prenom: id === VOIX_CLAIRE ? "Claire" : ((await cfg("prenom")) || VOIX[id]) };
}
/** au début de chaque appel reçu par Claire au téléphone : la voix et le prénom choisis */
async function initAppel() {
  let c = { id: VOIX_CLAIRE, prenom: "Claire" };
  try { c = await voixChoisie(); } catch { /* en cas de souci : la voix de Claire */ }
  const homme = c.id !== VOIX_CLAIRE;
  const premier = homme
    ? `[warmly] Bonjour ! Vous êtes bien chez Ahmed El Farissi. Moi c'est ${c.prenom}, son assistant… enfin, son assistant IA. Ahmed n'est pas disponible pour le moment, mais je peux vous aider. Qu'est-ce que je peux faire pour vous ?`
    : "[warmly] Bonjour ! Vous êtes bien chez Ahmed El Farissi. Moi c'est Claire, son assistante… enfin, son assistante IA. Ahmed n'est pas disponible pour le moment, mais je peux vous aider. Qu'est-ce que je peux faire pour vous ?";
  return { type: "conversation_initiation_client_data", dynamic_variables: { prenom: c.prenom }, conversation_config_override: { agent: { first_message: premier }, tts: { voice_id: c.id } } };
}

/* ---------- Discuter avec Claire par écrit dans Telegram ---------- */
declare const EdgeRuntime: any;
const AGENT_APP = "agent_4001m84p4jzxf819h92knvddbfqc";
const nettoie = (t: string) => String(t || "").replace(/\[[^\]]{1,30}\]\s*/g, "").trim();
/** une conversation texte avec l'agent Claire de l'appli ; renvoie ses réponses */
async function claireTexte(msg: string): Promise<string> {
  const cle = await appSessionToken(); // jeton HMAC éphémère, lié au code personnel et valable cinq minutes
  if (!cle) return "⚠️ Session sécurisée indisponible : reconnecte Claire depuis l'application.";
  const prenom = (await voixChoisie().catch(() => ({ prenom: "Claire" }))).prenom;
  const pref = await consignesTexte().catch(() => "aucune");
  const signee = await urlSignee().catch(() => "");
  if (!signee) return "⚠️ Connexion sécurisée indisponible : vérifie la clé ElevenLabs dans les réglages. Aucun accès public de secours n'est utilisé.";
  return await new Promise((resolve) => {
    const reps: string[] = []; let envoye = false, fini = false, outil = 0;
    let t: ReturnType<typeof setTimeout> | undefined;
    const ws = new WebSocket(signee);
    const fin = (pourquoi = "") => { if (fini) return; fini = true; clearTimeout(t); clearTimeout(max); try { ws.close(); } catch { /* */ } resolve(reps.join("\n\n") || (pourquoi ? "⚠️ " + pourquoi : "🤔 Claire n'a pas répondu, réessaie.")); };
    const max = setTimeout(() => fin("Claire met trop de temps à répondre, réessaie."), 100000);
    const arme = (ms: number) => { clearTimeout(t); t = setTimeout(() => { if (!envoye) envoyer(); else if (outil > 0 || !reps.length) arme(4000); else fin(); }, ms); };
    const envoyer = () => { if (envoye) return; envoye = true; ws.send(JSON.stringify({ type: "user_message", text: msg })); arme(30000); };
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: "conversation_initiation_client_data", conversation_config_override: { conversation: { text_only: true } }, dynamic_variables: { telephone_verrouille: "non", cle_app: cle, prenom, preferences: pref } }));
      arme(6000);
    };
    ws.onmessage = (ev) => {
      let d: any; try { d = JSON.parse(String(ev.data)); } catch { return; }
      const ty = String(d.type || "");
      if (ty === "ping") { ws.send(JSON.stringify({ type: "pong", event_id: d.ping_event?.event_id })); return; }
      if (ty === "agent_response") {
        const x = nettoie(d.agent_response_event?.agent_response);
        if (!envoye) { envoyer(); return; }          // le message d'accueil : on l'ignore
        if (x) reps.push(x); arme(outil > 0 ? 20000 : 5000); return;
      }
      if (ty === "client_tool_call") {               // outils du téléphone : refaits ici quand c'est possible
        const c = d.client_tool_call || {}; outil++; arme(30000);
        outilTel(String(c.tool_name || ""), c.parameters || {}).then((r) => {
          outil = Math.max(0, outil - 1);
          try { ws.send(JSON.stringify({ type: "client_tool_result", tool_call_id: c.tool_call_id, result: typeof r === "string" ? r : JSON.stringify(r), is_error: typeof r === "string" && r.startsWith("Erreur") })); } catch { /* */ }
          arme(20000);
        });
        return;
      }
      if (ty === "agent_tool_request") { outil++; arme(20000); return; }
      if (ty === "agent_tool_response") { outil = Math.max(0, outil - 1); arme(20000); return; }
      if (ty.includes("tool")) { arme(20000); return; }
    };
    ws.onerror = () => fin("Impossible de joindre Claire pour l'instant.");
    ws.onclose = () => fin();
  });
}
/** les outils « du téléphone » de l'agent, version serveur pour Telegram */
const CIEL: Record<number, string> = { 0: "ciel dégagé", 1: "plutôt dégagé", 2: "partiellement nuageux", 3: "couvert", 45: "brouillard", 48: "brouillard givrant", 51: "bruine légère", 53: "bruine", 55: "forte bruine", 61: "pluie faible", 63: "pluie", 65: "forte pluie", 66: "pluie verglaçante", 67: "pluie verglaçante forte", 71: "neige faible", 73: "neige", 75: "forte neige", 77: "grains de neige", 80: "averses faibles", 81: "averses", 82: "fortes averses", 85: "averses de neige", 86: "fortes averses de neige", 95: "orage", 96: "orage avec grêle", 99: "orage avec forte grêle" };
async function outilTel(nom: string, p: any): Promise<unknown> {
  try {
    if (nom === "meteo") {
      let lat = 50.8503, lon = 4.3517, lieu = "Bruxelles"; const v = String(p.ville || "").trim();
      if (v && !/^(bruxelles|brussel)/i.test(v)) {
        const [n, pays] = v.split(",").map((x) => x.trim());
        const sans = (x: string) => String(x || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
        const u = await (await fetch("https://geocoding-api.open-meteo.com/v1/search?count=10&language=fr&name=" + encodeURIComponent(n))).json();
        const l = (u.results || []).filter((x: any) => !pays || sans(x.country).includes(sans(pays)));
        l.sort((a: any, b: any) => (Number(sans(b.name) === sans(n)) - Number(sans(a.name) === sans(n))) || (b.population || 0) - (a.population || 0));
        if (!l[0]) return "Erreur : ville introuvable (" + v + ").";
        lat = l[0].latitude; lon = l[0].longitude; lieu = l[0].name + (l[0].country ? ", " + l[0].country : "");
      }
      const w = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&timezone=auto&forecast_days=7&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max`)).json();
      const D = w.daily || {};
      return { lieu, maintenant: { temperature: w.current?.temperature_2m, ressenti: w.current?.apparent_temperature, ciel: CIEL[w.current?.weather_code] || "", vent_kmh: w.current?.wind_speed_10m },
        jours: (D.time || []).map((t: string, i: number) => ({ date: t, ciel: CIEL[D.weather_code[i]] || "", min: D.temperature_2m_min[i], max: D.temperature_2m_max[i], pluie_pourcent: D.precipitation_probability_max[i], vent_max_kmh: D.wind_speed_10m_max[i] })) };
    }
    if (nom === "creer_rappel") {
      const r: any = await tool("rappel_whatsapp", { texte: p.texte, quand: p.quand });
      return r.ok ? `Rappel programmé pour ${r.quand} : il arrivera sur WhatsApp.` : "Erreur : " + r.erreur;
    }
    if (nom === "envoyer_whatsapp") {
      const num = String(p.numero_ou_nom || "").replace(/[^\d+]/g, "").replace(/^0(?=4)/, "+32").replace(/^\+/, "");
      const lien = "https://wa.me/" + (num.length >= 8 ? num : "") + "?text=" + encodeURIComponent(String(p.message || ""));
      return num.length >= 8 || !p.numero_ou_nom ? `Donne ce lien à Ahmed (il l'ouvre et touche Envoyer) : ${lien}` : "Erreur : depuis Telegram je ne connais que les numéros, pas les noms des contacts du téléphone. Cherche le contact avec contact_chercher ou demande le numéro.";
    }
    if (nom === "appeler") return "Erreur : depuis Telegram je ne peux pas lancer d'appel. Donne le numéro à Ahmed pour qu'il appelle lui-même (cherche-le avec contact_chercher si besoin).";
    if (nom === "ajouter_note") return "Erreur : depuis Telegram, les notes de l'appli ne sont pas accessibles. Enregistre plutôt l'information avec l'outil memoire_ajouter, puis dis à Ahmed que c'est noté dans sa mémoire.";
    if (nom === "ajouter_agenda") return "Erreur : depuis Telegram, utilise plutôt l'outil serveur agenda_add pour créer le rendez-vous.";
    return "Erreur : cet outil n'existe que dans l'appli Claire sur le téléphone, pas sur Telegram.";
  } catch (e) { return "Erreur : " + String((e as Error).message).slice(0, 120); }
}
async function tgHist(): Promise<{ t: number; l: { a: string; c: string }[] }> {
  try { const h = JSON.parse((await cfg("tg_hist")) || "{}"); if (h.t && Date.now() - h.t < 30 * 60000) return { t: h.t, l: h.l || [] }; } catch { /* */ }
  return { t: Date.now(), l: [] };
}
async function tgDiscuter(texte: string, chat: string, vocal = false) {
  const tk = await cfg("tg_token");
  const tape = () => fetch(`https://api.telegram.org/bot${tk}/sendChatAction`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, action: "typing" }) }).catch(() => {});
  await tape(); const iv = setInterval(tape, 4500);
  try {
    const h = await tgHist();
    let msg = vocal ? "(Ahmed t'a envoyé un message vocal sur Telegram, transcrit ci-dessous : réponds court et naturel, ta réponse lui sera envoyée par écrit et lue à voix haute.)\n" : "(Ahmed t'écrit depuis Telegram : réponds par écrit, court et clair, sans balises de voix.)\n";
    if (h.l.length) msg += "Échanges précédents :\n" + h.l.map((x) => `Ahmed : ${x.a}\nClaire : ${x.c}`).join("\n").slice(-3000) + "\n\nNouveau message d'Ahmed : ";
    msg += texte;
    const rep = await claireTexte(msg);
    clearInterval(iv);
    await telegramObligatoire(vocal ? `🎙️ « ${texte.slice(0, 300)} »\n\n${rep}` : rep, chat);
    if (vocal) { const mp3 = await parler(rep).catch(() => null); if (mp3) await tgVoix(chat, mp3); }
    h.l.push({ a: texte.slice(0, 500), c: rep.slice(0, 800) }); h.l = h.l.slice(-6); h.t = Date.now();
    await db.from("claire_cfg").upsert({ k: "tg_hist", v: JSON.stringify(h), updated_at: new Date().toISOString() });
  } finally { clearInterval(iv); }
}
async function traiterTelegramUpdate(u: any) {
  const m = u.message;
  if (!m || m.chat?.type !== "private") return;
  const chat = String(m.chat.id), lie = await cfg("tg_chat"), texte = String(m.text || m.caption || "").trim();
  if (!lie || chat !== lie) {
    const pair = ((await cfg("tg_pair")) || "|0").split("|"), code = Number(pair[1]) > Date.now() ? norm(pair[0]) : "";
    if (!lie && code && norm(texte) === code) {
      const { error: liaisonErreur } = await db.from("claire_cfg").upsert([{ k: "tg_chat", v: chat, updated_at: new Date().toISOString() }, { k: "tg_pair", v: "x|0", updated_at: new Date().toISOString() }]);
      if (liaisonErreur) throw new Error("liaison Telegram non enregistrée");
      const tk = await cfg("tg_token");
      await fetch(`https://api.telegram.org/bot${tk}/deleteMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, message_id: m.message_id }) }).catch(() => {});
      await telegramObligatoire("✅ C'est fait, Ahmed ! Claire est reliée à ce chat Telegram. Le code de liaison a été supprimé.", chat);
    } else await telegramObligatoire(lie ? "🔒 Ce robot est privé." : "🔒 Code incorrect ou expiré. Génère un nouveau code dans Réglages > Telegram.", chat);
    return;
  }
  if (/^\/(start|aide|help)\b/i.test(texte)) {
    await telegramObligatoire("👋 Écris-moi ce que tu veux, comme dans l'appli : « Qu'est-ce que j'ai demain ? », « Rappelle-moi d'appeler Karim à 17h », « J'ai des nouveaux e-mails ? »…\n\n/nouveau : repartir de zéro.", chat);
    return;
  }
  if (/^\/nouveau\b/i.test(texte)) {
    await db.from("claire_cfg").delete().eq("k", "tg_hist");
    await telegramObligatoire("🆕 C'est noté, on repart de zéro.", chat);
    return;
  }
  if (!texte && (m.voice || m.audio || m.video_note)) {
    await tgVocal(m, chat);
    return;
  }
  if (!texte) {
    await telegramObligatoire(m.photo || m.document ? "📷 Pour lire une photo ou un document, ouvre l'appli Claire et touche le trombone 📎 : je le lis et je te l'explique." : "Écris-moi en texte ou envoie un vocal 🙂", chat);
    return;
  }
  await tgDiscuter(texte, chat);
}
async function tgWebhook(req: Request) {
  const sec = await cfg("tg_secret");
  if (!sec || !same(req.headers.get("x-telegram-bot-api-secret-token") || "", sec)) return json({ ok: false }, 401);
  const u = await req.json().catch(() => null);
  const updateId = Number(u?.update_id);
  if (!u || !Number.isSafeInteger(updateId) || updateId <= 0) return json({ ok: false, erreur: "mise à jour invalide" }, 400);

  // Inbox durable : Telegram n'obtient le succès qu'après traitement et accusé en base.
  const { error: insertError } = await db.from("claire_telegram_updates")
    .upsert({ update_id: updateId, payload: u, status: "queued" }, { onConflict: "update_id", ignoreDuplicates: true });
  if (insertError) return json({ ok: false, erreur: "file Telegram indisponible" }, 503);

  const staleBefore = new Date(Date.now() - 10 * 60000).toISOString();
  const { data: claim, error: claimError } = await db.from("claire_telegram_updates")
    .update({ status: "processing", locked_at: new Date().toISOString(), last_error: null })
    .eq("update_id", updateId)
    .or(`status.eq.queued,and(status.eq.processing,locked_at.lt.${staleBefore})`)
    .select("attempts").maybeSingle();
  if (claimError) return json({ ok: false, erreur: "impossible de réserver le message" }, 503);
  if (!claim) {
    const { data: existing, error } = await db.from("claire_telegram_updates").select("status").eq("update_id", updateId).maybeSingle();
    if (error || existing?.status !== "processed") return json({ ok: false, erreur: "message déjà en cours de traitement" }, 503);
    return json({ ok: true, duplicate: true });
  }
  const { error: attemptsError } = await db.from("claire_telegram_updates").update({ attempts: Number(claim.attempts || 0) + 1 }).eq("update_id", updateId).eq("status", "processing");
  if (attemptsError) {
    await db.from("claire_telegram_updates").update({ status: "queued", locked_at: null, last_error: "compteur de tentatives non sauvegardé" }).eq("update_id", updateId).eq("status", "processing");
    return json({ ok: false, erreur: "compteur de tentatives indisponible" }, 503);
  }
  try {
    await traiterTelegramUpdate(u);
    const { error } = await db.from("claire_telegram_updates")
      .update({ status: "processed", payload: {}, processed_at: new Date().toISOString(), locked_at: null, last_error: null })
      .eq("update_id", updateId).eq("status", "processing");
    if (error) return json({ ok: false, erreur: "message traité mais accusé non enregistré" }, 503);
    return json({ ok: true });
  } catch (e) {
    const reason = String((e as Error).message || e).slice(0, 300);
    await db.from("claire_telegram_updates")
      .update({ status: "queued", locked_at: null, last_error: reason })
      .eq("update_id", updateId).eq("status", "processing");
    return json({ ok: false, erreur: "traitement Telegram temporairement impossible" }, 503);
  }
}
async function tgInstaller() {
  const tk = await cfg("tg_token"); if (!tk) return { ok: false, erreur: "pas de token" };
  let sec = await cfg("tg_secret");
  if (!sec) {
    sec = crypto.randomUUID().replace(/-/g, "");
    const { error } = await db.from("claire_cfg").upsert({ k: "tg_secret", v: sec, updated_at: new Date().toISOString() });
    if (error) throw new Error("secret Telegram non sauvegardé : " + error.message.slice(0, 120));
  }
  const url = Deno.env.get("SUPABASE_URL") + "/functions/v1/claire-plus/hook/tg";
  const r = await fetch(`https://api.telegram.org/bot${tk}/setWebhook`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url, secret_token: sec, allowed_updates: ["message"], drop_pending_updates: false }) });
  const result = await r.json().catch(() => ({ ok: false, description: "réponse Telegram illisible" }));
  if (!r.ok || !result.ok) return { ok: false, erreur: String(result.description || "Telegram a refusé le webhook").slice(0, 160) };
  await fetch(`https://api.telegram.org/bot${tk}/setMyCommands`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ commands: [{ command: "nouveau", description: "Repartir de zéro" }, { command: "aide", description: "Exemples" }] }) }).catch(() => {});
  return result;
}

/* résumé d'un appel pris par Claire (appelé par la base à chaque nouvel appel) */
function telDit(t: string) { return String(t || "").replace(/^\+32/, "0").replace(/^(\d{4})(\d{2})(\d{2})(\d{2})$/, "$1 $2 $3 $4"); }
async function appelRecu(a: any) {
  if (!(await cfg("tg_chat"))) return { ok: false, raison: "Telegram non relié" };   // WhatsApp : déjà envoyé par claire-google
  const t = `${a.urgence === "haute" ? "🚨 APPEL URGENT" : "📞 Appel reçu par Claire"}\n👤 ${a.nom || "Inconnu"}${a.tel ? " — " + telDit(a.tel) : ""}\n💬 ${a.motif || "—"}${a.message ? "\n📝 " + a.message : ""}${a.rdv ? "\n📅 " + a.rdv : ""}\n✅ À faire : ${a.action || "rien"}`;
  return await telegram(t);
}

/* briefing du matin sur Telegram (WhatsApp : géré par claire-google) */
function brux() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { jour: `${p.year}-${p.month}-${p.day}`, min: Number(p.hour) % 24 * 60 + Number(p.minute) };
}
async function tgBriefing(forcer = false) {
  if (!(await cfg("tg_chat"))) return;
  if (!forcer) {
    if ((await cfg("briefing_on")) === "0") return;
    const { jour, min } = brux(), [h, m] = ((await cfg("briefing_heure")) || "07:45").split(":").map(Number), d = min - (h * 60 + m);
    if (d < 0 || d > 40 || (await cfg("tg_brief_last")) === jour) return;
    const marque = await db.from("claire_cfg").upsert({ k: "tg_brief_last", v: jour, updated_at: new Date().toISOString() });
    if (marque.error) throw new Error("marqueur du briefing Telegram non sauvegardé");
  }
  let r: Response;
  try {
    r = await fetch(Deno.env.get("SUPABASE_URL") + "/functions/v1/claire-google/tool/briefing", { method: "POST", headers: { "x-claire-key": (await cfg("tool_key"))!, "content-type": "application/json" }, body: "{}" });
  } catch (e) {
    if (!forcer) {
      const rollback = await db.from("claire_cfg").delete().eq("k", "tg_brief_last").eq("v", brux().jour);
      if (rollback.error) throw new Error("briefing injoignable et rollback du marqueur impossible");
    }
    throw e;
  }
  if (!r.ok) {
    if (!forcer) {
      const rollback = await db.from("claire_cfg").delete().eq("k", "tg_brief_last").eq("v", brux().jour);
      if (rollback.error) throw new Error("briefing indisponible et rollback du marqueur impossible");
    }
    throw new Error("données du briefing indisponibles (" + r.status + ")");
  }
  const b = await r.json().catch(() => ({}));
  const L = [`☀️ Bonjour Ahmed ! Ton briefing du ${b.date || "jour"}`];
  if (b.meteo) L.push(`\n🌤 Météo Bruxelles : ${b.meteo.ciel}, ${b.meteo.min}° à ${b.meteo.max}°${b.meteo.pluie_pourcent >= 30 ? `, pluie ${b.meteo.pluie_pourcent} % ☔` : ""}`);
  L.push(`\n📅 Agenda` + (b.agenda_erreur ? ` : ${b.agenda_erreur}` : b.agenda?.length ? "\n" + b.agenda.map((e: any) => `• ${e.heure} — ${e.titre}${e.lieu ? " (" + e.lieu + ")" : ""}`).join("\n") : " : rien de prévu aujourd'hui"));
  if (b.appels_non_lus?.length) L.push(`\n📞 Appels à traiter (${b.appels_non_lus.length})\n` + b.appels_non_lus.map((a: any) => `• ${a.nom || "Inconnu"}${a.tel ? " " + telDit(a.tel) : ""} — ${a.motif || ""}${a.urgence === "haute" ? " ⚠️" : ""}`).join("\n"));
  if (b.emails_non_lus) L.push(`\n✉️ E-mails non lus : ${b.emails_non_lus.total}` + (b.emails_non_lus.emails?.length ? "\n" + b.emails_non_lus.emails.slice(0, 4).map((e: any) => `• ${e.de} — ${e.sujet}`).join("\n") : ""));
  L.push(`\nBonne journée ! — Claire`);
  const sent = await telegram(L.join("\n"));
  if (!sent.ok) {
    if (!forcer) {
      const rollback = await db.from("claire_cfg").delete().eq("k", "tg_brief_last").eq("v", brux().jour);
      if (rollback.error) throw new Error("échec Telegram et rollback du marqueur de briefing impossible");
    }
    throw new Error(sent.erreur || "briefing Telegram non envoyé");
  }
  return sent;
}

/* ---------- heures de prière (Bruxelles) : rappel sur Telegram avant chaque prière ---------- */
const PRIERES: [string, string][] = [["Fajr", "Fajr (Sobh)"], ["Dhuhr", "Dhuhr (Dohr)"], ["Asr", "Asr"], ["Maghrib", "Maghrib"], ["Isha", "Isha (Icha)"]];
const METHODES: Record<string, [number, string]> = {
  mwl: [3, "Ligue islamique mondiale"], maroc: [21, "Maroc (ministère des Habous)"], france: [12, "France (UOIF, 12°)"],
  egypte: [5, "Égypte"], isna: [2, "Amérique du Nord (ISNA)"], makkah: [4, "Umm Al-Qura (La Mecque)"], turquie: [13, "Turquie (Diyanet)"],
};
async function prieresReglages() {
  const m = (await cfg("priere_methode")) || "mwl";
  return { actif: (await cfg("priere_on")) !== "0", voix: (await cfg("priere_voix")) === "1", avant: Number((await cfg("priere_avant")) || 10), methode: METHODES[m] ? m : "mwl" };
}
async function prieresDuJour(): Promise<Record<string, string> | null> {
  const r = await prieresReglages(), { jour } = brux();
  try { const c = JSON.parse((await cfg("priere_cache")) || "{}"); if (c.jour === jour && c.m === r.methode && c.t) return c.t; } catch { /* */ }
  const [a, mo, d] = jour.split("-");
  try {
    const j = await (await fetch(`https://api.aladhan.com/v1/timings/${d}-${mo}-${a}?latitude=50.8503&longitude=4.3517&timezonestring=Europe/Brussels&method=${METHODES[r.methode][0]}`)).json();
    const t: Record<string, string> = {}; for (const [k] of PRIERES) t[k] = String(j?.data?.timings?.[k] || "").slice(0, 5);
    if (!t.Fajr) return null;
    await db.from("claire_cfg").upsert({ k: "priere_cache", v: JSON.stringify({ jour, m: r.methode, t }), updated_at: new Date().toISOString() });
    return t;
  } catch { return null; }
}
/** horaires des 7 prochains jours, pour que le téléphone programme l'annonce vocale */
async function prieresSemaine() {
  const r = await prieresReglages(), out: { date: string; t: Record<string, string> }[] = [];
  const now = new Date();
  const mois = new Set<string>(); for (let i = 0; i < 8; i++) { const d = new Date(now.getTime() + i * 864e5); mois.add(`${d.getUTCFullYear()}/${d.getUTCMonth() + 1}`); }
  const { jour } = brux();
  for (const ym of mois) {
    try {
      const j = await (await fetch(`https://api.aladhan.com/v1/calendar/${ym}?latitude=50.8503&longitude=4.3517&timezonestring=Europe/Brussels&method=${METHODES[r.methode][0]}`)).json();
      for (const x of j?.data || []) {
        const [d, m, y] = String(x?.date?.gregorian?.date || "").split("-"), iso = `${y}-${m}-${d}`;
        if (iso < jour) continue;
        const t: Record<string, string> = {}; for (const [k] of PRIERES) t[k] = String(x.timings?.[k] || "").slice(0, 5);
        out.push({ date: iso, t });
      }
    } catch { /* */ }
  }
  out.sort((a, b) => a.date < b.date ? -1 : 1);
  return { actif: r.actif, voix: r.voix, avant: r.avant, noms: Object.fromEntries(PRIERES), jours: out.slice(0, 7) };
}
async function prieresCron() {
  const r = await prieresReglages(); if (!r.actif || !(await cfg("tg_chat"))) return;
  const t = await prieresDuJour(); if (!t) return;
  const { jour, min } = brux();
  let fait: string[] = []; try { const f = JSON.parse((await cfg("priere_envoye")) || "{}"); if (f.jour === jour) fait = f.l || []; } catch { /* */ }
  for (const [k, nom] of PRIERES) {
    const [h, m] = t[k].split(":").map(Number), a = h * 60 + m - r.avant;
    if (fait.includes(k) || min < a || min > a + 4) continue;
    fait.push(k);
    const marque = await db.from("claire_cfg").upsert({ k: "priere_envoye", v: JSON.stringify({ jour, l: fait }), updated_at: new Date().toISOString() });
    if (marque.error) throw new Error("marqueur du rappel de prière non sauvegardé");
    const sent = await telegram(`🕌 ${nom} dans ${r.avant} min, à ${t[k]}.\nPrépare-toi pour la prière.`);
    if (!sent.ok) {
      fait = fait.filter((x) => x !== k);
      const rollback = await db.from("claire_cfg").upsert({ k: "priere_envoye", v: JSON.stringify({ jour, l: fait }), updated_at: new Date().toISOString() });
      if (rollback.error) throw new Error("échec Telegram et rollback du rappel de prière impossible");
      throw new Error(sent.erreur || "rappel de prière Telegram non envoyé");
    }
  }
}

/* ---------- ElevenLabs (clé donnée par Ahmed dans les réglages) : vocaux Telegram, voix des réponses, jeton signé ---------- */
const EL = "https://api.elevenlabs.io/v1";
async function elKey() { return (await cfg("el_key")) || ""; }
/** transcrit un fichier audio (vocal Telegram, ogg) */
async function transcrire(audio: Blob, nom = "vocal.ogg"): Promise<string> {
  const key = await elKey(); if (!key) throw new Error("pas_de_cle");
  for (const model of ["scribe_v2", "scribe_v1"]) {
    const f = new FormData(); f.append("file", audio, nom); f.append("model_id", model);
    const r = await fetch(EL + "/speech-to-text", { method: "POST", headers: { "xi-api-key": key }, body: f });
    if (r.ok) { const j = await r.json(); return String(j.text || "").trim(); }
    const t = await r.text(); if (r.status === 401) throw new Error("cle_refusee"); if (!/model/i.test(t)) throw new Error("stt_" + r.status + " " + t.slice(0, 120));
  }
  return "";
}
/** lit un texte avec la voix choisie, en mp3 */
async function parler(texte: string): Promise<Blob | null> {
  const key = await elKey(); if (!key) return null;
  const v = await voixChoisie().catch(() => ({ id: VOIX_CLAIRE }));
  const t = texte.replace(/https?:\/\/\S+/g, "").replace(/[*_#>`]/g, "").slice(0, 900);
  const r = await fetch(`${EL}/text-to-speech/${v.id}?output_format=mp3_44100_64`, { method: "POST", headers: { "xi-api-key": key, "content-type": "application/json" }, body: JSON.stringify({ text: t, model_id: "eleven_multilingual_v2" }) });
  return r.ok ? await r.blob() : null;
}
async function tgVoix(chat: string, mp3: Blob) {
  const tk = await cfg("tg_token"); const f = new FormData(); f.append("chat_id", chat); f.append("voice", mp3, "claire.mp3");
  await fetch(`https://api.telegram.org/bot${tk}/sendVoice`, { method: "POST", body: f }).catch(() => {});
}
async function tgDocument(nom: string, contenu: string, legende: string) {
  const tk = await cfg("tg_token"), c = await cfg("tg_chat"); if (!tk || !c) return { ok: false };
  const f = new FormData(); f.append("chat_id", c); f.append("caption", legende.slice(0, 900)); f.append("document", new Blob([contenu], { type: "application/json" }), nom);
  const r = await fetch(`https://api.telegram.org/bot${tk}/sendDocument`, { method: "POST", body: f }).catch(() => null);
  if (!r?.ok) return { ok: false, erreur: "Telegram n'a pas accepté la sauvegarde." };
  const j = await r.json().catch(() => ({}));
  return j.ok ? { ok: true } : { ok: false, erreur: String(j.description || "Telegram a refusé la sauvegarde.").slice(0, 160) };
}
/** un message vocal reçu sur Telegram : transcription, réponse écrite + réponse à voix haute */
async function tgVocal(m: any, chat: string) {
  const tk = await cfg("tg_token"), fid = (m.voice || m.audio || m.video_note)?.file_id;
  if (!(await elKey())) { await telegramObligatoire("🎙️ Pour que je comprenne tes vocaux, ajoute ta clé ElevenLabs dans les Réglages de Claire (rubrique « Clé ElevenLabs »).", chat); return; }
  await fetch(`https://api.telegram.org/bot${tk}/sendChatAction`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, action: "typing" }) }).catch(() => {});
  const fj = await (await fetch(`https://api.telegram.org/bot${tk}/getFile?file_id=${encodeURIComponent(fid)}`)).json();
  if (!fj.ok) { await telegramObligatoire("⚠️ Je n'ai pas pu récupérer ton vocal.", chat); return; }
  const audio = await (await fetch(`https://api.telegram.org/file/bot${tk}/${fj.result.file_path}`)).blob();
  let texte = "";
  try { texte = await transcrire(audio, (fj.result.file_path.split("/").pop() || "vocal.ogg")); }
  catch (e) { const er = String((e as Error).message); await telegramObligatoire(er === "cle_refusee" ? "⚠️ Ta clé ElevenLabs est refusée : vérifie-la dans les Réglages de Claire." : "⚠️ Je n'ai pas réussi à écouter ton vocal.", chat); return; }
  if (!texte) { await telegramObligatoire("🎙️ Je n'ai rien entendu dans ce vocal.", chat); return; }
  await tgDiscuter(texte, chat, true);
}

/** adresse de conversation signée (quand la clé ElevenLabs est donnée) : l'agent peut alors exiger une authentification */
async function urlSignee() {
  const key = await elKey(); if (!key) return "";
  const r = await fetch(`${EL}/convai/conversation/get-signed-url?agent_id=${AGENT_APP}`, { headers: { "xi-api-key": key } });
  return r.ok ? String((await r.json()).signed_url || "") : "";
}
/** protège l'agent de l'appli : seules les conversations ouvertes avec un jeton du serveur sont acceptées */
async function authAgent(key: string, on: boolean) {
  const r = await fetch(`${EL}/convai/agents/${AGENT_APP}`, { method: "PATCH", headers: { "xi-api-key": key, "content-type": "application/json" }, body: JSON.stringify({ platform_settings: { auth: { enable_auth: on } } }) });
  return r.ok;
}
async function jetonAppli() {
  const key = await elKey(); if (!key) return {};
  // Ne délivre aucun jeton si l'authentification obligatoire de l'agent ne peut pas être activée.
  if (!await authAgent(key, true).catch(() => false)) return {};
  const [a, b] = await Promise.all([
    fetch(`${EL}/convai/conversation/token?agent_id=${AGENT_APP}`, { headers: { "xi-api-key": key } }).then((r) => r.ok ? r.json() : {}).catch(() => ({})),
    urlSignee().catch(() => ""),
  ]);
  const session_token = await appSessionToken();
  return { token: (a as any).token || "", signed_url: b, session_token };
}

/* ---------- mémoire automatique : à la fin de chaque conversation, ce qui mérite d'être retenu ---------- */
const motsDe = (s: string) => new Set(String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9؀-ۿ]+/).filter((w) => w.length > 2));
function proche(a: string, b: string) { const A = motsDe(a), B = motsDe(b); if (!A.size || !B.size) return false; let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.min(A.size, B.size) >= 0.6; }
async function hookFin(req: Request) {
  const k = await cfg("hook_key");
  if (!k || !same(req.headers.get("x-claire-hook") || "", k)) return json({ ok: false }, 401);
  const b = await req.json().catch(() => ({}));
  const d = b?.data || {};
  if (b?.type !== "post_call_transcription" || d.agent_id !== AGENT_APP) return json({ ok: true, ignore: true });
  return json({ ok: true, ajoutes: await memoriser(d) });
}
/** range dans la mémoire ce que l'analyse de fin de conversation juge utile (champ « a_retenir ») */
async function memoriser(d: any): Promise<number> {
  const dyn = d.conversation_initiation_client_data?.dynamic_variables || {};
  if (dyn.telephone_verrouille === "oui") return 0;
  if ((await cfg("memoire_auto")) === "0") return 0;
  const r = d.analysis?.data_collection_results?.a_retenir; const val = String((r && typeof r === "object" ? r.value : r) ?? "").trim();
  if (!val || /^(rien|aucun|aucune|none|null|n\/a|-)\b/i.test(val)) return 0;
  const faits = val.split(/\n|;|•/).map((x) => x.replace(/^[\s\-–*\d.)]+/, "").trim()).filter((x) => x.length > 8 && !/^(rien|aucun)/i.test(x)).slice(0, 6);
  const { data: ex, error: lectureErreur } = await db.from("claire_memoire").select("texte").order("created_at", { ascending: false }).limit(300);
  if (lectureErreur) throw new Error("lecture mémoire impossible : " + lectureErreur.message.slice(0, 120));
  const deja = (ex || []).map((x) => x.texte as string); let n = 0;
  for (const f of faits) {
    if (deja.some((t) => proche(t, f))) continue;
    const { error } = await db.from("claire_memoire").insert({ texte: f.slice(0, 500), sujet: "auto" });
    if (error) throw new Error("enregistrement mémoire impossible : " + error.message.slice(0, 120));
    deja.push(f); n++;
  }
  return n;
}
/** toutes les 10 minutes : les conversations terminées depuis la dernière fois (appli et Telegram) */
async function memoireAuto() {
  const key = await elKey(); if (!key || (await cfg("memoire_auto")) === "0") return;
  const last = Number((await cfg("memo_t")) || 0); if (Date.now() - last < 10 * 60000) return;
  let max = Number((await cfg("memo_depuis")) || Math.floor(Date.now() / 1000) - 3600);
  const marqueTemps = await db.from("claire_cfg").upsert({ k: "memo_t", v: String(Date.now()), updated_at: new Date().toISOString() });
  if (marqueTemps.error) throw new Error("temporisation mémoire non sauvegardée");
  let cursor = "", pages = 0, traitees = 0, bloque = false;
  while (pages < 2 && !bloque) {
    const url = new URL(`${EL}/convai/conversations`);
    url.searchParams.set("agent_id", AGENT_APP);
    url.searchParams.set("page_size", "100");
    url.searchParams.set("sort_direction", "asc");
    url.searchParams.set("call_start_after_unix", String(max));
    if (cursor) url.searchParams.set("cursor", cursor);
    const listResponse = await fetch(url, { headers: { "xi-api-key": key } });
    if (!listResponse.ok) throw new Error("liste des conversations ElevenLabs indisponible (" + listResponse.status + ")");
    const l = await listResponse.json();
    pages++;
    const conversations = (l.conversations || []).sort((a: any, b: any) => a.start_time_unix_secs - b.start_time_unix_secs);
    for (const conversation of conversations) {
      if (conversation.start_time_unix_secs <= max) continue;
      if (conversation.status !== "done") {
        if (conversation.status === "failed") {
          max = conversation.start_time_unix_secs;
          const { error } = await db.from("claire_cfg").upsert({ k: "memo_depuis", v: String(max), updated_at: new Date().toISOString() });
          if (error) throw new Error("curseur mémoire non sauvegardé");
          continue;
        }
        // Ne pas dépasser une conversation encore en cours : elle pourrait contenir une mémoire à conserver.
        bloque = true;
        break;
      }
      const response = await fetch(`${EL}/convai/conversations/${conversation.conversation_id}`, { headers: { "xi-api-key": key } });
      if (!response.ok) throw new Error("détail conversation ElevenLabs indisponible (" + response.status + ")");
      const d = await response.json();
      await memoriser(d);
      max = conversation.start_time_unix_secs;
      const { error } = await db.from("claire_cfg").upsert({ k: "memo_depuis", v: String(max), updated_at: new Date().toISOString() });
      if (error) throw new Error("curseur mémoire non sauvegardé");
      traitees++;
    }
    if (bloque || !l.has_more) break;
    if (!l.next_cursor || l.next_cursor === cursor) throw new Error("pagination ElevenLabs invalide : curseur suivant manquant");
    cursor = l.next_cursor;
  }
  return { ok: true, traitees, pages, en_attente: bloque };
}

/* ---------- alertes : prochain rendez-vous (avec l'itinéraire) et sauvegarde de la semaine, sur Telegram ---------- */
async function alertesAgenda() {
  if ((await cfg("alertes_on")) === "0" || !(await cfg("tg_chat")) || !(await cfg("refresh_token"))) return;
  const last = Number((await cfg("alerte_t")) || 0); if (Date.now() - last < 5 * 60000) return;
  const marque = await db.from("claire_cfg").upsert({ k: "alerte_t", v: String(Date.now()), updated_at: new Date().toISOString() });
  if (marque.error) throw new Error("marqueur des alertes agenda non sauvegardé");
  const from = new Date(Date.now() + 30 * 60000), to = new Date(Date.now() + 50 * 60000);
  let l: any;
  try { l = await g(`${CAL}?singleEvents=true&orderBy=startTime&maxResults=10&timeMin=${from.toISOString()}&timeMax=${to.toISOString()}`); }
  catch (e) {
    const rollback = await db.from("claire_cfg").delete().eq("k", "alerte_t");
    if (rollback.error) throw new Error("Google indisponible et rollback du marqueur agenda impossible");
    throw e;
  }
  let vus: string[] = []; try { vus = JSON.parse((await cfg("alerte_vus")) || "[]"); } catch { /* */ }
  for (const e of (l.items || []).filter((x: any) => x.status !== "cancelled" && x.start?.dateTime)) {
    const cle = e.id + "@" + e.start.dateTime; if (vus.includes(cle)) continue;
    const min = Math.round((Date.parse(e.start.dateTime) - Date.now()) / 60000);
    const lieu = e.location ? `\n📍 ${e.location}\n🧭 Itinéraire : https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(e.location)}` : "";
    const sent = await telegram(`📅 Dans ${min} min (${dit(new Date(e.start.dateTime)).split(" à ")[1]}) : ${e.summary || "rendez-vous"}${lieu}`);
    if (!sent.ok) {
      const rollback = await db.from("claire_cfg").delete().eq("k", "alerte_t");
      if (rollback.error) throw new Error("échec Telegram et rollback du marqueur agenda impossible");
      throw new Error(sent.erreur || "alerte agenda Telegram non envoyée");
    }
    vus.push(cle);
    const memorise = await db.from("claire_cfg").upsert({ k: "alerte_vus", v: JSON.stringify(vus.slice(-60)), updated_at: new Date().toISOString() });
    if (memorise.error) throw new Error("alerte envoyée mais marqueur de déduplication non sauvegardé");
  }
}
async function sauvegarde(forcer = false) {
  if (!(await cfg("tg_chat"))) return { ok: false, erreur: "Telegram non relié" };
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", hour: "2-digit", hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  const { jour } = brux();
  if (!forcer && (p.weekday !== "Sun" || Number(p.hour) % 24 !== 20 || (await cfg("sauvegarde_last")) === jour)) return { ok: true, envoye: false };
  if (!forcer) {
    const marque = await db.from("claire_cfg").upsert({ k: "sauvegarde_last", v: jour, updated_at: new Date().toISOString() });
    if (marque.error) throw new Error("marqueur de sauvegarde non sauvegardé");
  }
  const [me, co, ap, ra] = await Promise.all([
    db.from("claire_memoire").select("texte,sujet,created_at").order("created_at"),
    db.from("claire_contacts").select("nom,tel,vip,note").order("nom"),
    db.from("claire_appels").select("created_at,nom,tel,motif,message,action,urgence,rdv").order("created_at", { ascending: false }).limit(200),
    db.from("claire_rappels").select("texte,quand").eq("envoye", false).order("quand"),
  ]);
  const erreurLecture = me.error || co.error || ap.error || ra.error;
  if (erreurLecture) throw new Error("lecture incomplète des données de sauvegarde : " + erreurLecture.message.slice(0, 120));
  const out = { sauvegarde_du: jour, memoire: me.data || [], contacts: co.data || [], consignes: await consignes(), langue_par_defaut: await langueDefaut(), appels: ap.data || [], rappels_a_venir: ra.data || [] };
  const sent = await tgDocument(`claire-sauvegarde-${jour}.json`, JSON.stringify(out, null, 1), `💾 Sauvegarde de la semaine : ${out.memoire.length} souvenirs, ${out.contacts.length} contacts, ${out.consignes.length} consignes, ${out.appels.length} appels.`);
  if (!sent.ok && !forcer) {
    const rollback = await db.from("claire_cfg").delete().eq("k", "sauvegarde_last").eq("v", jour);
    if (rollback.error) throw new Error("échec d'envoi et rollback du marqueur de sauvegarde impossible");
  }
  return sent;
}

/* ---------- briefing à voix haute (au réveil) ---------- */
async function briefingParle(court = false) {
  const r = await fetch(Deno.env.get("SUPABASE_URL") + "/functions/v1/claire-google/tool/briefing", { method: "POST", headers: { "x-claire-key": (await cfg("tool_key"))!, "content-type": "application/json" }, body: "{}" });
  const b = await r.json().catch(() => ({}));
  const P = [`Bonjour Ahmed ! Nous sommes ${b.date || "aujourd'hui"}.`];
  if (b.meteo) P.push(`Météo à Bruxelles : ${b.meteo.ciel}, de ${b.meteo.min} à ${b.meteo.max} degrés${b.meteo.pluie_pourcent >= 40 ? `, avec ${b.meteo.pluie_pourcent} pour cent de risque de pluie, prends un parapluie` : ""}.`);
  if (court) {   // téléphone verrouillé : rien de personnel à voix haute, seulement les nombres
    const n = b.agenda?.length || 0, a = b.appels_non_lus?.length || 0;
    P.push(`${n ? `Tu as ${n === 1 ? "un rendez-vous" : n + " rendez-vous"}` : "Tu n'as aucun rendez-vous"} aujourd'hui${a ? ` et ${a === 1 ? "un appel" : a + " appels"} à traiter` : ""}. Déverrouille ton téléphone pour les détails. Bonne journée !`);
    return P.join(" ");
  }
  if (b.agenda?.length) P.push(`Tu as ${b.agenda.length === 1 ? "un rendez-vous" : b.agenda.length + " rendez-vous"} aujourd'hui : ` + b.agenda.slice(0, 5).map((e: any) => `${e.heure === "toute la journée" ? "toute la journée" : "à " + e.heure.replace("h", " heures ")}, ${e.titre}`).join(" ; ") + ".");
  else if (!b.agenda_erreur) P.push("Tu n'as rien de prévu dans ton agenda aujourd'hui.");
  if (b.appels_non_lus?.length) P.push(`${b.appels_non_lus.length === 1 ? "Un appel" : b.appels_non_lus.length + " appels"} à traiter, dont ${b.appels_non_lus[0].nom || "un inconnu"}${b.appels_non_lus.some((a: any) => a.urgence === "haute") ? ", dont un urgent" : ""}.`);
  if (b.emails_non_lus?.total) P.push(`Tu as ${b.emails_non_lus.total} e-mails non lus${b.emails_non_lus.emails?.length ? ", notamment de " + b.emails_non_lus.emails.slice(0, 2).map((e: any) => String(e.de).split(/[<,]/)[0].trim()).join(" et de ") : ""}.`);
  P.push("Bonne journée !");
  return P.join(" ");
}

/* ---------- prochain rendez-vous (widget de l'écran d'accueil) ---------- */
let prochainCache: { t: number; v: string } | null = null;
async function prochainRdv() {
  if (prochainCache && Date.now() - prochainCache.t < 5 * 60000) return prochainCache.v;
  let v = "";
  try {
    const l = await g(`${CAL}?singleEvents=true&orderBy=startTime&maxResults=5&timeMin=${new Date().toISOString()}&timeMax=${new Date(Date.now() + 36 * 3600e3).toISOString()}`);
    const e = (l.items || []).find((x: any) => x.status !== "cancelled" && x.start?.dateTime);
    if (e) {
      const d = new Date(e.start.dateTime), auj = brux().jour, jour = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
      v = `${jour === auj ? "Aujourd'hui" : "Demain"} ${dit(d).split(" à ")[1]} · ${e.summary || "Rendez-vous"}`;
    } else v = "Rien de prévu d'ici demain";
  } catch { v = ""; }
  prochainCache = { t: Date.now(), v };
  return v;
}

/* ---------- géocodage d'une adresse (rappels selon le lieu) ---------- */
async function geocoder(q: string) {
  const ph = await fetch(`https://photon.komoot.io/api/?limit=1&lang=fr&lat=50.85&lon=4.35&q=${encodeURIComponent(q)}`).then((r) => r.ok ? r.json() : null).catch(() => null);
  const f = ph?.features?.[0];
  if (f) { const p = f.properties || {}; return { lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], nom: [p.name, p.housenumber ? p.street + " " + p.housenumber : p.street, p.city].filter(Boolean).join(", ") || q }; }
  for (const cc of ["&countrycodes=be", ""]) {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=fr${cc}&q=${encodeURIComponent(q)}`, { headers: { "user-agent": "ClaireAssistant/1.0 (assistant personnel)" } }).catch(() => null);
    const j = r && r.ok ? await r.json().catch(() => []) : [];
    if (j[0]) return { lat: Number(j[0].lat), lon: Number(j[0].lon), nom: String(j[0].display_name || q).split(",").slice(0, 3).join(",") };
  }
  return null;
}

/* ---------- consignes permanentes d'Ahmed (langue, ton, façon de faire) : rappelées à Claire au début de chaque conversation ---------- */
type Consigne = { id: number; texte: string };
async function consignes(): Promise<Consigne[]> { try { const l = JSON.parse((await cfg("consignes")) || "[]"); return Array.isArray(l) ? l : []; } catch { return []; } }
async function langueDefaut() { const l = await cfg("langue_defaut"); return l === "darija" ? "darija" : "francais"; }
async function consignesTexte() {
  const l = await consignes(), lg = await langueDefaut();
  const t = l.map((c) => "- " + c.texte);
  if (lg === "darija") t.unshift("- Langue par défaut : darija marocaine. Parle toujours en darija, sauf si Ahmed te parle en français : alors réponds en français.");
  return t.length ? t.join("\n") : "aucune";
}

/* ---------- outils ---------- */
async function tool(action: string, a: any) {
  if (action === "agenda_chercher") {
    const from = date(a.debut) ?? new Date(Date.now() - 864e5);
    const to = date(a.fin) ?? new Date(from.getTime() + 60 * 864e5);
    const q = a.recherche ? "&q=" + encodeURIComponent(String(a.recherche)) : "";
    const l = await g(`${CAL}?singleEvents=true&orderBy=startTime&maxResults=15&timeZone=${TZ}&timeMin=${from.toISOString()}&timeMax=${to.toISOString()}${q}`);
    const ev = (l.items || []).filter((e: any) => e.status !== "cancelled");
    return { trouve: ev.length, rendez_vous: ev.map((e: any) => ({ id: e.id, titre: e.summary || "(sans titre)", quand: quandDit(e), debut: e.start?.dateTime || e.start?.date, fin: e.end?.dateTime || e.end?.date, lieu: e.location || "" })), note: ev.length > 1 ? "Plusieurs rendez-vous : demande à Ahmed lequel avant de modifier ou d'annuler." : undefined };
  }
  if (action === "agenda_modifier") {
    if (!a.id) return { erreur: "id du rendez-vous manquant : utilise d'abord agenda_chercher." };
    const ev = await g(`${CAL}/${encodeURIComponent(a.id)}`);
    const patch: any = {};
    if (a.nouveau_titre) patch.summary = String(a.nouveau_titre);
    if (a.nouveau_lieu !== undefined && a.nouveau_lieu !== "") patch.location = String(a.nouveau_lieu);
    if (a.nouveau_debut || a.nouvelle_duree_minutes) {
      if (!ev.start?.dateTime) return { erreur: "c'est un rendez-vous sur toute la journée : je ne peux pas changer son heure." };
      const oldS = new Date(ev.start.dateTime), oldE = new Date(ev.end.dateTime);
      const s = a.nouveau_debut ? date(a.nouveau_debut) : oldS; if (!s) return { erreur: "nouvelle date illisible" };
      const dur = Number(a.nouvelle_duree_minutes) || Math.round((+oldE - +oldS) / 60000);
      const e = new Date(s.getTime() + dur * 60000);
      if (a.nouveau_debut) {   // pas de chevauchement avec un autre rendez-vous
        const l = await g(`${CAL}?singleEvents=true&timeMin=${s.toISOString()}&timeMax=${e.toISOString()}`);
        const clash = (l.items || []).filter((x: any) => x.id !== ev.id && x.status !== "cancelled" && x.start?.dateTime && x.transparency !== "transparent");
        if (clash.length && !a.forcer) return { erreur: `Ce nouveau créneau est déjà pris (${clash[0].summary || "rendez-vous"}). Propose un autre horaire.` };
      }
      patch.start = { dateTime: s.toISOString(), timeZone: TZ }; patch.end = { dateTime: e.toISOString(), timeZone: TZ };
    }
    if (!Object.keys(patch).length) return { erreur: "rien à modifier" };
    if (a.confirme !== true) return { confirmation_requise: true, rendez_vous: ev.summary || "Rendez-vous", avant: quandDit(ev), changements: { titre: patch.summary, lieu: patch.location, debut: patch.start?.dateTime, fin: patch.end?.dateTime } };
    const up = await g(`${CAL}/${encodeURIComponent(a.id)}`, { method: "PATCH", body: JSON.stringify(patch) });
    return { ok: true, titre: up.summary, quand: quandDit(up), avant: quandDit(ev) };
  }
  if (action === "agenda_annuler") {
    if (!a.id) return { erreur: "id du rendez-vous manquant : utilise d'abord agenda_chercher." };
    const ev = await g(`${CAL}/${encodeURIComponent(a.id)}`);
    if (a.confirme !== true) return { confirmation_requise: true, rendez_vous: ev.summary || "Rendez-vous", quand: quandDit(ev) };
    await g(`${CAL}/${encodeURIComponent(a.id)}`, { method: "DELETE" });
    return { ok: true, annule: ev.summary || "rendez-vous", etait: quandDit(ev) };
  }

  if (action === "rappel_whatsapp") {
    const t = String(a.texte || "").trim(); const q = date(a.quand);
    if (!t) return { erreur: "texte du rappel manquant" };
    if (!q) return { erreur: "date et heure illisibles (format ISO attendu, ex. 2026-11-25T15:00:00+01:00)" };
    if (q.getTime() < Date.now() - 60000) return { erreur: "cette heure est déjà passée" };
    if (!(await cfg("wa_phone")) || !(await cfg("wa_key"))) return { erreur: "WhatsApp n'est pas configuré : relie WhatsApp dans les Réglages, ou utilise creer_rappel pour une notification sur le téléphone." };
    const { data, error } = await db.from("claire_rappels").insert({ texte: t.slice(0, 500), quand: q.toISOString() }).select("id").single();
    if (error || !data) return { erreur: "Impossible d'enregistrer le rappel pour le moment. Réessaie dans un instant." };
    return { ok: true, id: data.id, quand: dit(q), texte: t };
  }
  if (action === "whatsapp_moi") {   // message direct sur le WhatsApp d'Ahmed
    const t = String(a.texte || "").trim(); if (!t) return { erreur: "message vide" };
    return await whatsapp("🤖 " + (await voixChoisie().catch(() => ({ prenom: "Claire" }))).prenom + " :\n" + t);
  }
  if (action === "rappels_whatsapp_lister") {
    const { data } = await db.from("claire_rappels").select("id,texte,quand").eq("envoye", false).order("quand").limit(20);
    return { nombre: data?.length || 0, rappels: (data || []).map((r) => ({ id: r.id, texte: r.texte, quand: dit(new Date(r.quand)) })) };
  }
  if (action === "rappel_whatsapp_annuler") {
    const { data: rappel } = await db.from("claire_rappels").select("id,texte,quand").eq("id", Number(a.id)).eq("envoye", false).maybeSingle();
    if (!rappel) return { erreur: "rappel introuvable ou déjà envoyé" };
    if (a.confirme !== true) return { confirmation_requise: true, rappel: rappel.texte, quand: dit(new Date(rappel.quand)) };
    const { data } = await db.from("claire_rappels").delete().eq("id", Number(a.id)).eq("envoye", false).select("texte");
    return data?.length ? { ok: true, annule: data[0].texte } : { erreur: "rappel introuvable ou déjà envoyé" };
  }
  if (action === "priere") {   // horaires du jour et réglages du rappel de prière
    const now = new Date().toISOString();
    const up = (k: string, v: string) => db.from("claire_cfg").upsert({ k, v, updated_at: now });
    if (a.actif === true || a.actif === false) await up("priere_on", a.actif ? "1" : "0");
    if (a.voix === true || a.voix === false) await up("priere_voix", a.voix ? "1" : "0");
    if (a.minutes_avant !== undefined && a.minutes_avant !== null && a.minutes_avant !== "") { const n = Math.round(Number(a.minutes_avant)); if (!(n >= 0 && n <= 90)) return { erreur: "minutes_avant doit être entre 0 et 90" }; await up("priere_avant", String(n)); }
    if (a.methode) { const m = String(a.methode).toLowerCase(); if (!METHODES[m]) return { erreur: "méthode inconnue", methodes: Object.keys(METHODES) }; await up("priere_methode", m); }
    const r = await prieresReglages(), t = await prieresDuJour();
    return { horaires_aujourdhui_bruxelles: t || "indisponibles pour l'instant", rappel_actif: r.actif, annonce_vocale: r.voix ? "oui (Claire le dit à voix haute sur le téléphone ; ouvrir l'appli Claire une fois pour la programmer)" : "non", minutes_avant: r.avant, methode: METHODES[r.methode][1], canal: (await cfg("tg_chat")) ? "Telegram" : "aucun (Telegram non relié)", methodes_possibles: Object.fromEntries(Object.entries(METHODES).map(([k, v]) => [k, v[1]])) };
  }
  if (action === "preference") {   // consignes permanentes : ajouter, retirer, langue par défaut, lister
    const now = new Date().toISOString(); let l = await consignes(); let fait = "";
    if (a.langue_par_defaut) { const v = /dar|arab|maroc/i.test(String(a.langue_par_defaut)) ? "darija" : "francais"; await db.from("claire_cfg").upsert({ k: "langue_defaut", v, updated_at: now }); fait = v === "darija" ? "langue par défaut : darija" : "langue par défaut : français"; }
    if (a.ajouter) { const t = String(a.ajouter).trim().slice(0, 300); if (t) { if (l.length >= 30) return { erreur: "Déjà 30 consignes : retires-en une d'abord." }; l.push({ id: (l.reduce((m, c) => Math.max(m, c.id), 0) + 1), texte: t }); fait = "consigne ajoutée"; } }
    if (a.retirer !== undefined && a.retirer !== null && a.retirer !== "") { const n = Number(a.retirer); const av = l.length; l = l.filter((c) => (isNaN(n) ? !c.texte.toLowerCase().includes(String(a.retirer).toLowerCase()) : c.id !== n)); fait = l.length < av ? "consigne retirée" : "consigne introuvable"; }
    if (a.ajouter || a.retirer !== undefined) await db.from("claire_cfg").upsert({ k: "consignes", v: JSON.stringify(l), updated_at: now });
    return { ok: true, fait: fait || "liste", langue_par_defaut: await langueDefaut(), consignes: l, note: "Ces consignes s'appliquent dès maintenant et à chaque nouvelle conversation (appli et Telegram)." };
  }
  if (action === "email_envoyer") {   // envoi en deux temps avec défi à usage unique côté serveur
    const a2 = String(a.a || "").trim(), suj = String(a.sujet || "").trim(), txt = String(a.texte || "").trim();
    if (!txt || txt.length > 12000) return { erreur: "texte de l'e-mail manquant ou trop long" };
    let to = a2, subject = suj, extra = "", threadId: string | undefined;
    if (a.repondre_a_id) {
      const o = await g("https://gmail.googleapis.com/gmail/v1/users/me/messages/" + encodeURIComponent(a.repondre_a_id) + "?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Message-ID&metadataHeaders=Reply-To");
      const H = (n: string) => (o.payload?.headers || []).find((h: any) => h.name.toLowerCase() === n)?.value || "";
      to = to || H("reply-to") || H("from");
      subject = subject || (/^re\s*:/i.test(H("subject")) ? H("subject") : "Re: " + H("subject"));
      const mid = H("message-id").replace(/[\r\n\x00-\x1f\x7f]/g, "").trim();
      if (mid) extra = "In-Reply-To: " + mid + "\r\nReferences: " + mid + "\r\n";
      threadId = o.threadId;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { erreur: "adresse e-mail du destinataire manquante ou invalide (cherche-la avec chercher_contact ou demande-la)" };
    const payload = JSON.stringify({ to: to.toLowerCase(), subject: subject || "(sans objet)", text: txt, reply: a.repondre_a_id || "" });
    const digestBytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
    const digest = Array.from(new Uint8Array(digestBytes)).map((b) => b.toString(16).padStart(2, "0")).join("");
    const confirmationId = String(a.confirmation_id || "").trim();
    await db.from("claire_confirmations").delete().lt("expires_at", new Date(Date.now() - 864e5).toISOString());
    if (!confirmationId) {
      if (a.confirme === true) return { erreur: "Étape de préparation manquante. Aucun e-mail n'a été envoyé ; prépare le message puis demande une nouvelle confirmation." };
      const id = crypto.randomUUID();
      const expires = new Date(Date.now() + 5 * 60000).toISOString();
      const { error } = await db.from("claire_confirmations").insert({ id, action: "email_envoyer", payload_hash: digest, expires_at: expires });
      if (error) return { erreur: "Impossible de préparer la confirmation. Aucun e-mail n'a été envoyé." };
      return { confirmation_requise: true, confirmation_id: id, expire_dans_secondes: 300, destinataire: to, sujet: subject || "(sans objet)", texte: txt };
    }
    if (a.confirme !== true) return { erreur: "Envoi annulé : il faut le oui explicite d'Ahmed pour utiliser cette confirmation." };
    const { data: confirmation } = await db.from("claire_confirmations").select("id").eq("id", confirmationId).eq("action", "email_envoyer").eq("payload_hash", digest).is("consumed_at", null).gt("expires_at", new Date().toISOString()).maybeSingle();
    if (!confirmation) return { erreur: "Confirmation expirée, déjà utilisée ou contenu modifié. Prépare à nouveau le message et redemande le oui d'Ahmed." };
    const { data: consumed } = await db.from("claire_confirmations").update({ consumed_at: new Date().toISOString() }).eq("id", confirmationId).eq("action", "email_envoyer").eq("payload_hash", digest).is("consumed_at", null).gt("expires_at", new Date().toISOString()).select("id").maybeSingle();
    if (!consumed) return { erreur: "Cette confirmation a déjà été utilisée. Aucun nouvel envoi n'a été effectué." };
    const b64 = (x: string) => btoa(String.fromCharCode(...new TextEncoder().encode(x)));
    const raw = "To: " + to + "\r\nSubject: =?UTF-8?B?" + b64(subject || "(sans objet)") + "?=\r\n" + extra + "MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" + b64(txt).replace(/.{76}/g, "$&\r\n");
    const envoi = () => g("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", { method: "POST", body: JSON.stringify({ raw: b64(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), threadId }) });
    try {
      let r; try { r = await envoi(); } catch (e) { if (!/google_403/.test(String((e as Error).message))) throw e; cached = null; r = await envoi(); }
      return { ok: true, envoye_a: to, sujet: subject, id: r.id };
    } catch (e) {
      const m = String((e as Error).message);
      return { erreur: /403|insufficient|scope/i.test(m) ? "Claire n'a pas encore le droit d'envoyer des e-mails : Ahmed doit relier Google une nouvelle fois (Réglages > Relier Google) et accepter l'envoi d'e-mails." : "Gmail a refusé : " + m.slice(0, 140) };
    }
  }
  if (action === "rdv_telephone") {   // rendez-vous pris par un appelant : vérifié ici, sans jamais dévoiler l'agenda d'Ahmed
    const s = date(a.debut); if (!s) return { erreur: "Date de début illisible : utilise la valeur « debut » donnée par creneaux_libres." };
    const dur = Math.max(15, Math.min(120, Math.round(Number(a.duree_minutes) || 30)));
    if (s.getTime() < Date.now() + 30 * 60000) return { erreur: "Ce créneau est trop proche ou déjà passé. Propose un créneau donné par creneaux_libres." };
    if (s.getTime() > Date.now() + 60 * 864e5) return { erreur: "Ce créneau est trop loin. Propose un créneau dans les semaines qui viennent, avec creneaux_libres." };
    let H: Record<string, [number, number]> = { "1": [9, 18], "2": [9, 18], "3": [9, 18], "4": [9, 18], "5": [9, 18], "6": [10, 14] };
    try { const h = JSON.parse((await cfg("horaires")) || ""); if (h && typeof h === "object") H = h; } catch { /* */ }
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(s).map((x) => [x.type, x.value]));
    const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), debutH = (Number(p.hour) % 24) + Number(p.minute) / 60, plage = H[String(wd)];
    if (!plage || debutH < plage[0] || debutH + dur / 60 > plage[1]) return { erreur: "Ce créneau est en dehors des heures de rendez-vous d'Ahmed. Propose un créneau donné par creneaux_libres." };
    const r = await fetch(Deno.env.get("SUPABASE_URL") + "/functions/v1/claire-google/tool/agenda_add", { method: "POST", headers: { "x-claire-key": (await cfg("tool_key"))!, "content-type": "application/json" },
      body: JSON.stringify({ titre: String(a.titre || "Rendez-vous").slice(0, 120), debut: s.toISOString(), duree_minutes: dur, lieu: a.lieu ? String(a.lieu).slice(0, 120) : undefined, note: a.note ? String(a.note).slice(0, 500) : undefined, tel: a.tel ? String(a.tel).slice(0, 30) : undefined, par_telephone: true, forcer: false }) });
    const j: any = await r.json().catch(() => ({ erreur: "agenda indisponible" }));
    if (j.erreur) return { erreur: /pris/i.test(j.erreur) ? "Ce créneau n'est plus libre. Propose un autre créneau avec creneaux_libres." : "L'agenda ne répond pas : note simplement les disponibilités de la personne, Ahmed confirmera." };
    return { ok: true, dit: j.dit || dit(s) };
  }
  return { erreur: "action inconnue" };
}

const norm = (s: unknown) => String(s ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const LOCAL = new Set(["email_envoyer", "preference", "priere", "agenda_chercher", "agenda_modifier", "agenda_annuler", "rappel_whatsapp", "rappels_whatsapp_lister", "rappel_whatsapp_annuler", "whatsapp_moi"]);
const GOOGLE = new Set(["briefing", "whatsapp_moi", "appels_lire", "contact_chercher", "contact_ajouter", "memoire_chercher", "memoire_oublier", "memoire_ajouter", "agenda_add", "agenda_list", "gmail_read", "gmail_recent", "creneaux_libres"]);
function erreurGoogle(e: unknown) {
  const m = String((e as Error).message);
  return m === "not_linked" ? "L'agenda n'est pas encore relié : Ahmed doit autoriser Claire une fois." : m.startsWith("google_404") || m.startsWith("google_410") ? "Ce rendez-vous n'existe plus." : "Google ne répond pas : " + m.slice(0, 120);
}

async function cronRappels() {
  const now = new Date(), iso = now.toISOString();
  const retryBefore = new Date(now.getTime() - 15 * 60000).toISOString();
  const staleBefore = new Date(now.getTime() - 10 * 60000).toISOString();
  const { data, error: lectureErreur } = await db.from("claire_rappels").select("id,texte,quand").eq("envoye", false)
    .lte("quand", iso).or(`attempted_at.is.null,attempted_at.lt.${retryBefore}`).order("quand").limit(10);
  if (lectureErreur) throw new Error("lecture des rappels impossible : " + lectureErreur.message.slice(0, 120));
  let n = 0;
  for (const r of data || []) {
    // Réservation atomique : deux exécutions cron ne peuvent pas envoyer le même rappel en parallèle.
    const { data: claim, error: claimErreur } = await db.from("claire_rappels").update({ processing_at: iso, attempted_at: iso })
      .eq("id", r.id).eq("envoye", false)
      .or(`processing_at.is.null,processing_at.lt.${staleBefore}`).select("id").maybeSingle();
    if (claimErreur) throw new Error("réservation du rappel impossible : " + claimErreur.message.slice(0, 120));
    if (!claim) continue;
    const late = now.getTime() - Date.parse(r.quand) > 6 * 3600e3;
    if (late) {
      const termine = await db.from("claire_rappels").update({ envoye: true, envoye_at: iso, processing_at: null, erreur: "trop en retard" }).eq("id", r.id);
      if (termine.error) throw new Error("mise à jour du rappel en retard impossible");
      continue;
    }
    const w = await whatsapp(`⏰ *Rappel de Claire*\n${r.texte}`);
    if (w.ok) {
      const termine = await db.from("claire_rappels").update({ envoye: true, envoye_at: iso, processing_at: null, erreur: null }).eq("id", r.id);
      if (termine.error) throw new Error("WhatsApp a répondu positivement mais le statut du rappel n'a pas été enregistré");
      n++;
    } else {
      // Un échec temporaire reste en attente ; nouvelle tentative après 15 minutes.
      const reessai = await db.from("claire_rappels").update({ processing_at: null, erreur: (w as any).erreur || "envoi impossible" }).eq("id", r.id);
      if (reessai.error) throw new Error("échec WhatsApp et remise en attente du rappel impossible");
    }
  }
  return { ok: true, envoyes: n };
}

/* ---------- /web/reglages : l'appli (navigateur) avec le code personnel, sans la clé des outils ----------
   Relaie vers la page de réglages de claire-google (appels, contacts, mémoire, WhatsApp, horaires).
   Trop d'essais de code faux : blocage d'une heure. */
const ORIGIN = "https://vander185.github.io";
const CORS = { "access-control-allow-origin": ORIGIN, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type, x-claire-app", "access-control-max-age": "86400", "vary": "origin" };
const webOut = (o: unknown, s = 200) => new Response(typeof o === "string" ? o : JSON.stringify(o), { status: s, headers: { ...CORS, "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
async function web(req: Request) {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return webOut({ erreur: "méthode" }, 405);
  // essais de code faux : 8 par heure et par adresse IP ; au-delà de 60 par heure au total, seules les adresses sans erreur peuvent essayer
  // (un inconnu ne peut donc plus bloquer Ahmed en tapant des codes faux)
  const ip = (req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "?").split(",")[0].trim().slice(0, 64);
  let f: { g: { n: number; t: number }; ips: Record<string, { n: number; t: number }> } = { g: { n: 0, t: Date.now() }, ips: {} };
  try { const o = JSON.parse((await cfg("web_fail")) || ""); if (o && o.g && o.ips) f = o; } catch { /* */ }
  const now = Date.now();
  if (now - f.g.t > 3600e3) f.g = { n: 0, t: now };
  for (const k of Object.keys(f.ips)) if (now - f.ips[k].t > 3600e3) delete f.ips[k];
  const moi = f.ips[ip] || { n: 0, t: now };
  if (moi.n >= 8 || (f.g.n >= 60 && moi.n > 0)) return webOut({ erreur: "Trop d'essais. Réessaie dans une heure." }, 429);
  const code = await cfg("app_key"), donne = norm(req.headers.get("x-claire-app"));
  if (!code || !donne || !same(donne, norm(code))) {
    moi.n++; f.ips[ip] = moi; f.g.n++;
    const cles = Object.keys(f.ips); if (cles.length > 500) for (const k of cles.slice(0, cles.length - 500)) delete f.ips[k];
    await db.from("claire_cfg").upsert({ k: "web_fail", v: JSON.stringify(f), updated_at: new Date().toISOString() });
    return webOut({ erreur: "Code personnel faux." }, 403);
  }
  if (f.ips[ip]) { delete f.ips[ip]; await db.from("claire_cfg").upsert({ k: "web_fail", v: JSON.stringify(f), updated_at: new Date().toISOString() }); }
  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  const tg = !!(await cfg("tg_chat"));
  if (body.op === "prieres") return webOut(await prieresSemaine());
  if (body.op === "jeton") return webOut(await jetonAppli());
  if (body.op === "tg_pair") {
    if (await cfg("tg_chat")) return webOut({ erreur: "Telegram est déjà relié." }, 409);
    if (!(await cfg("tg_token"))) return webOut({ erreur: "Le robot Telegram n'est pas configuré." }, 409);
    const code = crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase();
    await db.from("claire_cfg").upsert({ k: "tg_pair", v: code + "|" + (Date.now() + 10 * 60000), updated_at: new Date().toISOString() });
    return webOut({ tg_pair_code: code, expire_dans_secondes: 600 });
  }
  if (body.op === "google_lien") {   // relier Google à nouveau, avec en plus le droit d'envoyer des e-mails
    const t = crypto.randomUUID().replace(/-/g, "");
    await db.from("claire_cfg").upsert({ k: "google_tok", v: t + "|" + Date.now(), updated_at: new Date().toISOString() });
    return webOut({ url: Deno.env.get("SUPABASE_URL") + "/functions/v1/claire-plus/google/start?t=" + t });
  }
  if (body.op === "briefing_texte") return webOut({ texte: await briefingParle(body.court === true).catch(() => "Bonjour Ahmed ! Je n'arrive pas à préparer ton briefing pour l'instant.") });
  if (body.op === "priere") {   // réglages du rappel de prière depuis la page Réglages
    const a: Record<string, unknown> = {}; for (const k of ["actif", "voix", "minutes_avant", "methode"]) if (body[k] !== undefined) a[k] = body[k];
    return webOut(await tool("priere", a));
  }
  if (body.op === "geocode") return webOut((await geocoder(String(body.q || "").slice(0, 200))) || { erreur: "lieu introuvable" });
  if (body.op === "sauvegarde") { const w: any = await sauvegarde(true); body.op = "get"; body.msg_tg = w?.ok ? "✅ Sauvegarde envoyée sur Telegram." : "⚠️ " + (w?.erreur || "échec"); }
  if (body.op === "el_key") {
    const k = String(body.cle || "").trim(); const now = new Date().toISOString();
    if (!k) return webOut({ erreur: "La clé sécurisée ne peut pas être retirée : cela rendrait Claire accessible publiquement. Remplace-la par une nouvelle clé autorisée." }, 400);
    const t = await fetch(`${EL}/convai/conversation/token?agent_id=${AGENT_APP}`, { headers: { "xi-api-key": k } }).catch(() => null);
    if (!t) return webOut({ erreur: "ElevenLabs ne répond pas pour l'instant. Réessaie dans une minute." }, 502);
    if (!t.ok) {
      const d = ((await t.json().catch(() => ({}))) as any).detail || {}, quoi = String(d.status || d.code || "") + " " + String(d.message || "");
      return webOut({ erreur: /permission/i.test(quoi) ? "Cette clé est limitée et n'a pas tous les droits (" + String(d.message || "").slice(0, 140) + "). Recrée-la en laissant « Restrict Key » désactivé." : /invalid/i.test(quoi) ? "Cette clé ElevenLabs n'existe pas : vérifie que tu l'as copiée en entier (sk_ + 48 caractères)." : "ElevenLabs refuse cette clé (" + (String(d.message || "").slice(0, 140) || t.status) + ")." }, 400);
    }
    const protectionActive = await authAgent(k, true).catch(() => false);
    if (!protectionActive) return webOut({ erreur: "Impossible d'activer la protection de Claire. Utilise une clé ElevenLabs autorisée à modifier les paramètres de l'agent ; aucune nouvelle clé n'a été enregistrée." }, 502);
    await db.from("claire_cfg").upsert({ k: "el_key", v: k, updated_at: now });
    body.op = "get"; delete body.cle; body.msg_tg = "✅ Clé ElevenLabs enregistrée. Claire reste protégée.";
  }
  if (body.op === "opt") {   // interrupteurs : alertes de rendez-vous, mémoire automatique
    const now = new Date().toISOString();
    if (typeof body.alertes === "boolean") await db.from("claire_cfg").upsert({ k: "alertes_on", v: body.alertes ? "1" : "0", updated_at: now });
    if (typeof body.memoire_auto === "boolean") await db.from("claire_cfg").upsert({ k: "memoire_auto", v: body.memoire_auto ? "1" : "0", updated_at: now });
    body.op = "get";
  }
  if (body.op === "consigne_retirer") { await tool("preference", { retirer: body.id }); body.op = "get"; }
  if (body.op === "langue") { await tool("preference", { langue_par_defaut: body.langue }); body.op = "get"; }   // pour programmer l'annonce vocale sur le téléphone
  if (body.op === "voix") {   // choix de la voix fait dans l'appli : servira au téléphone et à Telegram
    const v = String(body.voix_id || ""), p = String(body.prenom || "").replace(/[^\p{L} '\-]/gu, "").trim().slice(0, 20);
    if (VOIX[v]) {
      const now = new Date().toISOString();
      await db.from("claire_cfg").upsert([{ k: "voix_id", v, updated_at: now }, { k: "prenom", v: v === VOIX_CLAIRE ? "Claire" : (p || VOIX[v]), updated_at: now }]);
    }
    body.op = "get"; delete body.voix_id; delete body.prenom;
  }
  if (body.op === "brief_now" && tg) { const w: any = await tgBriefing(true); body.op = "get"; body.msg_tg = w?.ok ? "✅ Briefing envoyé sur Telegram." : "⚠️ " + (w?.erreur || "échec"); }
  const r = await fetch(Deno.env.get("SUPABASE_URL") + "/functions/v1/claire-google/reglages", { method: "POST", headers: { "content-type": "application/json", "x-claire-key": (await cfg("tool_key")) || "" }, body: JSON.stringify(body) });
  const txt = await r.text();
  try { const j = JSON.parse(txt); j.tg = tg; j.tg_bot = !!(await cfg("tg_token")); j.consignes = await consignes(); j.langue = await langueDefaut(); j.preferences = await consignesTexte(); j.el = !!(await elKey()); j.alertes = (await cfg("alertes_on")) !== "0"; j.memoire_auto = (await cfg("memoire_auto")) !== "0"; j.prochain = await prochainRdv().catch(() => ""); j.mail = await token().then(() => !!cached?.scope?.includes("gmail.send")).catch(() => false); if (body.msg_tg) j.msg = body.msg_tg; return webOut(j, r.status === 403 ? 500 : r.status); }
  catch { return webOut(txt, r.status === 403 ? 500 : r.status); }
}

Deno.serve(async (req) => {
  const path = new URL(req.url).pathname.replace(/^.*\/claire-plus/, "");
  try {
    if (path === "/web/reglages") return await web(req);
    if (path === "/hook/tg") return await tgWebhook(req);
    if (path === "/hook/init") return json(await initAppel());
    if (path === "/hook/fin") return await hookFin(req);
    if (path === "/google/start") {   // page d'autorisation Google (lecture + envoi d'e-mails, agenda) ; le retour se fait chez claire-google
      const [tok, t0] = ((await cfg("google_tok")) || "|0").split("|"), donne = new URL(req.url).searchParams.get("t") || "";
      const issuedAt = Number(t0), age = Date.now() - issuedAt;
      if (!tok || !same(donne, tok) || !Number.isFinite(issuedAt) || issuedAt <= 0 || age < 0 || age > 10 * 60000) return new Response("Lien expiré : recommence depuis les réglages de Claire.", { status: 403, headers: { "content-type": "text/plain; charset=utf-8" } });
      const consume = await db.from("claire_cfg").upsert({ k: "google_tok", v: "x|0", updated_at: new Date().toISOString() });
      if (consume.error) throw new Error("jeton Google non consommé : " + consume.error.message.slice(0, 120));
      const state = crypto.randomUUID();
      const stateSave = await db.from("claire_cfg").upsert({ k: "oauth_state", v: state + "|" + Date.now(), updated_at: new Date().toISOString() });
      if (stateSave.error) throw new Error("état OAuth non sauvegardé : " + stateSave.error.message.slice(0, 120));
      const p = new URLSearchParams({ client_id: (await cfg("client_id"))!, redirect_uri: Deno.env.get("SUPABASE_URL") + "/functions/v1/claire-google/callback", response_type: "code", scope: "openid email https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/calendar.events", access_type: "offline", prompt: "consent", state, include_granted_scopes: "true" });
      return Response.redirect("https://accounts.google.com/o/oauth2/v2/auth?" + p, 302);
    }
    if (req.method !== "POST") return json({ ok: true });
    const key = await cfg("tool_key");
    if (!key || !same(req.headers.get("x-claire-key") || "", key)) return json({ erreur: "non autorisé" }, 401);
    if (path === "/cron/rappels") {
      const taches: Record<string, unknown> = {};
      for (const [nom, run] of [
        ["briefing_telegram", () => tgBriefing()],
        ["prieres", () => prieresCron()],
        ["alertes_agenda", () => alertesAgenda()],
        ["sauvegarde", () => sauvegarde()],
        ["memoire_auto", () => memoireAuto()],
      ] as [string, () => Promise<unknown>][]) {
        try {
          const resultat = await run();
          taches[nom] = resultat && typeof resultat === "object" && (resultat as any).ok === false
            ? { ok: false, resultat, erreur: (resultat as any).erreur || "tâche non terminée" }
            : { ok: true, resultat };
        } catch (e) { taches[nom] = { ok: false, erreur: String((e as Error).message).slice(0, 180) }; }
      }
      try { taches.rappels = await cronRappels(); }
      catch (e) { taches.rappels = { ok: false, erreur: String((e as Error).message).slice(0, 180) }; }
      const erreurs = Object.entries(taches).filter(([, v]) => !(v as any)?.ok);
      return json({ ok: erreurs.length === 0, taches, erreurs: erreurs.map(([k]) => k) }, erreurs.length ? 207 : 200);
    }
    if (path === "/tg/installer") return json(await tgInstaller());
    if (path === "/tg/test") { const a = await req.json().catch(() => ({})); return json({ reponse: await claireTexte(String(a.texte || "Bonjour")) }); }
    if (path === "/hook/appel") {
      const result = await appelRecu(await req.json().catch(() => ({})));
      return json(result, result.ok === false && "erreur" in result && result.erreur ? 503 : 200);
    }
    if (path.startsWith("/app/")) {   // outils de l'appli : il faut en plus le code personnel d'Ahmed
      const code = await cfg("app_key"), donne = norm(req.headers.get("x-claire-app"));
      if (donne === "VERROUILLE") return json({ erreur: "Téléphone verrouillé : par sécurité, je ne touche pas aux données d'Ahmed. Dis-lui de déverrouiller son téléphone." });
      if (!donne || !await appSessionValide(donne)) return json({ erreur: "Session expirée ou non autorisée. Reconnecte Claire depuis l'application." }, 401);
      const action = path.slice(5), a = await req.json().catch(() => ({}));
      if (LOCAL.has(action)) {
        try { return json(await tool(action, a)); }
        catch (e) { return json({ erreur: erreurGoogle(e) }); }
      }
      if (!GOOGLE.has(action)) return json({ erreur: "action inconnue" });
      const r = await fetch(Deno.env.get("SUPABASE_URL") + "/functions/v1/claire-google/tool/" + action, { method: "POST", headers: { "x-claire-key": key, "content-type": "application/json" }, body: JSON.stringify(a) });
      return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json; charset=utf-8" } });
    }
    if (path.startsWith("/tool/")) {
      const a = await req.json().catch(() => ({}));
      try { return json(await tool(path.slice(6), a)); }
      catch (e) { return json({ erreur: erreurGoogle(e) }); }
    }
    return json({ ok: true });
  } catch (e) { return json({ erreur: String((e as Error).message).slice(0, 200) }, 500); }
});
