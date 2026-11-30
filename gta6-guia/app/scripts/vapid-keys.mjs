// Gera o par de chaves VAPID do push. Uso: node scripts/vapid-keys.mjs
//  - VAPID_PUBLIC_KEY  → wrangler.jsonc (vars), é pública
//  - VAPID_PRIVATE_JWK → segredo: npx wrangler secret put VAPID_PRIVATE_JWK  (cole o JSON)
// Trocar as chaves invalida todas as inscrições de push existentes.
const { subtle } = globalThis.crypto;
const kp = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const raw = new Uint8Array(await subtle.exportKey('raw', kp.publicKey));
const pub = Buffer.from(raw).toString('base64url');
const jwk = await subtle.exportKey('jwk', kp.privateKey);
console.log('VAPID_PUBLIC_KEY=' + pub);
console.log('VAPID_PRIVATE_JWK=' + JSON.stringify({ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d }));
