import { NextResponse } from "next/server";
import { ShelbyNodeClient } from "@shelby-protocol/sdk/node";
import { Account, Ed25519PrivateKey, Network } from "@aptos-labs/ts-sdk";

// Get environment variables
const API_KEY = process.env.SHELBY_API_KEY;
const PRIVATE_KEY = process.env.SHELBY_PRIVATE_KEY;

function getShelbyClient() {
    if (!API_KEY) {
        throw new Error("SHELBY_API_KEY environment variable is not set");
    }

    return new ShelbyNodeClient({
        network: Network.SHELBYNET,
        apiKey: API_KEY,
    });
}

function getAccount() {
    if (!PRIVATE_KEY) {
        throw new Error("SHELBY_PRIVATE_KEY environment variable is not set");
    }

    const privateKey = new Ed25519PrivateKey(PRIVATE_KEY);
    return Account.fromPrivateKey({ privateKey });
}

export async function GET() {
    try {
        if (!API_KEY || !PRIVATE_KEY) {
            return NextResponse.json(
                {
                    error: "Server configuration error. Please set SHELBY_API_KEY and SHELBY_PRIVATE_KEY environment variables.",
                    blobs: [],
                },
                { status: 500 }
            );
        }

        const shelbyClient = getShelbyClient();
        const account = getAccount();

        console.log(`Fetching blobs for account: ${account.accountAddress.toString()}`);

        // Get all blobs for the account
        const blobsMetadata = await shelbyClient.coordination.getAccountBlobs({
            account: account.accountAddress,
        });

        console.log(`Found ${blobsMetadata.length} blobs`);

        // Helper to convert byte array or other formats to hex string
        const toHexAddress = (value: unknown): string => {
            if (typeof value === "string") {
                return value.startsWith("0x") ? value : `0x${value}`;
            }
            if (value instanceof Uint8Array || Array.isArray(value)) {
                const bytes = Array.from(value as number[]);
                return "0x" + bytes.map(b => b.toString(16).padStart(2, "0")).join("");
            }
            if (value && typeof value === "object" && "toString" in value) {
                const str = (value as { toString: () => string }).toString();
                return str.startsWith("0x") ? str : `0x${str}`;
            }
            return account.accountAddress.toString();
        };

        // Transform blobs to include usable URLs
        // Use the account address we already have (it's guaranteed to be correct format)
        const accountAddr = account.accountAddress.toString();

        const blobs = blobsMetadata.map((blob) => {
            // Strip the @owner/ prefix from blob name if present
            const normalizedName = blob.name.startsWith("@")
                ? blob.name.split("/").slice(1).join("/")
                : blob.name;

            return {
                name: normalizedName,
                url: `https://api.shelbynet.shelby.xyz/shelby/v1/blobs/${accountAddr}/${normalizedName}`,
                owner: accountAddr,
                size: blob.size,
                expirationMicros: blob.expirationMicros,
                blobMerkleRoot: toHexAddress(blob.blobMerkleRoot),
            };
        });

        console.log("Sample blob URL:", blobs[0]?.url);

        return NextResponse.json({
            success: true,
            account: account.accountAddress.toString(),
            blobs,
        });
    } catch (error) {
        console.error("Error fetching blobs:", error);

        const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";

        return NextResponse.json(
            {
                error: errorMessage,
                blobs: [],
            },
            { status: 500 }
        );
    }
}
