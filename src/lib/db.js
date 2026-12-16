import "server-only";
import fs from "node:fs";
import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { resolveDatabaseUrl } from "@/utils/db-url";

const globalForPrisma = globalThis;
let lastEnvMtime = 0;

function syncDevEnv() {
  if (process.env.NODE_ENV === "production") return;
  try {
    const stat = fs.statSync(".env.local");
    if (stat.mtimeMs !== lastEnvMtime) {
      lastEnvMtime = stat.mtimeMs;
      Object.assign(process.env, dotenv.parse(fs.readFileSync(".env.local")));
    }
  } catch {
    // .env.local is optional when env vars come from the host environment
  }
}

function getClient() {
  syncDevEnv();
  const connectionString = resolveDatabaseUrl();
  if (!connectionString || connectionString.includes("CHANGE_ME")) {
    throw new Error("DATABASE_URL belum diatur di .env.local.");
  }
  if (globalForPrisma.prisma && globalForPrisma.prismaUrl === connectionString) {
    return globalForPrisma.prisma;
  }
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  globalForPrisma.prisma = client;
  globalForPrisma.prismaUrl = connectionString;
  return client;
}

// Lazy proxy ensures `.env.local` edits take effect immediately without stale cached clients.
export const prisma = new Proxy(
  {},
  {
    get(_target, prop) {
      const client = getClient();
      const value = client[prop];
      return typeof value === "function" ? value.bind(client) : value;
    },
  }
);

const UNAVAILABLE_CODES = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "ETIMEDOUT",
  "ECONNRESET",
  "ECONNABORTED",
  "EPIPE",
  "EAI_AGAIN",
  "ENETUNREACH",
  "EHOSTUNREACH",
  "P1000",
  "P1001",
  "P1002",
  "P1003",
  "P1008",
  "P1011",
  "P1017",
  "P2021",
  "P2022",
  "P2024",
  "08001",
  "08006",
  "28000",
  "28P01",
  "3D000",
  "42P01",
  "53300",
  "57P01",
  "57P03",
]);

const UNAVAILABLE_ADAPTER_KINDS = new Set([
  "DatabaseNotReachable",
  "ConnectionClosed",
  "SocketTimeout",
  "TlsConnectionError",
  "DatabaseDoesNotExist",
  "DatabaseAccessDenied",
  "AuthenticationFailed",
  "TableDoesNotExist",
  "TooManyConnections",
]);

export function isDatabaseUnavailable(error) {
  if (!error) return false;
  const code = error.code ?? error?.cause?.code ?? error?.cause?.originalCode;
  const kind = error?.cause?.kind;
  if (UNAVAILABLE_CODES.has(code) || UNAVAILABLE_ADAPTER_KINDS.has(kind)) return true;

  const msg = `${error.message ?? ""} ${error?.cause?.message ?? ""} ${error?.cause?.originalMessage ?? ""}`.toLowerCase();
  return (
    msg.includes("database_url") ||
    msg.includes("econnrefused") ||
    msg.includes("etimedout") ||
    msg.includes("enotfound") ||
    msg.includes("password authentication failed") ||
    msg.includes("does not exist") ||
    msg.includes("can't reach database server") ||
    msg.includes("connection terminated") ||
    msg.includes("ssl connection") ||
    msg.includes("self-signed certificate")
  );
}
