# 🚀 Storage Setup Guide

Hướng dẫn setup storage cho Music Platform.

## Kiến trúc

```
Upload → IPFS (Infura) [Primary] → ipfs.io gateway
              ↓ (backup)
         Cloudflare R2 [Backup] → pub-xxx.r2.dev
```

- **IPFS (Infura)**: Primary storage - decentralized, blockchain-native
- **Cloudflare R2**: Backup storage - fast, reliable fallback

---

# Part 1: Infura IPFS Setup (Primary)

## Ưu điểm IPFS

- ✅ **Decentralized**: Lưu trữ phân tán
- ✅ **Content-addressed**: CID không thay đổi
- ✅ **Blockchain-native**: Phù hợp với Web3
- ✅ **Free tier**: 5GB storage

## Bước 1: Tạo Infura Account

1. Vào: https://infura.io/
2. Click **"Sign Up"** (miễn phí)
3. Xác nhận email

## Bước 2: Tạo IPFS Project

1. Đăng nhập Infura Dashboard
2. Click **"Create New API Key"**
3. Chọn **"IPFS"** network
4. Đặt tên: `music-platform`
5. Click **"Create"**

## Bước 3: Lấy Credentials

1. Vào project vừa tạo
2. Copy:
   - **API Key** (Project ID)
   - **API Key Secret** (Project Secret)

## Bước 4: Thêm vào `.env.local`

```env
# Infura IPFS Configuration (Primary)
INFURA_IPFS_PROJECT_ID=your-project-id-here
INFURA_IPFS_PROJECT_SECRET=your-project-secret-here
```

---

# Part 2: Cloudflare R2 Setup (Backup)

## Ưu điểm R2

- ✅ **Free tier rộng rãi**: 10GB storage, 1M operations/tháng
- ✅ **Không phí egress**: Không tính phí khi download
- ✅ **CORS configurable**: Không bị block như IPFS gateways
- ✅ **Tốc độ cao**: Edge network toàn cầu
- ✅ **S3 compatible**: Dễ dàng migrate

## Bước 5: Tạo Cloudflare Account

1. Vào: https://dash.cloudflare.com/sign-up
2. Đăng ký tài khoản (miễn phí)

## Bước 6: Tạo R2 Bucket

1. Đăng nhập Cloudflare Dashboard
2. Chọn **R2** từ sidebar (hoặc vào https://dash.cloudflare.com/?to=/:account/r2)
3. Click **Create bucket**
4. Đặt tên bucket: `music-platform` (hoặc tên khác)
5. Chọn region (auto là tốt nhất)
6. Click **Create bucket**

## Bước 7: Enable Public Development URL

1. Vào bucket vừa tạo
2. Chọn tab **Settings**
3. Trong sidebar trái, tìm **"Public Development URL"**
4. Click **"Enable"**
5. Copy URL (dạng: `https://pub-xxxx.r2.dev`)

## Bước 8: Tạo API Token

1. Vào: https://dash.cloudflare.com/?to=/:account/r2/api-tokens
2. Click **Create API Token**
3. Chọn **Object Read & Write** permission
4. Chọn bucket: `music-platform`
5. Click **Create API Token**
6. Copy các giá trị:
   - **Access Key ID**
   - **Secret Access Key**

## Bước 9: Lấy Account ID

1. Vào: https://dash.cloudflare.com/
2. Chọn tài khoản của bạn
3. Scroll xuống **API** section ở sidebar phải
4. Copy **Account ID**

## Bước 10: Cấu hình .env.local (R2)

Thêm vào file `frontend/.env.local`:

```env
# Cloudflare R2 Configuration (Backup)
R2_ACCOUNT_ID=your-account-id-here
R2_ACCESS_KEY_ID=your-access-key-id-here
R2_SECRET_ACCESS_KEY=your-secret-access-key-here
R2_BUCKET_NAME=music-platform
R2_PUBLIC_URL=https://pub-xxxx.r2.dev
```

**Lưu ý**: Thay thế các giá trị bằng thông tin thực của bạn.

---

# Part 3: Test & Verify

## Bước 11: Cấu hình CORS (Tùy chọn)

Nếu gặp CORS issues, cấu hình CORS cho bucket:

1. Vào bucket → Settings
2. Scroll đến **CORS Policy**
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
   - Nếu IPFS thành công: `https://ipfs.io/ipfs/Qm...`
   - Nếu fallback R2: `https://pub-xxxx.r2.dev/uploads/...`
4. Click play → Audio phải chạy được ✅

## Cách hoạt động

1. **Upload**: File được upload lên **IPFS (Infura)** trước
2. **Backup**: Đồng thời upload lên **R2** làm backup
3. **Fallback**: Nếu IPFS fail → tự động dùng R2
4. **URL**: Trả về URL từ storage thành công

## Troubleshooting

### Lỗi "Missing R2 credentials"

- Kiểm tra `.env.local` có đủ 5 biến: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL`
- Restart server sau khi thêm env vars

### Lỗi "AccessDenied"

- Kiểm tra API token có quyền `Object Read & Write`
- Kiểm tra bucket name đúng

### Audio không play được

- Kiểm tra Public Access đã được bật
- Kiểm tra CORS policy đã được cấu hình

## Chi phí

### Free tier (luôn miễn phí):

- 10 GB storage/tháng
- 1 million Class A operations/tháng (PUT, POST, LIST)
- 10 million Class B operations/tháng (GET, HEAD)
- **Không tính phí egress** (bandwidth)

### Paid (nếu vượt free tier):

- $0.015/GB/tháng (storage)
- $4.50/million Class A operations
- $0.36/million Class B operations

## Links

- Cloudflare R2 Dashboard: https://dash.cloudflare.com/?to=/:account/r2
- R2 Documentation: https://developers.cloudflare.com/r2/
- R2 Pricing: https://developers.cloudflare.com/r2/pricing/
