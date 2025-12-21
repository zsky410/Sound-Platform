# 📊 BÁO CÁO DỰ ÁN: RHYTHMOTUNE - DECENTRALIZED MUSIC NFT PLATFORM

## 📋 MỤC LỤC

1. [Tổng quan dự án](#tổng-quan-dự-án)
2. [Tính năng chính](#tính-năng-chính)
3. [Kiến trúc hệ thống](#kiến-trúc-hệ-thống)
4. [Công nghệ sử dụng](#công-nghệ-sử-dụng)
5. [Hướng dẫn cài đặt và chạy](#hướng-dẫn-cài-đặt-và-chạy)
6. [Chi tiết Smart Contract](#chi-tiết-smart-contract)
7. [Chi tiết Frontend](#chi-tiết-frontend)
8. [API và Integrations](#api-và-integrations)

---

## 🎯 TỔNG QUAN DỰ ÁN

**RhythmoTune** là một nền tảng âm nhạc phi tập trung (Decentralized Music Platform) được xây dựng trên blockchain Ethereum, cho phép nghệ sĩ upload và bán nhạc dưới dạng NFT (Non-Fungible Token) với hệ thống phân quyền chi tiết.

### Mục tiêu dự án

- **Tạo ra một marketplace âm nhạc phi tập trung**: Nghệ sĩ có thể upload và bán nhạc mà không cần trung gian
- **Bảo vệ quyền sở hữu**: Mỗi bài hát được mint thành NFT, đảm bảo quyền sở hữu trên blockchain
- **Hệ thống phân quyền linh hoạt**: Người mua có quyền nghe đầy đủ, tải xuống và sử dụng thương mại
- **Demo mode**: Người chưa mua có thể nghe thử 20 giây đầu tiên

### Đặc điểm nổi bật

- ✅ **ERC-721 NFT Standard**: Mỗi bài hát là một NFT độc nhất
- ✅ **IPFS Storage**: File audio và cover được lưu trữ trên IPFS thông qua Pinata (primary) và Cloudflare R2 (backup)
- ✅ **License System**: Hệ thống phân quyền chi tiết (NONE, PERSONAL, COMMERCIAL)
- ✅ **Demo Mode**: Giới hạn 20 giây cho người chưa mua
- ✅ **Web3 Integration**: Tích hợp MetaMask và Thirdweb SDK
- ✅ **Modern UI/UX**: Giao diện lấy cảm hứng từ Spotify với dark mode

---

## 🎵 TÍNH NĂNG CHÍNH

Xem chi tiết tại: [FEATURES.md](./FEATURES.md)

### 1. Upload và Mint NFT
- Upload file audio và cover image
- Tự động mint NFT khi upload
- Metadata NFT chuẩn ERC-721
- Lưu trữ trên IPFS

### 2. Marketplace
- Hiển thị tất cả bài hát
- Tìm kiếm theo tên và creator
- Phân loại theo trạng thái (Demo/Full)
- Favourite songs

### 3. Mua và Phân quyền
- Mua bài hát bằng ETH
- Hệ thống license chi tiết
- Demo mode (20 giây)
- Download cho người đã mua

### 4. Music Player
- Player toàn cục (global player)
- Playlist tự động
- Next/Previous song
- Volume control
- Demo limit indicator

### 5. Profile Management
- Xem bài hát đã tạo
- Xem bài hát đã mua
- Favourite songs
- Thống kê

---

## 🏗️ KIẾN TRÚC HỆ THỐNG

Xem chi tiết tại: [ARCHITECTURE.md](./ARCHITECTURE.md)

### Cấu trúc tổng thể

```
┌─────────────────────────────────────────────────┐
│           Frontend (Next.js + React)           │
│  ┌──────────────┐  ┌─────────────────────────┐ │
│  │   UI Layer   │  │   State Management     │ │
│  │  (Components)│  │   (Contexts/Hooks)      │ │
│  └──────────────┘  └─────────────────────────┘ │
│           │                      │              │
│           └──────────┬───────────┘              │
│                      │                          │
│              ┌───────▼────────┐                 │
│              │  Thirdweb SDK  │                 │
│              └───────┬────────┘                 │
└──────────────────────┼──────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────┐
│         Blockchain (Ethereum Sepolia)           │
│  ┌──────────────────────────────────────────┐  │
│  │      SoundPlatform Smart Contract        │  │
│  │  (ERC721 + Ownable + License System)     │  │
│  └──────────────────────────────────────────┘  │
└──────────────────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────┐
│         Storage Layer                            │
│  ┌──────────────────────────────────────────┐  │
│  │  Pinata IPFS (Primary)                    │  │
│  │  - Audio files                            │  │
│  │  - Cover images                           │  │
│  │  - NFT metadata JSON                      │  │
│  └──────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────┐  │
│  │  Cloudflare R2 (Backup)                  │  │
│  │  - Backup storage                         │  │
│  │  - Fallback khi IPFS fail                │  │
│  └──────────────────────────────────────────┘  │
└──────────────────────────────────────────────────┘
```

### Luồng dữ liệu chính

1. **Upload Flow**: User → Frontend → Pinata IPFS (Primary) → R2 Backup (async) → Smart Contract → Blockchain
2. **Purchase Flow**: User → Frontend → Smart Contract → Payment → License Update
3. **Play Flow**: User → Frontend → Pinata Gateway/IPFS → Audio Stream → Player

---

## 💻 CÔNG NGHỆ SỬ DỤNG

Xem chi tiết tại: [TECHNOLOGIES.md](./TECHNOLOGIES.md)

### Frontend Stack
- **Next.js 16** (App Router, Server Components)
- **React 19** (Hooks, Context API)
- **TypeScript** (Type safety)
- **Tailwind CSS 4** (Styling)
- **Thirdweb SDK v5** (Web3 integration)

### Blockchain Stack
- **Solidity 0.8.20** (Smart contracts)
- **Hardhat** (Development framework)
- **OpenZeppelin** (ERC721, Ownable)
- **Ethereum Sepolia** (Testnet)

### Storage Stack
- **Pinata** (Primary IPFS storage - decentralized, blockchain-native)
- **Cloudflare R2** (Backup storage - fast fallback)
- **IPFS** (Decentralized file system via Pinata)

### Development Tools
- **MetaMask** (Wallet)
- **Alchemy** (RPC provider)
- **Blockscout** (Blockchain explorer)

---

## 🚀 HƯỚNG DẪN CÀI ĐẶT VÀ CHẠY

Xem chi tiết tại: [SETUP_GUIDE.md](./SETUP_GUIDE.md)

### Yêu cầu hệ thống
- Node.js >= 18
- npm hoặc yarn
- MetaMask extension
- Sepolia ETH (testnet)

### Cài đặt nhanh

```bash
# 1. Clone repository
git clone <repository-url>
cd Blockchain

# 2. Setup Blockchain
cd blockchain
npm install
cp .env.example .env
# Cập nhật PRIVATE_KEY và ALCHEMY_API_KEY trong .env

# 3. Deploy contract
npx hardhat compile
npx hardhat run scripts/deploy.js --network sepolia

# 4. Setup Frontend
cd ../frontend
npm install
cp .env.example .env.local
# Cập nhật NEXT_PUBLIC_THIRDWEB_CLIENT_ID

# 5. Cập nhật contract address trong frontend/src/lib/contract.ts

# 6. Chạy frontend
npm run dev
```

---

## 📜 CHI TIẾT SMART CONTRACT

Xem chi tiết tại: [SMART_CONTRACT.md](./SMART_CONTRACT.md)

### Contract Overview
- **Name**: SoundPlatform
- **Standard**: ERC721URIStorage + Ownable
- **Network**: Ethereum Sepolia
- **Current Address**: `0xfeb5D69c278B3d8e08C98aD7D925ddF803c4Ebc3`

### Các Functions chính
- `createSong()` - Mint NFT và lưu metadata
- `buySong()` - Mua license và transfer payment
- `deleteSong()` - Xóa bài hát (chỉ creator, chưa có sales)
- `getUserLicenseType()` - Kiểm tra quyền của user
- `canListenFull()`, `canDownload()`, `canCommercialUse()` - Kiểm tra permissions

---

## 🎨 CHI TIẾT FRONTEND

Xem chi tiết tại: [FRONTEND_GUIDE.md](./FRONTEND_GUIDE.md)

### Cấu trúc Frontend
```
frontend/
├── src/
│   ├── app/              # Next.js App Router
│   │   ├── page.tsx      # Home/Marketplace
│   │   ├── profile/      # User profile
│   │   └── song/[id]/    # Song detail
│   ├── components/        # React components
│   ├── contexts/         # State management
│   ├── hooks/            # Custom hooks
│   └── lib/              # Utilities
```

### State Management
- **PlayerContext**: Quản lý music player
- **FavouriteContext**: Quản lý favourite songs
- **SearchContext**: Quản lý search query
- **ToastContext**: Hiển thị notifications

---

## 🔌 API VÀ INTEGRATIONS

Xem chi tiết tại: [API_INTEGRATIONS.md](./API_INTEGRATIONS.md)

### API Routes
- `/api/upload` - Upload files lên R2/IPFS

### External Services
- **Thirdweb**: Web3 SDK và wallet connection
- **Cloudflare R2**: File storage và IPFS gateway
- **MetaMask**: Wallet provider
- **Alchemy**: Ethereum RPC provider

---

## 📈 KẾT QUẢ VÀ ĐÁNH GIÁ

### Điểm mạnh
- ✅ Hệ thống phân quyền chi tiết và linh hoạt
- ✅ UI/UX hiện đại, dễ sử dụng
- ✅ Tích hợp Web3 hoàn chỉnh
- ✅ Code structure rõ ràng, dễ maintain

### Hạn chế và cải thiện
- ⚠️ Chưa có royalty system cho creator
- ⚠️ Chưa có secondary market (resale)
- ⚠️ Chưa có social features (follow, share)
- ⚠️ Chưa có analytics dashboard

### Hướng phát triển
- 🔮 Thêm royalty system
- 🔮 Implement secondary marketplace
- 🔮 Thêm social features
- 🔮 Analytics và reporting
- 🔮 Mobile app (React Native)

---

## 📚 TÀI LIỆU THAM KHẢO

- [Ethereum Documentation](https://ethereum.org/en/developers/docs/)
- [ERC-721 Standard](https://eips.ethereum.org/EIPS/eip-721)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts/)
- [Thirdweb Documentation](https://portal.thirdweb.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [IPFS Documentation](https://docs.ipfs.tech/)

---

## 👥 THÔNG TIN LIÊN HỆ

- **Project Name**: RhythmoTune
- **Version**: 1.0.0
- **License**: MIT
- **Network**: Ethereum Sepolia (Testnet)

---

**Lưu ý**: Đây là phiên bản testnet, chỉ dùng cho mục đích phát triển và testing. Không sử dụng với real ETH trên mainnet.

