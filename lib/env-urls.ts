export function getAppsScriptWebhookUrl(): string {
  return (
    process.env.GOOGLE_APPS_SCRIPT_URL ||
    process.env.GOOGLE_SCRIPT_WEBHOOK_URL ||
    process.env.APPS_SCRIPT_WEBHOOK_URL ||
    process.env.GAS_WEBHOOK_URL ||
    ""
  ).trim();
}

export function getMainWebsiteUrl(): string {
  return (
    process.env.VOICE_WEB_URL ||
    process.env.MAIN_WEBSITE_URL ||
    process.env.NEXT_PUBLIC_MAIN_WEBSITE_URL ||
    "http://localhost:3000"
  )
    .trim()
    .replace(/\/$/, "");
}

export function getWhiteLabelGuideUrl(): string {
  return (
    process.env.NEXT_PUBLIC_WHITE_LABEL_GUIDE_URL ||
    process.env.WHITE_LABEL_GUIDE_URL ||
    ""
  ).trim();
}
