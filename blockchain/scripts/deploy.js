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


