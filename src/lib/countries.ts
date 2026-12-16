const CODES = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW";

export function flagEmoji(code: string) {
  const upper = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return "🏳️";
  return [...upper].map((char) => String.fromCodePoint(127397 + char.charCodeAt(0))).join("");
}

export function countryOptions(locale: string) {
  const names = new Intl.DisplayNames([locale], { type: "region" });
  return CODES.split(" ")
    .map((code) => ({ code, name: names.of(code) ?? code, flag: flagEmoji(code) }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}

export function countryByCode(code: string, locale: string) {
  return countryOptions(locale).find((item) => item.code === code) ?? null;
}

/**
 * v19: there is no country picker any more. The flag follows the interface language
 * (a language spoken in many countries uses its main country, e.g. en -> US, pt -> BR).
 */
export const COUNTRY_BY_LANGUAGE: Record<string, string> = {
  vi: "VN", en: "US", es: "ES", pt: "BR", ar: "SA", fr: "FR", de: "DE", it: "IT", ru: "RU", ja: "JP",
  ko: "KR", th: "TH", id: "ID", ms: "MY", fil: "PH", km: "KH", lo: "LA", hi: "IN", tr: "TR", nl: "NL",
  zh: "CN", pl: "PL", uk: "UA", sv: "SE", da: "DK", fi: "FI", nb: "NO", no: "NO", cs: "CZ", el: "GR",
  hu: "HU", ro: "RO", bg: "BG", he: "IL", fa: "IR", bn: "BD", ur: "PK", ta: "IN", my: "MM", ne: "NP",
  mn: "MN", kk: "KZ", sw: "KE",
};

export function countryForLanguage(locale: string | null | undefined) {
  const base = (locale ?? "").trim().toLowerCase().split(/[-_]/)[0];
  return COUNTRY_BY_LANGUAGE[base] ?? "US";
}
