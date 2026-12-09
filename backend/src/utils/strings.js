// Escapes user input before it is placed inside a RegExp, so searches cannot
// inject regex syntax.
export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');