/** Text belongs to this product. French stands in for a translation with long labels. */
export const messages = {
  en: {
    open: "Open editor",
    title: "Edit record label",
    description: "Edit a synthetic value. The consumer owns this operation.",
    label: "Record label",
    hint: "Consumer-owned hint",
    required: "A value is required",
    rejected: "Save failed. Try again.",
    switchTheme: "Switch theme",
    cancel: "Cancel",
    save: "Save",
    saving: "Saving…",
  },
  fr: {
    open: "Modifier l'enregistrement",
    title: "Modification du libellé de l'enregistrement",
    description: "Modifiez une valeur fictive. L'application est responsable de cette opération.",
    label: "Libellé complet de l'enregistrement, numéro de version compris",
    hint: "Ce libellé apparaît dans toutes les listes récapitulatives",
    required: "Un libellé non vide est obligatoire",
    rejected: "Échec de l'enregistrement. Veuillez réessayer.",
    switchTheme: "Changer l'apparence des couleurs",
    cancel: "Abandonner les modifications",
    save: "Enregistrer définitivement le libellé",
    saving: "Enregistrement du libellé en cours…",
  },
} as const;
/** What went wrong; the text is looked up when it is shown, so it follows the locale. */
export type ErrorKey = "required" | "rejected";
export type Locale = keyof typeof messages;
