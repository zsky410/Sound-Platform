"use client";

import { useActiveAccount, useReadContract } from "thirdweb/react";
import { contract } from "@/lib/contract";

export type LicenseType = "NONE" | "PERSONAL" | "COMMERCIAL";

// Constants
export const DEMO_DURATION_SECONDS = 20;

/**
 * Hook to check user's permissions for a specific song
 * @param songId - The song ID to check permissions for
 * @param creatorAddress - Optional creator address for quick check
 */
export function useSongPermissions(
  songId: bigint | null,
  creatorAddress?: string
) {
  const account = useActiveAccount();
  const userAddress = account?.address ?? "0x0000000000000000000000000000000000000000";

  // Check if user is the creator (quick local check)
  const isCreator = creatorAddress
    ? account?.address?.toLowerCase() === creatorAddress.toLowerCase()
    : false;

  // Get license type from contract
  const { data: licenseTypeRaw } = useReadContract({
    contract,
    method: "getUserLicenseType",
    params: songId !== null ? [songId, userAddress] : undefined,
  });

  // Parse license type (0=NONE, 1=PERSONAL, 2=COMMERCIAL)
  const licenseTypeNumber = licenseTypeRaw !== undefined ? Number(licenseTypeRaw) : 0;

  // Determine license type string
  let licenseType: LicenseType = "NONE";
  if (isCreator || licenseTypeNumber === 2) {
    licenseType = "COMMERCIAL";
  } else if (licenseTypeNumber === 1) {
    licenseType = "PERSONAL";
  }

  // Determine permissions based on license type
  const hasLicense = licenseType !== "NONE";

  return {
    // License info
    licenseType,
    isCreator,
    hasLicense,

    // Permissions
    canListenDemo: true, // Everyone can listen to demo (20s)
    canListenFull: hasLicense || isCreator,
    canDownload: hasLicense || isCreator,
    canCommercialUse: licenseType === "COMMERCIAL",

    // Demo info
    demoDurationSeconds: DEMO_DURATION_SECONDS,
    isDemoMode: !hasLicense && !isCreator,
  };
}

/**
 * Check permissions for multiple songs at once (for performance)
 * Uses the purchasedSongIds from the parent component
 */
export function useBulkSongPermissions(
  purchasedSongIds: Set<string>,
  createdSongIds: Set<string>
) {
  const account = useActiveAccount();

  const checkPermission = (songId: string, creatorAddress?: string) => {
    const isCreator = creatorAddress
      ? account?.address?.toLowerCase() === creatorAddress.toLowerCase()
      : createdSongIds.has(songId);

    const hasPurchased = purchasedSongIds.has(songId);
    const hasLicense = hasPurchased || isCreator;

    let licenseType: LicenseType = "NONE";
    if (isCreator || hasPurchased) {
      licenseType = "COMMERCIAL"; // All purchases are commercial license
    }

    return {
      licenseType,
      isCreator,
      hasLicense,
      canListenDemo: true,
      canListenFull: hasLicense,
      canDownload: hasLicense,
      canCommercialUse: licenseType === "COMMERCIAL",
      demoDurationSeconds: DEMO_DURATION_SECONDS,
      isDemoMode: !hasLicense,
    };
  };

  return { checkPermission };
}

