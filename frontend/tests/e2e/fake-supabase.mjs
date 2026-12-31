// A small stand-in for Supabase Auth, used only by the browser tests.
// It signs real tokens, so Next.js and the backend check them exactly as they would in production.
import { createHash, generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { createServer } from "node:http";

const PORT = Number(process.env.PORT);
const ISSUER = `http://localhost:${PORT}/auth/v1`;
const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const KEY = { ...publicKey.export({ format: "jwk" }), kid: "e2e", alg: "ES256", use: "sig", key_ops: ["verify"] };

const users = new Map(); // email -> { id, email, password, confirmed }
const refreshTokens = new Map(); // token -> email
const links = new Map(); // token in the email -> { email, code, challenge, redirectTo, used }

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const now = () => Math.floor(Date.now() / 1000);

function publicUser({ id, email }) {
  const created_at = new Date().toISOString();
  return { id, email, aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, identities: [], created_at };
}

function session(user) {
  const expires_in = user.email.includes("+short") ? 1 : 3600;
  const expires_at = now() + expires_in;
  const claims = { sub: user.id, email: user.email, aud: "authenticated", role: "authenticated", iss: ISSUER, iat: now(), exp: expires_at, session_id: randomUUID() };
  const content = `${encode({ alg: "ES256", typ: "JWT", kid: "e2e" })}.${encode(claims)}`;
  const signature = sign("sha256", Buffer.from(content), { key: privateKey, dsaEncoding: "ieee-p1363" });
  const refresh_token = randomUUID();
  refreshTokens.set(refresh_token, user.email);
  return { access_token: `${content}.${signature.toString("base64url")}`, token_type: "bearer", expires_in, expires_at, refresh_token, user: publicUser(user) };
}

function emailLink(email, body, params) {
  links.set(randomUUID(), { email, code: randomUUID(), challenge: body.code_challenge, redirectTo: params.get("redirect_to"), used: false });
}

const fail = (status, error_code, msg) => [status, { code: status, error_code, msg }];

const routes = {
  "GET /auth/v1/.well-known/jwks.json": () => [200, { keys: [KEY] }],
  "POST /auth/v1/signup": (body, params) => {
    if (users.has(body.email)) return fail(422, "user_already_exists", "User already registered");
    const user = { id: randomUUID(), email: body.email, password: body.password, confirmed: !body.email.includes("+confirm") };
    users.set(user.email, user);
    if (user.confirmed) return [200, session(user)];
    emailLink(user.email, body, params);
    return [200, publicUser(user)];
  },
  "POST /auth/v1/recover": (body, params) => {
    if (users.has(body.email)) emailLink(body.email, body, params);
    return [200, {}];
  },
  "POST /auth/v1/token": (body, params) => {
    const grant = params.get("grant_type");
    if (grant === "password") {
      const user = users.get(body.email);
      if (user?.password !== body.password) return fail(400, "invalid_credentials", "Invalid login credentials");
      if (!user.confirmed) return fail(400, "email_not_confirmed", "Email not confirmed");
      return [200, session(user)];
    }
    if (grant === "refresh_token") {
      const user = users.get(refreshTokens.get(body.refresh_token));
      return user ? [200, session(user)] : fail(400, "refresh_token_not_found", "Invalid Refresh Token");
    }
    const link = [...links.values()].find((item) => item.code === body.auth_code);
    const challenge = createHash("sha256").update(body.code_verifier ?? "").digest("base64url");
    if (!link || link.challenge !== challenge) return fail(400, "bad_code_verifier", "Bad code");
    return [200, session(users.get(link.email))];
  },
  // Like the real one, this confirms the email before sending the person back to the app.
  "GET /auth/v1/verify": (_body, params) => {
    const link = links.get(params.get("token"));
    const url = new URL(link.redirectTo);
    if (link.used) {
      url.searchParams.set("error", "access_denied");
      url.searchParams.set("error_code", "otp_expired");
    } else {
      link.used = true;
      users.get(link.email).confirmed = true;
      url.searchParams.set("code", link.code);
    }
    return [302, undefined, { Location: url.href }];
  },
  "PUT /auth/v1/user": (body, _params, token) => {
    const { email } = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    users.get(email).password = body.password;
    return [200, publicUser(users.get(email))];
  },
  "POST /auth/v1/logout": () => [204],
  "GET /test/email-link": (_body, params) => {
    const [token] = [...links].findLast(([, link]) => link.email === params.get("email"));
    return [200, { url: `${ISSUER}/verify?token=${token}` }];
  },
};

createServer(async (request, response) => {
  response.setHeader("Access-Control-Allow-Origin", request.headers.origin ?? "*");
  response.setHeader("Access-Control-Allow-Headers", request.headers["access-control-request-headers"] ?? "*");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT");
  if (request.method === "OPTIONS") return response.writeHead(204).end();

  const url = new URL(request.url, ISSUER);
  const chunks = await request.toArray();
  const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {};
  const route = routes[`${request.method} ${url.pathname}`];
  const token = request.headers.authorization?.split(" ")[1] ?? "";
  const [status, payload, headers] = route ? route(body, url.searchParams, token) : [404, { msg: "Not found" }];
  response.writeHead(status, { "Content-Type": "application/json", ...headers });
  response.end(payload && JSON.stringify(payload));
}).listen(PORT);
