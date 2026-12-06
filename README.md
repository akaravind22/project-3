# Decode Token Wallet (DCT) — ERC-20 Token Wallet & Value Transfer System

A full-stack decentralized **ERC-20 Token Wallet & Value Transfer Application** built with **Solidity 0.8.x**, **OpenZeppelin**, **Hardhat**, **Ethers.js v6**, **React**, **Vite**, and **MetaMask**.

> **Disclaimer:** This project runs on a local Hardhat Ethereum test network (`Chain ID: 31337`). Local test tokens (`DCT`) are strictly for learning and demonstration purposes and hold no real-world monetary value.

---

## 1. Project Overview

Decode Token Wallet demonstrates how decentralized token wallets interact directly with Ethereum smart contracts as the single source of truth. Token balances and transfer rules live inside `MyToken.sol` on the blockchain—never in a SQL database or centralized JavaScript state.

## 2. Project Objectives

1. Connect a user's **MetaMask** wallet to a React web interface.
2. Read and display live ERC-20 token balances using `balanceOf()`.
3. Accept and validate receiver Ethereum addresses and transfer amounts.
4. Execute ERC-20 token transfers using `transfer()`.
5. Refresh updated sender and receiver balances after on-chain confirmation.
6. Display confirmed transfer history using ERC-20 `Transfer` events.

## 3. Features

- **OpenZeppelin ERC-20 Smart Contract (`MyToken.sol`)**: Implements Decode Token (`DCT`, 18 decimals, 1,000,000 initial supply minted to the deployer).
- **Strict IPO (Input–Process–Output) Workflow**: Validates inputs before prompting MetaMask, processes via signed blockchain transaction, and updates outputs only after block confirmation.
- **BigInt-Safe Token Math**: Uses `ethers.parseUnits()`, `ethers.formatUnits()`, and JavaScript `BigInt`—zero floating-point rounding bugs.
- **Account & Network Awareness**: Detects MetaMask installation, account switches, chain changes, and unsupported networks with one-click Hardhat Local network switching.
- **Real-Time Event History**: Queries and listens to ERC-20 `Transfer` events emitted by the deployed contract.

## 4. Technology Stack

| Layer | Technology |
| --- | --- |
| Smart Contract | Solidity `0.8.24`, OpenZeppelin Contracts v5 (`ERC20`) |
| Blockchain Tooling | Hardhat, Hardhat Toolbox, Chai, Local Hardhat Network (`31337`) |
| Blockchain Library | Ethers.js v6 (`BrowserProvider`, `Contract`, `parseUnits`, `formatUnits`) |
| Frontend | React 18, Vite, HTML5, CSS3, JavaScript (ES Modules) |
| Wallet | MetaMask Browser Extension |

## 5. Folder Structure

```text
erc20-token-wallet/
├── contracts/
│   └── MyToken.sol                  # ERC-20 smart contract (Decode Token - DCT)
├── scripts/
│   └── deploy.js                    # Deploys MyToken & exports ABI/address to frontend
├── test/
│   └── MyToken.test.js              # 17 Hardhat + Chai smart contract unit tests
├── frontend/
│   ├── public/
│   │   └── token-icon.svg           # Application icon
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx           # App bar, navigation, network & address badge
│   │   │   ├── WalletConnect.jsx    # MetaMask connect/disconnect & network switch
│   │   │   ├── BalanceCard.jsx      # Displays on-chain balanceOf() & token details
│   │   │   ├── TransferForm.jsx     # IPO validation, transfer execution & status
│   │   │   └── TransactionHistory.jsx # ERC-20 Transfer event history table
│   │   ├── App.jsx                  # Main dashboard & wallet event orchestration
│   │   ├── App.css                  # Navy & white financial dashboard styling
│   │   ├── contract.js              # Reusable Ethers.js v6 contract helper functions
│   │   ├── contractData.json        # Auto-generated deployed contract address & ABI
│   │   └── main.jsx                 # React application entry point
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── hardhat.config.js
├── package.json
├── .gitignore
└── README.md
```

## 6. ERC-20 Token Standard Explanation

ERC-20 is the standard Ethereum interface for fungible tokens—meaning every `1 DCT` is identical and interchangeable with any other `1 DCT`. Every compliant ERC-20 contract tracks balances in a mapping (`address => uint256`) on the blockchain and exposes standard functions (`totalSupply`, `balanceOf`, `transfer`, `approve`, `allowance`, `transferFrom`) plus standard events (`Transfer`, `Approval`).

Because `MyToken.sol` inherits OpenZeppelin's `ERC20` contract, all arithmetic overflow checks (Solidity `0.8.x`), zero-address protections, and balance checks are enforced on-chain even if someone bypasses the frontend.

## 7. IPO (Input–Process–Output) Architecture

### A. Input Phase
- Collects **sender address** from MetaMask, plus **receiver address** and **token amount** from `TransferForm.jsx`.
- Validates:
  - MetaMask wallet is connected and on Chain ID `31337`.
  - Receiver address passes `ethers.isAddress()` and is not the zero address (`0x0000...0000`).
  - Amount is non-empty, strictly positive (`> 0`), within 18 decimals, and `<= senderBalance` using `BigInt`.

### B. Process Phase
- Converts the user input string to base units (`wei` equivalent) via `ethers.parseUnits(amount, 18)`.
- Connects to `MyToken` with the MetaMask `signer` (`provider.getSigner()`).
- Reads live `balanceOf(sender)` on-chain and sends `contract.transfer(receiver, parsedAmount)`.
- Prompts MetaMask approval and waits for confirmation with `await tx.wait()`.
- Gracefully handles user rejection, revert errors, and RPC errors.

### C. Output Phase
- Runs **only after** `tx.wait()` confirms `receipt.status === 1`.
- Displays the confirmed transaction hash.
- Refreshes both sender and receiver balances from `balanceOf()`.
- Updates the transfer history list via ERC-20 `Transfer` events.

## 8. Smart Contract Functions (`MyToken.sol`)

| Function | Description |
| --- | --- |
| `constructor()` | Sets name `"Decode Token"`, symbol `"DCT"`, and mints `1,000,000 * 10^18` tokens to `msg.sender`. |
| `balanceOf(address account)` | Returns the token balance of `account`. |
| `transfer(address to, uint256 amount)` | Transfers `amount` from caller to `to`, validates non-zero receiver & balance, emits `Transfer`. |
| `totalSupply()` | Returns `1,000,000 * 10^18` total supply. |
| `approve(address spender, uint256 amount)` | Approves `spender` to spend up to `amount` on caller's behalf. |
| `allowance(address owner, address spender)` | Returns remaining approved allowance. |
| `transferFrom(address from, address to, uint256 amount)` | Transfers tokens using an approved allowance and decreases remaining allowance. |

## 9. Installation & Execution (Windows CMD / PowerShell)

### Step 1: Check Node.js and npm
```powershell
node -v
npm -v
```

### Step 2: Install Smart Contract Dependencies
```powershell
cd erc20-token-wallet
npm install
```

### Step 3: Compile the Solidity Smart Contract
```powershell
npx hardhat compile
```

### Step 4: Run Smart Contract Tests
```powershell
npx hardhat test
```

### Step 5: Start the Local Hardhat Blockchain Node (Terminal 1)
Keep this terminal running:
```powershell
npx hardhat node
```
This starts a local JSON-RPC server at `http://127.0.0.1:8545` (Chain ID `31337`) and prints 20 test accounts with `10,000 ETH` each.

### Step 6: Deploy `MyToken.sol` to Localhost (Terminal 2)
```powershell
cd erc20-token-wallet
npx hardhat run scripts/deploy.js --network localhost
```
This deploys `MyToken` and automatically saves the deployed contract address and ABI to `frontend/src/contractData.json`.

### Step 7: Install Frontend Dependencies & Start React App
```powershell
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite (typically `http://localhost:5173`).

## 10. Hardhat Configuration (`hardhat.config.js`)

- **Solidity Compiler**: `0.8.24` with optimizer enabled (`runs: 200`).
- **Networks**:
  - `hardhat`: In-memory network (`chainId: 31337`) for unit tests.
  - `localhost`: Persistent local node at `http://127.0.0.1:8545` (`chainId: 31337`).

## 11. MetaMask Local Network Setup

1. Open MetaMask → **Networks** → **Add a network manually**:
   - **Network Name:** `Hardhat Local`
   - **New RPC URL:** `http://127.0.0.1:8545`
   - **Chain ID:** `31337`
   - **Currency Symbol:** `ETH`
2. **Import a Local Hardhat Test Account**:
   - Copy **Account #0**'s private key from the `npx hardhat node` terminal (Account #0 is the deployer and holds all `1,000,000 DCT`).
   - In MetaMask → Account selector → **Add account or hardware wallet** → **Import account** → paste the local private key.
   - *(Optional)* Import **Account #1**'s private key to easily test sending tokens between two wallets.
   - **Security Warning:** Never use real wallet private keys or send real funds to Hardhat test addresses.

## 12. Sample Transfer Workflow

1. Connect **Account #0** (`0xf39F...2266`) in the Decode Token Wallet dashboard.
2. Verify **Available Token Balance** shows `1,000,000 DCT`.
3. Paste **Account #1** (`0x70997970C51812dc3A010C7d01b50e0d17dc79C8`) into **Receiver Ethereum Address**.
4. Enter `250` in **Token Amount (DCT)** and click **Send Tokens**.
5. Approve the transaction inside MetaMask.
6. Wait for confirmation:
   - Transaction hash appears in the green Output card.
   - Sender balance updates to `999,750 DCT`.
   - Receiver balance updates to `250 DCT`.
   - A new `Sent` row appears in **Transfer History**.

## 13. Screenshots

> *(Insert screenshots of the running application here after capturing in your browser)*
>
> - `![Wallet Dashboard Connected](docs/screenshots/dashboard.png)`
> - `![Confirmed Token Transfer](docs/screenshots/transfer-success.png)`
> - `![Transaction History Events](docs/screenshots/history.png)`

## 14. Limitations & Future Enhancements

- **Event Query Scope:** The Transfer History table queries `Transfer` events emitted by the currently deployed contract on your local Hardhat node. It is a simple local demonstration and not a persistent multi-chain historical indexer.
- **Ephemeral Local State:** Stopping `npx hardhat node` resets local blockchain state; restart the node and re-run `npx hardhat run scripts/deploy.js --network localhost` to redeploy.
- **Future Enhancements:**
  - Add UI support for `approve()` and `transferFrom()` allowance management.
  - Add ENS name resolution and QR code address sharing.
  - Deploy to an Ethereum testnet (e.g., Sepolia) with block explorer links.
