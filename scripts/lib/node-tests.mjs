// So startet jeder Befehl die Node-Tests: mit festem Zufall je Testdatei (TEST_SEED wählt einen anderen).
export const NODE_TEST = ['--import', './test/helpers/fixed-random.js', '--test'];
