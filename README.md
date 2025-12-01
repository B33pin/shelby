# Shelby Video Uploader

A web service to upload videos to the Shelby network and measure upload speed, with an integrated media player.

## Features

- **Video Upload**: Upload video files to Shelby network with progress tracking
- **Speed Measurement**: Real-time upload speed measurement in Mbps
- **Upload History**: Track all your uploads with metrics
- **Media Player**: Play videos stored on the Shelby network using the Shelby Media Player
- **Direct URL Support**: Play any video URL directly

## Prerequisites

Before running this application, you need:

1. **Shelby API Key**
   - Go to [geomi.dev](https://geomi.dev)
   - Log in or create an account
   - Click "API Resource" card
   - Configure with Network: `Shelbynet`
   - Your API key will start with `aptoslabs_`

2. **Aptos Account with Ed25519 Private Key**
   - You can generate a new account or use an existing one
   - The private key should be in hex format

3. **Fund Your Account**
   - **APT tokens**: For gas fees - get from Aptos faucet
   - **ShelbyUSD tokens**: For uploads (1 ShelbyUSD per upload) - get from [Shelby Faucet](https://docs.shelby.xyz/apis/faucet/shelbyusd)

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy the example environment file and add your credentials:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
SHELBY_API_KEY=aptoslabs_your_api_key_here
SHELBY_PRIVATE_KEY=your_ed25519_private_key_here
```

### 3. Fund Your Account

Make sure your account has:
- APT tokens for transaction fees
- ShelbyUSD tokens for uploads

### 4. Run the Application

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### Upload Tab

1. Click "📤 Upload" in the navigation
2. Select a video file
3. Click "Upload to Shelby"
4. Watch the progress and see upload metrics
5. Get the blob URL and transaction hash

### Player Tab

1. Click "🎬 Media Player" in the navigation
2. Either:
   - Enter a custom video URL and click "Play"
   - Select from your uploaded videos
3. Use the video controls to play, pause, seek, etc.

## Network Configuration

This application uses the **Shelbynet** network:

| Component | URL |
|-----------|-----|
| Shelby RPC | https://api.shelbynet.shelby.xyz/shelby |
| Aptos Full Node | https://api.shelbynet.shelby.xyz/v1 |
| Indexer | https://api.shelbynet.shelby.xyz/v1/graphql |
| Faucet | https://faucet.shelbynet.shelby.xyz |

## Blob URL Format

Uploaded files are accessible at:

```
https://api.shelbynet.shelby.xyz/shelby/v1/blobs/{account_address}/{blob_name}
```

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: TailwindCSS 4
- **Shelby SDK**: @shelby-protocol/sdk
- **Media Player**: @shelby-protocol/player (built on Shaka Player)
- **Blockchain**: Aptos SDK

## Generating a New Account

If you need to generate a new Aptos account, you can use this script:

```typescript
import { Account } from "@aptos-labs/ts-sdk";

const account = Account.generate();
console.log("Address:", account.accountAddress.toString());
console.log("Private Key:", account.privateKey.toString());
```

Or run in your browser console at [aptos.dev](https://aptos.dev).

## Troubleshooting

### "Server configuration error"
- Make sure `.env.local` is set up with valid credentials
- Restart the development server after changing environment variables

### "Upload failed"
- Check that your account has sufficient APT and ShelbyUSD tokens
- Verify your API key is valid and for the Shelbynet network

### "No videos found"
- Upload some videos first
- Check that the account address matches between upload and fetch

## Resources

- [Shelby Documentation](https://docs.shelby.xyz)
- [TypeScript SDK](https://docs.shelby.xyz/sdks/typescript)
- [Media Player](https://docs.shelby.xyz/sdks/media-player)
- [Networks](https://docs.shelby.xyz/protocol/architecture/networks)
- [Get API Keys](https://docs.shelby.xyz/sdks/typescript/acquire-api-keys)
