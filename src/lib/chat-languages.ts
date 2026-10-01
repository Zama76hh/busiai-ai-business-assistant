export interface ChatLanguage {
  code: string;
  name: string;
  greet: string;
  /** How the AI is told to answer */
  instruction: string;
}

export const CHAT_LANGUAGES: ChatLanguage[] = [
  { code: "zu", name: "isiZulu", greet: "Sawubona! Ungathanda uku-odani?", instruction: "Reply in isiZulu by default, but if the customer writes in any other language (any language in the world), reply in that same language." },
  { code: "xh", name: "isiXhosa", greet: "Molo! Ungathanda uku-odola ntoni?", instruction: "Reply in isiXhosa by default, but if the customer writes in any other language (any language in the world), reply in that same language." },
  { code: "af", name: "Afrikaans", greet: "Hallo! Wat wil jy bestel?", instruction: "Reply in Afrikaans by default, but if the customer writes in any other language (any language in the world), reply in that same language." },
  { code: "en", name: "English", greet: "Hello! What would you like to order?", instruction: "Reply in English by default, but if the customer writes in any other language (any language in the world), reply in that same language." },
  { code: "nso", name: "Sepedi", greet: "Dumela! O nyaka go odara eng?", instruction: "Reply in Sepedi (Northern Sotho) by default, but if the customer writes in any other language (any language in the world), reply in that same language." },
  { code: "tn", name: "Setswana", greet: "Dumela! O batla go odara eng?", instruction: "Reply in Setswana by default, but if the customer writes in any other language (any language in the world), reply in that same language." },
  { code: "st", name: "Sesotho", greet: "Dumela! O batla ho odara eng?", instruction: "Reply in Sesotho by default, but if the customer writes in any other language (any language in the world), reply in that same language." },
  { code: "ts", name: "Xitsonga", greet: "Avuxeni! Xana u lava ku odara yini?", instruction: "Reply in Xitsonga by default, but if the customer writes in any other language (any language in the world), reply in that same language." },
  { code: "ss", name: "siSwati", greet: "Sawubona! Ufuna ku-odani?", instruction: "Reply in siSwati by default, but if the customer writes in any other language (any language in the world), reply in that same language." },
  { code: "ve", name: "Tshivenda", greet: "Ndaa! Ni toda u oda mini?", instruction: "Reply in Tshivenda by default, but if the customer writes in any other language (any language in the world), reply in that same language." },
  { code: "nr", name: "isiNdebele", greet: "Lotjhani! Ufuna uku-odani?", instruction: "Reply in isiNdebele by default, but if the customer writes in any other language (any language in the world), reply in that same language." },
];

export const DEFAULT_CHAT_LANGUAGE = CHAT_LANGUAGES[0] as ChatLanguage;

export function getChatLanguage(code: string | null | undefined): ChatLanguage {
  return CHAT_LANGUAGES.find((l) => l.code === code) ?? DEFAULT_CHAT_LANGUAGE;
}

/** Map the owner's AI language setting to a starting chat language. */
export function defaultLangForBusiness(aiLanguage: string | null | undefined): string {
  if (aiLanguage === "en") return "en";
  return "zu";
}
