# 🚀 HƯỚNG DẪN CÀI ĐẶT VÀ CHẠY

## MỤC LỤC

1. [Yêu cầu hệ thống](#yêu-cầu-hệ-thống)
2. [Cài đặt môi trường](#cài-đặt-môi-trường)
3. [Cấu hình Blockchain](#cấu-hình-blockchain)
4. [Cấu hình Frontend](#cấu-hình-frontend)
5. [Cấu hình Storage](#cấu-hình-storage)
6. [Deploy Smart Contract](#deploy-smart-contract)
7. [Chạy ứng dụng](#chạy-ứng-dụng)
8. [Troubleshooting](#troubleshooting)

---

## YÊU CẦU HỆ THỐNG

### Phần mềm cần thiết

- **Node.js**: >= 18.0.0 (khuyến nghị 20.x LTS)
- **npm**: >= 9.0.0 hoặc **yarn**
- **Git**: Để clone repository
- **MetaMask**: Browser extension
- **Code Editor**: VS Code (khuyến nghị)

### Kiểm tra cài đặt

```bash
# Kiểm tra Node.js
node --version
# Output: v20.x.x

# Kiểm tra npm
npm --version
# Output: 10.x.x

# Kiểm tra Git
git --version
```

### Tài khoản cần thiết

1. **MetaMask Wallet**
   - Cài đặt extension: https://metamask.io/
   - Tạo ví mới hoặc import existing wallet
   - **Lưu ý**: Chỉ dùng ví test, không dùng ví chính

2. **Alchemy Account**
   - Đăng ký: https://www.alchemy.com/
   - Tạo app với network: **Ethereum Sepolia**
   - Lấy HTTP API Key

3. **Thirdweb Account**
   - Đăng ký: https://thirdweb.com/
   - Tạo project mới
   - Lấy Client ID

4. **Cloudflare Account**
   - Đăng ký: https://dash.cloudflare.com/
   - Tạo R2 bucket
   - Lấy Access Keys

---

## CÀI ĐẶT MÔI TRƯỜNG

### 1. Clone Repository

```bash
git clone <repository-url>
cd Blockchain
```

### 2. Cài đặt Blockchain Dependencies

```bash
cd blockchain
npm install
```

**Dependencies sẽ được cài**:
- hardhat
- @nomicfoundation/hardhat-toolbox
- @openzeppelin/contracts
- dotenv

### 3. Cài đặt Frontend Dependencies

```bash
cd ../frontend
npm install
```

**Dependencies sẽ được cài**:
- next
- react
- react-dom
- thirdweb
- tailwindcss
- @aws-sdk/client-s3
- và nhiều packages khác

---

## CẤU HÌNH BLOCKCHAIN

### 1. Tạo file .env

Trong thư mục `blockchain/`, tạo file `.env`:

```bash
cd blockchain
touch .env
```

### 2. Cấu hình .env

Mở file `.env` và thêm:

```env
# Private key của ví MetaMask (dùng để deploy contract)
# Lấy tại: MetaMask → Account → Account details → Export Private Key
PRIVATE_KEY=0xYOUR_PRIVATE_KEY_HERE

# Alchemy API Key
# Lấy tại: Alchemy Dashboard → Apps → View Key → HTTP
ALCHEMY_API_KEY=your_alchemy_api_key_here

# Etherscan API Key (optional, để verify contract)
ETHERSCAN_API_KEY=your_etherscan_api_key_here
```

**⚠️ LƯU Ý BẢO MẬT**:
- **KHÔNG** commit file `.env` lên Git
- **KHÔNG** chia sẻ private key
- Chỉ dùng ví test với Sepolia ETH

### 3. Lấy Sepolia ETH

1. Vào Sepolia Faucet:
   - https://sepoliafaucet.com/
   - https://www.alchemy.com/faucets/ethereum-sepolia

2. Nhập địa chỉ ví MetaMask

3. Request Sepolia ETH (cần khoảng 0.1 ETH để test)

### 4. Kiểm tra Hardhat Config

Mở `blockchain/hardhat.config.js`:

```javascript
require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

module.exports = {
  solidity: "0.8.20",
  networks: {
    sepolia: {
      url: `https://eth-sepolia.g.alchemy.com/v2/${process.env.ALCHEMY_API_KEY}`,
      accounts: [process.env.PRIVATE_KEY],
    },
  },
  etherscan: {
    apiKey: process.env.ETHERSCAN_API_KEY,
  },
};
```

### 5. Compile Smart Contract

```bash
cd blockchain
npx hardhat compile
```

**Kết quả mong đợi**:
```
Compiled 1 Solidity file successfully
```

---

## CẤU HÌNH FRONTEND

### 1. Tạo file .env.local

Trong thư mục `frontend/`, tạo file `.env.local`:

```bash
cd frontend
touch .env.local
```

### 2. Cấu hình .env.local

```env
# Thirdweb Client ID
# Lấy tại: Thirdweb Dashboard → Settings → API Keys
NEXT_PUBLIC_THIRDWEB_CLIENT_ID=your_thirdweb_client_id_here
```

### 3. Cấu hình Contract Address

Mở `frontend/src/lib/contract.ts`:

```typescript
// Sau khi deploy contract, cập nhật address này
export const CONTRACT_ADDRESS = "0x...";

// Cập nhật ABI từ compiled contract
export const CONTRACT_ABI = [
  // Copy từ blockchain/artifacts/contracts/SoundPlatform.sol/SoundPlatform.json
];
```

### 4. Cấu hình Thirdweb

Mở `frontend/src/lib/thirdweb.ts`:

```typescript
import { createThirdwebClient } from "thirdweb";
import { sepolia } from "thirdweb/chains";

export const client = createThirdwebClient({
  clientId: process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID!,
});

export const chain = sepolia;
```

---

## CẤU HÌNH STORAGE

### 1. Setup Pinata IPFS (Primary Storage)

#### Bước 1: Tạo Pinata Account
1. Vào: https://app.pinata.cloud/
2. Đăng ký tài khoản (miễn phí)
3. Xác nhận email

#### Bước 2: Tạo API Key
1. Vào: https://app.pinata.cloud/developers/api-keys
2. Click **"New Key"**
3. Chọn permissions: **Admin** hoặc **PinFileToIPFS**
4. Đặt tên: `music-platform`
5. Copy **JWT** (chỉ hiển thị một lần!)

#### Bước 3: Lấy Dedicated Gateway
1. Vào: https://app.pinata.cloud/gateway
2. Copy gateway URL (dạng: `your-name.mypinata.cloud`)

#### Bước 4: Thêm vào `.env.local`
```env
# Pinata IPFS Configuration (Primary)
PINATA_JWT=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...your-jwt-here
PINATA_GATEWAY_URL=your-name.mypinata.cloud
```

⚠️ **Lưu ý**: Không thêm `https://` vào `PINATA_GATEWAY_URL`

---

### 2. Setup Cloudflare R2 (Backup Storage)

#### Bước 1: Tạo R2 Bucket
1. Vào Cloudflare Dashboard
2. Chọn **R2** → **Create bucket**
3. Đặt tên bucket (ví dụ: `rhythmotune-storage`)
4. Chọn location (gần nhất)

#### Bước 2: Enable Public URL
1. Vào bucket → **Settings**
2. Tìm **"Public Development URL"**
3. Click **"Enable"**
4. Copy URL (dạng: `https://pub-xxxx.r2.dev`)

#### Bước 3: Lấy Access Keys
1. Vào **Manage R2 API Tokens**
2. Click **Create API Token**
3. Chọn permissions: **Object Read & Write**
4. Copy:
   - **Account ID**
   - **Access Key ID**
   - **Secret Access Key**

#### Bước 4: Thêm vào `.env.local`
```env
# Cloudflare R2 Configuration (Backup)
R2_ACCOUNT_ID=your_account_id
R2_ACCESS_KEY_ID=your_access_key_id
R2_SECRET_ACCESS_KEY=your_secret_access_key
R2_BUCKET_NAME=rhythmotune-storage
R2_PUBLIC_URL=https://pub-xxxx.r2.dev
```

### 4. Cấu hình CORS (nếu cần)

Trong R2 bucket settings, thêm CORS rule:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000"],
    "AllowedMethods": ["GET", "PUT", "POST", "DELETE"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

---

## DEPLOY SMART CONTRACT

### 1. Deploy lên Sepolia

```bash
cd blockchain
npx hardhat run scripts/deploy.js --network sepolia
```

**Output mong đợi**:
```
🚀 Deploying SoundPlatform contract...
✅ SoundPlatform deployed to: 0xfeb5D69c278B3d8e08C98aD7D925ddF803c4Ebc3
📋 Copy địa chỉ này vào frontend!
```

### 2. Lưu Contract Address

Copy địa chỉ contract và cập nhật trong:
- `frontend/src/lib/contract.ts` → `CONTRACT_ADDRESS`

### 3. Lấy Contract ABI

```bash
# Copy ABI từ compiled contract
cat blockchain/artifacts/contracts/SoundPlatform.sol/SoundPlatform.json | jq .abi
```

Hoặc mở file JSON và copy mảng `"abi"` vào `frontend/src/lib/contract.ts`

### 4. Verify Contract (Optional)

```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
```

**Lưu ý**: Cần `ETHERSCAN_API_KEY` trong `.env`

---

## CHẠY ỨNG DỤNG

### 1. Chạy Frontend Development Server

```bash
cd frontend
npm run dev
```

**Output**:
```
  ▲ Next.js 16.0.10
  - Local:        http://localhost:3000
  - Ready in 2.3s
```

### 2. Mở Browser

1. Mở http://localhost:3000
2. MetaMask sẽ tự động prompt để connect
3. Chọn account và approve

### 3. Kiểm tra Network

Đảm bảo MetaMask đang ở **Sepolia Testnet**:
- MetaMask → Network → Sepolia Test Network

Nếu chưa có, thêm Sepolia:
- Network Name: Sepolia
- RPC URL: https://sepolia.infura.io/v3/YOUR_INFURA_KEY
- Chain ID: 11155111
- Currency Symbol: ETH
- Block Explorer: https://sepolia.etherscan.io

### 4. Test Upload

1. Click **Connect Wallet**
2. Điền form upload:
   - Title: "Test Song"
   - Audio: Chọn file .mp3
   - Cover: Chọn file .jpg
   - Price: 0.01 ETH
3. Click **Upload & Mint**
4. Approve transaction trong MetaMask
5. Đợi transaction confirm

### 5. Test Purchase

1. Đổi sang account khác trong MetaMask
2. Tìm bài hát vừa upload
3. Click **Buy**
4. Approve transaction
5. Kiểm tra permissions đã được cấp

---

## TROUBLESHOOTING

### Lỗi: "Cannot find module"

```bash
# Xóa node_modules và reinstall
rm -rf node_modules package-lock.json
npm install
```

### Lỗi: "Insufficient funds"

- Kiểm tra ví có đủ Sepolia ETH
- Request thêm từ faucet

### Lỗi: "Network mismatch"

- Đảm bảo MetaMask ở Sepolia
- Đảm bảo `chain` trong `thirdweb.ts` là `sepolia`

### Lỗi: "Contract not found"

- Kiểm tra `CONTRACT_ADDRESS` đã đúng chưa
- Kiểm tra ABI đã được cập nhật chưa
- Đảm bảo contract đã được deploy

### Lỗi: "Upload failed"

- Kiểm tra R2 credentials trong `.env.local`
- Kiểm tra bucket name đúng chưa
- Kiểm tra CORS settings

### Lỗi: "BigInt literals not available"

- Đảm bảo TypeScript target >= ES2020
- Hoặc dùng `BigInt(0)` thay vì `0n`

### Lỗi: "Hydration mismatch"

- Clear browser cache
- Restart dev server
- Kiểm tra `suppressHydrationWarning` trong layout

### Lỗi: "Failed to load chunk"

```bash
# Clear Next.js cache
cd frontend
rm -rf .next
npm run dev
```

---

## QUICK START CHECKLIST

- [ ] Node.js >= 18 installed
- [ ] MetaMask installed và có Sepolia ETH
- [ ] Alchemy account created và có API key
- [ ] Thirdweb account created và có Client ID
- [ ] Cloudflare R2 bucket created và có access keys
- [ ] Blockchain `.env` configured
- [ ] Frontend `.env.local` configured
- [ ] Smart contract compiled
- [ ] Smart contract deployed
- [ ] Contract address updated trong frontend
- [ ] Contract ABI updated trong frontend
- [ ] Frontend dev server running
- [ ] MetaMask connected và ở Sepolia network
- [ ] Test upload thành công
- [ ] Test purchase thành công

---

## NEXT STEPS

Sau khi setup xong:

1. **Test tất cả tính năng**:
   - Upload bài hát
   - Mua bài hát
   - Play music
   - Download (nếu đã mua)
   - Favourite songs
   - Search songs

2. **Kiểm tra trên Blockscout**:
   - Xem contract: https://eth-sepolia.blockscout.com/address/YOUR_CONTRACT_ADDRESS
   - Xem transactions
   - Xem NFTs

3. **Đọc tài liệu**:
   - [FEATURES.md](./FEATURES.md) - Chi tiết tính năng
   - [SMART_CONTRACT.md](./SMART_CONTRACT.md) - Chi tiết contract
   - [FRONTEND_GUIDE.md](./FRONTEND_GUIDE.md) - Chi tiết frontend

---

## SUPPORT

Nếu gặp vấn đề:

1. Kiểm tra lại các bước trong checklist
2. Xem phần Troubleshooting
3. Kiểm tra console logs trong browser
4. Kiểm tra Hardhat logs
5. Kiểm tra R2 logs trong Cloudflare dashboard

---

**Lưu ý**: Đây là môi trường testnet, chỉ dùng cho development và testing. Không deploy lên mainnet với real ETH trừ khi đã audit và test kỹ.

