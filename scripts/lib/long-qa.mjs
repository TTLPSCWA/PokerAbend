// Die langen Prüfungen: nur auf Wunsch (npm run test:long) und einmal pro Woche (.github/workflows/langzeit-qa.yml, docs/langzeit-qa.md).
// Wer eine weitere Prüfung nur auf Wunsch laufen lässt, trägt sie hier ein. test/long-qa.test.js vergleicht die Liste mit den Specs.
export const LONG_SPECS = ['test/ui/release-games.spec.js', 'test/ui/release-solo.spec.js', 'test/ui/b24-responsive-audit.spec.js', 'test/ui/a11y-audit.spec.js', 'test/ui/end-states.spec.js', 'test/ui/language-audit.spec.js', 'test/ui/bad-connection.spec.js'];
export const LONG_SWITCHES = { RELEASE_AUDIT: '1', B24_AUDIT: '1', A11Y_AUDIT: '1', LANGUAGE_AUDIT: '1' };
