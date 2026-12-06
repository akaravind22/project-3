const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

async function main() {
  console.log("--------------------------------------------------");
  console.log("Deploying MyToken (Decode Token - DCT)...");
  console.log("--------------------------------------------------");

  // 1. Get the deployer account from Hardhat
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer address:", deployer.address);

  const ethBalance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Deployer ETH balance:", hre.ethers.formatEther(ethBalance), "ETH");

  // 2. Deploy MyToken.sol
  const MyToken = await hre.ethers.getContractFactory("MyToken");
  const token = await MyToken.deploy();

  // 3. Wait for deployment confirmation on the blockchain
  await token.waitForDeployment();

  // 4. Display the deployed contract address
  const contractAddress = await token.getAddress();
  console.log("MyToken deployed to:", contractAddress);

  // 5. Display the deployer's token balance
  const decimals = await token.decimals();
  const rawBalance = await token.balanceOf(deployer.address);
  const formattedBalance = hre.ethers.formatUnits(rawBalance, decimals);
  console.log(`Deployer DCT balance: ${formattedBalance} DCT`);

  // 6. Save the contract address and ABI so the React frontend can use them
  const artifact = await hre.artifacts.readArtifact("MyToken");
  const network = await hre.ethers.provider.getNetwork();

  const contractData = {
    address: contractAddress,
    chainId: Number(network.chainId),
    networkName: hre.network.name,
    tokenName: await token.name(),
    tokenSymbol: await token.symbol(),
    decimals: Number(decimals),
    abi: artifact.abi,
  };

  const frontendDir = path.join(__dirname, "..", "frontend", "src");
  if (!fs.existsSync(frontendDir)) {
    fs.mkdirSync(frontendDir, { recursive: true });
  }

  const outputPath = path.join(frontendDir, "contractData.json");
  fs.writeFileSync(outputPath, JSON.stringify(contractData, null, 2));

  console.log("Saved contract address & ABI to:", outputPath);
  console.log("--------------------------------------------------");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Deployment failed:", error);
    process.exit(1);
  });
