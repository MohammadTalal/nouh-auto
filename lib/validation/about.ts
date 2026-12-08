import { z } from "zod";

// The About section on the home page (SPEC 28): its title, button and picture.
// Kept in the "about" entry of the dealer's home_sections; the text itself is
// the dealer's about_blurb.

export const ABOUT_LAYOUTS = ["left", "right", "background", "none"] as const;
export const ABOUT_ALIGNS = ["left", "center", "right"] as const;
export const ABOUT_WIDTHS = ["30", "40", "50"] as const;
export const ABOUT_CORNERS = ["square", "rounded"] as const;
export const ABOUT_VALIGNS = ["top", "center", "bottom"] as const;
export const ABOUT_FOCUS = [
  "top",
  "center",
  "bottom",
  "left",
  "right",
] as const;
export const ABOUT_HEIGHTS = ["auto", "medium", "tall"] as const;
export const MAX_ABOUT_OVERLAY = 80;

// a page on this site ("/about") or an https link
export const isAboutLink = (value: string) =>
  value === "" ||
  (value.startsWith("/") && !value.startsWith("//")) ||
  (value.startsWith("https://") && URL.canParse(value));

// what the dealer edits in Settings; the picture is saved on its own
export const aboutFormSchema = z.object({
  // **word** shows that word in the accent colour; empty uses "About <name>"
  title: z.string().trim().max(120, "Keep the title under 120 characters."),
  accentLine: z.boolean(),
  titleAlign: z.enum(ABOUT_ALIGNS),
  buttonShow: z.boolean(),
  buttonLabel: z.string().trim().max(40, "Keep the button label short."),
  buttonHref: z
    .string()
    .trim()
    .max(300)
    .refine(isAboutLink, "Use a page like /about or a link starting https://"),
  layout: z.enum(ABOUT_LAYOUTS),
  photoWidth: z.enum(ABOUT_WIDTHS),
  corners: z.enum(ABOUT_CORNERS),
  align: z.enum(ABOUT_VALIGNS),
  focus: z.enum(ABOUT_FOCUS),
  overlay: z.number().int().min(0).max(MAX_ABOUT_OVERLAY),
  height: z.enum(ABOUT_HEIGHTS),
  photoAlt: z.string().trim().max(200, "Keep the description short."),
});
export type AboutForm = z.infer<typeof aboutFormSchema>;

// as stored: the form's values plus the picture's path
export const aboutSettingsSchema = aboutFormSchema.extend({
  photo: z.string().max(200).optional(),
});
export type AboutSettings = z.infer<typeof aboutSettingsSchema>;

export const ABOUT_DEFAULTS: AboutForm = {
  title: "",
  accentLine: true,
  titleAlign: "left",
  buttonShow: true,
  buttonLabel: "",
  buttonHref: "",
  layout: "none",
  photoWidth: "40",
  corners: "rounded",
  align: "center",
  focus: "center",
  overlay: 50,
  height: "auto",
  photoAlt: "",
};
