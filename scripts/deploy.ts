/**
 * SplitSafe Checkout — Deploy script.
 *
 * Publishes the Move package to Sui Testnet and saves
 * the Package ID and metadata to `deployments/testnet.json`.
 */

import { execSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const CONTRACTS = resolve(ROOT, "contracts");
const DEPLOYMENTS_DIR = resolve(ROOT, "deployments");
const DEPLOYMENTS_FILE = resolve(DEPLOYMENTS_DIR, "testnet.json");

function run(cmd: string): string {
  return execSync(cmd, { cwd: CONTRACTS, encoding: "utf-8" });
}

function getActiveAddress(): string {
  const out = execSync("sui client active-address", { encoding: "utf-8" }).trim();
  return out;
}

function getActiveEnv(): string {
  const out = execSync("sui client active-env", { encoding: "utf-8" }).trim();
  return out;
}

async function main() {
  console.log("=== SplitSafe Checkout Deploy ===\n");

  const env = getActiveEnv();
  const address = getActiveAddress();
  console.log(`Network:  ${env}`);
  console.log(`Signer:   ${address}`);
  console.log(`Package:  ${CONTRACTS}\n`);

  if (env !== "testnet") {
    console.error(`ERROR: active env is "${env}", expected "testnet".`);
    console.error("Run: sui client switch --env testnet");
    process.exit(1);
  }

  // 1. Build
  console.log("Building Move package...");
  const buildOut = run("sui move build --dump-bytecode-as-base64 2>&1");
  console.log("  Build OK\n");

  // 2. Publish
  console.log("Publishing to testnet...");
  const publishOut = run(
    "sui client publish --gas-budget 50000000 --json 2>&1",
  );
  const publishJson = JSON.parse(publishOut);

  // Parse for Package ID
  const createdObjects: Array<{ type: string; objectId?: string }> =
    publishJson.objectChanges?.filter(
      (c: { type: string }) => c.type === "published",
    ) ?? [];
  const packageId = createdObjects[0]?.packageId;

  if (!packageId) {
    console.error("ERROR: could not extract Package ID from publish output.");
    console.error(JSON.stringify(publishJson, null, 2));
    process.exit(1);
  }

  // Extract digest
  const digest = publishJson.digest;

  console.log(`  Package ID: ${packageId}`);
  console.log(`  Digest:     ${digest}\n`);

  // 3. Save deployments
  if (!existsSync(DEPLOYMENTS_DIR)) {
    mkdirSync(DEPLOYMENTS_DIR, { recursive: true });
  }

  const deployment = {
    packageId,
    digest,
    creator: address,
    network: env,
    timestamp: Date.now(),
    suiVersion: execSync("sui --version", { encoding: "utf-8" }).trim(),
  };

  writeFileSync(DEPLOYMENTS_FILE, JSON.stringify(deployment, null, 2));
  console.log(`Deployment saved to ${DEPLOYMENTS_FILE}\n`);

  console.log("=== Deploy complete ===");
  console.log(`Package ID: ${packageId}`);
  console.log(`Digest:     ${digest}`);
}

main().catch((err) => {
  console.error("Deploy failed:", err);
  process.exit(1);
});
