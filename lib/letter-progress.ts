import AsyncStorage from "@react-native-async-storage/async-storage";

export const letterKey = (language: "ar" | "en") => language === "en" ? "holoalif_progress_en_v1" : "holoalif_progress_v1";
const arabicAlphabet = "ابتثجحخدذرزسشصضطظعغفقكلمنهوي";

export function letterList(raw: unknown, language: "ar" | "en" = "ar"): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(language === "en" ? "ABCDEFGHIJKLMNOPQRSTUVWXYZ" : arabicAlphabet).filter((char) => raw.includes(char));
}

export async function readLetters(language: "ar" | "en" = "ar") {
  try {
    return letterList(JSON.parse((await AsyncStorage.getItem(letterKey(language))) || "[]"), language);
  } catch {
    return [];
  }
}

export function receiveLetters(message: unknown, language: "ar" | "en" = "ar") {
  if (typeof message !== "string" || message.length > 500) return;
  try {
    const data = JSON.parse(message);
    if (data?.type !== "rahiq.letters" || !Array.isArray(data.learned) || (data.language != null && data.language !== language)) return;
    void AsyncStorage.setItem(
      letterKey(language),
      JSON.stringify(letterList(data.learned, language)),
    ).catch(() => {});
  } catch {
    /* Ignore unrelated WebView messages. */
  }
}
