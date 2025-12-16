import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: "Missing file" }, { status: 400 });
    }

    const pinataJwt = process.env.PINATA_JWT;
    if (!pinataJwt) {
      return NextResponse.json(
        { error: "PINATA_JWT is not configured on the server" },
        { status: 500 },
      );
    }

    const filename = (file as File).name || "upload";

    const pinataForm = new FormData();
    pinataForm.append("file", file, filename);

    const metadata = JSON.stringify({
      name: filename,
    });
    pinataForm.append("pinataMetadata", metadata);

    const res = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${pinataJwt}`,
      },
      body: pinataForm as any,
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("Pinata error:", text);
      return NextResponse.json(
        { error: "Failed to upload to Pinata" },
        { status: 500 },
      );
    }

    const json = (await res.json()) as { IpfsHash: string };
    const url = `https://gateway.pinata.cloud/ipfs/${json.IpfsHash}`;

    return NextResponse.json({ url });
  } catch (err) {
    console.error("Pinata upload error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}


