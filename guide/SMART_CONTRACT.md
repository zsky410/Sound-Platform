# 📜 CHI TIẾT SMART CONTRACT

## MỤC LỤC

1. [Tổng quan Contract](#tổng-quan-contract)
2. [Cấu trúc dữ liệu](#cấu-trúc-dữ-liệu)
3. [Các Functions](#các-functions)
4. [Events](#events)
5. [Security Features](#security-features)
6. [Gas Optimization](#gas-optimization)

---

## TỔNG QUAN CONTRACT

### Contract Information

- **Name**: SoundPlatform
- **Standard**: ERC721URIStorage + Ownable
- **Network**: Ethereum Sepolia (Testnet)
- **Current Address**: `0xfeb5D69c278B3d8e08C98aD7D925ddF803c4Ebc3`
- **Solidity Version**: 0.8.20
- **License**: MIT

### Inheritance

```solidity
contract SoundPlatform is ERC721URIStorage, Ownable {
    // ...
}
```

**Inheritance Chain**:
```
Ownable
  └── ERC721
      └── ERC721URIStorage
          └── SoundPlatform
```

### Constructor

```solidity
constructor() ERC721("RhythmoTune Music NFT", "RHYTHM") Ownable(msg.sender) {}
```

- **NFT Name**: "RhythmoTune Music NFT"
- **NFT Symbol**: "RHYTHM"
- **Owner**: Address deploy contract

---

## CẤU TRÚC DỮ LIỆU

### Song Struct

```solidity
struct Song {
    uint256 id;              // Song ID (cũng là Token ID)
    address creator;         // Address của người upload
    string audioUrl;         // IPFS URL của file audio
    string coverUrl;         // IPFS URL của cover image
    string title;            // Tên bài hát
    uint256 price;           // Giá bán (wei)
    uint256 salesCount;      // Số lượt mua
    bool isDeleted;          // Trạng thái xóa
}
```

### LicenseType Enum

```solidity
enum LicenseType {
    NONE,       // 0 - Chưa mua, chỉ nghe demo 20s
    PERSONAL,   // 1 - Đã mua, nghe + tải (hiện không dùng)
    COMMERCIAL  // 2 - Đã mua, nghe + tải + thương mại
}
```

### State Variables

```solidity
uint256 public songCounter;  // Counter cho song ID

mapping(uint256 => Song) public songs;  // Song data theo ID

mapping(uint256 => address[]) private songOwners;  // Danh sách người mua

mapping(uint256 => mapping(address => LicenseType)) public userLicenseType;  // License của user

uint256 public constant DEMO_DURATION = 20;  // Demo duration (seconds)
```

---

## CÁC FUNCTIONS

### 1. createSong()

**Mục đích**: Upload bài hát và mint NFT

**Signature**:
```solidity
function createSong(
    string memory _audioUrl,
    string memory _coverUrl,
    string memory _title,
    uint256 _price,
    string memory _tokenURI
) external returns (uint256)
```

**Parameters**:
- `_audioUrl`: IPFS URL của file audio
- `_coverUrl`: IPFS URL của cover image
- `_title`: Tên bài hát
- `_price`: Giá bán (wei)
- `_tokenURI`: IPFS URL của metadata JSON

**Logic**:
1. Tạo song ID mới từ `songCounter`
2. Increment `songCounter`
3. Lưu song data vào `songs` mapping
4. Mint NFT cho creator (`_mint(msg.sender, newSongId)`)
5. Set token URI (`_setTokenURI(newSongId, _tokenURI)`)
6. Emit `SongCreated` event
7. Return song ID

**Gas Cost**: ~200,000 - 300,000 gas

**Example**:
```solidity
uint256 songId = createSong(
    "ipfs://QmAudio...",
    "ipfs://QmCover...",
    "My Song",
    10000000000000000,  // 0.01 ETH
    "ipfs://QmMetadata..."
);
```

---

### 2. buySong()

**Mục đích**: Mua bài hát và nhận license

**Signature**:
```solidity
function buySong(uint256 _songId) external payable
```

**Parameters**:
- `_songId`: ID của bài hát muốn mua

**Validations**:
1. ✅ Song không bị xóa (`!song.isDeleted`)
2. ✅ Price đúng (`msg.value == song.price`)
3. ✅ User không phải creator (`msg.sender != song.creator`)
4. ✅ User chưa mua (`!_hasLicense(_songId, msg.sender)`)

**Logic**:
1. Validate inputs
2. Transfer 100% payment cho creator
3. Thêm buyer vào `songOwners` array
4. Set `userLicenseType[_songId][msg.sender] = COMMERCIAL`
5. Increment `salesCount`
6. Emit `SongPurchased` event

**Gas Cost**: ~80,000 - 120,000 gas

**Example**:
```solidity
buySong(0);  // Mua song ID 0 với 0.01 ETH
```

---

### 3. deleteSong()

**Mục đích**: Xóa bài hát (chỉ creator, chưa có sales)

**Signature**:
```solidity
function deleteSong(uint256 _songId) external
```

**Validations**:
1. ✅ User là creator (`song.creator == msg.sender`)
2. ✅ Song chưa bị xóa (`!song.isDeleted`)
3. ✅ Chưa có sales (`song.salesCount == 0`)

**Logic**:
1. Validate permissions
2. Set `song.isDeleted = true`
3. Emit `SongDeleted` event

**Lưu ý**: NFT không bị burn, chỉ đánh dấu deleted

**Gas Cost**: ~30,000 - 50,000 gas

---

### 4. getAllSongs()

**Mục đích**: Lấy tất cả bài hát

**Signature**:
```solidity
function getAllSongs() external view returns (Song[] memory)
```

**Logic**:
1. Tạo array với size = `songCounter`
2. Loop qua tất cả songs
3. Return array

**Gas Cost**: View function (free, nhưng tốn gas nếu gọi từ contract)

**Lưu ý**: Có thể tốn nhiều gas nếu có nhiều songs. Nên dùng events để index.

---

### 5. getUserLicenseType()

**Mục đích**: Kiểm tra loại license của user

**Signature**:
```solidity
function getUserLicenseType(uint256 _songId, address _user)
    public view returns (LicenseType)
```

**Logic**:
- Nếu user là creator → return `COMMERCIAL`
- Ngược lại → return từ `userLicenseType` mapping

**Return Values**:
- `0` = NONE
- `1` = PERSONAL (không dùng)
- `2` = COMMERCIAL

---

### 6. Permission Check Functions

#### canListenFull()
```solidity
function canListenFull(uint256 _songId, address _user)
    external view returns (bool)
```
Return `true` nếu `getUserLicenseType() != NONE`

#### canDownload()
```solidity
function canDownload(uint256 _songId, address _user)
    external view returns (bool)
```
Return `true` nếu license là `PERSONAL` hoặc `COMMERCIAL`

#### canCommercialUse()
```solidity
function canCommercialUse(uint256 _songId, address _user)
    external view returns (bool)
```
Return `true` nếu license là `COMMERCIAL`

---

### 7. Helper Functions

#### getSongCreator()
```solidity
function getSongCreator(uint256 _songId) external view returns (address)
```
Return NFT owner (`ownerOf(_songId)`)

#### getSongBuyers()
```solidity
function getSongBuyers(uint256 _songId) external view returns (address[] memory)
```
Return danh sách người mua

#### hasUserPurchased()
```solidity
function hasUserPurchased(uint256 _songId, address _user)
    public view returns (bool)
```
Return `true` nếu user là creator hoặc đã mua

#### getDemoDuration()
```solidity
function getDemoDuration() external pure returns (uint256)
```
Return `DEMO_DURATION` (20 seconds)

---

## EVENTS

### SongCreated

```solidity
event SongCreated(
    uint256 indexed songId,
    address indexed creator,
    string title,
    string tokenURI
);
```

**Emitted khi**: Bài hát được upload và NFT được mint

**Use cases**:
- Index songs off-chain
- Track creator activity
- Display in UI

---

### SongPurchased

```solidity
event SongPurchased(
    uint256 indexed songId,
    address indexed buyer,
    uint256 price
);
```

**Emitted khi**: User mua bài hát

**Use cases**:
- Track sales
- Update UI
- Analytics

---

### SongDeleted

```solidity
event SongDeleted(
    uint256 indexed songId,
    address indexed creator
);
```

**Emitted khi**: Creator xóa bài hát

**Use cases**:
- Update UI
- Filter deleted songs

---

## SECURITY FEATURES

### 1. Access Control

#### Ownable
- Contract owner có thể transfer ownership
- Hiện tại không có admin functions

#### Creator-only Functions
- `deleteSong()`: Chỉ creator có thể xóa

### 2. Input Validation

#### Price Validation
```solidity
require(msg.value == song.price, "Wrong price");
```

#### Existence Check
```solidity
require(!song.isDeleted, "Song has been deleted");
```

#### Duplicate Prevention
```solidity
require(!_hasLicense(_songId, msg.sender), "Already purchased");
```

#### Self-purchase Prevention
```solidity
require(msg.sender != song.creator, "Cannot buy own song");
```

### 3. Payment Security

#### Direct Transfer
```solidity
payable(song.creator).transfer(msg.value);
```

- Transfer trực tiếp, không qua contract
- Không có middleman
- 100% payment cho creator

#### Reentrancy Protection
- Transfer trước khi update state
- Không có external calls sau state update

### 4. Data Integrity

#### Immutable NFT
- NFT không thể burn khi delete
- Historical record preserved
- Token URI không thể thay đổi

#### Deletion Logic
- Chỉ đánh dấu `isDeleted = true`
- Không xóa data khỏi blockchain
- Frontend filter deleted songs

---

## GAS OPTIMIZATION

### Current Optimizations

1. **Packed Structs**: Song struct không pack được (strings)
2. **Events**: Sử dụng `indexed` để filter
3. **View Functions**: Free khi gọi từ off-chain

### Potential Improvements

1. **Pagination**: Thay `getAllSongs()` bằng pagination
2. **Indexing**: Dùng events thay vì storage arrays
3. **Storage Packing**: Optimize struct layout
4. **Batch Operations**: Batch multiple operations

### Gas Costs (Approximate)

| Function | Gas Cost |
|----------|----------|
| `createSong()` | 200,000 - 300,000 |
| `buySong()` | 80,000 - 120,000 |
| `deleteSong()` | 30,000 - 50,000 |
| `getAllSongs()` | Free (view) |
| `getUserLicenseType()` | Free (view) |

---

## TESTING

### Unit Tests (Future)

```javascript
describe("SoundPlatform", () => {
  it("Should mint NFT when creating song", async () => {
    // Test createSong
  });

  it("Should transfer payment to creator", async () => {
    // Test buySong
  });

  it("Should prevent self-purchase", async () => {
    // Test buySong validation
  });
});
```

### Manual Testing

1. Deploy contract
2. Upload song (mint NFT)
3. Check NFT on Blockscout
4. Buy song from different account
5. Verify license granted
6. Test permission checks

---

## UPGRADE PATH

### Current Limitations

1. Không có upgrade mechanism
2. Không có royalty system
3. Không có secondary marketplace
4. `getAllSongs()` không scalable

### Future Improvements

1. **Proxy Pattern**: Upgradeable contracts
2. **Royalty Standard**: EIP-2981
3. **Marketplace**: Secondary sales
4. **Events Indexing**: Replace `getAllSongs()`

---

## TỔNG KẾT

### Điểm mạnh
- ✅ ERC721 standard compliant
- ✅ Security best practices
- ✅ Clear permission system
- ✅ Event-based architecture

### Cải thiện cần thiết
- ⚠️ Scalability (pagination)
- ⚠️ Upgrade mechanism
- ⚠️ Royalty system
- ⚠️ Gas optimization

### Contract Address
- **Sepolia**: `0xfeb5D69c278B3d8e08C98aD7D925ddF803c4Ebc3`
- **Explorer**: https://eth-sepolia.blockscout.com/address/0xfeb5D69c278B3d8e08C98aD7D925ddF803c4Ebc3

---

**Lưu ý**: Contract này đang ở testnet. Không deploy lên mainnet trừ khi đã audit và test kỹ.

