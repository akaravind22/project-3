import { ethers } from "ethers";
import contractData from "./contractData.json";

/**
 * Expected local Hardhat network configuration.
 * Hardhat's built-in local node always uses Chain ID 31337 (0x7a69).
 */
export const EXPECTED_CHAIN_ID = 31337;
export const EXPECTED_CHAIN_ID_HEX = "0x7a69";

export const HARDHAT_NETWORK_PARAMS = {
  chainId: EXPECTED_CHAIN_ID_HEX,
  chainName: "Hardhat Local",
  nativeCurrency: {
    name: "Ether",
    symbol: "ETH",
    decimals: 18,
  },
  rpcUrls: ["http://127.0.0.1:8545"],
};

/**
 * Checks whether MetaMask (window.ethereum) is installed in the browser.
 */
export function isMetaMaskInstalled() {
  return typeof window !== "undefined" && typeof window.ethereum !== "undefined";
}

/**
 * Creates an Ethers v6 BrowserProvider connected to MetaMask.
 */
function getBrowserProvider() {
  if (!isMetaMaskInstalled()) {
    throw new Error(
      "MetaMask is not installed. Please install the MetaMask browser extension to continue."
    );
  }
  return new ethers.BrowserProvider(window.ethereum);
}

/**
 * Translates low-level Ethers.js, MetaMask, and RPC errors into clear beginner-friendly messages.
 */
export function parseFriendlyError(error) {
  if (!error) {
    return "An unknown error occurred.";
  }

  const message = error.shortMessage || error.reason || error.message || "";
  const lower = message.toLowerCase();

  // User clicked "Reject" in MetaMask
  if (
    error.code === "ACTION_REJECTED" ||
    error.code === 4001 ||
    error?.info?.error?.code === 4001 ||
    lower.includes("user rejected") ||
    lower.includes("user denied")
  ) {
    return "Transaction or connection request was rejected in MetaMask.";
  }

  // MetaMask pending request already open
  if (error.code === -32002 || lower.includes("already processing")) {
    return "A MetaMask request is already pending. Please open MetaMask and respond to it.";
  }

  // Local Hardhat node unreachable / RPC connection failure
  if (
    lower.includes("could not coalesce error") ||
    lower.includes("failed to fetch") ||
    lower.includes("network error") ||
    lower.includes("econnrefused") ||
    lower.includes("missing response") ||
    error.code === "NETWORK_ERROR"
  ) {
    return "Unable to reach the local Hardhat RPC node (http://127.0.0.1:8545). Ensure `npx hardhat node` is running.";
  }

  // OpenZeppelin ERC-20 custom error names or revert messages
  if (lower.includes("erc20insufficientbalance")) {
    return "Insufficient DCT token balance for this transfer.";
  }
  if (lower.includes("erc20invalidreceiver")) {
    return "Invalid receiver address (transfers to the zero address are rejected).";
  }

  // Contract not deployed / BAD_DATA
  if (error.code === "BAD_DATA" || lower.includes("could not decode result data")) {
    return "Smart contract not found at the configured address on this network. Re-deploy with `npx hardhat run scripts/deploy.js --network localhost`.";
  }

  return message || "Transaction failed. Please check MetaMask and the local Hardhat node.";
}

/**
 * Ensures MetaMask is connected to the expected Hardhat Local network (Chain ID 31337).
 */
export async function verifyNetwork(provider) {
  let network;
  try {
    network = await provider.getNetwork();
  } catch (error) {
    throw new Error(parseFriendlyError(error));
  }

  const currentChainId = Number(network.chainId);
  if (currentChainId !== EXPECTED_CHAIN_ID) {
    throw new Error(
      `Wrong network detected (Chain ID ${currentChainId}). Please switch MetaMask to Hardhat Local (Chain ID ${EXPECTED_CHAIN_ID}).`
    );
  }
  return currentChainId;
}

/**
 * Prompts MetaMask to switch to (or add) the local Hardhat network.
 */
export async function switchToHardhatNetwork() {
  if (!isMetaMaskInstalled()) {
    throw new Error("MetaMask is not installed.");
  }

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: EXPECTED_CHAIN_ID_HEX }],
    });
  } catch (switchError) {
    // Error code 4902 means the network hasn't been added to MetaMask yet
    if (switchError.code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [HARDHAT_NETWORK_PARAMS],
      });
    } else {
      throw new Error(parseFriendlyError(switchError));
    }
  }
}

/**
 * Validates that contractData.json has an address + ABI and that bytecode exists on-chain.
 */
async function ensureDeployedContract(provider) {
  if (!contractData || !contractData.address || !ethers.isAddress(contractData.address)) {
    throw new Error(
      "Contract address is missing. Run `npx hardhat run scripts/deploy.js --network localhost` to deploy MyToken."
    );
  }

  if (!Array.isArray(contractData.abi) || contractData.abi.length === 0) {
    throw new Error("Contract ABI is missing in frontend/src/contractData.json.");
  }

  let code;
  try {
    code = await provider.getCode(contractData.address);
  } catch (error) {
    throw new Error(parseFriendlyError(error));
  }

  if (!code || code === "0x" || code === "0x0") {
    throw new Error(
      `No smart contract is deployed at ${contractData.address} on this network. If you restarted Hardhat node, please re-run the deploy script.`
    );
  }
}

/**
 * 1. connectWallet()
 * Requests MetaMask wallet access, verifies the network, and returns wallet details.
 */
export async function connectWallet() {
  const provider = getBrowserProvider();

  try {
    await provider.send("eth_requestAccounts", []);
  } catch (error) {
    throw new Error(parseFriendlyError(error));
  }

  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  const network = await provider.getNetwork();
  const chainId = Number(network.chainId);

  return {
    address,
    chainId,
    isCorrectNetwork: chainId === EXPECTED_CHAIN_ID,
  };
}

/**
 * Reads currently connected wallet without prompting the user popup (used on page load).
 */
export async function getConnectedWallet() {
  if (!isMetaMaskInstalled()) {
    return null;
  }

  const provider = getBrowserProvider();
  const accounts = await provider.send("eth_accounts", []);
  if (!accounts || accounts.length === 0) {
    return null;
  }

  const network = await provider.getNetwork();
  const chainId = Number(network.chainId);

  return {
    address: ethers.getAddress(accounts[0]),
    chainId,
    isCorrectNetwork: chainId === EXPECTED_CHAIN_ID,
  };
}

/**
 * 2. getTokenContract()
 * Connects to the deployed MyToken smart contract using the MetaMask provider/signer.
 * @param {boolean} withSigner - Pass true when sending transactions (write), false for read-only calls.
 */
export async function getTokenContract(withSigner = false) {
  const provider = getBrowserProvider();
  await verifyNetwork(provider);
  await ensureDeployedContract(provider);

  if (withSigner) {
    const signer = await provider.getSigner();
    return new ethers.Contract(contractData.address, contractData.abi, signer);
  }

  return new ethers.Contract(contractData.address, contractData.abi, provider);
}

/**
 * Returns static/configured contract metadata for UI display.
 */
export function getConfiguredContractAddress() {
  return contractData?.address || "";
}

/**
 * 3. getTokenBalance(address)
 * Reads the on-chain ERC-20 balance of `address` using balanceOf().
 * Returns BigInt raw balance plus formatted string via ethers.formatUnits().
 */
export async function getTokenBalance(address) {
  if (!address || !ethers.isAddress(address)) {
    throw new Error("A valid Ethereum wallet address is required to read balance.");
  }

  const contract = await getTokenContract(false);
  const decimals = Number(await contract.decimals());
  const rawBalance = await contract.balanceOf(address); // BigInt

  return {
    raw: rawBalance,
    decimals,
    formatted: formatTokenAmount(rawBalance, decimals),
  };
}

/**
 * 5. getTotalSupply()
 * Reads totalSupply() from the smart contract as BigInt + formatted string.
 */
export async function getTotalSupply() {
  const contract = await getTokenContract(false);
  const decimals = Number(await contract.decimals());
  const rawSupply = await contract.totalSupply(); // BigInt

  return {
    raw: rawSupply,
    decimals,
    formatted: formatTokenAmount(rawSupply, decimals),
  };
}

/**
 * 6. getTokenDecimals()
 * Reads token decimals, name, and symbol directly from the smart contract.
 */
export async function getTokenDecimals() {
  const contract = await getTokenContract(false);
  const decimals = await contract.decimals();
  return Number(decimals);
}

/**
 * Reads full token metadata directly from the smart contract.
 */
export async function getTokenMetadata() {
  const contract = await getTokenContract(false);
  const [name, symbol, decimals, totalSupply] = await Promise.all([
    contract.name(),
    contract.symbol(),
    contract.decimals(),
    contract.totalSupply(),
  ]);

  const decimalNumber = Number(decimals);
  return {
    name,
    symbol,
    decimals: decimalNumber,
    totalSupplyRaw: totalSupply,
    totalSupplyFormatted: formatTokenAmount(totalSupply, decimalNumber),
    contractAddress: await contract.getAddress(),
  };
}

/**
 * IPO INPUT PHASE VALIDATOR
 * Validates receiver address and transfer amount strictly without floating-point math.
 */
export function validateTransferInputs({
  senderAddress,
  receiverAddress,
  amountInput,
  balanceRaw,
  decimals = 18,
}) {
  const errors = {};

  if (!senderAddress || !ethers.isAddress(senderAddress)) {
    errors.wallet = "Please connect your MetaMask wallet first.";
  }

  const trimmedReceiver = (receiverAddress || "").trim();
  if (!trimmedReceiver) {
    errors.receiver = "Receiver wallet address is required.";
  } else if (!ethers.isAddress(trimmedReceiver)) {
    errors.receiver = "Invalid Ethereum address format (must be a 42-character 0x... address).";
  } else if (ethers.getAddress(trimmedReceiver) === ethers.ZeroAddress) {
    errors.receiver = "Transfers to the zero address (0x0000...0000) are not allowed.";
  }

  const trimmedAmount = (amountInput ?? "").toString().trim();
  let parsedAmount = null;

  if (!trimmedAmount) {
    errors.amount = "Token amount is required.";
  } else if (trimmedAmount.startsWith("-")) {
    errors.amount = "Token amount cannot be negative.";
  } else if (!/^\d+(\.\d+)?$/.test(trimmedAmount)) {
    errors.amount = "Enter a valid positive numeric amount (e.g., 25 or 12.5).";
  } else {
    const fractionalPart = trimmedAmount.split(".")[1] || "";
    if (fractionalPart.length > decimals) {
      errors.amount = `Maximum ${decimals} decimal places allowed for DCT.`;
    } else {
      try {
        parsedAmount = ethers.parseUnits(trimmedAmount, decimals);
        if (parsedAmount <= 0n) {
          errors.amount = "Transfer amount must be greater than zero.";
        } else if (typeof balanceRaw === "bigint" && parsedAmount > balanceRaw) {
          errors.amount = `Insufficient balance. Available: ${formatTokenAmount(
            balanceRaw,
            decimals
          )} DCT.`;
        }
      } catch {
        errors.amount = "Invalid token amount precision.";
      }
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    parsedAmount,
    normalizedReceiver:
      !errors.receiver && trimmedReceiver ? ethers.getAddress(trimmedReceiver) : "",
    trimmedAmount,
  };
}

/**
 * 4. transferTokens(receiver, amount, callbacks)
 * Executes the IPO Process & Output blockchain steps:
 *  - Converts amount with ethers.parseUnits()
 *  - Connects to contract with MetaMask signer
 *  - Verifies on-chain balanceOf()
 *  - Calls ERC-20 transfer(receiver, amount)
 *  - Waits for transaction confirmation (tx.wait())
 *  - Returns updated sender and receiver balances
 */
export async function transferTokens(receiver, amount, callbacks = {}) {
  const { onSubmitted } = callbacks;

  const contract = await getTokenContract(true);
  const signer = contract.runner;
  const senderAddress = await signer.getAddress();
  const decimals = Number(await contract.decimals());
  const senderBalanceBefore = await contract.balanceOf(senderAddress);

  // Re-validate inputs against live on-chain balance before sending transaction
  const validation = validateTransferInputs({
    senderAddress,
    receiverAddress: receiver,
    amountInput: amount,
    balanceRaw: senderBalanceBefore,
    decimals,
  });

  if (!validation.isValid) {
    const firstError =
      validation.errors.wallet ||
      validation.errors.receiver ||
      validation.errors.amount ||
      "Invalid transfer input.";
    throw new Error(firstError);
  }

  try {
    // Send ERC-20 transfer() transaction (opens MetaMask confirmation popup)
    const tx = await contract.transfer(
      validation.normalizedReceiver,
      validation.parsedAmount
    );

    if (typeof onSubmitted === "function") {
      onSubmitted(tx.hash);
    }

    // Wait for the transaction to be mined on the Hardhat blockchain
    const receipt = await tx.wait();

    if (!receipt || receipt.status !== 1) {
      throw new Error("Transaction reverted on-chain.");
    }

    // Read updated sender & receiver balances from the smart contract
    const [senderBalanceAfter, receiverBalanceAfter] = await Promise.all([
      contract.balanceOf(senderAddress),
      contract.balanceOf(validation.normalizedReceiver),
    ]);

    return {
      hash: receipt.hash,
      blockNumber: receipt.blockNumber,
      from: senderAddress,
      to: validation.normalizedReceiver,
      amountRaw: validation.parsedAmount,
      amountFormatted: formatTokenAmount(validation.parsedAmount, decimals),
      senderBalanceRaw: senderBalanceAfter,
      senderBalanceFormatted: formatTokenAmount(senderBalanceAfter, decimals),
      receiverBalanceRaw: receiverBalanceAfter,
      receiverBalanceFormatted: formatTokenAmount(receiverBalanceAfter, decimals),
    };
  } catch (error) {
    throw new Error(parseFriendlyError(error));
  }
}

/**
 * 7. getTransferHistory(address)
 * Queries ERC-20 Transfer events emitted by the currently deployed contract.
 * Filters for events where `address` is either the sender (`from`) or receiver (`to`).
 * Note: This reads events available from the active local contract deployment.
 */
export async function getTransferHistory(address) {
  if (!address || !ethers.isAddress(address)) {
    return [];
  }

  const contract = await getTokenContract(false);
  const decimals = Number(await contract.decimals());
  const normalizedAddress = ethers.getAddress(address);

  // Query outgoing and incoming Transfer events separately, then merge & deduplicate
  const [sentEvents, receivedEvents] = await Promise.all([
    contract.queryFilter(contract.filters.Transfer(normalizedAddress, null), 0, "latest"),
    contract.queryFilter(contract.filters.Transfer(null, normalizedAddress), 0, "latest"),
  ]);

  const seenKeys = new Set();
  const combined = [];

  for (const event of [...sentEvents, ...receivedEvents]) {
    const key = `${event.transactionHash}-${event.index}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const from = ethers.getAddress(event.args.from);
    const to = ethers.getAddress(event.args.to);
    const valueRaw = event.args.value; // BigInt

    let direction = "Received";
    if (from === ethers.ZeroAddress) {
      direction = "Minted";
    } else if (from === normalizedAddress && to === normalizedAddress) {
      direction = "Self";
    } else if (from === normalizedAddress) {
      direction = "Sent";
    }

    combined.push({
      id: key,
      from,
      to,
      amountRaw: valueRaw,
      amountFormatted: formatTokenAmount(valueRaw, decimals),
      txHash: event.transactionHash,
      blockNumber: event.blockNumber,
      logIndex: event.index,
      direction,
      status: "Confirmed",
    });
  }

  // Sort newest first by blockNumber, then logIndex
  combined.sort((a, b) => {
    if (b.blockNumber !== a.blockNumber) {
      return b.blockNumber - a.blockNumber;
    }
    return b.logIndex - a.logIndex;
  });

  return combined;
}

/**
 * Subscribes to live ERC-20 Transfer events on the deployed contract.
 * Returns an async cleanup function to remove the listener.
 */
export async function subscribeToTransfers(onTransferEvent) {
  const contract = await getTokenContract(false);

  const listener = (from, to, value, event) => {
    onTransferEvent({
      from: ethers.getAddress(from),
      to: ethers.getAddress(to),
      value,
      txHash: event?.log?.transactionHash || "",
    });
  };

  await contract.on("Transfer", listener);

  return () => {
    contract.off("Transfer", listener);
  };
}

/**
 * Formats a BigInt token value into a readable decimal string using ethers.formatUnits()
 * without ever converting large blockchain integers into JS Number.
 */
export function formatTokenAmount(rawAmount, decimals = 18) {
  if (rawAmount === null || rawAmount === undefined) {
    return "0";
  }

  const formatted = ethers.formatUnits(rawAmount, decimals);
  const [integerPart, decimalPart = ""] = formatted.split(".");

  // Add thousand-separators to the integer part using string regex (BigInt-safe)
  const groupedInt = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  if (!decimalPart || /^0+$/.test(decimalPart)) {
    return groupedInt;
  }

  // Trim trailing zeros and cap display to 6 decimal places for readability while keeping full precision in raw BigInt
  const trimmedDec = decimalPart.slice(0, 6).replace(/0+$/, "");
  return trimmedDec ? `${groupedInt}.${trimmedDec}` : groupedInt;
}

/**
 * Shortens an Ethereum address for clean UI display: 0x1234...abcd
 */
export function shortenAddress(address) {
  if (!address || address.length < 10) return address || "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
