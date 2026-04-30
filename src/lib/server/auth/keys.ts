import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { importSPKI, importPKCS8 } from "jose";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Keys directory relative to this file: ../../../../../keys/
const KEYS_DIR = join(__dirname, "..", "..", "..", "..", "keys");

let privateKey: CryptoKey | null = null;
let publicKey: CryptoKey | null = null;

// For JWKS export purposes, keep PEM strings
let privateKeyPem: string | null = null;
let publicKeyPem: string | null = null;

let loaded = false;

function getKeyPaths(): { privatePath: string; publicPath: string } {
  const privatePath =
    process.env.PRIVATE_KEY_PATH || join(KEYS_DIR, "private.pem");
  const publicPath =
    process.env.PUBLIC_KEY_PATH || join(KEYS_DIR, "public.pem");
  return { privatePath, publicPath };
}

function loadKeyPems(): { privatePem: string; publicPem: string } {
  // Try env vars first (base64 encoded PEM)
  const privateEnv = process.env.PRIVATE_KEY;
  const publicEnv = process.env.PUBLIC_KEY;

  if (privateEnv && publicEnv) {
    return {
      privatePem: Buffer.from(privateEnv, "base64").toString("utf-8"),
      publicPem: Buffer.from(publicEnv, "base64").toString("utf-8"),
    };
  }

  // Fallback to file system
  const { privatePath, publicPath } = getKeyPaths();

  if (!existsSync(privatePath) || !existsSync(publicPath)) {
    throw new Error(
      `RSA key files not found at ${privatePath} and ${publicPath}. ` +
        "Generate them with: openssl genrsa -out keys/private.pem 2048 && " +
        "openssl rsa -in keys/private.pem -pubout -out keys/public.pem",
    );
  }

  return {
    privatePem: readFileSync(privatePath, "utf-8"),
    publicPem: readFileSync(publicPath, "utf-8"),
  };
}

export async function loadKeys(): Promise<void> {
  if (loaded) return;

  const { privatePem, publicPem } = loadKeyPems();

  privateKeyPem = privatePem;
  publicKeyPem = publicPem;

  // Import keys using jose
  privateKey = await importPKCS8(privatePem, "RS256");
  publicKey = await importSPKI(publicPem, "RS256");

  loaded = true;
}

export function getPrivateKey(): CryptoKey {
  if (!privateKey) throw new Error("Keys not loaded. Call loadKeys() first.");
  return privateKey;
}

export function getPublicKey(): CryptoKey {
  if (!publicKey) throw new Error("Keys not loaded. Call loadKeys() first.");
  return publicKey;
}

export function getPublicKeyPem(): string {
  if (!publicKeyPem) throw new Error("Keys not loaded. Call loadKeys() first.");
  return publicKeyPem;
}

export function getPrivateKeyPem(): string {
  if (!privateKeyPem)
    throw new Error("Keys not loaded. Call loadKeys() first.");
  return privateKeyPem;
}

export function isLoaded(): boolean {
  return loaded;
}
