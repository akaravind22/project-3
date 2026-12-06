import React from "react";
import { EXPECTED_CHAIN_ID, shortenAddress } from "../contract";

/**
 * WalletConnect Component
 * Handles MetaMask detection, connection, network verification, and disconnect/reset UI state.
 */
export default function WalletConnect({
  metaMaskInstalled,
  account,
  chainId,
  isConnected,
  isCorrectNetwork,
  isConnecting,
  onConnect,
  onDisconnect,
  onSwitchNetwork,
}) {
  return (
    <section className="card wallet-card">
      <div className="card-header">
        <div>
          <span className="eyebrow">Wallet Connection</span>
          <h2>MetaMask Account</h2>
        </div>
        <span
          className={`badge ${
            isConnected && isCorrectNetwork
              ? "badge-success"
              : isConnected
              ? "badge-warning"
              : "badge-neutral"
          }`}
        >
          {isConnected
            ? isCorrectNetwork
              ? "Connected"
              : `Chain ID: ${chainId}`
            : "Not Connected"}
        </span>
      </div>

      {!metaMaskInstalled ? (
        <div className="alert alert-error">
          <strong>MetaMask Not Detected:</strong> Please install the MetaMask
          browser extension to connect a wallet and sign ERC-20 transactions.
        </div>
      ) : !isConnected ? (
        <div className="wallet-empty">
          <p className="muted">
            Connect your MetaMask wallet configured for the{" "}
            <strong>Hardhat Local</strong> network (RPC{" "}
            <code>http://127.0.0.1:8545</code>, Chain ID{" "}
            <code>{EXPECTED_CHAIN_ID}</code>).
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onConnect}
            disabled={isConnecting}
          >
            {isConnecting ? "Connecting MetaMask..." : "Connect Wallet"}
          </button>
        </div>
      ) : (
        <div className="wallet-connected">
          <div className="info-grid">
            <div className="info-box">
              <span className="info-label">Connected Wallet Address</span>
              <span className="info-value mono" title={account}>
                {account}
              </span>
              <span className="info-subtext">
                Short: {shortenAddress(account)}
              </span>
            </div>

            <div className="info-box">
              <span className="info-label">Active Network</span>
              <span className="info-value">
                {isCorrectNetwork
                  ? "Hardhat Local"
                  : `Unsupported Network (Chain ID ${chainId})`}
              </span>
              <span className="info-subtext">
                Required Chain ID: {EXPECTED_CHAIN_ID}
              </span>
            </div>
          </div>

          {!isCorrectNetwork && (
            <div className="alert alert-warning">
              <div>
                <strong>Unsupported Network:</strong> Switch MetaMask to Hardhat
                Local (Chain ID {EXPECTED_CHAIN_ID}) to read balances and send
                DCT tokens.
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onSwitchNetwork}
              >
                Switch to Hardhat Local
              </button>
            </div>
          )}

          <div className="wallet-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={onDisconnect}
            >
              Disconnect / Reset UI
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
