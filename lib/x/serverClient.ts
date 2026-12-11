import { createXClient, type XClient } from "./client";

let cached: XClient | null = null;

export function serverXClient(): XClient {
  cached ??= createXClient({
    consumerKey: process.env.X_CONSUMER_KEY ?? "",
    consumerSecret: process.env.X_CONSUMER_SECRET ?? "",
    fetch: (...a) => fetch(...a),
  });
  return cached;
}
