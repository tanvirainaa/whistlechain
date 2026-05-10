const { ethers, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("\n========================================");
  console.log("     WhistleChain — Deploy Script       ");
  console.log("========================================\n");

  const [deployer, auditor1] = await ethers.getSigners();
  console.log("Network  :", network.name);
  console.log("Deployer :", deployer.address);
  
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Balance  :", ethers.formatEther(balance), "ETH\n");

  console.log("Deploying WhistleChain...");
  const WhistleChain = await ethers.getContractFactory("WhistleChain");
  const contract = await WhistleChain.deploy(deployer.address);
  await contract.waitForDeployment();
  
  const contractAddress = await contract.getAddress();
  const deployTx = contract.deploymentTransaction();
  const receipt = await deployTx.wait();

  console.log("\n✅  Contract deployed!");
  console.log("    Address  :", contractAddress);
  console.log("    Tx hash  :", deployTx.hash);
  console.log("    Block    :", receipt.blockNumber);
  console.log("    Gas used :", receipt.gasUsed.toString());

  console.log("\nAdding deployer as auditor...");
  const addTx = await contract.addAuditor(deployer.address);
  await addTx.wait();
  console.log("✅  Deployer is now an auditor");

  if (auditor1) {
    try {
      const addTx2 = await contract.addAuditor(auditor1.address);
      await addTx2.wait();
      console.log("✅  Auditor1 added:", auditor1.address);
    } catch {}
  }

  // ── Read ABI from compiled artifact ──
  const artifactPath = path.join(__dirname, "..", "artifacts", "contracts", "WhistleChain.sol", "WhistleChain.json");
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));

  const deploymentInfo = {
    contractAddress,
    deployerAddress: deployer.address,
    deployedAt: receipt.blockNumber,
    txHash: deployTx.hash,
    gasUsed: receipt.gasUsed.toString(),
    network: network.name,
    chainId: (await ethers.provider.getNetwork()).chainId.toString(),
    abi: artifact.abi,
    deployedTimestamp: new Date().toISOString(),
  };

  // ── Save to blockchain/deployments/ ──
  const deploymentDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentDir)) fs.mkdirSync(deploymentDir, { recursive: true });
  
  const networkFileName = network.name === "hardhat" ? "localhost" : network.name;
  const outputPath = path.join(deploymentDir, `${networkFileName}.json`);
  fs.writeFileSync(outputPath, JSON.stringify(deploymentInfo, null, 2));
  console.log(`\n📄  Saved → blockchain/deployments/${networkFileName}.json`);

  // ── Also copy to frontend/public/deployments/ ──
  const frontendDir = path.join(__dirname, "..", "..", "frontend", "public", "deployments");
  if (!fs.existsSync(frontendDir)) fs.mkdirSync(frontendDir, { recursive: true });
  
  fs.writeFileSync(path.join(frontendDir, `${networkFileName}.json`), JSON.stringify(deploymentInfo, null, 2));
  console.log(`📄  Saved → frontend/public/deployments/${networkFileName}.json`);

  console.log("\n========================================");
  console.log("  Contract :", contractAddress);
  console.log("  Network  :", networkFileName);
  console.log("  Chain ID :", deploymentInfo.chainId);
  console.log("  Gas used :", receipt.gasUsed.toString());
  console.log("========================================\n");
}

main()
  .then(() => process.exit(0))
  .catch((err) => { 
    console.error("\n❌  Deployment failed:", err.message); 
    process.exit(1); 
  });