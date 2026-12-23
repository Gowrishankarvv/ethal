// Web Push without a dependency: RFC 8291 (aes128gcm message encryption) + RFC 8292 (VAPID), Node crypto only.
import crypto from "node:crypto";

export type PushSub = { endpoint: string; p256dh: string; auth: string };
const b64u = (b: Buffer) => b.toString("base64url");
const hmac = (key: Buffer, data: Buffer) => crypto.createHmac("sha256", key).update(data).digest();

/** VAPID JWT (ES256) for the push service's origin; valid 12 hours. */
export function vapidAuth(endpoint: string, publicKey: string, privateKey: string, subject: string) {
  const aud = new URL(endpoint).origin;
  const head = b64u(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(Buffer.from(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const pub = Buffer.from(publicKey, "base64url");
  const key = crypto.createPrivateKey({ key: { kty: "EC", crv: "P-256", d: privateKey, x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33, 65)) }, format: "jwk" });
  const sig = crypto.sign("sha256", Buffer.from(`${head}.${body}`), { key, dsaEncoding: "ieee-p1363" });
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${publicKey}`;
}

/** Encrypt one message for one subscription (a single aes128gcm record). */
export function encryptPayload(payload: Buffer, sub: Pick<PushSub, "p256dh" | "auth">) {
  const uaPub = Buffer.from(sub.p256dh, "base64url");
  const authSecret = Buffer.from(sub.auth, "base64url");
  const ecdh = crypto.createECDH("prime256v1");
  ecdh.generateKeys();
  const asPub = ecdh.getPublicKey();
  const shared = ecdh.computeSecret(uaPub);
  const salt = crypto.randomBytes(16);
  const ikm = hmac(hmac(authSecret, shared), Buffer.concat([Buffer.from("WebPush: info\0"), uaPub, asPub, Buffer.from([1])]));
  const prk = hmac(salt, ikm);
  const cek = hmac(prk, Buffer.concat([Buffer.from("Content-Encoding: aes128gcm\0"), Buffer.from([1])])).subarray(0, 16);
  const nonce = hmac(prk, Buffer.concat([Buffer.from("Content-Encoding: nonce\0"), Buffer.from([1])])).subarray(0, 12);
  const cipher = crypto.createCipheriv("aes-128-gcm", cek, nonce);
  const ct = Buffer.concat([cipher.update(Buffer.concat([payload, Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
  const rs = Buffer.alloc(4); rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPub.length]), asPub, ct]);
}

/** Send one push. Returns the status: 201 = delivered to the push service; 404/410 = subscription gone. */
export async function sendPush(sub: PushSub, data: unknown, keys: { publicKey: string; privateKey: string; subject: string }) {
  const res = await fetch(sub.endpoint, {
    method: "POST",
    headers: {
      TTL: "86400", Urgency: "normal", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream",
      Authorization: vapidAuth(sub.endpoint, keys.publicKey, keys.privateKey, keys.subject),
    },
    body: new Uint8Array(encryptPayload(Buffer.from(JSON.stringify(data)), sub)),
  });
  return res.status;
}
