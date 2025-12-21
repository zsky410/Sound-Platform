# 🚀 Hướng dẫn Deploy Contract NFT

Contract đã được nâng cấp lên ERC721 NFT. Mỗi bài hát bây giờ là một NFT với metadata chuẩn.

## Thay đổi chính

### Smart Contract

- Kế thừa **ERC721URIStorage** từ OpenZeppelin
- Mint NFT cho creator khi upload bài hát
- Mỗi bài hát có **tokenURI** trỏ đến metadata JSON trên IPFS
- NFT có thể hiển thị trên **OpenSea** và các marketplace khác

### NFT Metadata (ERC721 Standard)

```json
{
  "name": "Song Title",
  "description": "Music NFT: Song Title - Minted on RhythmoTune",
  "image": "ipfs://...cover.jpg",
  "animation_url": "ipfs://...audio.mp3",
  "external_url": "https://rhythmotune.com",
  "attributes": [
    { "trait_type": "Type", "value": "Music" },
    { "trait_type": "Price (ETH)", "value": "0.01" },
    { "trait_type": "Audio Format", "value": "audio/mpeg" }
  ],
  "properties": {
    "audio": "ipfs://...audio.mp3",
    "cover": "ipfs://...cover.jpg",
    "title": "Song Title",
    "price": "0.01"
  }
}
```

## Bước Deploy

### Bước 1: Chuẩn bị môi trường

Kiểm tra file `.env` trong thư mục `blockchain/`:

```env
ALCHEMY_API_KEY=your_alchemy_api_key_here
PRIVATE_KEY=your_wallet_private_key_here
```

### Bước 2: Cài OpenZeppelin (đã cài)

```bash
cd blockchain
npm install @openzeppelin/contracts
```

### Bước 3: Compile Contract

```bash
npx hardhat compile
```

### Bước 4: Deploy lên Sepolia

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

**Output:**

```
🚀 Deploying SoundPlatform contract...
✅ SoundPlatform deployed to: 0x...
📋 Copy địa chỉ này vào frontend!
```

### Bước 5: Cập nhật Contract Address

Sửa file `frontend/src/lib/contract.ts`:

```typescript
export const CONTRACT_ADDRESS = "0x..."; // Địa chỉ contract mới
```

## Verify Contract trên Etherscan (Tùy chọn)

```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
```

## Test NFT

### 1. Upload bài hát

- Vào trang Home
- Điền thông tin bài hát
- Click "🎵 Mint NFT"
- Confirm transaction trong MetaMask

### 2. Kiểm tra NFT trên Sepolia

> ⚠️ **Lưu ý:** OpenSea đã ngừng hỗ trợ testnets từ 2024

**Cách xem NFT trên testnet:**

1. **Etherscan Sepolia:**

   - Vào https://sepolia.etherscan.io/address/0x5df6b9DD698a3da0e627e9783b9D3f7db42566b8
   - Click tab "Read Contract"
   - Gọi `tokenURI(0)` để xem metadata URL

2. **Blockscout:**

   - Vào https://eth-sepolia.blockscout.com/
   - Search contract address
   - Xem NFTs trong tab "Tokens"

3. **Tự kiểm tra metadata:**
   - Gọi `tokenURI(tokenId)` từ contract
   - Truy cập URL để xem metadata JSON

### 3. Xem NFT trên Mainnet (sau khi deploy production)

- Vào https://opensea.io/
- Connect wallet
- Xem NFT trong "My NFTs"

## Lưu ý quan trọng

1. **Contract cũ sẽ không còn hoạt động** - Deploy contract mới
2. **Tất cả dữ liệu sẽ mất** - Cần upload lại bài hát
3. **NFT hiển thị trên OpenSea** sau khi mint
4. **Gas fee cao hơn** do mint NFT + set tokenURI

## NFT Functions

| Function                          | Mô tả                   |
| --------------------------------- | ----------------------- |
| `name()`                          | "RhythmoTune Music NFT" |
| `symbol()`                        | "RHYTHM"                |
| `tokenURI(tokenId)`               | URL metadata JSON       |
| `ownerOf(tokenId)`                | Địa chỉ owner của NFT   |
| `balanceOf(address)`              | Số NFT user sở hữu      |
| `transferFrom(from, to, tokenId)` | Transfer NFT            |

## Troubleshooting

### Lỗi: "insufficient funds"

→ Cần thêm Sepolia ETH vào wallet

### Lỗi: "execution reverted"

→ Kiểm tra params của createSong (5 tham số)

### NFT không hiển thị trên OpenSea

→ OpenSea đã ngừng hỗ trợ testnets
→ Sử dụng Etherscan Sepolia hoặc Blockscout để xem NFT
→ NFT sẽ hiển thị trên OpenSea khi deploy lên mainnet
