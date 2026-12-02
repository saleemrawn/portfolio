/**
 * Advance widths of Space Grotesk Bold (wght 700) for printable ASCII (U+0020–U+007E),
 * in thousandths of an em. Generated from @fontsource-variable/space-grotesk with fontTools;
 * kerning is ignored, so estimates err slightly wide (the safe side for fitting a line).
 */
const ASCII_ADVANCES = [
  254,
  298,
  514,
  636,
  606,
  758,
  591,
  294,
  398,
  390,
  540,
  620,
  294,
  432,
  298,
  388,
  648,
  452,
  594,
  608,
  636,
  600,
  618,
  554,
  600,
  618,
  298,
  298,
  620,
  620,
  620,
  578,
  1014,
  634,
  664,
  644,
  666,
  554,
  534,
  662,
  656,
  264,
  610,
  626,
  542,
  882,
  670,
  676,
  604,
  676,
  632,
  606,
  588,
  672,
  618,
  898,
  644,
  624,
  576,
  358,
  388,
  358,
  620,
  620,
  296,
  578,
  638,
  586,
  638,
  577,
  436,
  638,
  616,
  266,
  268,
  564,
  266,
  854,
  616,
  612,
  638,
  638,
  396,
  524,
  456,
  616,
  548,
  784,
  592,
  616,
  518,
  466,
  258,
  466,
  620,
] as const
const FIRST_ASCII = 0x20
const FALLBACK_ADVANCE = 0.68
const WIDE_ADVANCE = 1
const WIDE_SCRIPT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Extended_Pictographic}\u3000-\u303F\uFF00-\uFFEF]/u

/** True for CJK, full-width and pictographic characters, which take a full em cell. */
export function isWideCharacter(character: string): boolean {
  return WIDE_SCRIPT.test(character)
}

function advance(character: string): number {
  if (isWideCharacter(character))
    return WIDE_ADVANCE
  const perMille = ASCII_ADVANCES[(character.codePointAt(0) ?? 0) - FIRST_ASCII]
  return perMille === undefined
    ? FALLBACK_ADVANCE
    : perMille / 1000
}

/** Estimated width of a line of hero type in ems, including letter-spacing (tracking, in ems). */
export function heroLineWidth(line: string, tracking = 0): number {
  const characters = [...line]
  return characters.reduce((total, character) => total + advance(character) + tracking, 0)
}
