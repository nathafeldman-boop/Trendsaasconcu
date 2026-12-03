import { NextResponse } from "next/server";
import { listCreatorAccounts } from "@/lib/creators/store";
import { parisDay, upcomingBoost } from "@/lib/creators/program";
import { boostReminderEmail, reminderEmail, type ReminderSlot } from "@/lib/email/creator-reminder";
import { sendEmail } from "@/lib/email/send";
import { SITE_URL } from "@/lib/site";

// Called four times a day by pg_cron (migration 0036): 9:00, 11:00, 17:00 and
// 21:00 Paris time. Normal days: three reminders (11, 17, 21 h) to creators
// with an email who haven't posted yet today. Boosted days: four, to every
// creator with an email, posted or not. Each reminder goes out at most once
// per creator, day and slot (Resend idempotency).
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function slotNow(): 0 | ReminderSlot {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hour12: false }).format(new Date()));
  return hour < 10 ? 0 : hour < 14 ? 1 : hour < 19 ? 2 : 3;
}

export async function GET() {
  const today = parisDay(new Date());
  const slot = slotNow();
  const boosted = upcomingBoost()?.today === true;
  if (slot === 0 && !boosted) return NextResponse.json({ slot, boosted, eligible: 0, sent: 0 });

  const creators = (await listCreatorAccounts()).filter((c) => c.email && !c.reminders_off_at && (boosted || !c.streak.postedToday));
  let sent = 0;
  for (const creator of creators) {
    const videosToday = creator.posts.filter((p) => p.counted && !p.carousel && parisDay(p.postedAt) === today).length;
    const email = boosted ? boostReminderEmail(creator, slot, videosToday, SITE_URL) : reminderEmail(creator, slot as ReminderSlot, SITE_URL);
    const key = `creator-reminder-${creator.id}-${today}-${boosted ? "boost-" : ""}${slot}`;
    const ok = await sendEmail({ to: creator.email!, ...email, idempotencyKey: key });
    if (ok) sent++;
  }
  return NextResponse.json({ slot, boosted, eligible: creators.length, sent });
}
