import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

export const runtime = "nodejs";

// ============================================
// IPFS Upload (Primary) - Pinata
// Uses Pinata for upload, ipfs.io public gateway for reading (CORS-friendly)
// ============================================
async function uploadToIPFS(
  file: Blob,
  fileName: string
): Promise<{ success: true; url: string; cid: string } | { success: false; error: string }> {
  const pinataJwt = process.env.PINATA_JWT;
  const pinataGateway = process.env.PINATA_GATEWAY_URL;

  if (!pinataJwt) {
    return {
      success: false,
      error: "PINATA_JWT not configured. Get it from https://app.pinata.cloud/developers/api-keys",
    };
  }

  if (!pinataGateway) {
    return {
      success: false,
      error: "PINATA_GATEWAY_URL not configured. Get it from https://app.pinata.cloud/gateway",
    };
  }

  try {
    // Create form data for Pinata
    const formData = new FormData();
    formData.append("file", file, fileName);

    // Add metadata
    const metadata = JSON.stringify({ name: fileName });
    formData.append("pinataMetadata", metadata);

    // Upload to Pinata
    const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${pinataJwt}`,
      },
      body: formData as unknown as BodyInit,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Pinata IPFS error:", response.status, errorText);
      return {
        success: false,
        error: `Pinata upload failed: ${response.status} ${errorText}`,
      };
    }

    const result = (await response.json()) as { IpfsHash: string };
    const cid = result.IpfsHash;

    if (!cid) {
      return { success: false, error: "No CID returned from Pinata" };
    }

    // Use Pinata dedicated gateway for faster & more reliable access
    const url = `https://${pinataGateway}/ipfs/${cid}`;

    console.log(`IPFS upload success: CID=${cid}, URL=${url}`);
    return { success: true, url, cid };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error("IPFS upload error:", err);
    return { success: false, error: errorMessage };
  }
}

// ============================================
// R2 Upload (Backup) - Cloudflare
// ============================================
function getR2Client() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "Missing R2 credentials. Please set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY in .env.local"
    );
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

async function uploadToR2(
  file: Blob,
  fileName: string
): Promise<{ success: true; url: string } | { success: false; error: string }> {
  const bucketName = process.env.R2_BUCKET_NAME;
  const publicUrl = process.env.R2_PUBLIC_URL;

  if (!bucketName || !publicUrl) {
    return {
      success: false,
      error: "R2_BUCKET_NAME or R2_PUBLIC_URL not configured",
    };
  }

  try {
    const client = getR2Client();

    // Generate unique filename
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 8);
    const extension = fileName.split(".").pop() || "";
    const key = `uploads/${timestamp}-${randomId}.${extension}`;

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Upload to R2
    await client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: buffer,
        ContentType: file.type || "application/octet-stream",
      })
    );

    const url = `${publicUrl}/${key}`;
    console.log(`R2 upload success: ${url}`);
    return { success: true, url };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error("R2 upload error:", err);
    return { success: false, error: errorMessage };
  }
}

// ============================================
// Main Upload Handler
// ============================================
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: "Missing file" }, { status: 400 });
    }

    const fileName = file instanceof File ? file.name : "upload";

    // Try IPFS (Pinata) first (primary storage)
    const ipfsResult = await uploadToIPFS(file, fileName);

    if (ipfsResult.success) {
      // Also upload to R2 as backup (async, don't wait)
      uploadToR2(file, fileName).catch((err) => {
        console.error("R2 backup upload failed:", err);
      });

      return NextResponse.json({
        url: ipfsResult.url,
        cid: ipfsResult.cid,
        storage: "ipfs",
      });
    }

    // IPFS failed, fallback to R2
    console.warn("IPFS upload failed, falling back to R2:", ipfsResult.error);

    const r2Result = await uploadToR2(file, fileName);

    if (r2Result.success) {
      return NextResponse.json({
        url: r2Result.url,
        storage: "r2",
      });
    }

    // Both failed
    return NextResponse.json(
      {
        error: `Upload failed. IPFS: ${ipfsResult.error}. R2: ${r2Result.error}`,
      },
      { status: 500 }
    );
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: errorMessage || "Internal server error" },
      { status: 500 }
    );
  }
}
