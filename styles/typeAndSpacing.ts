export const spacing = {
  0: 0,
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  3.5: 14,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  true: 16,
} as const;

export const typography = {
  heading: { fontSize: 18, lineHeight: 24, fontWeight: "700" },
  sectionHeading: { fontSize: 20, lineHeight: 28, fontWeight: "700" },
  body: { fontSize: 16, lineHeight: 24, fontWeight: "400" },
  label: { fontSize: 14, lineHeight: 20, fontWeight: "500" },
  metadata: { fontSize: 12, lineHeight: 16, fontWeight: "500" },
  score: { fontSize: 26, lineHeight: 32, fontWeight: "700" },
  compactScore: { fontSize: 18, lineHeight: 24, fontWeight: "700" },
} as const;
