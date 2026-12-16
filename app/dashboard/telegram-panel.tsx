import { getOrCreateTelegramLinkCode } from "@/lib/db";
import type { Subscriber } from "@/lib/db";

export default async function TelegramPanel({ subscriber }: { subscriber: Subscriber }) {
  if (subscriber.telegram_user_id) {
    return (
      <div className="panel" style={{ maxWidth: "none", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ color: "#00f08a", fontSize: 18 }}>✓</span>
          <div>
            <p style={{ margin: 0, fontWeight: 600 }}>Telegram connected</p>
            <p className="muted" style={{ margin: "2px 0 0", fontSize: 13 }}>
              {subscriber.telegram_username ? `@${subscriber.telegram_username}` : "Account linked"} — you'll
              keep access to the alerts group as long as your subscription is active.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const botUsername = process.env.TELEGRAM_BOT_USERNAME;
  const code = await getOrCreateTelegramLinkCode(subscriber.id);
  const deepLink = botUsername ? `https://t.me/${botUsername}?start=${code}` : null;

  return (
    <div className="panel" style={{ maxWidth: "none", marginBottom: 24 }}>
      <p style={{ margin: 0, fontWeight: 600, fontSize: 16 }}>Join the live alerts group on Telegram</p>
      <p className="muted" style={{ margin: "6px 0 16px", fontSize: 14 }}>
        Your subscription gets you into our private Telegram group where every signal posts in real time.
        Takes 10 seconds to connect:
      </p>
      <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14, lineHeight: 1.8 }}>
        <li>
          Tap the button below — it opens Telegram and starts a chat with our bot automatically.
        </li>
        <li>
          In Telegram, tap <strong>Start</strong> (or send the message if it's not sent for you).
        </li>
        <li>
          The bot will reply right away and send you the group invite. That's it — you're in.
        </li>
      </ol>
      {deepLink ? (
        <a
          href={deepLink}
          target="_blank"
          rel="noreferrer"
          style={{
            display: "inline-block",
            marginTop: 16,
            padding: "12px 20px",
            borderRadius: 8,
            background: "#229ED9",
            color: "#fff",
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          Connect on Telegram
        </a>
      ) : (
        <p className="error" style={{ marginTop: 16 }}>
          Telegram linking isn't set up yet — contact support.
        </p>
      )}
      <p className="muted" style={{ marginTop: 12, fontSize: 12 }}>
        Button not working, or opening on a different device than your phone? Open Telegram, search for{" "}
        {botUsername ? <strong>@{botUsername}</strong> : "our bot"}, and send:{" "}
        <code style={{ background: "rgba(255,255,255,.08)", padding: "2px 6px", borderRadius: 4 }}>
          /start {code}
        </code>{" "}
        — this code expires in 30 minutes, just reload this page for a new one.
      </p>
    </div>
  );
}
