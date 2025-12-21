# 🎵 CHI TIẾT TÍNH NĂNG

## MỤC LỤC

1. [Upload và Mint NFT](#1-upload-và-mint-nft)
2. [Marketplace](#2-marketplace)
3. [Mua và Phân quyền](#3-mua-và-phân-quyền)
4. [Music Player](#4-music-player)
5. [Profile Management](#5-profile-management)
6. [Search và Filter](#6-search-và-filter)
7. [Favourite System](#7-favourite-system)

---

## 1. UPLOAD VÀ MINT NFT

### Mô tả

Cho phép nghệ sĩ upload bài hát và tự động mint NFT trên blockchain.

### Quy trình hoạt động

#### Bước 1: Nhập thông tin

- **Song Title**: Tên bài hát (bắt buộc)
- **Audio File**: File audio (mp3, wav, m4a) - bắt buộc
- **Cover Image**: Ảnh bìa (jpg, png) - bắt buộc
- **Price**: Giá bán bằng ETH (bắt buộc)

#### Bước 2: Upload files

1. Frontend upload audio file lên **Pinata IPFS** (primary storage)
2. Frontend upload cover image lên **Pinata IPFS**
3. Nhận về CID (Content Identifier) và URL từ Pinata gateway
4. Đồng thời upload backup lên **Cloudflare R2** (async, không block)
5. Nếu Pinata fail → fallback sang R2

#### Bước 3: Tạo NFT Metadata

```json
{
  "name": "Song Title",
  "description": "Music NFT: Song Title - Minted on RhythmoTune",
  "image": "https://r2-url/cover.jpg",
  "animation_url": "https://r2-url/audio.mp3",
  "external_url": "https://rhythmotune.com",
  "attributes": [
    {
      "trait_type": "Type",
      "value": "Music"
    },
    {
      "trait_type": "Price (ETH)",
      "value": "0.01"
    },
    {
      "trait_type": "Audio Format",
      "value": "audio/mpeg"
    }
  ]
}
```

#### Bước 4: Mint NFT

- Gọi smart contract function `createSong()`
- Parameters:
  - `_audioUrl`: URL audio từ R2
  - `_coverUrl`: URL cover từ R2
  - `_title`: Tên bài hát
  - `_price`: Giá (wei)
  - `_tokenURI`: URL metadata JSON

#### Bước 5: Kết quả

- NFT được mint với Token ID = `songCounter`
- NFT owner = creator address
- Song được thêm vào marketplace
- Event `SongCreated` được emit

### Logic xử lý

```typescript
// Frontend: UploadForm component
async function handleUpload() {
  // 1. Upload files to Pinata IPFS (primary)
  const [audioResult, coverResult] = await Promise.all([
    uploadToIPFS(audioFile), // Returns { url, cid }
    uploadToIPFS(coverFile),
  ]);

  // Backup upload to R2 (async, không block)
  uploadToR2(audioFile).catch((err) => console.error("R2 backup failed"));
  uploadToR2(coverFile).catch((err) => console.error("R2 backup failed"));

  // 2. Create metadata
  const metadata = {
    name: title,
    description: `Music NFT: ${title}`,
    image: coverResult.url, // Pinata gateway URL
    animation_url: audioResult.url, // Pinata gateway URL
    // ...
  };

  // 3. Upload metadata to Pinata IPFS
  const metadataResult = await uploadToIPFS(metadataFile);
  const tokenURI = metadataResult.url; // IPFS URL

  // 4. Call smart contract
  await contract.createSong(
    audioResult.url, // IPFS URL từ Pinata
    coverResult.url, // IPFS URL từ Pinata
    title,
    priceInWei,
    tokenURI // IPFS metadata URL
  );
}
```

### Smart Contract Logic

```solidity
function createSong(...) external returns (uint256) {
    uint256 newSongId = songCounter;
    songCounter++;

    // Store song data
    songs[newSongId] = Song({
        id: newSongId,
        creator: msg.sender,
        audioUrl: _audioUrl,
        coverUrl: _coverUrl,
        title: _title,
        price: _price,
        salesCount: 0,
        isDeleted: false
    });

    // Mint NFT
    _mint(msg.sender, newSongId);
    _setTokenURI(newSongId, _tokenURI);

    emit SongCreated(newSongId, msg.sender, _title, _tokenURI);
    return newSongId;
}
```

### Validation

- ✅ Title không được rỗng
- ✅ Audio file phải hợp lệ
- ✅ Cover image phải hợp lệ
- ✅ Price > 0
- ✅ User phải connect wallet
- ✅ User phải có đủ ETH để trả gas fee

---

## 2. MARKETPLACE

### Mô tả

Hiển thị tất cả bài hát đã được upload, cho phép nghe thử và mua.

### Tính năng

#### Hiển thị bài hát

- **Song Card** bao gồm:
  - Cover image
  - Song title
  - Creator address (truncated)
  - Price (ETH)
  - Sales count
  - Demo/Full badge
  - License badge (nếu đã mua)
  - Buy button hoặc Owned badge

#### Trạng thái bài hát

- **DEMO 20s**: Chưa mua, chỉ nghe được 20 giây đầu
- **FULL**: Đã mua hoặc là creator, nghe đầy đủ
- **COMMERCIAL**: Có quyền sử dụng thương mại

#### Actions

- **Play**: Click vào card để play
- **Buy**: Mua bài hát (nếu chưa mua)
- **Download**: Tải xuống (nếu đã mua)
- **Favourite**: Thêm vào yêu thích

### Logic hiển thị

```typescript
// Filter songs
const displaySongs = useMemo(() => {
  return parsedSongs.filter((song) => {
    // Filter deleted songs
    if (song.isDeleted) return false;

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        song.title.toLowerCase().includes(query) ||
        song.creator.toLowerCase().includes(query)
      );
    }

    return true;
  });
}, [parsedSongs, searchQuery]);
```

### Permissions check

```typescript
// Check user permissions
const permissions = useSongPermissions(song.id, song.creator);

// Display based on permissions
{
  permissions.isDemoMode ? <Badge>DEMO 20s</Badge> : <Badge>FULL</Badge>;
}

{
  permissions.canDownload && <DownloadButton />;
}

{
  permissions.canCommercialUse && <Badge>COMMERCIAL LICENSE</Badge>;
}
```

---

## 3. MUA VÀ PHÂN QUYỀN

### Mô tả

Hệ thống mua bài hát và phân quyền chi tiết cho người mua.

### License Types

#### NONE (0)

- **Quyền**: Chỉ nghe demo 20 giây
- **Đối tượng**: Người chưa mua
- **Giới hạn**:
  - Không thể nghe đầy đủ
  - Không thể tải xuống
  - Không thể sử dụng thương mại

#### PERSONAL (1)

- **Quyền**: Nghe đầy đủ + tải xuống
- **Đối tượng**: Người đã mua (hiện tại không dùng, tất cả là COMMERCIAL)
- **Giới hạn**: Không thể sử dụng thương mại

#### COMMERCIAL (2)

- **Quyền**: Nghe đầy đủ + tải xuống + sử dụng thương mại
- **Đối tượng**:
  - Người đã mua bài hát
  - Creator của bài hát
- **Giới hạn**: Không có

### Quy trình mua

#### Bước 1: User click "Buy"

- Frontend hiển thị transaction button
- User xác nhận trong MetaMask

#### Bước 2: Smart Contract Validation

```solidity
function buySong(uint256 _songId) external payable {
    Song storage song = songs[_songId];

    // Validations
    require(!song.isDeleted, "Song has been deleted");
    require(msg.value == song.price, "Wrong price");
    require(msg.sender != song.creator, "Cannot buy own song");
    require(!_hasLicense(_songId, msg.sender), "Already purchased");

    // Transfer payment (100% to creator)
    payable(song.creator).transfer(msg.value);

    // Grant license
    songOwners[_songId].push(msg.sender);
    userLicenseType[_songId][msg.sender] = LicenseType.COMMERCIAL;
    song.salesCount++;

    emit SongPurchased(_songId, msg.sender, msg.value);
}
```

#### Bước 3: Kết quả

- Payment được transfer 100% cho creator
- User được cấp COMMERCIAL license
- `salesCount` tăng lên
- User có thể nghe đầy đủ, tải xuống và sử dụng thương mại

### Demo Mode Logic

```typescript
// PlayerContext.tsx
useEffect(() => {
  const audio = audioRef.current;
  if (!audio || !isDemoMode) return;

  const handleDemoTimeUpdate = () => {
    if (audio.currentTime >= demoDuration) {
      audio.pause();
      setIsPlaying(false);
      setDemoEnded(true);
      showToast("Demo đã hết. Mua bài hát để nghe đầy đủ!");
    }
  };

  audio.addEventListener("timeupdate", handleDemoTimeUpdate);
  return () => {
    audio.removeEventListener("timeupdate", handleDemoTimeUpdate);
  };
}, [isDemoMode, demoDuration]);
```

### Permission Checks

```typescript
// useSongPermissions.ts
export function useSongPermissions(songId: bigint | null) {
  const account = useActiveAccount();

  // Get license type from contract
  const { data: licenseTypeRaw } = useReadContract({
    contract,
    method: "getUserLicenseType",
    params: [songId, account?.address],
  });

  const licenseType = parseLicenseType(licenseTypeRaw);

  return {
    canListenFull: licenseType !== "NONE",
    canDownload: licenseType !== "NONE",
    canCommercialUse: licenseType === "COMMERCIAL",
    isDemoMode: licenseType === "NONE",
  };
}
```

---

## 4. MUSIC PLAYER

### Mô tả

Music player toàn cục với đầy đủ tính năng, luôn hiển thị ở bottom của trang.

### Tính năng

#### Playback Controls

- **Play/Pause**: Toggle playback
- **Previous Song**: Chuyển bài trước
- **Next Song**: Chuyển bài sau
- **Seek**: Click vào progress bar để seek

#### Volume Control

- **Volume Slider**: Điều chỉnh âm lượng (0-100%)
- **Mute/Unmute**: Tắt/bật tiếng
- **Volume Icons**: Hiển thị trạng thái (muted, low, high)

#### Progress Bar

- **Current Time**: Thời gian hiện tại
- **Duration**: Tổng thời gian
- **Progress Indicator**: Thanh tiến trình
- **Demo Limit Indicator**: Vạch vàng ở 20s (nếu demo mode)

#### Song Info

- **Cover Art**: Ảnh bìa nhỏ
- **Title**: Tên bài hát
- **Creator**: Địa chỉ creator (truncated)
- **Demo Badge**: Badge "DEMO" nếu đang ở demo mode

### Logic hoạt động

```typescript
// PlayerContext.tsx
const playSong = (
  song: Song,
  playlist?: Song[],
  hasLicense: boolean = false
) => {
  // Set demo mode
  setIsDemoMode(!hasLicense);

  // Update playlist
  if (playlist) {
    setPlaylist(playlist);
    const index = playlist.findIndex((s) => s.id === song.id);
    setCurrentIndex(index);
  }

  // Play song
  setCurrentSong(song);
  setIsPlaying(true);

  // Load and play audio
  setTimeout(() => {
    if (audioRef.current) {
      audioRef.current.load();
      audioRef.current.play();
    }
  }, 100);
};

const nextSong = () => {
  if (currentIndex < playlist.length - 1) {
    const next = playlist[currentIndex + 1];
    playSong(next, playlist, hasLicense);
  }
};
```

### Auto-play next song

```typescript
useEffect(() => {
  const audio = audioRef.current;
  if (!audio) return;

  const handleEnded = () => {
    // Auto play next song
    if (playlist.length > 0 && currentIndex < playlist.length - 1) {
      const nextIndex = currentIndex + 1;
      const next = playlist[nextIndex];
      playSong(next, playlist, hasLicense);
    }
  };

  audio.addEventListener("ended", handleEnded);
  return () => audio.removeEventListener("ended", handleEnded);
}, [playlist, currentIndex]);
```

### Demo Mode Handling

```typescript
// Pause at demo duration
useEffect(() => {
  const audio = audioRef.current;
  if (!audio || !isDemoMode) return;

  const handleTimeUpdate = () => {
    if (audio.currentTime >= demoDuration) {
      audio.pause();
      setIsPlaying(false);
      setDemoEnded(true);
      showToast("Demo đã hết. Mua bài hát để nghe đầy đủ!");
    }
  };

  audio.addEventListener("timeupdate", handleTimeUpdate);
  return () => audio.removeEventListener("timeupdate", handleTimeUpdate);
}, [isDemoMode, demoDuration]);
```

---

## 5. PROFILE MANAGEMENT

### Mô tả

Trang quản lý cá nhân, hiển thị bài hát đã tạo và đã mua.

### Tính năng

#### Thống kê

- **Created Songs**: Số bài hát đã tạo
- **Purchased Songs**: Số bài hát đã mua
- **Favourite Songs**: Số bài hát yêu thích
- **Total Spent**: Tổng số ETH đã chi (tính năng tương lai)

#### Bài hát đã tạo

- Filter từ `getAllSongs()` theo `creator == userAddress`
- Hiển thị với badge "CREATOR"
- Có thể xóa nếu chưa có sales
- Có thể edit (tính năng tương lai)

#### Bài hát đã mua

- Filter từ `getAllSongs()` theo `hasUserPurchased(songId, userAddress) == true`
- Hiển thị với badge "OWNED"
- Có thể download
- Có thể nghe đầy đủ

#### Favourite Songs

- Lấy từ localStorage
- Filter từ `getAllSongs()` theo `favouriteIds`
- Hiển thị trong section riêng

### Logic xử lý

```typescript
// profile/page.tsx
const createdSongs = useMemo(() => {
  if (!account?.address || !parsedSongs.length) return [];
  return parsedSongs.filter(
    (song) => song.creator.toLowerCase() === account.address.toLowerCase()
  );
}, [parsedSongs, account?.address]);

const purchasedSongs = useMemo(() => {
  if (!account?.address || !parsedSongs.length) return [];
  return parsedSongs.filter((song) => purchasedSongIds.has(song.id.toString()));
}, [parsedSongs, purchasedSongIds, account?.address]);

const favouriteSongs = useMemo(() => {
  return parsedSongs.filter((song) => favouriteIds.has(song.id.toString()));
}, [parsedSongs, favouriteIds]);
```

---

## 6. SEARCH VÀ FILTER

### Mô tả

Tìm kiếm bài hát theo tên và creator address.

### Tính năng

#### Search Bar

- Vị trí: Header của app
- Placeholder: "Search for a song"
- Real-time search: Tìm kiếm ngay khi gõ

#### Search Logic

```typescript
// SearchContext.tsx
const [searchQuery, setSearchQuery] = useState("");

// Filter songs
const displaySongs = useMemo(() => {
  if (!searchQuery) return parsedSongs;

  const query = searchQuery.toLowerCase();
  return parsedSongs.filter(
    (song) =>
      song.title.toLowerCase().includes(query) ||
      song.creator.toLowerCase().includes(query)
  );
}, [parsedSongs, searchQuery]);
```

#### Search Results

- Hiển thị số lượng kết quả
- Highlight search term (tính năng tương lai)
- Clear search button

---

## 7. FAVOURITE SYSTEM

### Mô tả

Hệ thống yêu thích, lưu trữ local và hiển thị trong profile.

### Tính năng

#### Thêm/Xóa Favourite

- Click vào heart icon trên song card
- Toggle favourite status
- Toast notification khi thay đổi

#### Lưu trữ

- Sử dụng localStorage
- Key: `"favourites"`
- Value: Array of song IDs (string)

### Logic xử lý

```typescript
// FavouriteContext.tsx
const [favourites, setFavourites] = useState<Set<string>>(new Set());

// Load from localStorage
useEffect(() => {
  const stored = localStorage.getItem("favourites");
  if (stored) {
    const parsed = JSON.parse(stored) as string[];
    setFavourites(new Set(parsed));
  }
}, []);

// Save to localStorage
useEffect(() => {
  localStorage.setItem("favourites", JSON.stringify(Array.from(favourites)));
}, [favourites]);

const toggleFavourite = (songId: string) => {
  setFavourites((prev) => {
    const next = new Set(prev);
    if (next.has(songId)) {
      next.delete(songId);
    } else {
      next.add(songId);
    }
    return next;
  });
};
```

### Hiển thị

- Heart icon đỏ khi đã favourite
- Heart icon trắng khi chưa favourite
- Favourite section trong profile

---

## TỔNG KẾT

### Tính năng đã implement

- ✅ Upload và mint NFT
- ✅ Marketplace với search
- ✅ Mua bài hát và phân quyền
- ✅ Music player đầy đủ tính năng
- ✅ Profile management
- ✅ Favourite system
- ✅ Demo mode (20s)

### Tính năng tương lai

- 🔮 Royalty system
- 🔮 Secondary marketplace
- 🔮 Social features (follow, share)
- 🔮 Analytics dashboard
- 🔮 Playlist creation
- 🔮 Song editing
- 🔮 Advanced search filters
