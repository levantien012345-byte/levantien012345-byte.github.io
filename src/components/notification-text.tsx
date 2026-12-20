"use client";

import { format, translate, type Locale } from "@/i18n";
import { notificationLine, type AppNotification } from "@/lib/live/social-logic";

/**
 * v35: a notification sentence in the current language, with the person's name and the comment preview kept
 * exactly as written (never machine-translated by the page fallback), and the reaction name translated.
 */
export function NotificationSentence({ item, locale, style = "list" }: { item: AppNotification; locale: Locale; style?: "list" | "banner" }) {
  const line = notificationLine(item, style);
  const template = translate(locale, line.template);
  // Vietnamese shows the plain reaction name ("Yêu thích"); other languages use the notification-specific key.
  const reaction = line.reaction ? (locale === "vi" ? line.reaction.label : translate(locale, line.vars.reactionKey ?? line.reaction.label)) : "";
  const vars: Record<string, string> = { ...line.vars, ...(line.reaction ? { reaction } : {}) };
  const plain = format(template, vars);
  const pieces = template.split(/({name}|{reaction}|{text})/g);
  return (
    <span aria-label={plain}>
      {pieces.map((piece, index) => {
        if (piece === "{name}") return <b key={index} translate="no" data-no-translate>{line.vars.name}</b>;
        if (piece === "{text}") return <span key={index} translate="no" data-no-translate>{line.vars.text}</span>;
        if (piece === "{reaction}") return <b key={index}>{reaction}</b>;
        return <span key={index}>{piece.replace(/{\w+}/g, "")}</span>;
      })}
    </span>
  );
}
