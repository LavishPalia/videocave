/**
 * Picks the singular or plural form of a word for a count, e.g.
 * pluralize(1, "View") -> "View", pluralize(3, "View") -> "Views".
 */
export const pluralize = (
  count: number | bigint | null | undefined,
  singular: string,
  plural = `${singular}s`
) => (Number(count) === 1 ? singular : plural);
