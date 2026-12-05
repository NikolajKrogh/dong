export const ADDITIONAL_MATCHES_LABEL = "Additional matches";
export const COMMON_MATCH_COUNT_NOTE = "Common match counts separately.";

export function getAdditionalMatchCountLabel(selected: number, target: number): string {
  const noun = target === 1 ? "additional match" : ADDITIONAL_MATCHES_LABEL.toLowerCase();
  return `${selected} of ${target} ${noun}`;
}
