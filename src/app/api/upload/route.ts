import { NextRequest, NextResponse } from "next/server";
import { ShelbyNodeClient } from "@shelby-protocol/sdk/node";
import { Account, Ed25519PrivateKey, Network } from "@aptos-labs/ts-sdk";

// Get environment variables
const API_KEY = process.env.SHELBY_API_KEY;
const PRIVATE_KEY = process.env.SHELBY_PRIVATE_KEY;

if (!API_KEY) {
    console.warn("Warning: SHELBY_API_KEY is not set. Upload will fail.");
}

if (!PRIVATE_KEY) {
    console.warn("Warning: SHELBY_PRIVATE_KEY is not set. Upload will fail.");
}

// Create Shelby client
function getShelbyClient() {
    if (!API_KEY) {
        throw new Error("SHELBY_API_KEY environment variable is not set");
    }

    return new ShelbyNodeClient({
        network: Network.SHELBYNET,
        apiKey: API_KEY,
    });
}

// Get account from private key
function getAccount() {
    if (!PRIVATE_KEY) {
        throw new Error("SHELBY_PRIVATE_KEY environment variable is not set");
    }

    const privateKey = new Ed25519PrivateKey(PRIVATE_KEY);
    return Account.fromPrivateKey({ privateKey });
}

export async function POST(request: NextRequest) {
    try {
        // Check for required environment variables
        if (!API_KEY || !PRIVATE_KEY) {
            return NextResponse.json(
                {
                    error: "Server configuration error. Please set SHELBY_API_KEY and SHELBY_PRIVATE_KEY environment variables.",
                },
                { status: 500 }
            );
        }

        const formData = await request.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json(
                { error: "No file provided" },
                { status: 400 }
            );
        }

        console.log(`Uploading file: ${file.name}, size: ${file.size} bytes`);

        const shelbyClient = getShelbyClient();
        const account = getAccount();

        // Convert file to Buffer
        const arrayBuffer = await file.arrayBuffer();
        const blobData = Buffer.from(arrayBuffer);

        // Generate a unique blob name with timestamp
        const timestamp = Date.now();
        const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
        const blobName = `videos/${timestamp}_${safeName}`;

        // Set expiration to 30 days from now
        const expirationMicros = (Date.now() + 1000 * 60 * 60 * 24 * 30) * 1000;

        console.log(`Starting upload to Shelby network...`);
        console.log(`Blob name: ${blobName}`);
        console.log(`Account: ${account.accountAddress.toString()}`);

        // Upload to Shelby
        await shelbyClient.upload({
            signer: account,
            blobData,
            blobName,
            expirationMicros,
        });

        console.log(`Upload completed successfully`);

        // Construct the blob URL
        const blobUrl = `https://api.shelbynet.shelby.xyz/shelby/v1/blobs/${account.accountAddress.toString()}/${blobName}`;

        return NextResponse.json({
            success: true,
            blobUrl,
            transactionHash: "See Aptos Explorer for transaction details",
            blobName,
            account: account.accountAddress.toString(),
            size: file.size,
        });
    } catch (error) {
        console.error("Upload error:", error);

        const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";

        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        );
    }
}

// Next.js App Router config
export const dynamic = "force-dynamic";
export const maxDuration = 300; // 5 minutes for large uploads
