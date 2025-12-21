# 🚀 Storage Setup Guide

Hướng dẫn setup storage cho Music Platform.

## Kiến trúc

```
Upload → Pinata (IPFS) [Primary] → ipfs.io gateway
              ↓ (backup async)
         Cloudflare R2 [Backup] → pub-xxx.r2.dev
```

- **Pinata (IPFS)**: Primary storage - decentralized, blockchain-native
- **Cloudflare R2**: Backup storage - fast, reliable fallback

---

# Part 1: Pinata IPFS Setup (Primary)

## Ưu điểm IPFS

- ✅ **Decentralized**: Lưu trữ phân tán
- ✅ **Content-addressed**: CID không thay đổi
- ✅ **Blockchain-native**: Phù hợp với Web3
- ✅ **Free tier**: 1GB storage

## Bước 1: Tạo Pinata Account

1. Vào: https://app.pinata.cloud/
2. Click **"Sign Up"** (miễn phí)
3. Xác nhận email

## Bước 2: Tạo API Key

1. Đăng nhập Pinata Dashboard
2. Vào: https://app.pinata.cloud/developers/api-keys
3. Click **"New Key"**
4. Chọn:
   - **Admin**: ON (hoặc chọn permissions cụ thể)
   - **Key Name**: `music-platform`
5. Click **"Create Key"**
6. Copy **JWT** (chuỗi dài bắt đầu bằng `eyJ...`)

⚠️ **Lưu ý**: JWT chỉ hiển thị một lần. Copy và lưu ngay!

## Bước 3: Lấy Dedicated Gateway

1. Vào: https://app.pinata.cloud/gateway
2. Copy gateway URL (dạng: `your-name.mypinata.cloud`)

## Bước 4: Thêm vào `.env.local`

```env
# Pinata IPFS Configuration (Primary)
PINATA_JWT=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...your-full-jwt-here
PINATA_GATEWAY_URL=your-name.mypinata.cloud
```

⚠️ **Lưu ý**: Không thêm `https://` vào PINATA_GATEWAY_URL

---

# Part 2: Cloudflare R2 Setup (Backup)

## Ưu điểm R2

- ✅ **Free tier rộng rãi**: 10GB storage
- ✅ **Không phí egress**: Không tính phí download
- ✅ **CORS configurable**: Không bị block
- ✅ **Tốc độ cao**: Edge network toàn cầu

## Bước 5: Tạo Cloudflare Account

1. Vào: https://dash.cloudflare.com/sign-up
2. Đăng ký tài khoản (miễn phí)

## Bước 6: Tạo R2 Bucket

1. Đăng nhập Cloudflare Dashboard
2. Chọn **R2** từ sidebar
3. Click **Create bucket**
4. Đặt tên bucket: `music-platform`
5. Click **Create bucket**

## Bước 7: Enable Public Development URL

1. Vào bucket vừa tạo
2. Chọn tab **Settings**
3. Tìm **"Public Development URL"** trong sidebar
4. Click **"Enable"**
5. Copy URL (dạng: `https://pub-xxxx.r2.dev`)

## Bước 8: Tạo API Token

1. Vào: https://dash.cloudflare.com/?to=/:account/r2/api-tokens
2. Click **"Create Account API token"**
3. Cấu hình:
   - **Token name**: `music-platform-upload`
   - **Permissions**: Object Read & Write
   - **Bucket**: Apply to specific buckets → `music-platform`
   - **TTL**: Forever
4. Click **"Create API Token"**
5. Copy:
   - **Access Key ID**
   - **Secret Access Key**

## Bước 9: Lấy Account ID

1. Vào Cloudflare Dashboard
2. Scroll xuống sidebar phải → **API** section
3. Copy **Account ID**

## Bước 10: Thêm vào `.env.local` (R2)

```env
# Cloudflare R2 Configuration (Backup)
R2_ACCOUNT_ID=your-account-id
R2_ACCESS_KEY_ID=your-access-key-id
R2_SECRET_ACCESS_KEY=your-secret-access-key
R2_BUCKET_NAME=music-platform
R2_PUBLIC_URL=https://pub-xxxx.r2.dev
```

---

# Part 3: Test & Verify

## Bước 11: Cấu hình CORS cho R2 (Tùy chọn)

Nếu gặp CORS issues với R2:

1. Vào bucket → Settings → CORS Policy
2. Click **"+ Add"**
3. Thêm policy:

```json
[
  {
    "AllowedOrigins": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3600
  }
]
```

## Bước 12: Test

1. Restart dev server:

   ```bash
   cd frontend
   npm run dev
   ```

2. Upload 1 song mới
3. Check console:
   - Nếu IPFS thành công: `https://your-name.mypinata.cloud/ipfs/Qm...`
   - Nếu fallback R2: `https://pub-xxxx.r2.dev/uploads/...`
4. Click play → Audio phải chạy được ✅

## Cách hoạt động

1. **Upload**: File được upload lên **Pinata (IPFS)** trước
2. **Backup**: Đồng thời upload lên **R2** làm backup (async)
3. **Fallback**: Nếu IPFS fail → tự động dùng R2
4. **URL**: Trả về URL từ storage thành công
5. **Gateway**: Dùng Pinata dedicated gateway (nhanh, CORS-friendly)

---

# Tóm tắt .env.local

```env
# ============================================
# Pinata IPFS Configuration (Primary)
# ============================================
PINATA_JWT=eyJ...your-jwt-here
PINATA_GATEWAY_URL=your-name.mypinata.cloud

# ============================================
# Cloudflare R2 Configuration (Backup)
# ============================================
R2_ACCOUNT_ID=your-account-id
R2_ACCESS_KEY_ID=your-access-key-id
R2_SECRET_ACCESS_KEY=your-secret-access-key
R2_BUCKET_NAME=music-platform
R2_PUBLIC_URL=https://pub-xxxx.r2.dev
```

---

# Troubleshooting

### IPFS upload failed

- Kiểm tra `PINATA_JWT` trong `.env.local`
- Kiểm tra JWT format (phải bắt đầu bằng `eyJ`)
- Restart server sau khi thêm env vars

### R2 upload failed

- Kiểm tra đủ 5 biến R2 trong `.env.local`
- Kiểm tra API token có quyền Object Read & Write
- Kiểm tra bucket name đúng

### Audio không play được

- Kiểm tra Public Development URL đã enable
- Kiểm tra CORS policy (nếu dùng R2)
- Thử refresh page

---

# Links

- Pinata Dashboard: https://app.pinata.cloud/
- Pinata API Keys: https://app.pinata.cloud/developers/api-keys
- Cloudflare R2: https://dash.cloudflare.com/?to=/:account/r2
- IPFS Public Gateway: https://ipfs.io/
