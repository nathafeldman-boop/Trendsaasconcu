import { RATE_CENTS_PER_1000_VIEWS, STREAK_BONUS_CENTS, formatEuros, upcomingBoost } from "@/lib/creators/program";
import type { CreatorAccount } from "@/lib/creators/store";

// The reminders to post, sent three times a day (app/api/creators/reminders)
// to creators who haven't posted yet that day. Each one links to their page
// and to a one-click stop.

export type ReminderSlot = 1 | 2 | 3;

export function reminderEmail(creator: CreatorAccount, slot: ReminderSlot, origin: string) {
  const first = creator.name.split(" ")[0] || "toi";
  const page = `${origin}/createurs/${creator.token}`;
  const stop = `${origin}/api/creators/reminders/stop?token=${encodeURIComponent(creator.token)}`;
  const run = creator.streak.current;
  const jokers = creator.streak.jokersLeft;
  const series = run > 0 ? `ta série de ${run} jour${run > 1 ? "s" : ""}` : "ta série";

  const copy: Record<ReminderSlot, { subject: string; lines: string[] }> = {
    1: {
      subject: run > 0 ? `🔥 ${run} jour${run > 1 ? "s" : ""} d'affilée : ta vidéo du jour ?` : "🔥 Ta vidéo du jour ?",
      lines: [
        `Salut ${first} !`,
        `Nouvelle journée, nouvelle vidéo : poste-la aujourd'hui pour garder ${series}.`,
        `Une vidéo par jour tout le mois = ${formatEuros(STREAK_BONUS_CENTS)} de bonus, en plus de tes vues.`,
      ],
    },
    2: {
      subject: `⏳ Pas encore de vidéo aujourd'hui, ${first}`,
      lines: [
        `Hello ${first}, on n'a pas encore vu ta vidéo du jour.`,
        `Il te reste la soirée : filme la simulation (saasfounder.fr/simulation), poste, et colle le lien sur ta page.`,
        `Ça te prend 10 minutes et ça garde ${series}.`,
      ],
    },
    3: {
      subject: `🚨 Dernier rappel : ${series} se joue ce soir`,
      lines: [
        `${first}, dernier rappel de la journée : poste ta vidéo avant minuit.`,
        jokers > 0
          ? `Pas possible aujourd'hui (malade, pas le temps) ? Pas de panique : il te reste ${jokers} joker${jokers > 1 ? "s" : ""} ce mois-ci, ta série continue. Astuce : prépare 2 ou 3 brouillons d'avance pour ces jours-là.`
          : `Attention : tu as déjà utilisé tes 2 jokers ce mois-ci, un jour sans vidéo casse ta série.`,
      ],
    },
  };

  const boost = upcomingBoost();
  let { subject, lines } = copy[slot];
  if (boost?.today) {
    subject = `🚀 Jour boosté : ${formatEuros(boost.cents)} les 1 000 vues dès ta 2e vidéo`;
    lines = [
      ...lines.slice(0, 1),
      `C'est le jour boosté : à partir de ta 2e vidéo publiée aujourd'hui, chaque vidéo est payée ${formatEuros(boost.cents)} au lieu de ${formatEuros(RATE_CENTS_PER_1000_VIEWS)} les 1 000 vues, sur toutes ses vues, pour toujours. Poste-en le plus possible avant minuit !`,
      ...lines.slice(1),
    ];
  }
  const text = [...lines, "", `Ta page : ${page}`, "", `Ne plus recevoir ces rappels : ${stop}`].join("\n");
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:16px;line-height:1.55;color:#111;max-width:520px">
${lines.map((l) => `<p style="margin:0 0 14px">${escapeHtml(l)}</p>`).join("\n")}
<p style="margin:22px 0"><a href="${page}" style="background:#111;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">Ajouter ma vidéo du jour</a></p>
<p style="margin:28px 0 0;font-size:12px;color:#888"><a href="${stop}" style="color:#888">Ne plus recevoir ces rappels</a></p>
</div>`;
  return { subject, text, html };
}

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
      lines: [`Hello ${first},`, next, "Filme la simulation (saasfounder.fr/simulation), poste, et colle le lien sur ta page."],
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
  const text = [...lines, "", `Ta page : ${page}`, "", `Ne plus recevoir ces rappels : ${stop}`].join("\n");
  const html = `<div style="font-family:system-ui,-apple-system,sans-serif;font-size:16px;line-height:1.55;color:#111;max-width:520px">
${lines.map((l) => `<p style="margin:0 0 14px">${escapeHtml(l)}</p>`).join("\n")}
<p style="margin:22px 0"><a href="${page}" style="background:#111;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:600">Ajouter ma vidéo</a></p>
<p style="margin:28px 0 0;font-size:12px;color:#888"><a href="${stop}" style="color:#888">Ne plus recevoir ces rappels</a></p>
</div>`;
  return { subject, text, html };
}
