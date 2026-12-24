import { RATE_CENTS_PER_1000_VIEWS, STREAK_BONUS_CENTS, formatEuros, formatViews, upcomingBoost } from "@/lib/creators/program";
import type { CreatorAccount } from "@/lib/creators/store";

// The daily reminders (app/api/creators/reminders), sent at 12:00, 19:00 and
// 22:00 Paris time. What a creator gets depends on how many videos they have
// posted today: none (post!), one (one more?), two or more (keep going). The
// 22:00 one only goes to creators who posted nothing: "tomorrow, post".
// Each slot has several wordings, picked per creator and day, so the emails
// don't all read the same.

export type ReminderSlot = 1 | 2 | 3;

type Copy = { subject: string; lines: string[] };

const MILESTONES = [1_000, 5_000, 10_000, 50_000, 100_000, 500_000, 1_000_000];

function pick<T>(options: T[], seed: string): T {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return options[h % options.length];
}

/** "Ta meilleure vidéo est à 7 200 vues : plus que 2 800 avant les 10 000." */
function nextMilestoneLine(creator: CreatorAccount): string | null {
  const best = creator.posts.reduce((top, p) => (p.counted && p.views > top ? p.views : top), 0);
  const total = creator.views;
  const goal = MILESTONES.find((m) => m > total);
  if (!goal) return `Tu as déjà ${formatViews(total)} vues au total : chaque nouvelle vidéo, c'est une chance de plus de faire un gros chiffre.`;
  const left = goal - total;
  const near = left <= goal * 0.4;
  const base = `Tu es à ${formatViews(total)} vues au total, ${near ? "t'es à ça" : "plus que"} ${formatViews(left)} avant les ${formatViews(goal)}.`;
  return best > 0 && best < total ? `${base} (ta meilleure vidéo : ${formatViews(best)} vues.)` : base;
}

/** What the next video can earn: 1 € per 1 000 views, plus the bonuses. */
function moneyLine() {
  return `Chaque vidéo te rapporte ${formatEuros(RATE_CENTS_PER_1000_VIEWS)} les 1 000 vues, et +20 € dès qu'une passe les 100 000 vues.`;
}

export function reminderEmail(creator: CreatorAccount, slot: ReminderSlot, videosToday: number, origin: string) {
  const first = creator.name.split(" ")[0] || "toi";
  const page = `${origin}/createurs/${creator.token}`;
  const stop = `${origin}/api/creators/reminders/stop?token=${encodeURIComponent(creator.token)}`;
  const run = creator.streak.current;
  const jokers = creator.streak.jokersLeft;
  const series = run > 0 ? `ta série de ${run} jour${run > 1 ? "s" : ""}` : "ta série";
  const milestone = nextMilestoneLine(creator);
  const seed = `${creator.id}-${new Date().toISOString().slice(0, 10)}-${slot}`;
  let options: Copy[];
  let cta = "Ajouter ma vidéo du jour";

  if (videosToday === 0 && slot === 1) {
    options = [
      {
        subject: run > 0 ? `🔥 ${run} jour${run > 1 ? "s" : ""} d'affilée : ta vidéo du jour ?` : `🔥 ${first}, ta vidéo du jour ?`,
        lines: [`Salut ${first} !`, `On n'a pas encore vu ta vidéo du jour. Poste-la dès maintenant pour garder ${series}.`, moneyLine()],
      },
      {
        subject: `🎬 ${first}, 10 minutes pour ta vidéo du jour`,
        lines: [`Hello ${first},`, `Ta vidéo du jour t'attend : filme la simulation (saasfounder.eu/simulation), poste-la sur TikTok, puis colle le lien sur ta page.`, `Une vidéo par jour tout le mois = ${formatEuros(STREAK_BONUS_CENTS)} de bonus, en plus de tes vues.`],
      },
      {
        subject: `⏰ Pas encore de vidéo aujourd'hui, ${first}`,
        lines: [`${first}, petite relance du matin : toujours pas de vidéo aujourd'hui.`, `Les créateurs qui postent tôt font plus de vues : l'algo a toute la journée pour pousser ta vidéo.`, moneyLine()],
      },
    ];
  } else if (videosToday === 0 && slot === 2) {
    options = [
      {
        subject: `⏳ ${first}, il te reste la soirée pour ta vidéo`,
        lines: [`${first}, il est 16 h et ta vidéo du jour n'est pas encore là.`, `Il te reste la soirée : 10 minutes pour filmer, poster, et coller le lien sur ta page. Ça garde ${series}.`, ...(milestone ? [milestone] : [])],
      },
      {
        subject: `🚨 Ta vidéo du jour, c'est maintenant ${first}`,
        lines: [`Hello ${first}, dernière ligne droite de la journée.`, `Poste ta vidéo ce soir : c'est le pic d'audience sur TikTok entre 19 h et 22 h.`, moneyLine()],
      },
      {
        subject: `👀 On attend ta vidéo, ${first}`,
        lines: [`${first}, toujours rien aujourd'hui ?`, `Une seule vidéo ce soir suffit à garder ${series}. Lance la simulation, filme ton écran, c'est posté.`, ...(milestone ? [milestone] : [])],
      },
    ];
  } else if (videosToday === 0) {
    cta = "Ouvrir ma page";
    options = [
      {
        subject: `🌙 Raté pour aujourd'hui, ${first} : on se rattrape demain`,
        lines: [
          `${first}, pas de vidéo aujourd'hui.`,
          jokers > 0
            ? `Pas grave : il te reste ${jokers} joker${jokers > 1 ? "s" : ""} ce mois-ci, ta série tient. Mais demain, tu postes !`
            : `Attention : tu as utilisé tes 2 jokers ce mois-ci, donc ta série est cassée. Demain, on repart.`,
          `Astuce : prépare ta vidéo ce soir en brouillon et poste-la demain dès le matin.`,
        ],
      },
      {
        subject: `📅 Demain, ta vidéo ${first}`,
        lines: [
          `${first}, la journée se termine sans vidéo.`,
          `Demain, poste-en une avant midi : c'est là que l'algo te pousse le plus.`,
          jokers > 0 ? `(Il te reste ${jokers} joker${jokers > 1 ? "s" : ""} ce mois-ci pour les jours sans.)` : `(Plus de joker ce mois-ci : chaque jour compte.)`,
        ],
      },
    ];
  } else if (videosToday === 1) {
    cta = "Ajouter une autre vidéo";
    options = [
      {
        subject: `💪 Bien joué ${first} ! Allez, encore une ?`,
        lines: [`Bravo ${first}, ta vidéo du jour est postée ✅`, `Allez, encore une : tu peux te faire un peu plus d'argent, chaque vidéo en plus c'est une chance de plus de percer.`, ...(milestone ? [milestone] : [])],
      },
      {
        subject: `🔥 1 vidéo aujourd'hui, et si tu en faisais 2 ?`,
        lines: [`${first}, ta 1re vidéo est en ligne, nickel.`, `Les créateurs qui gagnent le plus postent 2 à 3 vidéos par jour : un nouvel angle, un autre hook, et c'est reparti.`, moneyLine()],
      },
      {
        subject: `💸 ${first}, une 2e vidéo = plus de vues`,
        lines: [`Hello ${first}, merci pour ta vidéo du jour !`, ...(milestone ? [milestone] : []), `Une 2e vidéo aujourd'hui, et tu peux y être plus vite.`],
      },
    ];
  } else {
    cta = "Ajouter une autre vidéo";
    options = [
      {
        subject: `🚀 ${videosToday} vidéos aujourd'hui, t'es en feu ${first}`,
        lines: [`${first}, ${videosToday} vidéos aujourd'hui, énorme 🔥`, `Tu fais partie des plus réguliers. Si t'as encore une idée, poste-la : chaque vidéo peut être celle qui explose.`, ...(milestone ? [milestone] : [])],
      },
      {
        subject: `👑 ${first}, ${videosToday} vidéos : on continue ?`,
        lines: [`Bravo ${first}, ${videosToday} vidéos postées aujourd'hui.`, moneyLine(), `Encore une ce soir et tu prends de l'avance au classement.`],
      },
    ];
  }

  let { subject, lines } = pick(options, seed);
  const boost = upcomingBoost();
  if (boost?.today) {
    subject = `🚀 Jour boosté : ${formatEuros(boost.cents)} les 1 000 vues dès ta 2e vidéo`;
    lines = [
      ...lines.slice(0, 1),
      `C'est le jour boosté : à partir de ta 2e vidéo publiée aujourd'hui, chaque vidéo est payée ${formatEuros(boost.cents)} au lieu de ${formatEuros(RATE_CENTS_PER_1000_VIEWS)} les 1 000 vues, sur toutes ses vues, pour toujours.`,
      ...lines.slice(1),
    ];
  }
  const text = [...lines, ADDRESS_LINE, "", `Ta page : ${page}`, "", `Ne plus recevoir ces rappels : ${stop}`].join("\n");
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:16px;line-height:1.55;color:#111;max-width:520px">
${[...lines, ADDRESS_LINE].map((l) => `<p style="margin:0 0 14px">${escapeHtml(l)}</p>`).join("\n")}
<p style="margin:22px 0"><a href="${page}" style="background:#111;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">${cta}</a></p>
<p style="margin:28px 0 0;font-size:12px;color:#888"><a href="${stop}" style="color:#888">Ne plus recevoir ces rappels</a></p>
</div>`;
  return { subject, text, html };
}

// The name alone sends people to an old address in Google.
const ADDRESS_LINE = "Quand on te demande le site, réponds « SaaSFounder, en .eu », jamais le nom tout seul (et écris-le sur la dernière image si c'est un carrousel).";

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/**
 * Boosted days: four emails (morning, late morning, afternoon, evening) to
 * every creator, posted or not, since each extra video earns the boosted rate.
 * `videosToday` counts today's videos (carousels excluded).
 */
export function boostReminderEmail(creator: CreatorAccount, slot: 0 | ReminderSlot, videosToday: number, origin: string) {
  const boost = upcomingBoost();
  const rate = formatEuros(boost?.cents ?? RATE_CENTS_PER_1000_VIEWS);
  const base = formatEuros(RATE_CENTS_PER_1000_VIEWS);
  const first = creator.name.split(" ")[0] || "toi";
  const page = `${origin}/createurs/${creator.token}`;
  const stop = `${origin}/api/creators/reminders/stop?token=${encodeURIComponent(creator.token)}`;
  const next =
    videosToday === 0
      ? `Poste ta 1re vidéo pour lancer ta journée, et dès la 2e, chaque vidéo est payée ${rate} au lieu de ${base} les 1 000 vues, pour toujours.`
      : `Tu as déjà ${videosToday} vidéo${videosToday > 1 ? "s" : ""} aujourd'hui, bravo : ta prochaine est payée ${rate} les 1 000 vues, sur toutes ses vues.`;

  const copy: Record<0 | ReminderSlot, { subject: string; lines: string[] }> = {
    0: {
      subject: `🚀 C'est le jour boosté : ${rate} les 1 000 vues aujourd'hui`,
      lines: [`Bonjour ${first} !`, `Aujourd'hui, c'est le jour boosté, jusqu'à minuit (heure de Paris).`, next, "Prépare 3 ou 4 vidéos ce matin : c'est la journée pour en poster un max."],
    },
    1: {
      subject: videosToday === 0 ? `⏰ ${first}, ta 1re vidéo du jour boosté ?` : `🔥 Vidéo n°${videosToday + 1} = ${rate} les 1 000 vues`,
      lines: [`Hello ${first},`, next, "Filme la simulation (saasfounder.eu/simulation), poste, et colle le lien sur ta page."],
    },
    2: {
      subject: `💸 Jour boosté : encore quelques heures à ${rate} les 1 000 vues`,
      lines: [`${first}, il reste l'après-midi et la soirée.`, next, "Chaque vidéo postée aujourd'hui garde ce tarif sur toutes ses vues, même dans un mois."],
    },
    3: {
      subject: `🚨 Dernières heures du jour boosté, ${first}`,
      lines: [`${first}, le jour boosté se termine à minuit.`, next, "Une dernière vidéo ce soir, c'est de l'argent en plus pour toujours."],
    },
  };

  const { subject, lines } = copy[slot];
  const text = [...lines, ADDRESS_LINE, "", `Ta page : ${page}`, "", `Ne plus recevoir ces rappels : ${stop}`].join("\n");
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:16px;line-height:1.55;color:#111;max-width:520px">
${[...lines, ADDRESS_LINE].map((l) => `<p style="margin:0 0 14px">${escapeHtml(l)}</p>`).join("\n")}
<p style="margin:22px 0"><a href="${page}" style="background:#111;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">Ajouter ma vidéo</a></p>
<p style="margin:28px 0 0;font-size:12px;color:#888"><a href="${stop}" style="color:#888">Ne plus recevoir ces rappels</a></p>
</div>`;
  return { subject, text, html };
}
