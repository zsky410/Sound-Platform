# 🎨 CHI TIẾT FRONTEND

## MỤC LỤC

1. [Cấu trúc Project](#cấu-trúc-project)
2. [Pages và Routes](#pages-và-routes)
3. [Components](#components)
4. [State Management](#state-management)
5. [Hooks](#hooks)
6. [Styling](#styling)
7. [Web3 Integration](#web3-integration)

---

## CẤU TRÚC PROJECT

### Directory Structure

```
frontend/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── layout.tsx         # Root layout
│   │   ├── page.tsx           # Home/Marketplace
│   │   ├── profile/
│   │   │   └── page.tsx       # User profile
│   │   ├── song/
│   │   │   └── [id]/
│   │   │       └── page.tsx   # Song detail
│   │   ├── api/
│   │   │   └── upload/
│   │   │       └── route.ts   # Upload API
│   │   └── globals.css        # Global styles
│   │
│   ├── components/             # React components
│   │   ├── AppShell.tsx       # Main layout
│   │   └── SuppressWarnings.tsx
│   │
│   ├── contexts/               # Context providers
│   │   ├── PlayerContext.tsx
│   │   ├── FavouriteContext.tsx
│   │   ├── SearchContext.tsx
│   │   └── ToastContext.tsx
│   │
│   ├── hooks/                  # Custom hooks
│   │   └── useSongPermissions.ts
│   │
│   └── lib/                    # Utilities
│       ├── contract.ts        # Contract config
│       └── thirdweb.ts        # Thirdweb config
│
├── public/                     # Static assets
├── package.json
├── tsconfig.json
└── next.config.ts
```

---

## PAGES VÀ ROUTES

### 1. `/` - Home/Marketplace Page

**File**: `src/app/page.tsx`

**Features**:
- Upload form
- Song grid với search
- Song cards với actions

**Key Components**:
```typescript
export default function Home() {
  const { data: songs } = useReadContract({
    contract,
    method: "getAllSongs",
  });

  const parsedSongs = useMemo(() => {
    // Parse và filter songs
  }, [songs]);

  return (
    <div>
      <UploadForm />
      <SongGrid songs={displaySongs} />
    </div>
  );
}
```

**State Management**:
- `parsedSongs`: Parsed song data
- `purchasedSongIds`: Set of purchased song IDs
- `createdSongIds`: Set of created song IDs

---

### 2. `/profile` - Profile Page

**File**: `src/app/profile/page.tsx`

**Features**:
- User statistics
- Created songs
- Purchased songs
- Favourite songs

**Key Logic**:
```typescript
const createdSongs = useMemo(() => {
  return parsedSongs.filter(
    song => song.creator.toLowerCase() === account.address.toLowerCase()
  );
}, [parsedSongs, account]);

const purchasedSongs = useMemo(() => {
  return parsedSongs.filter(song =>
    purchasedSongIds.has(song.id.toString())
  );
}, [parsedSongs, purchasedSongIds]);
```

---

### 3. `/song/[id]` - Song Detail Page

**File**: `src/app/song/[id]/page.tsx`

**Features**:
- Song detail view
- Audio player
- Buy/download actions
- Permission badges

**Dynamic Route**:
```typescript
const params = useParams<{ id: string }>();
const songId = useMemo(() => {
  try {
    return BigInt(params.id);
  } catch {
    return null;
  }
}, [params.id]);
```

---

## COMPONENTS

### 1. AppShell

**File**: `src/components/AppShell.tsx`

**Purpose**: Main layout component

**Structure**:
```
AppShell
├── Sidebar
│   ├── Logo
│   ├── Navigation (Home, Profile)
│   └── Footer
├── Header
│   ├── SearchBar
│   └── ConnectButton
├── Main Content (children)
└── Footer (Music Player)
    ├── Song Info
    ├── Playback Controls
    └── Volume Control
```

**Key Features**:
- Responsive sidebar (hidden on mobile)
- Global search bar
- Music player footer
- Wallet connection

---

### 2. UploadForm

**Location**: `src/app/page.tsx` (inline component)

**Features**:
- File upload (audio + cover)
- Form validation
- Transaction handling
- Loading states

**Upload Flow**:
```typescript
async function handleUpload() {
  // 1. Upload files to R2
  const [audioUrl, coverUrl] = await Promise.all([
    uploadToR2(audioFile),
    uploadToR2(coverFile)
  ]);

  // 2. Create metadata
  const metadata = { ... };
  const tokenURI = await uploadToR2(metadataFile);

  // 3. Call smart contract
  return prepareContractCall({
    contract,
    method: "createSong",
    params: [audioUrl, coverUrl, title, priceInWei, tokenURI]
  });
}
```

---

### 3. SongCard

**Location**: `src/app/page.tsx` (inline component)

**Features**:
- Display song info
- Play button
- Buy button
- Download button (if purchased)
- Favourite button
- Permission badges

**Props**:
```typescript
type SongCardProps = {
  song: Song;
  isPurchased: boolean;
  permissions: PermissionType;
  onPlay: (song: Song) => void;
  onBuy: () => void;
  onDownload: () => void;
  onFavourite: () => void;
};
```

---

## STATE MANAGEMENT

### Context Providers

#### 1. PlayerContext

**File**: `src/contexts/PlayerContext.tsx`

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

**Usage**:
```typescript
const { currentSong, playSong, togglePlay } = usePlayer();
```

---

#### 2. FavouriteContext

**File**: `src/contexts/FavouriteContext.tsx`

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

**Usage**:
```typescript
const { toggleFavourite, isFavourite } = useFavourites();
```

---

#### 3. SearchContext

**File**: `src/contexts/SearchContext.tsx`

**State**:
```typescript
{
  searchQuery: string;
}
```

**Methods**:
- `setSearchQuery(query)`

**Usage**:
```typescript
const { searchQuery, setSearchQuery } = useSearch();
```

---

#### 4. ToastContext

**File**: `src/contexts/ToastContext.tsx`

**State**:
```typescript
{
  toasts: Toast[];
}
```

**Methods**:
- `showToast(message, type)`

**Types**: "success" | "error" | "info" | "warning"

**Usage**:
```typescript
const { showToast } = useToast();
showToast("Upload thành công!", "success");
```

---

## HOOKS

### 1. useSongPermissions

**File**: `src/hooks/useSongPermissions.ts`

**Purpose**: Check user permissions for a song

**Signature**:
```typescript
function useSongPermissions(
  songId: bigint | null,
  creatorAddress?: string
)
```

**Returns**:
```typescript
{
  licenseType: "NONE" | "PERSONAL" | "COMMERCIAL";
  isCreator: boolean;
  hasLicense: boolean;
  canListenFull: boolean;
  canDownload: boolean;
  canCommercialUse: boolean;
  isDemoMode: boolean;
}
```

**Usage**:
```typescript
const permissions = useSongPermissions(song.id, song.creator);

if (permissions.isDemoMode) {
  // Show demo badge
}
```

---

### 2. useBulkSongPermissions

**File**: `src/hooks/useSongPermissions.ts`

**Purpose**: Check permissions for multiple songs

**Signature**:
```typescript
function useBulkSongPermissions(
  purchasedSongIds: Set<string>,
  createdSongIds: Set<string>
)
```

**Returns**:
```typescript
{
  checkPermission: (songId: string, creatorAddress?: string) => PermissionType
}
```

---

## STYLING

### Tailwind CSS

**Version**: 4

**Configuration**: `tailwind.config.js`

**Custom Colors**:
```javascript
colors: {
  emerald: {
    400: '#34d399',
    500: '#10b981',
    600: '#059669',
  },
  slate: {
    50: '#f8fafc',
    950: '#020617',
  },
}
```

**Dark Mode**:
- Default dark theme
- Custom dark colors

**Responsive**:
```tsx
<div className="hidden md:flex">
  {/* Hidden on mobile, visible on desktop */}
</div>
```

---

### Component Styles

#### Song Card
```tsx
<div className="rounded-2xl overflow-hidden border border-slate-800/50 bg-[#1a1a1a]">
  {/* Card content */}
</div>
```

#### Button Styles
```tsx
<button className="rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 px-4 py-2 text-sm font-bold text-white">
  Buy
</button>
```

---

## WEB3 INTEGRATION

### Thirdweb Setup

**File**: `src/lib/thirdweb.ts`

```typescript
import { createThirdwebClient } from "thirdweb";
import { sepolia } from "thirdweb/chains";

export const client = createThirdwebClient({
  clientId: process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID!,
});

export const chain = sepolia;
```

---

### Contract Configuration

**File**: `src/lib/contract.ts`

```typescript
import { getContract } from "thirdweb";
import { client, chain } from "./thirdweb";

export const CONTRACT_ADDRESS = "0x...";

export const CONTRACT_ABI = [
  // Contract ABI
];

export const contract = getContract({
  client,
  chain,
  address: CONTRACT_ADDRESS,
  abi: CONTRACT_ABI,
});
```

---

### Reading Contract Data

```typescript
const { data: songs } = useReadContract({
  contract,
  method: "getAllSongs",
  params: [],
});
```

---

### Writing to Contract

```typescript
<TransactionButton
  transaction={() =>
    prepareContractCall({
      contract,
      method: "buySong",
      params: [song.id],
      value: song.price,
    })
  }
  onTransactionConfirmed={() => {
    refetch();
  }}
>
  Buy
</TransactionButton>
```

---

### Wallet Connection

```typescript
import { ConnectButton } from "thirdweb/react";

<ConnectButton client={client} chain={chain} />
```

---

## API ROUTES

### `/api/upload`

**File**: `src/app/api/upload/route.ts`

**Method**: POST

**Purpose**: Upload files to Pinata IPFS (primary) và R2 (backup)

**Request**:
```typescript
FormData {
  file: File
}
```

**Response (IPFS Success)**:
```typescript
{
  url: string,  // Pinata gateway URL
  cid: string,  // IPFS Content Identifier
  storage: "ipfs"
}
```

**Response (R2 Fallback)**:
```typescript
{
  url: string,  // R2 public URL
  storage: "r2"
}
```

**Implementation**:
```typescript
export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("file") as File;

  // Try Pinata IPFS first (primary)
  const ipfsResult = await uploadToIPFS(file, fileName);

  if (ipfsResult.success) {
    // Backup to R2 async (don't wait)
    uploadToR2(file, fileName).catch(err => {
      console.error("R2 backup failed:", err);
    });

    return Response.json({
      url: ipfsResult.url,
      cid: ipfsResult.cid,
      storage: "ipfs"
    });
  }

  // IPFS failed, fallback to R2
  const r2Result = await uploadToR2(file, fileName);

  if (r2Result.success) {
    return Response.json({
      url: r2Result.url,
      storage: "r2"
    });
  }

  // Both failed
  return Response.json(
    { error: "Upload failed on both IPFS and R2" },
    { status: 500 }
  );
}
```

---

## PERFORMANCE OPTIMIZATIONS

### 1. Memoization

```typescript
const displaySongs = useMemo(() => {
  return parsedSongs.filter(/* ... */);
}, [parsedSongs, searchQuery]);
```

### 2. Code Splitting

Next.js tự động code splitting theo routes

### 3. Image Optimization

```tsx
<Image
  src={song.coverUrl}
  alt={song.title}
  width={300}
  height={300}
/>
```

---

## ERROR HANDLING

### Try-Catch Blocks

```typescript
try {
  const url = await uploadToR2(file);
} catch (error) {
  console.error("Upload error:", error);
  showToast("Upload failed", "error");
}
```

### Error Boundaries

React Error Boundaries cho component errors

---

## TỔNG KẾT

### Điểm mạnh
- ✅ Modern React patterns (Hooks, Context)
- ✅ Type-safe với TypeScript
- ✅ Responsive design
- ✅ Web3 integration hoàn chỉnh

### Cải thiện tương lai
- 🔮 Add error boundaries
- 🔮 Implement loading skeletons
- 🔮 Add analytics
- 🔮 Optimize bundle size

