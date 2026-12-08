// Prints the App Store Connect app id for a bundle id, or nothing. Uses ASC_KEY_ID, ASC_ISSUER_ID, ASC_PRIVATE_KEY.
import { createPrivateKey, sign } from "node:crypto";

const bundleId = process.argv[2];
const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_PRIVATE_KEY } = process.env;
const b64 = (value) => Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url");
const now = Math.floor(Date.now() / 1000);
const head = b64({ alg: "ES256", kid: ASC_KEY_ID, typ: "JWT" });
const body = b64({ iss: ASC_ISSUER_ID, iat: now, exp: now + 900, aud: "appstoreconnect-v1" });
const signature = sign("sha256", Buffer.from(`${head}.${body}`), { key: createPrivateKey(ASC_PRIVATE_KEY), dsaEncoding: "ieee-p1363" }).toString("base64url");
const response = await fetch(`https://api.appstoreconnect.apple.com/v1/apps?filter[bundleId]=${encodeURIComponent(bundleId)}`, {
  headers: { Authorization: `Bearer ${head}.${body}.${signature}` },
});
if (!response.ok) {
  console.error(`App Store Connect answered ${response.status}`);
  process.exit(1);
}
const json = await response.json();
const app = (json.data ?? []).find((item) => item.attributes?.bundleId === bundleId);
if (app) console.log(app.id);
