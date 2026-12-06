// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

// Import OpenZeppelin's audited, battle-tested ERC-20 implementation.
// It provides balanceOf, transfer, totalSupply, approve, allowance, transferFrom,
// and emits standard Transfer and Approval events while enforcing zero-address
// and sufficient-balance checks.
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MyToken (Decode Token - DCT)
 * @dev Beginner-friendly ERC-20 Token contract for the Decode Token Wallet project.
 *      All token balances and transfers are stored and enforced directly on the blockchain.
 */
contract MyToken is ERC20 {
    /// @notice Initial supply: 1,000,000 tokens scaled by 18 decimal places.
    uint256 public constant INITIAL_SUPPLY = 1_000_000 * (10 ** 18);

    /**
     * @dev Constructor runs once when the contract is deployed to Ethereum.
     *      1. Passes the token name ("Decode Token") and symbol ("DCT") to OpenZeppelin's ERC20.
     *      2. Calls _mint(msg.sender, INITIAL_SUPPLY) to create 1,000,000 DCT tokens
     *         and assign 100% of them to the deployer's wallet address (msg.sender).
     */
    constructor() ERC20("Decode Token", "DCT") {
        _mint(msg.sender, INITIAL_SUPPLY);
    }
}
