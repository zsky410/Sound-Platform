# ⚡ QUICK DEPLOY GUIDE - ZERO HASSLE

## Deploy Smart Contract trong 10 phút (Không cần Remix/Thirdweb Dashboard)

---

## 🎯 PHƯƠNG ÁN MỚI: Dùng Hardhat + Deploy Script

### ✅ TẠI SAO CHUYỂN SANG HARDHAT?

- **Không cần config phức tạp** trên UI
- **Deploy trực tiếp từ terminal**
- **Dễ debug** hơn Remix
- **Professional workflow** (chuẩn cho đồ án)

---

## 📦 BƯỚC 1: SETUP PROJECT (5 phút)

### 1.1. Tạo thư mục contract riêng

```bash
# Trong root project
mkdir blockchain
cd blockchain
npm init -y
```

### 1.2. Install dependencies

```bash
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
npm install dotenv
```

### 1.3. Init Hardhat

```bash
npx hardhat init
# Chọn: Create a JavaScript project
# Chọn: Y cho tất cả options
```

---

## 📝 BƯỚC 2: VIẾT CONTRACT ĐƠN GIẢN HÓA (5 phút)

### 2.1. Tạo file `contracts/SoundPlatform.sol`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract SoundPlatform {
    struct Song {
        uint256 id;
        address creator;
        string audioUrl;
        string coverUrl;
        string title;
        uint256 price;
        uint256 salesCount;
    }

    struct Comment {
        address commenter;
        string content;
        uint256 timestamp;
    }

    uint256 public songCounter;
    mapping(uint256 => Song) public songs;
    mapping(uint256 => address[]) private songOwners;
    mapping(uint256 => Comment[]) private songComments;

    event SongCreated(uint256 indexed songId, address indexed creator, string title);
    event SongPurchased(uint256 indexed songId, address indexed buyer);
    event CommentAdded(uint256 indexed songId, address indexed commenter);

    // Tạo bài hát
    function createSong(
        string memory _audioUrl,
        string memory _coverUrl,
        string memory _title,
        uint256 _price
    ) external returns (uint256) {
        uint256 newSongId = songCounter;
        songCounter++;

        songs[newSongId] = Song({
            id: newSongId,
            creator: msg.sender,
            audioUrl: _audioUrl,
            coverUrl: _coverUrl,
            title: _title,
            price: _price,
            salesCount: 0
        });

        emit SongCreated(newSongId, msg.sender, _title);
        return newSongId;
    }

    // Mua bài hát
    function buySong(uint256 _songId) external payable {
        Song storage song = songs[_songId];
        require(msg.value == song.price, "Wrong price");
        require(msg.sender != song.creator, "Cannot buy own song");

        // Chuyển 98% cho creator
        uint256 creatorAmount = (msg.value * 98) / 100;
        payable(song.creator).transfer(creatorAmount);

        songOwners[_songId].push(msg.sender);
        song.salesCount++;

        emit SongPurchased(_songId, msg.sender);
    }

    // Thêm comment
    function addComment(uint256 _songId, string memory _content) external {
        require(hasUserPurchased(_songId, msg.sender), "Must purchase first");

        songComments[_songId].push(Comment({
            commenter: msg.sender,
            content: _content,
            timestamp: block.timestamp
        }));

        emit CommentAdded(_songId, msg.sender);
    }

    // View: Lấy tất cả bài hát
    function getAllSongs() external view returns (Song[] memory) {
        Song[] memory allSongs = new Song[](songCounter);
        for (uint256 i = 0; i < songCounter; i++) {
            allSongs[i] = songs[i];
        }
        return allSongs;
    }

    // View: Lấy comments
    function getSongComments(uint256 _songId) external view returns (Comment[] memory) {
        return songComments[_songId];
    }

    // View: Check đã mua chưa
    function hasUserPurchased(uint256 _songId, address _user) public view returns (bool) {
        if (songs[_songId].creator == _user) return true;

        address[] memory owners = songOwners[_songId];
        for (uint256 i = 0; i < owners.length; i++) {
            if (owners[i] == _user) return true;
        }
        return false;
    }
}
```

---

## 🔧 BƯỚC 3: CONFIG HARDHAT (2 phút)

### 3.1. Tạo file `.env` trong thư mục `blockchain/`

```bash
# Lấy private key từ MetaMask:
# Settings > Security & Privacy > Show Private Key
PRIVATE_KEY=your_private_key_here

# Lấy Alchemy API key:
# Vào alchemy.com > Create App > Chọn Sepolia > Copy API Key
ALCHEMY_API_KEY=your_alchemy_key_here
```

### 3.2. Sửa file `hardhat.config.js`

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
};
```

---

## 🚀 BƯỚC 4: DEPLOY CONTRACT (3 phút)

### 4.1. Tạo file `scripts/deploy.js`

```javascript
const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying SoundPlatform contract...");

  const SoundPlatform = await hre.ethers.getContractFactory("SoundPlatform");
  const contract = await SoundPlatform.deploy();

  await contract.waitForDeployment();
  const address = await contract.getAddress();

  console.log("✅ SoundPlatform deployed to:", address);
  console.log("📋 Copy địa chỉ này vào frontend!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

### 4.2. Chạy lệnh deploy

```bash
npx hardhat compile
npx hardhat run scripts/deploy.js --network sepolia
```

**Kết quả mong đợi:**

```
✅ SoundPlatform deployed to: 0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb1
```

**👉 COPY ĐỊA CHỈ NÀY!**

---

## 🔗 BƯỚC 5: LẤY ABI (1 phút)

### 5.1. Sau khi compile, vào:

```
blockchain/artifacts/contracts/SoundPlatform.sol/SoundPlatform.json
```

### 5.2. Copy phần `abi` (array lớn)

Mở file, tìm đoạn:

```json
{
  "abi": [
    {
      "type": "function",
      "name": "createSong",
      ...
    }
  ]
}
```

Copy toàn bộ array trong `"abi": [...]`

---

## 💻 BƯỚC 6: TÍCH HỢP VÀO FRONTEND (5 phút)

### 6.1. Tạo file `lib/contract.ts` trong Next.js

```typescript
import { getContract } from "thirdweb";
import { sepolia } from "thirdweb/chains";
import { client } from "./thirdweb";

export const CONTRACT_ADDRESS = "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb1"; // ĐỊA CHỈ VỪA DEPLOY

export const CONTRACT_ABI = [
  // PASTE ABI VÀO ĐÂY (copy từ SoundPlatform.json)
  {
    type: "function",
    name: "createSong",
    inputs: [
      { name: "_audioUrl", type: "string" },
      { name: "_coverUrl", type: "string" },
      { name: "_title", type: "string" },
      { name: "_price", type: "uint256" },
    ],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "nonpayable",
  },
  // ... rest of ABI
] as const;

export const contract = getContract({
  client,
  chain: sepolia,
  address: CONTRACT_ADDRESS,
  abi: CONTRACT_ABI,
});
```

### 6.2. Sử dụng trong components

```typescript
import { contract } from "@/lib/contract";
import { TransactionButton } from "thirdweb/react";
import { prepareContractCall } from "thirdweb";

// Tạo bài hát
<TransactionButton
  transaction={() =>
    prepareContractCall({
      contract,
      method: "createSong",
      params: [audioUrl, coverUrl, title, priceInWei],
    })
  }
  onTransactionConfirmed={(receipt) => {
    console.log("Success!", receipt);
  }}
>
  Upload Song
</TransactionButton>;

// Đọc dữ liệu
import { useReadContract } from "thirdweb/react";

const { data: songs } = useReadContract({
  contract,
  method: "getAllSongs",
  params: [],
});
```

---

## ✅ CHECKLIST HOÀN THÀNH

- [ ] Hardhat project setup
- [ ] Contract compile thành công (`npx hardhat compile`)
- [ ] Deploy thành công lên Sepolia
- [ ] Copy contract address vào `lib/contract.ts`
- [ ] Copy ABI vào `lib/contract.ts`
- [ ] Test gọi hàm từ frontend

---

## 🐛 XỬ LÝ LỖI THƯỜNG GẶP

### Lỗi 1: `insufficient funds for intrinsic transaction cost`

**Nguyên nhân:** Không đủ Sepolia ETH
**Giải pháp:**

```bash
# Lấy ETH từ faucet
https://sepoliafaucet.com/
https://www.alchemy.com/faucets/ethereum-sepolia
```

### Lỗi 2: `invalid apikey`

**Nguyên nhân:** Alchemy API key sai
**Giải pháp:**

1. Vào alchemy.com
2. Tạo app mới > Chọn Sepolia
3. Copy lại API key

### Lỗi 3: `nonce has already been used`

**Nguyên nhân:** Transaction pending
**Giải pháp:**

```bash
# Reset account trên MetaMask
Settings > Advanced > Clear activity tab data
```

### Lỗi 4: Contract call failed

**Nguyên nhân:** ABI không khớp
**Giải pháp:**

- Compile lại contract: `npx hardhat compile`
- Copy lại ABI mới từ artifacts

---

## 📊 SO SÁNH PHƯƠNG ÁN

| Tiêu chí      | Remix + Thirdweb    | **Hardhat (Mới)** |
| ------------- | ------------------- | ----------------- |
| Setup time    | 30 phút             | 10 phút           |
| Độ phức tạp   | Cao (nhiều bước UI) | Thấp (CLI)        |
| Debug         | Khó                 | Dễ (console logs) |
| Professional  | ⭐⭐                | ⭐⭐⭐⭐⭐        |
| Phù hợp đồ án | ✅                  | ✅✅✅            |

---

## 🎯 TIMELINE MỚI (4 NGÀY - OPTIMIZED)

### **NGÀY 1: Contract + Basic UI** (8h)

- [ ] Setup Hardhat (30 phút)
- [ ] Viết + Deploy contract (1h)
- [ ] Setup Next.js + Thirdweb client (1h)
- [ ] UI cơ bản: Navbar, Connect Wallet (2h)
- [ ] Upload form + IPFS (3h)
- [ ] Test upload 1 bài hát thành công

### **NGÀY 2: Marketplace + Player** (8h)

- [ ] Fetch songs từ contract (2h)
- [ ] Hiển thị grid cards (2h)
- [ ] Audio player với MediaRenderer (2h)
- [ ] Buy song transaction (2h)

### **NGÀY 3: Comments + Polish** (8h)

- [ ] Comment system (3h)
- [ ] Profile page (2h)
- [ ] UI improvements (Glassmorphism) (3h)

### **NGÀY 4: Deploy + Demo** (8h)

- [ ] Testing tất cả flows (3h)
- [ ] Fix bugs (2h)
- [ ] Deploy Vercel (1h)
- [ ] Làm video demo (2h)

---

## 💡 TIPS QUAN TRỌNG

### 1. Test Local Trước

```bash
# Chạy Hardhat node local
npx hardhat node

# Deploy lên local (terminal mới)
npx hardhat run scripts/deploy.js --network localhost
```

### 2. Verify Contract (Bonus điểm)

```bash
npm install --save-dev @nomicfoundation/hardhat-verify

# Thêm vào hardhat.config.js
etherscan: {
  apiKey: "YOUR_ETHERSCAN_API_KEY"
}

# Verify
npx hardhat verify --network sepolia DEPLOYED_CONTRACT_ADDRESS
```

### 3. Quick Debug Script

Tạo `scripts/test-contract.js`:

```javascript
async function main() {
  const contract = await hre.ethers.getContractAt(
    "SoundPlatform",
    "0xYOUR_CONTRACT_ADDRESS"
  );

  // Test read
  const songs = await contract.getAllSongs();
  console.log("Total songs:", songs.length);
}

main();
```

---

<!-- 0x2211F883fe452D301F53CdBB5FA7c1c92e4cFab4 -->
