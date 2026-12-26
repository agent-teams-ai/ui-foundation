/** Text belongs to this product. German stands in for a translation with long labels. */
export const messages = {
  en: {
    open: "Open editor",
    title: "Rename project",
    description: "Edit a synthetic value. The consumer owns this operation.",
    label: "Project name",
    hint: "Consumer-owned hint",
    required: "A value is required",
    rejected: "Save failed. Try again.",
    switchTheme: "Switch theme",
    cancel: "Cancel",
    save: "Save",
    saving: "Saving…",
  },
  de: {
    open: "Projektnamen bearbeiten",
    title: "Projektbezeichnung ändern",
    description:
      "Bearbeiten Sie einen künstlichen Wert. Die Anwendung ist für diesen Vorgang verantwortlich.",
    label: "Vollständige Projektbezeichnung einschließlich Versionskennzeichnung",
    hint: "Die Bezeichnung erscheint in sämtlichen Projektübersichten",
    required: "Eine nicht leere Projektbezeichnung ist erforderlich",
    rejected: "Speichern fehlgeschlagen. Bitte versuchen Sie es erneut.",
    switchTheme: "Farbdarstellung umschalten",
    cancel: "Bearbeitung abbrechen",
    save: "Projektbezeichnung dauerhaft speichern",
    saving: "Projektbezeichnung wird gespeichert…",
  },
} as const;
/** What went wrong; the text is looked up when it is shown, so it follows the locale. */
export type ErrorKey = "required" | "rejected";
export type Locale = keyof typeof messages;
