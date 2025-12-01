// Run this script to generate a new Aptos account for use with Shelby
// Usage: npx ts-node scripts/generate-account.ts

import { Account } from "@aptos-labs/ts-sdk";

const account = Account.generate();

console.log("\n=== New Aptos Account Generated ===\n");
console.log("Address:", account.accountAddress.toString());
console.log("Private Key:", account.privateKey.toString());
console.log("\n=== Next Steps ===\n");
console.log("1. Copy the private key to your .env.local file as SHELBY_PRIVATE_KEY");
console.log("2. Fund the account with APT tokens using the Aptos faucet:");
console.log("   - Network: shelbynet");
console.log("   - Address:", account.accountAddress.toString());
console.log("\n3. Fund the account with ShelbyUSD tokens:");
console.log("   - Visit: https://docs.shelby.xyz/apis/faucet/shelbyusd");
console.log("   - Address:", account.accountAddress.toString());
console.log("\n4. Get an API key from https://geomi.dev");
console.log("   - Network: Shelbynet");
console.log("   - Copy to .env.local as SHELBY_API_KEY");
console.log("\n");
