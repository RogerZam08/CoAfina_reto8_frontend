/**
 * Verified 3-colour swatches sampled once directly from the 19 official Wikimedia Commons
 * artwork photographs (shadow, midtone, highlight — excluding studio backdrops > 236 lum).
 * Documented in data/NOTES.md § 4. Never computed at runtime, never invented.
 */
export const OBJECT_SWATCHES: Record<string, readonly [string, string, string]> = {
  'cleveland-1962-32': ['#6c5746', '#907966', '#a9927e'],
  'rietberg-2025-497': ['#3a2315', '#6f4f3a', '#a68068'],
  'rietberg-2025-498': ['#443223', '#755944', '#9e8269'],
  'rietberg-2025-614': ['#493f30', '#706350', '#948672'],
  'rietberg-2025-616': ['#25221c', '#484037', '#6b5e52'],
  'rietberg-2025-689': ['#3b3427', '#7a6c56', '#9e8e76'],
  'rietberg-2025-389': ['#383736', '#52514f', '#7a7773'],
  'rietberg-2025-1169': ['#392013', '#6b4323', '#d3c5ab'],
  'cleveland-1940-509': ['#534543', '#74615c', '#97857f'],
  'cleveland-1990-181': ['#683d27', '#976b4a', '#b69d7f'],
  'cleveland-1990-180': ['#362e2a', '#4a3f3b', '#665955'],
  'rietberg-2025-458': ['#644226', '#805e41', '#a08060'],
  'cleveland-1954-588': ['#b09967', '#b7b5b1', '#c0beb9'],
  'cleveland-1995-244': ['#2e2e2e', '#434343', '#ad9674'],
  'rietberg-2025-1172': ['#8a5b35', '#a57946', '#b18854'],
  'rietberg-2025-343': ['#5f3221', '#835844', '#a37f68'],
  'rietberg-2025-1289': ['#473f2c', '#6e644a', '#bcb5a4'],
  'rietberg-2025-936': ['#3b171c', '#522327', '#764241'],
  'rietberg-2025-424': ['#30271f', '#56473b', '#7e6b58'],
};

export function getObjectSwatches(
  id: string,
  fallbackTone = '#8a7868'
): readonly [string, string, string] {
  return OBJECT_SWATCHES[id] ?? [fallbackTone, '#59564f', '#dbd7cc'];
}
