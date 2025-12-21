# 🔌 API VÀ INTEGRATIONS

## MỤC LỤC

1. [API Routes](#api-routes)
2. [Thirdweb Integration](#thirdweb-integration)
3. [Pinata IPFS Integration](#pinata-ipfs-integration)
4. [Cloudflare R2 Integration](#cloudflare-r2-integration)
5. [Blockchain RPC](#blockchain-rpc)
6. [External Services](#external-services)

---

## API ROUTES

### `/api/upload`

**Location**: `src/app/api/upload/route.ts`

**Method**: POST

**Purpose**: Upload files (audio, cover, metadata) lên Pinata IPFS (primary) và R2 (backup)

#### Request

**Content-Type**: `multipart/form-data`

**Body**:
```typescript
FormData {
  file: File  // File cần upload
}
```

#### Response

**Success (200) - IPFS (Primary)**:
```json
{
  "url": "https://your-name.mypinata.cloud/ipfs/Qm...",
  "cid": "Qm...",
  "storage": "ipfs"
}
```

**Success (200) - R2 (Fallback)**:
```json
{
  "url": "https://pub-xxxx.r2.dev/uploads/filename.mp3",
  "storage": "r2"
}
```

**Error (400/500)**:
```json
{
  "error": "Error message"
}
```

#### Implementation

```typescript
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return Response.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    // Try Pinata IPFS first (primary)
    const ipfsResult = await uploadToIPFS(file, fileName);

    if (ipfsResult.success) {
      // Also upload to R2 as backup (async, don't wait)
      uploadToR2(file, fileName).catch(err => {
        console.error("R2 backup failed:", err);
      });

      return Response.json({
        url: ipfsResult.url,
        cid: ipfsResult.cid,
        storage: "ipfs"
      });
    }

    // IPFS failed, fallback to R2
    const r2Result = await uploadToR2(file, fileName);

    if (r2Result.success) {
      return Response.json({
        url: r2Result.url,
        storage: "r2"
      });
    }

    // Both failed
    return Response.json(
      { error: "Upload failed on both IPFS and R2" },
      { status: 500 }
    );
  } catch (error) {
    return Response.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
```

#### Usage

```typescript
async function uploadToR2(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);

  const res = await fetch("/api/upload", {
    method: "POST",
    body: fd,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Upload failed");
  }

  const data = await res.json() as { url: string };
  return data.url;
}
```

---

## THIRDWEB INTEGRATION

### Client Configuration

**File**: `src/lib/thirdweb.ts`

```typescript
import { createThirdwebClient } from "thirdweb";
import { sepolia } from "thirdweb/chains";

export const client = createThirdwebClient({
  clientId: process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID!,
});

export const chain = sepolia;
```

### Provider Setup

**File**: `src/app/layout.tsx`

```typescript
<ThirdwebProvider client={client} activeChain={chain}>
  {/* App content */}
</ThirdwebProvider>
```

### Wallet Connection

```typescript
import { ConnectButton } from "thirdweb/react";

<ConnectButton client={client} chain={chain} />
```

### Reading Contract Data

```typescript
import { useReadContract } from "thirdweb/react";

const { data: songs, isLoading } = useReadContract({
  contract,
  method: "getAllSongs",
  params: [],
});
```

### Writing to Contract

```typescript
import { TransactionButton, prepareContractCall } from "thirdweb/react";

<TransactionButton
  transaction={() =>
    prepareContractCall({
      contract,
      method: "buySong",
      params: [songId],
      value: price,
    })
  }
  onTransactionConfirmed={() => {
    // Handle success
  }}
>
  Buy
</TransactionButton>
```

### Getting Active Account

```typescript
import { useActiveAccount } from "thirdweb/react";

const account = useActiveAccount();
const address = account?.address;
```

---

## PINATA IPFS INTEGRATION

### Configuration

**Environment Variables**:
```env
PINATA_JWT=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
PINATA_GATEWAY_URL=your-name.mypinata.cloud
```

### Upload Function

```typescript
async function uploadToIPFS(file: Blob, fileName: string) {
  const formData = new FormData();
  formData.append("file", file, fileName);

  const metadata = JSON.stringify({ name: fileName });
  formData.append("pinataMetadata", metadata);

  const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${PINATA_JWT}`,
    },
    body: formData,
  });

  const result = await response.json();
  const cid = result.IpfsHash;
  const url = `https://${PINATA_GATEWAY_URL}/ipfs/${cid}`;

  return { success: true, url, cid };
}
```

### Features

- **Content-addressed**: CID không thay đổi
- **Decentralized**: Lưu trữ trên IPFS network
- **Dedicated Gateway**: Fast, CORS-friendly
- **Free Tier**: 1GB storage

### Upload Strategy

1. **Primary**: Upload to Pinata IPFS
2. **Backup**: Upload to R2 async (không block)
3. **Fallback**: Nếu Pinata fail → dùng R2

---

## CLOUDFLARE R2 INTEGRATION

### Configuration

**Environment Variables**:
```env
R2_ACCOUNT_ID=your_account_id
R2_ACCESS_KEY_ID=your_access_key
R2_SECRET_ACCESS_KEY=your_secret_key
R2_BUCKET_NAME=your_bucket_name
R2_PUBLIC_URL=https://your-bucket.r2.dev
```

### S3 Client Setup

**File**: `src/app/api/upload/route.ts`

```typescript
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const s3Client = new S3Client({
  region: "auto",
  endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});
```

### Upload Function

```typescript
async function uploadToR2(file: File): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const filename = `${Date.now()}-${file.name}`;

  await s3Client.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: filename,
      Body: buffer,
      ContentType: file.type,
    })
  );

  return `${R2_PUBLIC_URL}/${filename}`;
}
```

### File Types Supported

- **Audio**: `.mp3`, `.wav`, `.m4a`, `.ogg`
- **Images**: `.jpg`, `.png`, `.webp`
- **JSON**: `.json` (metadata)

### CORS Configuration

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000", "https://yourdomain.com"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

---

## BLOCKCHAIN RPC

### Alchemy RPC

**Provider**: Alchemy

**Network**: Ethereum Sepolia

**Endpoint**:
```
https://eth-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}
```

**Usage**:
```javascript
// hardhat.config.js
networks: {
  sepolia: {
    url: `https://eth-sepolia.g.alchemy.com/v2/${process.env.ALCHEMY_API_KEY}`,
    accounts: [process.env.PRIVATE_KEY],
  },
}
```

### RPC Methods Used

#### eth_call
- Read contract data
- View functions
- No gas cost

#### eth_sendTransaction
- Write to contract
- Payable functions
- Requires gas

#### eth_getTransactionReceipt
- Check transaction status
- Get events

---

## EXTERNAL SERVICES

### MetaMask

**Purpose**: Wallet provider

**Integration**: Through Thirdweb SDK

**Features Used**:
- Wallet connection
- Transaction signing
- Account management
- Network switching

**User Flow**:
1. User clicks "Connect Wallet"
2. MetaMask popup appears
3. User selects account
4. User approves connection
5. Account address available in app

---

### Blockscout

**Purpose**: Blockchain explorer

**Network**: Sepolia

**URL**: https://eth-sepolia.blockscout.com/

**Use Cases**:
- View contract: `/address/{contractAddress}`
- View transactions: `/tx/{txHash}`
- View NFTs: `/address/{contractAddress}/tokens/{tokenId}`
- Read contract: Tab "Read Contract"
- Write contract: Tab "Write Contract"

---

### Etherscan (Alternative)

**Purpose**: Blockchain explorer

**Network**: Sepolia

**URL**: https://sepolia.etherscan.io/

**Features**:
- Contract verification
- Transaction history
- Token tracking

---

## ERROR HANDLING

### API Errors

```typescript
try {
  const url = await uploadToR2(file);
} catch (error) {
  if (error instanceof Error) {
    showToast(error.message, "error");
  } else {
    showToast("Upload failed", "error");
  }
}
```

### Contract Errors

```typescript
<TransactionButton
  transaction={() => prepareContractCall({...})}
  onError={(error) => {
    console.error("Transaction error:", error);
    showToast("Transaction failed", "error");
  }}
/>
```

### Network Errors

```typescript
// Handle network mismatch
if (chain.id !== sepolia.id) {
  showToast("Please switch to Sepolia network", "warning");
}
```

---

## RATE LIMITING

### Alchemy

- **Free Tier**: 300M compute units/month
- **Rate Limit**: Varies by plan
- **Best Practice**: Cache read calls

### R2

- **Free Tier**: 10GB storage, 1M Class A operations/month
- **Rate Limit**: None (within free tier)
- **Best Practice**: Optimize file sizes

---

## SECURITY CONSIDERATIONS

### API Keys

- ✅ Server-side only (R2 keys)
- ✅ Environment variables
- ✅ Never commit to Git
- ✅ Rotate regularly

### CORS

- ✅ Configured on R2
- ✅ Specific origins only
- ✅ No wildcard origins

### Input Validation

- ✅ File type checking
- ✅ File size limits
- ✅ Sanitize filenames

---

## MONITORING

### Transaction Monitoring

```typescript
<TransactionButton
  onTransactionConfirmed={(receipt) => {
    console.log("Transaction confirmed:", receipt.transactionHash);
    // Track analytics
  }}
/>
```

### Error Tracking

```typescript
try {
  // Operation
} catch (error) {
  console.error("Error:", error);
  // Send to error tracking service
}
```

---

## TỔNG KẾT

### Integrations Summary

| Service | Purpose | Integration Method |
|---------|---------|-------------------|
| Thirdweb | Web3 SDK | npm package |
| Pinata | IPFS storage (primary) | REST API |
| Cloudflare R2 | Backup storage | AWS SDK |
| Alchemy | RPC provider | Hardhat config |
| MetaMask | Wallet | Thirdweb SDK |
| Blockscout | Explorer | External link |

### API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/upload` | POST | Upload files to R2 |

### External URLs

- **Blockscout**: https://eth-sepolia.blockscout.com/
- **Etherscan**: https://sepolia.etherscan.io/
- **Alchemy Dashboard**: https://dashboard.alchemy.com/

---

**Lưu ý**: Tất cả integrations đều ở testnet. Cần cập nhật khi deploy production.

