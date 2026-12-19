// Escapes characters that have special meaning in a regular expression so
// user input can be matched literally (and can't crash or slow the query).
export const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
