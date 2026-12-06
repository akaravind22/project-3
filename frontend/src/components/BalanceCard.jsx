import React from "react";
import { shortenAddress } from "../contract";

/**
 * BalanceCard Component
 * Displays on-chain token metadata and the connected account's live ERC-20 balanceOf() result.
 */
export default function BalanceCard({
  isConnected,
  isCorrectNetwork,
  account,
  tokenMeta,
  balanceFormatted,
  isLoading,
  onRefresh,
}) {
  return (
    <section className="card balance-card">
      <div className="card-header">
        <div>
          <span className="eyebrow">On-Chain Balance</span>
          <h2>
            {tokenMeta.name} ({tokenMeta.symbol})
          </h2>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onRefresh}
          disabled={!isConnected || !isCorrectNetwork || isLoading}
        >
          {isLoading ? "Refreshing..." : "Refresh Balance"}
        </button>
      </div>

      <div className="balance-hero">
        <span className="balance-label">Available Token Balance</span>
        <div className="balance-amount">
          {!isConnected ? (
            <span className="muted-amount">-- {tokenMeta.symbol}</span>
          ) : !isCorrectNetwork ? (
            <span className="muted-amount">Wrong Network</span>
          ) : isLoading ? (
            <span className="muted-amount">Loading...</span>
          ) : (
            <>
              <span>{balanceFormatted}</span>
              <span className="balance-symbol">{tokenMeta.symbol}</span>
            </>
          )}
        </div>
        <p className="balance-source">
          Source of truth: Smart Contract <code>balanceOf(account)</code>
        </p>
      </div>

      <div className="stats-grid">
        <div className="stat-item">
          <span className="stat-label">Token Name</span>
          <span className="stat-value">{tokenMeta.name}</span>
        </div>

        <div className="stat-item">
          <span className="stat-label">Token Symbol</span>
          <span className="stat-value">{tokenMeta.symbol}</span>
        </div>

        <div className="stat-item">
          <span className="stat-label">Token Decimals</span>
          <span className="stat-value">{tokenMeta.decimals}</span>
        </div>

        <div className="stat-item">
          <span className="stat-label">Total Supply</span>
          <span className="stat-value">
            {tokenMeta.totalSupplyFormatted} {tokenMeta.symbol}
          </span>
        </div>

        <div className="stat-item stat-wide">
          <span className="stat-label">Connected Wallet</span>
          <span className="stat-value mono">
            {isConnected && account ? account : "Not connected"}
          </span>
        </div>

        <div className="stat-item stat-wide">
          <span className="stat-label">Token Contract Address</span>
          <span
            className="stat-value mono"
            title={tokenMeta.contractAddress || "Not deployed"}
          >
            {tokenMeta.contractAddress
              ? `${tokenMeta.contractAddress} (${shortenAddress(
                  tokenMeta.contractAddress
                )})`
              : "Not deployed yet"}
          </span>
        </div>
      </div>
    </section>
  );
}
