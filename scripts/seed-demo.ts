/**
 * SplitSafe Checkout — Seed demo script.
 *
 * Creates a real on-chain Checkout with 3 participants and a
 * reasonable deadline, then logs the object ID so the frontend
 * can display it on the Evidence page.
 *
 * Prerequisites: `bun run deploy` has been run and
 * `deployments/testnet.json` exists.
 */

import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const DEPLOYMENTS_FILE = resolve(ROOT, "deployments", "testnet.json");
// Relative path equivalent for use inside the contracts dir:


interface Deployment {
  packageId: string;
}

function loadDeployment(): Deployment {
  if (!existsSync(DEPLOYMENTS_FILE)) {
    console.error("ERROR: deployments/testnet.json not found. Run `bun run deploy` first.");
    process.exit(1);
  }
  return JSON.parse(readFileSync(DEPLOYMENTS_FILE, "utf-8"));
}

function getActiveAddress(): string {
  return execSync("sui client active-address", { encoding: "utf-8" }).trim();
}

function getActiveEnv(): string {
  return execSync("sui client active-env", { encoding: "utf-8" }).trim();
}

// Generate a deadline ~30 minutes from now (in ms since epoch)
function demoDeadline(): string {
  return String(Date.now() + 30 * 60 * 1000);
}

async function main() {
  console.log("=== SplitSafe Checkout — Seed Demo ===\n");

  const env = getActiveEnv();
  const address = getActiveAddress();

  if (env !== "testnet") {
    console.error(`ERROR: active env is "${env}", expected "testnet".`);
    process.exit(1);
  }

  const { packageId } = loadDeployment();
  console.log(`Using Package: ${packageId}`);
  console.log(`Signer:        ${address}\n`);

  // Generate two test participant addresses (use the active wallet and
  // two additional ones from sui keytool, or generate fresh ones for demo)
  const participants = generateDemoParticipants(address);
  console.log(`Participants:`);
  participants.forEach((p, i) => console.log(`  [${i}] ${p}`));

  // total_amount = 3_000_000_000 MIST (3 SUI), share = 1 SUI each
  const totalAmount = "3000000000";
  const deadline = demoDeadline();

  // Build the create_checkout call
  const args = [
    `"[${participants.map((p) => `"${p}"`).join(",")}]"`,    // participants vector
    totalAmount,                                              // total_amount
    deadline,                                                 // deadline
    "0x6",                                                    // Clock object ID
  ].join(" ");

  const callCmd = [
    "sui client call",
    `--package ${packageId}`,
    `--module checkout`,
    `--function create_checkout`,
    `--args ${args}`,
    `--gas-budget 20000000`,
    "--json",
  ].join(" ");

  console.log("\nCalling create_checkout...");
  console.log(`  ${callCmd}\n`);
  const out = execSync(callCmd, { encoding: "utf-8" });
  const result = JSON.parse(out);

  const created = result.objectChanges?.filter(
    (c: { type: string }) => c.type === "created",
  );
  const checkoutObj = created?.find(
    (c: { objectType: string }) =>
      c.objectType?.includes("checkout::Checkout"),
  );

  const digest = result.digest;
  const checkoutId = checkoutObj?.objectId ?? "UNKNOWN";

  console.log("=== Seed Complete ===\n");
  console.log(`Checkout ID:    ${checkoutId}`);
  console.log(`Transaction:    ${digest}`);
  console.log(`Package ID:     ${packageId}`);
  console.log(`Total Amount:   ${totalAmount} MIST (${Number(totalAmount) / 1_000_000_000} SUI)`);
  console.log(`Share:          ${Number(totalAmount) / participants.length / 1_000_000_000} SUI each`);
  console.log(`Deadline:       ${new Date(Number(deadline)).toISOString()}`);
  console.log(`Participants:   ${participants.length}`);

  // Also write a seed output for the frontend to consume
  const seedOutput = resolve(ROOT, "deployments", "seed.json");
  const seedData = {
    checkoutId,
    digest,
    packageId,
    participants,
    totalAmount: Number(totalAmount),
    deadline: Number(deadline),
    timestamp: Date.now(),
  };
  const { writeFileSync, existsSync, mkdirSync } = await import("node:fs");
  const { resolve: res } = await import("node:path");
  const dir = res(ROOT, "deployments");
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(res(dir, "seed.json"), JSON.stringify(seedData, null, 2));

  console.log(`\nSeed data saved to deployments/seed.json`);
}

/**
 * Generate 3 demo participant addresses.
 * If the active wallet has at least 2 more addresses via `sui keytool list`,
 * use them; otherwise generate random demo addresses.
 */
function generateDemoParticipants(activeAddr: string): string[] {
  try {
    const listOut = execSync("sui keytool list --json", { encoding: "utf-8" });
    const keys = JSON.parse(listOut) as Array<{
      suiAddress?: string;
      alias?: string;
    }>;

    const addresses = keys
      .map((k) => k.suiAddress ?? "")
      .filter((a) => a.length > 0);

    // Deduplicate and remove active address, pick first 2 others
    const others = addresses.filter(
      (a) => a !== activeAddr && a.length > 0,
    );
    const unique = [...new Set(others)];

    if (unique.length >= 2) {
      return [activeAddr, unique[0], unique[1]].slice(0, 3);
    }

    // Fallback: generate random Sui addresses (for demo purposes)
    return [activeAddr, "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", "0xcccccccccccccccccccccccccccccccccccccccc"];
  } catch {
    // Fallback to demo addresses
    return [activeAddr, "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", "0xcccccccccccccccccccccccccccccccccccccccc"];
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
