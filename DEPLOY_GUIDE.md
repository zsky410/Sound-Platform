# 🚀 Hướng dẫn Deploy lại Contract

Sau khi sửa contract để chuyển 100% cho creator, bạn cần deploy lại contract mới.

## Bước 1: Chuẩn bị môi trường

### 1.1. Kiểm tra file `.env` trong thư mục `blockchain/`

Tạo file `.env` nếu chưa có với nội dung:

```env
ALCHEMY_API_KEY=your_alchemy_api_key_here
PRIVATE_KEY=your_wallet_private_key_here
```

**Lưu ý:**

- `ALCHEMY_API_KEY`: Lấy từ https://www.alchemy.com/ (tạo Sepolia endpoint)
- `PRIVATE_KEY`: Private key của wallet bạn dùng để deploy (KHÔNG chia sẻ!)

### 1.2. Đảm bảo wallet có Sepolia ETH

Bạn cần Sepolia ETH để deploy. Lấy testnet ETH tại:

- https://sepoliafaucet.com/
- https://faucet.quicknode.com/ethereum/sepolia

## Bước 2: Compile Contract

```bash
cd blockchain
npx hardhat compile
```

Kiểm tra output để đảm bảo compile thành công.

## Bước 3: Deploy Contract

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

**Output sẽ hiển thị:**

```
🚀 Deploying SoundPlatform contract...
✅ SoundPlatform deployed to: 0x...
📋 Copy địa chỉ này vào frontend!
```

## Bước 4: Cập nhật Contract Address trong Frontend

Sau khi deploy, copy địa chỉ contract mới và cập nhật trong:

**File: `frontend/src/lib/contract.ts`**

```typescript
export const CONTRACT_ADDRESS = "0x..."; // Địa chỉ contract mới
```

## Bước 5: Verify Contract (Tùy chọn)

Để verify contract trên Sepolia Etherscan:

```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
```

## ⚠️ Lưu ý quan trọng:

1. **Contract cũ sẽ không còn hoạt động** - Tất cả dữ liệu (songs, comments) sẽ mất
2. **Cần upload lại tất cả songs** trên contract mới
3. **Contract address mới** cần được cập nhật trong frontend
4. **Test kỹ** trước khi deploy lên mainnet

## Troubleshooting

### Lỗi: "insufficient funds"

→ Cần thêm Sepolia ETH vào wallet

### Lỗi: "nonce too high"

→ Reset nonce hoặc đợi vài phút rồi thử lại

### Lỗi: "ALCHEMY_API_KEY not found"

→ Kiểm tra file `.env` trong thư mục `blockchain/`
