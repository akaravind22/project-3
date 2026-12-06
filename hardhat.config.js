require("@nomicfoundation/hardhat-toolbox");

/**
 * Hardhat Configuration File
 * - Uses Solidity 0.8.24 (compatible with OpenZeppelin Contracts v5.x)
 * - Configures the local Hardhat Ethereum network on chainId 31337
 * - Connects seamlessly with MetaMask at http://127.0.0.1:8545
 */
/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  },
  networks: {
    // Built-in in-memory Hardhat Network used during `npx hardhat test`
    hardhat: {
      chainId: 31337,
    },
    // Persistent local node started via `npx hardhat node`
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337,
    },
  },
};
