# 🏗️ KIẾN TRÚC HỆ THỐNG

## MỤC LỤC

1. [Tổng quan kiến trúc](#tổng-quan-kiến-trúc)
2. [Cấu trúc Frontend](#cấu-trúc-frontend)
3. [Cấu trúc Smart Contract](#cấu-trúc-smart-contract)
4. [Luồng dữ liệu](#luồng-dữ-liệu)
5. [State Management](#state-management)
6. [Storage Architecture](#storage-architecture)

---

## TỔNG QUAN KIẾN TRÚC

### Kiến trúc tổng thể

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              Next.js Frontend                        │  │
│  │  ┌────────────┐  ┌──────────────┐  ┌─────────────┐ │  │
│  │  │   Pages   │  │  Components  │  │  Contexts   │ │  │
│  │  └────────────┘  └──────────────┘  └─────────────┘ │  │
│  │  ┌──────────────────────────────────────────────┐  │  │
│  │  │         Thirdweb SDK (Web3)                  │  │  │
│  │  └──────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ RPC Calls
                            │
┌───────────────────────────▼─────────────────────────────────┐
│                 BLOCKCHAIN LAYER                            │
│  ┌──────────────────────────────────────────────────────┐  │
│  │         Ethereum Sepolia Network                     │  │
│  │  ┌──────────────────────────────────────────────┐  │  │
│  │  │    SoundPlatform Smart Contract               │  │  │
│  │  │  (ERC721URIStorage + Ownable)                │  │  │
│  │  └──────────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ IPFS URLs
                            │
┌───────────────────────────▼─────────────────────────────────┐
│                  STORAGE LAYER                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │         Cloudflare R2 (IPFS Gateway)                 │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌───────────┐ │  │
│  │  │ Audio Files  │  │ Cover Images │  │ Metadata  │ │  │
│  │  └──────────────┘  └──────────────┘  └───────────┘ │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Các thành phần chính

1. **Frontend (Next.js)**: Giao diện người dùng
2. **Thirdweb SDK**: Kết nối Web3 và tương tác với blockchain
3. **Smart Contract**: Logic nghiệp vụ trên blockchain
4. **Cloudflare R2**: Lưu trữ file và IPFS gateway
5. **MetaMask**: Wallet provider

---

## CẤU TRÚC FRONTEND

### Cấu trúc thư mục

```
frontend/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── layout.tsx         # Root layout với providers
│   │   ├── page.tsx           # Home/Marketplace page
│   │   ├── profile/
│   │   │   └── page.tsx       # User profile page
│   │   ├── song/
│   │   │   └── [id]/
│   │   │       └── page.tsx   # Song detail page
│   │   ├── api/
│   │   │   └── upload/
│   │   │       └── route.ts   # Upload API endpoint
│   │   └── globals.css        # Global styles
│   │
│   ├── components/             # React components
│   │   ├── AppShell.tsx       # Main layout (sidebar + header + player)
│   │   ├── SuppressWarnings.tsx # Console warning suppressor
│   │   └── CustomConnectButton.tsx # (deprecated)
│   │
│   ├── contexts/               # React Context providers
│   │   ├── PlayerContext.tsx  # Music player state
│   │   ├── FavouriteContext.tsx # Favourite songs
│   │   ├── SearchContext.tsx  # Search query
│   │   └── ToastContext.tsx   # Toast notifications
│   │
│   ├── hooks/                  # Custom React hooks
│   │   └── useSongPermissions.ts # Permission checking
│   │
│   └── lib/                    # Utilities và config
│       ├── contract.ts        # Contract address và ABI
│       └── thirdweb.ts        # Thirdweb client config
│
├── public/                     # Static assets
├── package.json
├── tsconfig.json
└── next.config.ts
```

### Component Hierarchy

```
RootLayout
└── ThirdwebProvider
    └── SuppressWarnings
        └── PlayerProvider
            └── FavouriteProvider
                └── SearchProvider
                    └── ToastProvider
                        └── AppShell
                            ├── Sidebar
                            ├── Header (SearchBar)
                            ├── Main Content (children)
                            └── Footer (Music Player)
```

### App Router Structure

#### `/` (Home/Marketplace)
- **Component**: `page.tsx`
- **Features**:
  - Upload form
  - Song grid với search
  - Song cards với play/buy actions

#### `/profile`
- **Component**: `profile/page.tsx`
- **Features**:
  - User statistics
  - Created songs
  - Purchased songs
  - Favourite songs

#### `/song/[id]`
- **Component**: `song/[id]/page.tsx`
- **Features**:
  - Song detail view
  - Audio player
  - Buy/download actions
  - Permission badges

---

## CẤU TRÚC SMART CONTRACT

### Contract Structure

```solidity
contract SoundPlatform is ERC721URIStorage, Ownable {
    // Data Structures
    struct Song { ... }
    enum LicenseType { NONE, PERSONAL, COMMERCIAL }

    // State Variables
    uint256 public songCounter;
    mapping(uint256 => Song) public songs;
    mapping(uint256 => address[]) private songOwners;
    mapping(uint256 => mapping(address => LicenseType)) public userLicenseType;

    // Functions
    function createSong(...) external returns (uint256)
    function buySong(uint256 _songId) external payable
    function deleteSong(uint256 _songId) external
    function getAllSongs() external view returns (Song[] memory)
    function getUserLicenseType(...) public view returns (LicenseType)
    // ... more functions
}
```

### Inheritance Hierarchy

```
Ownable
  └── ERC721
      └── ERC721URIStorage
          └── SoundPlatform
```

### Data Mappings

1. **songs**: `mapping(uint256 => Song)`
   - Lưu thông tin bài hát theo song ID

2. **songOwners**: `mapping(uint256 => address[])`
   - Lưu danh sách người mua theo song ID

3. **userLicenseType**: `mapping(uint256 => mapping(address => LicenseType))`
   - Lưu loại license của user cho từng bài hát

### Events

```solidity
event SongCreated(uint256 indexed songId, address indexed creator, string title, string tokenURI);
event SongPurchased(uint256 indexed songId, address indexed buyer, uint256 price);
event SongDeleted(uint256 indexed songId, address indexed creator);
```

---

## LUỒNG DỮ LIỆU

### 1. Upload Flow

```
User Input
    │
    ├─> Frontend Validation
    │       │
    │       ├─> Upload Audio → Pinata IPFS → CID + URL
    │       │       │
    │       │       └─> Backup: Upload Audio → R2 (async)
    │       │
    │       ├─> Upload Cover → Pinata IPFS → CID + URL
    │       │       │
    │       │       └─> Backup: Upload Cover → R2 (async)
    │       │
    │       └─> Create Metadata JSON → Pinata IPFS → CID + URL
    │               │
    │               └─> Backup: Upload Metadata → R2 (async)
    │
    └─> Smart Contract Call
            │
            ├─> createSong(audioUrl, coverUrl, title, price, tokenURI)
            │       │
            │       ├─> Mint NFT (ERC721)
            │       ├─> Set Token URI (IPFS URL)
            │       ├─> Store Song Data
            │       └─> Emit SongCreated Event
            │
            └─> Transaction Confirmed
                    │
                    └─> Frontend Refetch → Update UI
```

### 2. Purchase Flow

```
User Clicks Buy
    │
    ├─> Frontend: Prepare Transaction
    │       │
    │       └─> buySong(songId) với value = price
    │
    └─> Smart Contract Execution
            │
            ├─> Validations
            │       ├─> Song exists và không bị xóa
            │       ├─> Price đúng
            │       ├─> User không phải creator
            │       └─> User chưa mua
            │
            ├─> Transfer Payment
            │       └─> 100% → Creator
            │
            ├─> Grant License
            │       ├─> Add to songOwners array
            │       └─> Set userLicenseType = COMMERCIAL
            │
            └─> Emit SongPurchased Event
                    │
                    └─> Frontend: Refetch permissions → Update UI
```

### 3. Play Flow

```
User Clicks Play
    │
    ├─> Frontend: Check Permissions
    │       │
    │       └─> useSongPermissions(songId)
    │               │
    │               └─> Contract: getUserLicenseType(songId, user)
    │
    ├─> Set Player State
    │       ├─> currentSong = song
    │       ├─> playlist = songs array
    │       ├─> isDemoMode = !hasLicense
    │       └─> hasLicense = licenseType !== NONE
    │
    └─> Audio Element
            │
            ├─> Load audioUrl từ IPFS
            ├─> Play audio
            └─> If demoMode: Pause at 20s
```

### 4. Read Flow

```
Component Mounts
    │
    ├─> useReadContract Hook
    │       │
    │       └─> Contract: getAllSongs()
    │               │
    │               └─> Return Song[] array
    │
    ├─> Parse Song Data
    │       ├─> Handle object/tuple format
    │       ├─> Filter deleted songs
    │       └─> Filter invalid URLs
    │
    └─> Update UI
            ├─> Display song cards
            └─> Apply search filter
```

---

## STATE MANAGEMENT

### Context Providers

#### 1. PlayerContext
**Purpose**: Quản lý music player state

**State**:
```typescript
{
  currentSong: Song | null;
  isPlaying: boolean;
  playlist: Song[];
  currentIndex: number;
  volume: number;
  isDemoMode: boolean;
  demoEnded: boolean;
}
```

**Methods**:
- `playSong(song, playlist?, hasLicense?)`
- `togglePlay()`
- `nextSong()`
- `previousSong()`
- `setVolume(volume)`

#### 2. FavouriteContext
**Purpose**: Quản lý favourite songs

**State**:
```typescript
{
  favourites: Set<string>; // Song IDs
}
```

**Methods**:
- `toggleFavourite(songId)`
- `isFavourite(songId)`

**Persistence**: localStorage

#### 3. SearchContext
**Purpose**: Quản lý search query

**State**:
```typescript
{
  searchQuery: string;
}
```

**Methods**:
- `setSearchQuery(query)`

#### 4. ToastContext
**Purpose**: Hiển thị notifications

**State**:
```typescript
{
  toasts: Toast[];
}
```

**Methods**:
- `showToast(message, type)`

### State Flow

```
User Action
    │
    ├─> Component Event Handler
    │       │
    │       └─> Context Method
    │               │
    │               ├─> Update Context State
    │               │       │
    │               │       └─> Re-render Components
    │               │
    │               └─> Optional: Persist to localStorage
    │
    └─> Smart Contract Call (if needed)
            │
            └─> useReadContract / TransactionButton
                    │
                    └─> Update Contract State
                            │
                            └─> Refetch → Update UI
```

---

## STORAGE ARCHITECTURE

### File Storage (Pinata IPFS + R2 Backup)

#### Upload Process
```
Frontend
    │
    ├─> FormData với file
    │
    └─> POST /api/upload
            │
            ├─> Server: Try Pinata IPFS first
            │       │
            │       ├─> Upload to Pinata → Get CID
            │       ├─> Generate IPFS URL (gateway + CID)
            │       │
            │       └─> If success:
            │               ├─> Return IPFS URL
            │               └─> Backup: Upload to R2 (async)
            │
            └─> If Pinata fails:
                    │
                    └─> Fallback: Upload to R2
                            │
                            └─> Return R2 URL
```

#### File Types
1. **Audio Files** (.mp3, .wav, .m4a)
   - **Primary**: Pinata IPFS → CID → Gateway URL
   - **Backup**: Cloudflare R2 → Public URL
   - Used in: `Song.audioUrl` (IPFS URL)

2. **Cover Images** (.jpg, .png)
   - **Primary**: Pinata IPFS → CID → Gateway URL
   - **Backup**: Cloudflare R2 → Public URL
   - Used in: `Song.coverUrl` và NFT metadata (IPFS URL)

3. **Metadata JSON**
   - **Primary**: Pinata IPFS → CID → Gateway URL
   - **Backup**: Cloudflare R2 → Public URL
   - Used in: NFT `tokenURI` (IPFS URL)

### Blockchain Storage

#### On-Chain Data
- Song metadata (id, creator, price, salesCount)
- NFT ownership (ERC721)
- License mappings (userLicenseType)
- Song owners list (songOwners)

#### Off-Chain Data (IPFS)
- Audio files
- Cover images
- NFT metadata JSON

### Data Consistency

```
Blockchain (On-chain)
    │
    ├─> Song ID
    ├─> Creator Address
    ├─> Price
    └─> Token URI → IPFS Metadata
            │
            └─> IPFS Metadata JSON
                    │
                    ├─> image → IPFS Cover
                    └─> animation_url → IPFS Audio
```

---

## SECURITY CONSIDERATIONS

### Smart Contract Security

1. **Access Control**
   - `deleteSong`: Chỉ creator
   - `createSong`: Bất kỳ ai (public)
   - `buySong`: Không thể mua bài của chính mình

2. **Input Validation**
   - Price > 0
   - Song exists và không bị xóa
   - User chưa mua (prevent duplicate purchase)

3. **Payment Security**
   - Transfer 100% to creator (no middleman)
   - Reentrancy protection (transfer before state update)

### Frontend Security

1. **Wallet Connection**
   - Thirdweb SDK handles wallet security
   - No private keys stored

2. **File Upload**
   - Server-side validation
   - File type checking
   - Size limits

3. **Permission Checks**
   - Always verify on-chain
   - Don't trust client-side only

---

## SCALABILITY CONSIDERATIONS

### Current Limitations

1. **getAllSongs()**: Returns all songs (could be expensive with many songs)
2. **songOwners array**: Linear search for license check
3. **No pagination**: All songs loaded at once

### Future Improvements

1. **Pagination**: Load songs in batches
2. **Indexing**: Use events for better querying
3. **Caching**: Cache song data on frontend
4. **Lazy Loading**: Load songs on demand

---

## DEPLOYMENT ARCHITECTURE

### Development
```
Local Machine
    ├─> Frontend: localhost:3000
    ├─> Hardhat: Local node hoặc Sepolia testnet
    └─> R2: Development bucket
```

### Production (Future)
```
Vercel/Netlify (Frontend)
    │
    ├─> Ethereum Mainnet (Smart Contract)
    └─> Cloudflare R2 (Storage)
```

---

## TỔNG KẾT

### Kiến trúc hiện tại
- ✅ Decentralized storage (IPFS)
- ✅ Blockchain-based ownership (ERC721)
- ✅ Web3 integration (Thirdweb)
- ✅ Modern frontend (Next.js)

### Điểm mạnh
- Separation of concerns rõ ràng
- Scalable storage solution
- Type-safe với TypeScript
- Reusable components và hooks

### Cải thiện tương lai
- Implement pagination
- Add caching layer
- Optimize contract queries
- Add analytics tracking

