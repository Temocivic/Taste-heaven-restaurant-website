/** Creates a self-signed certificate so you can run the site over HTTPS on your own computer. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { generate } from 'selfsigned';

const pems = await generate([{ name: 'commonName', value: 'localhost' }], {
  keySize: 2048, algorithm: 'sha256',
  extensions: [{ name: 'subjectAltName', altNames: [{ type: 2, value: 'localhost' }, { type: 7, ip: '127.0.0.1' }] }],
});
mkdirSync('certs', { recursive: true });
writeFileSync('certs/localhost.key', pems.private);
writeFileSync('certs/localhost.crt', pems.cert);
console.log('Created certs/localhost.key and certs/localhost.crt (valid for one year).');
console.log('Add to .env:\n  SSL_KEY_FILE=certs/localhost.key\n  SSL_CERT_FILE=certs/localhost.crt\n  APP_URL=https://localhost:4000');
