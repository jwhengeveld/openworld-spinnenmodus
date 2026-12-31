// Laat node hetzelfde three gebruiken als het spel. Gebruik: THREE=<map met three.core.js> node --import ./test/haak.mjs …
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
const doel = pathToFileURL((process.env.THREE || '.') + '/three.core.js').href;
registerHooks({ resolve: (naam, c, verder) => (naam === 'three' ? { url: doel, format: 'module', shortCircuit: true } : verder(naam, c)) });
