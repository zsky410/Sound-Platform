## 🎵 Dự án: Sound Platform (Blockchain Music Marketplace)

Ứng dụng Web3 cho phép nghệ sĩ **upload nhạc**, lưu trữ file trên **IPFS (Pinata)** và **bán quyền nghe** trên mạng **Ethereum Sepolia** thông qua smart contract viết bằng **Hardhat**. Frontend sử dụng **Next.js 14 (App Router) + Tailwind CSS + thirdweb** với giao diện lấy cảm hứng từ **Spotify** (sidebar, top bar, bottom player).

---

## 🧱 Kiến trúc & Công nghệ

- **Frontend**
  - Next.js 14 (App Router, TypeScript)
  - Tailwind CSS (UI kiểu dark mode + phong cách giống Spotify)
  - `thirdweb` & `@thirdweb-dev/react` để kết nối ví (MetaMask) + gọi smart contract
- **Backend / Smart Contract**
  - Hardhat (Ethereum development environment)
  - Solidity 0.8.x
  - Mạng thử nghiệm: **Ethereum Sepolia**
  - RPC: **Alchemy** (hoặc hạ tầng tương thích Ethereum khác)
- **Lưu trữ file**
  - **Pinata** (lưu audio/cover lên IPFS, lưu lại URL trong contract)

---

## 📦 Cấu trúc thư mục

```text
.
├─ blockchain/         # Dự án Hardhat (smart contract)
│  ├─ contracts/       # Hợp đồng Solidity (SoundPlatform.sol)
│  ├─ scripts/         # Script deploy / test contract
│  ├─ hardhat.config.js
│  └─ .env             # PRIVATE_KEY, ALCHEMY_API_KEY
│
├─ frontend/           # Ứng dụng Next.js + thirdweb
│  ├─ src/
│  │  ├─ app/          # App Router (layout, page, profile, song detail)
│  │  ├─ components/   # AppShell (sidebar + header + player), ...
│  │  └─ lib/          # thirdweb client, contract config
│  ├─ .env.local       # NEXT_PUBLIC_THIRDWEB_CLIENT_ID, ...
│  └─ ...
│
└─ README.md           # File hướng dẫn (tài liệu đang xem)
```

---

## 🧾 Thông tin contract & network

- **Network**: Ethereum Sepolia (testnet)
- **Địa chỉ contract chính**:
  `0x2211F883fe452D301F53CdBB5FA7c1c92e4cFab4`
- **Tên contract**: `SoundPlatform`
- **Các hàm quan trọng**:
  - `createSong(string _audioUrl, string _coverUrl, string _title, uint256 _price)`
    → Tạo bài hát mới, lưu metadata (URL IPFS audio + cover, tiêu đề, giá) trên chain.
  - `buySong(uint256 _songId)` **payable**
    → Mua bài hát, chuyển 98% giá trị cho `creator`, tăng `salesCount`, đánh dấu người mua.
  - `addComment(uint256 _songId, string _content)`
    → Thêm comment cho bài hát, chỉ cho phép khi `hasUserPurchased(_songId, msg.sender) == true`.
  - `getAllSongs() returns (Song[])`
    → Lấy toàn bộ danh sách bài hát (struct gồm id, creator, audioUrl, coverUrl, title, price, salesCount).
  - `getSongComments(uint256 _songId) returns (Comment[])`
  - `hasUserPurchased(uint256 _songId, address _user) returns (bool)`

Contract address đã được cấu hình trong frontend tại `frontend/src/lib/contract.ts`. Nếu deploy lại contract mới, chỉ cần:

1. Cập nhật hằng số `CONTRACT_ADDRESS` bằng địa chỉ mới.
2. Mở file `blockchain/artifacts/contracts/SoundPlatform.sol/SoundPlatform.json`, copy toàn bộ mảng `"abi": [...]` và dán vào biến `CONTRACT_ABI` trong `frontend/src/lib/contract.ts`.

---

## 🔑 Biến môi trường cần thiết

### 1. Backend (/blockchain/.env)

Tạo file `blockchain/.env`:

```bash
PRIVATE_KEY=0xYOUR_SEPOLIA_PRIVATE_KEY
ALCHEMY_API_KEY=YOUR_ALCHEMY_HTTP_KEY
```

Giải thích:

- `PRIVATE_KEY`: Private key của ví MetaMask dùng để deploy contract trên mạng **Sepolia**.
  - Lấy tại: MetaMask → Account → Account details → Export Private Key.
  - **Không commit file `.env` lên Git.** Chỉ dùng ví test (có ETH testnet).
- `ALCHEMY_API_KEY`: API Key của dự án **Alchemy** (network: Ethereum Sepolia).
  - Tạo tại `https://www.alchemy.com/` → Create App → chọn **Ethereum Sepolia** → copy HTTP API Key.

### 2. Frontend (/frontend/.env.local)

Tạo file `frontend/.env.local`:

```bash
NEXT_PUBLIC_THIRDWEB_CLIENT_ID=YOUR_THIRDWEB_CLIENT_ID
```

Giải thích:

- Tạo project trên `https://thirdweb.com/` → copy **Client ID** (Settings → API Keys).
- Biến `NEXT_PUBLIC_THIRDWEB_CLIENT_ID` được dùng trong `src/lib/thirdweb.ts` để tạo `createThirdwebClient`.

---

## 🚀 Cách chạy Backend (Hardhat)

1. Cài dependencies (nếu chưa):

```bash
cd blockchain
npm install
```

2. Kiểm tra compile contract:

```bash
npx hardhat compile
```

3. Deploy contract lên **Sepolia**:

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

- Console sẽ in ra:

```text
✅ SoundPlatform deployed to: 0x....
```

- Nếu bạn deploy lại và địa chỉ khác `0x2211F883fe452D301F53CdBB5FA7c1c92e4cFab4`, hãy sửa lại trong `frontend/src/lib/contract.ts` như đã mô tả ở trên.

4. (Tuỳ chọn) Deploy & test trên local Hardhat node:

```bash
# Terminal 1: chạy node local
npx hardhat node

# Terminal 2: deploy lên localhost
npx hardhat run scripts/deploy.js --network localhost
```

---

## 💻 Cách chạy Frontend (Next.js)

1. Cài dependencies (nếu chưa):

```bash
cd frontend
npm install
```

2. Chạy dev server:

```bash
npm run dev
```

3. Mở trình duyệt tại: `http://localhost:3000`

- Đảm bảo MetaMask:
  - Đang ở **mạng Sepolia**.
  - Có một ít **Sepolia ETH**.

---

## 🎬 Flow chính cho giảng viên review

### 1. Upload bài hát (tạo NFT logic)

1. Vào `http://localhost:3000`.
2. Bấm **Connect Wallet** (MetaMask) → chọn mạng **Sepolia**.
3. Ở form “Upload bài hát mới”:
   - Nhập **Tiêu đề bài hát**.
   - Chọn **file audio** (mp3/wav).
   - Chọn **ảnh cover** (jpg/png).
   - Nhập **Giá (ETH)**, ví dụ `0.01`.
4. Bấm **Upload & Mint**:
   - Frontend upload file audio + cover lên **Pinata (IPFS)** qua API `/api/pinata-upload`.
   - Sau đó gọi hàm `createSong(audioUrl, coverUrl, title, price)` trên contract.
   - MetaMask mở ra để ký transaction.

Kết quả:

- Sau khi confirm, card bài hát xuất hiện trong phần **Marketplace**:
  - Hiển thị cover, tiêu đề, creator (địa chỉ ví), giá, số lượt mua.
  - Có audio player để nghe thử.

### 2. Mua bài hát

1. Đổi sang **ví khác** (Account 2) trong MetaMask.
2. Vẫn ở trang `Home / Marketplace`, chọn một bài hát đã upload.
3. Bấm **Mua**:
   - Gọi hàm `buySong(songId)` với `value = price` (ETH).
   - MetaMask hiển thị transaction, xác nhận.

Kết quả:

- Transaction thành công trên Etherscan (network Sepolia).
- `salesCount` của bài hát tăng lên.
- Trên card bài hát:
  - Hiện badge **“Đã mua”** (nếu đang connect bằng ví đã mua).
  - Ví upload (creator) **không thể tự mua** (do `require(msg.sender != creator)`).

### 3. Comments (chỉ cho người đã mua)

Có 2 cách xem/gửi comment:

1. **Ngay trong Marketplace**:
   - Trên card bài hát, bấm nút **Comments**.
   - Modal mở ra hiển thị:
     - Danh sách comment (địa chỉ, thời gian, nội dung).
     - Nếu ví đã mua bài hát → có ô nhập và nút **Gửi**.
     - Nếu chưa mua → hiển thị thông báo “Bạn cần mua bài hát này trước khi comment”.

2. **Trang chi tiết bài hát**:
   - Click vào tiêu đề bài hát hoặc vào route: `/song/[id]`.
   - Bên trái: layout giống album Spotify (cover lớn, tiêu đề, creator, giá, player).
   - Bên phải: panel **Bình luận** với hành vi giống modal ở Marketplace.

Mỗi lần gửi comment:

- Frontend gọi `addComment(songId, content)`.
- Sau khi tx confirm → tự refetch danh sách comment để hiển thị ngay.

### 4. Trang Profile (thư viện cá nhân)

1. Vào route: `/profile` (hoặc bấm **Profile** ở sidebar).
2. Sau khi connect ví, trang hiển thị:

- **Thống kê nhanh**:
  - Số bài **đã tạo**.
  - Số bài **đã mua**.
- **Bài hát bạn đã tạo**:
  - Lọc từ `getAllSongs()` theo `creator == address`.
- **Bài hát bạn đã mua**:
  - Dùng `hasUserPurchased(songId, address)` với tất cả bài hát để lọc.

Giảng viên có thể:

- Dùng ví của mình upload 1–2 bài hát test.
- Dùng ví khác mua và comment.
- Sau đó kiểm tra lại trên trang **Profile** của từng ví để thấy đúng danh sách “đã tạo / đã mua`.
