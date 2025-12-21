# 💻 CÔNG NGHỆ SỬ DỤNG

## MỤC LỤC

1. [Frontend Technologies](#frontend-technologies)
2. [Blockchain Technologies](#blockchain-technologies)
3. [Storage Technologies](#storage-technologies)
4. [Development Tools](#development-tools)
5. [Dependencies Overview](#dependencies-overview)

---

## FRONTEND TECHNOLOGIES

### Next.js 16

**Version**: 16.0.10
**Purpose**: React framework với App Router

**Features sử dụng**:
- **App Router**: File-based routing
- **Server Components**: Mặc định server-side rendering
- **Client Components**: `"use client"` directive
- **API Routes**: `/api/upload` endpoint
- **Dynamic Routes**: `/song/[id]` page

**Cấu hình**:
```typescript
// next.config.ts
export default {
  // Turbopack enabled by default
  // TypeScript support
  // CSS modules support
}
```

### React 19

**Version**: 19.2.1
**Purpose**: UI library

**Features sử dụng**:
- **Hooks**: useState, useEffect, useMemo, useCallback
- **Context API**: State management
- **Refs**: Audio element reference
- **Event Handlers**: User interactions

**Key Patterns**:
```typescript
// Custom hooks
export function usePlayer() { ... }

// Context providers
export function PlayerProvider({ children }) { ... }

// Memoization
const displaySongs = useMemo(() => { ... }, [deps]);
```

### TypeScript 5

**Version**: ^5
**Purpose**: Type safety

**Cấu hình**:
```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "module": "esnext",
    "jsx": "preserve",
    "strict": true
  }
}
```

**Type Definitions**:
```typescript
type Song = {
  id: bigint;
  creator: string;
  audioUrl: string;
  coverUrl: string;
  title: string;
  price: bigint;
  salesCount: bigint;
  isDeleted?: boolean;
};
```

### Tailwind CSS 4

**Version**: ^4
**Purpose**: Utility-first CSS framework

**Features**:
- Dark mode support
- Custom colors (emerald, slate)
- Responsive design
- Custom animations

**Usage**:
```tsx
<div className="bg-slate-950 text-slate-50 rounded-xl p-4">
  <h1 className="text-2xl font-bold text-emerald-400">
    Title
  </h1>
</div>
```

### Thirdweb SDK v5

**Version**: ^5.116.1
**Purpose**: Web3 integration

**Components sử dụng**:
- `ThirdwebProvider`: Wrap app
- `ConnectButton`: Wallet connection
- `TransactionButton`: Execute transactions
- `useActiveAccount`: Get connected account
- `useReadContract`: Read contract data

**Cấu hình**:
```typescript
import { createThirdwebClient } from "thirdweb";
import { sepolia } from "thirdweb/chains";

export const client = createThirdwebClient({
  clientId: process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID!,
});

export const chain = sepolia;
```

---

## BLOCKCHAIN TECHNOLOGIES

### Solidity 0.8.20

**Version**: ^0.8.20
**Purpose**: Smart contract language

**Features sử dụng**:
- Structs: `Song`, `LicenseType` enum
- Mappings: `songs`, `songOwners`, `userLicenseType`
- Events: `SongCreated`, `SongPurchased`, `SongDeleted`
- Modifiers: `require()` statements
- Inheritance: ERC721, Ownable

**Code Style**:
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SoundPlatform is ERC721URIStorage, Ownable {
    // State variables
    uint256 public songCounter;

    // Functions
    function createSong(...) external returns (uint256) {
        // Implementation
    }
}
```

### Hardhat 2.28

**Version**: ^2.28.0
**Purpose**: Ethereum development environment

**Features**:
- Compilation: `npx hardhat compile`
- Testing: Built-in test runner
- Deployment: `scripts/deploy.js`
- Network config: Sepolia, localhost

**Cấu hình**:
```javascript
// hardhat.config.js
module.exports = {
  solidity: "0.8.20",
  networks: {
    sepolia: {
      url: `https://eth-sepolia.g.alchemy.com/v2/${process.env.ALCHEMY_API_KEY}`,
      accounts: [process.env.PRIVATE_KEY],
    },
  },
};
```

### OpenZeppelin Contracts 5.4

**Version**: ^5.4.0
**Purpose**: Secure smart contract libraries

**Contracts sử dụng**:
- `ERC721`: NFT standard
- `ERC721URIStorage`: NFT với metadata URI
- `Ownable`: Access control

**Import**:
```solidity
import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
```

### Ethereum Sepolia

**Network**: Sepolia Testnet
**Purpose**: Testing environment

**Specifications**:
- Chain ID: 11155111
- RPC: Alchemy, Infura
- Explorer: Blockscout, Etherscan
- Faucet: Sepolia ETH faucet

---

## STORAGE TECHNOLOGIES

### Pinata

**Purpose**: IPFS pinning service (Primary storage)

**Features**:
- IPFS pinning service
- Dedicated gateway (fast, CORS-friendly)
- Content-addressed storage (CID)
- Free tier: 1GB storage

**Usage**:
```typescript
// Upload to Pinata IPFS
const formData = new FormData();
formData.append("file", file);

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
```

### Cloudflare R2

**Purpose**: Backup storage (Fallback)

**Features**:
- S3-compatible API
- Public URLs
- Fast CDN
- No egress fees
- Free tier: 10GB storage

**Usage**:
```typescript
// Upload to R2 (backup)
const s3Client = new S3Client({
  region: "auto",
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

await s3Client.send(
  new PutObjectCommand({
    Bucket: R2_BUCKET_NAME,
    Key: filename,
    Body: fileBuffer,
    ContentType: fileType,
  })
);
```

### IPFS (InterPlanetary File System)

**Purpose**: Decentralized file storage

**Implementation**:
- Files stored on R2
- URLs accessible via IPFS gateway
- Content-addressed storage
- Immutable once uploaded

**Metadata Format**:
```json
{
  "name": "Song Title",
  "description": "...",
  "image": "ipfs://...",
  "animation_url": "ipfs://...",
  "attributes": [...]
}
```

---

## DEVELOPMENT TOOLS

### MetaMask

**Purpose**: Ethereum wallet

**Features sử dụng**:
- Wallet connection
- Transaction signing
- Account management
- Network switching (Sepolia)

### Alchemy

**Purpose**: Ethereum RPC provider

**Features**:
- Sepolia testnet RPC
- API key authentication
- Rate limiting
- Analytics dashboard

**Usage**:
```javascript
url: `https://eth-sepolia.g.alchemy.com/v2/${ALCHEMY_API_KEY}`
```

### Blockscout

**Purpose**: Blockchain explorer

**Features**:
- View transactions
- View contract code
- View NFTs
- Read contract functions

### ESLint

**Version**: ^9
**Purpose**: Code linting

**Config**: Next.js ESLint config

---

## DEPENDENCIES OVERVIEW

### Frontend Dependencies

#### Core
```json
{
  "next": "16.0.10",
  "react": "19.2.1",
  "react-dom": "19.2.1",
  "typescript": "^5"
}
```

#### Web3
```json
{
  "thirdweb": "^5.116.1",
  "@thirdweb-dev/react": "^4.9.4",
  "@thirdweb-dev/sdk": "^4.0.99"
}
```

#### Storage
```json
{
  "@aws-sdk/client-s3": "^3.956.0"
}
```

#### Styling
```json
{
  "tailwindcss": "^4",
  "@tailwindcss/postcss": "^4"
}
```

### Blockchain Dependencies

#### Core
```json
{
  "hardhat": "^2.28.0",
  "@nomicfoundation/hardhat-toolbox": "^6.1.0"
}
```

#### Contracts
```json
{
  "@openzeppelin/contracts": "^5.4.0"
}
```

#### Utilities
```json
{
  "dotenv": "^17.2.3"
}
```

---

## BUILD & DEPLOYMENT

### Frontend Build

```bash
# Development
npm run dev

# Production build
npm run build

# Production start
npm run start
```

### Smart Contract Build

```bash
# Compile
npx hardhat compile

# Deploy
npx hardhat run scripts/deploy.js --network sepolia

# Verify (optional)
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
```

---

## ENVIRONMENT VARIABLES

### Frontend (.env.local)
```bash
NEXT_PUBLIC_THIRDWEB_CLIENT_ID=your_client_id
```

### Blockchain (.env)
```bash
PRIVATE_KEY=0x...
ALCHEMY_API_KEY=your_alchemy_key
ETHERSCAN_API_KEY=your_etherscan_key (optional)
```

### API Routes (.env.local)
```bash
R2_ACCOUNT_ID=your_account_id
R2_ACCESS_KEY_ID=your_access_key
R2_SECRET_ACCESS_KEY=your_secret_key
R2_BUCKET_NAME=your_bucket_name
R2_PUBLIC_URL=https://your-bucket.r2.dev
```

---

## VERSION COMPATIBILITY

### Node.js
- **Required**: >= 18.0.0
- **Recommended**: 20.x LTS

### npm
- **Required**: >= 9.0.0
- **Recommended**: Latest

### Browser Support
- Chrome/Edge: Latest 2 versions
- Firefox: Latest 2 versions
- Safari: Latest 2 versions
- MetaMask: Required for Web3 features

---

## SECURITY CONSIDERATIONS

### Frontend Security
- ✅ No private keys in code
- ✅ Environment variables for secrets
- ✅ Input validation
- ✅ XSS protection (React)

### Smart Contract Security
- ✅ OpenZeppelin audited contracts
- ✅ Access control (Ownable)
- ✅ Input validation (require statements)
- ✅ Reentrancy protection

### Storage Security
- ✅ R2 access keys in server-side only
- ✅ Public URLs for files
- ✅ IPFS content addressing

---

## PERFORMANCE OPTIMIZATIONS

### Frontend
- ✅ React.memo for expensive components
- ✅ useMemo for computed values
- ✅ Code splitting (Next.js automatic)
- ✅ Image optimization (Next.js Image)

### Smart Contract
- ✅ Efficient data structures
- ✅ Events for indexing
- ✅ View functions for reads

### Storage
- ✅ CDN via R2 public URLs
- ✅ IPFS caching
- ✅ Optimized file formats

---

## TỔNG KẾT

### Technology Stack Summary

**Frontend**:
- Next.js 16 + React 19 + TypeScript
- Tailwind CSS 4
- Thirdweb SDK v5

**Blockchain**:
- Solidity 0.8.20
- Hardhat 2.28
- OpenZeppelin 5.4
- Ethereum Sepolia

**Storage**:
- Pinata (IPFS primary)
- Cloudflare R2 (backup)
- IPFS protocol

**Tools**:
- MetaMask
- Alchemy
- Blockscout

### Why These Technologies?

1. **Next.js**: Best-in-class React framework với SSR và App Router
2. **Thirdweb**: Simplest Web3 integration
3. **OpenZeppelin**: Security-first smart contract library
4. **R2**: Cost-effective storage với IPFS gateway
5. **TypeScript**: Type safety và better DX

### Future Considerations

- 🔮 Move to mainnet khi ready
- 🔮 Add more storage providers (Arweave, Filecoin)
- 🔮 Implement Layer 2 (Polygon, Arbitrum) for lower fees
- 🔮 Add mobile support (React Native)

