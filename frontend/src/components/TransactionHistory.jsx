import React from "react";
import { shortenAddress } from "../contract";

/**
 * TransactionHistory Component
 * Displays ERC-20 Transfer events emitted by the currently deployed smart contract.
 */
export default function TransactionHistory({
  isConnected,
  isCorrectNetwork,
  history,
  symbol,
  isLoading,
  onRefresh,
}) {
  return (
    <section className="card history-card" id="history-section">
      <div className="card-header">
        <div>
          <span className="eyebrow">Blockchain Events</span>
          <h2>Transfer History</h2>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onRefresh}
          disabled={!isConnected || !isCorrectNetwork || isLoading}
        >
          {isLoading ? "Syncing..." : "Refresh Events"}
        </button>
      </div>

      <p className="history-note">
        <strong>Note:</strong> This local demonstration queries ERC-20{" "}
        <code>Transfer</code> events emitted by the currently deployed contract
        on your local Hardhat node. It is not a full historical blockchain
        indexer.
      </p>

      {!isConnected ? (
        <div className="empty-state">
          Connect your MetaMask wallet to view token transfer events for your
          account.
        </div>
      ) : !isCorrectNetwork ? (
        <div className="empty-state">
          Switch to the Hardhat Local network (Chain ID 31337) to load{" "}
          <code>Transfer</code> events.
        </div>
      ) : isLoading && history.length === 0 ? (
        <div className="empty-state">Loading Transfer events from chain...</div>
      ) : history.length === 0 ? (
        <div className="empty-state">
          No <code>Transfer</code> events found for this account yet. Send some{" "}
          {symbol} tokens to see confirmed transactions appear here.
        </div>
      ) : (
        <div className="table-wrapper">
          <table className="history-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Sender</th>
                <th>Receiver</th>
                <th>Amount</th>
                <th>Transaction Hash</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr key={item.id}>
                  <td>
                    <span
                      className={`direction-pill ${
                        item.direction === "Sent"
                          ? "dir-sent"
                          : item.direction === "Minted"
                          ? "dir-mint"
                          : "dir-received"
                      }`}
                    >
                      {item.direction}
                    </span>
                  </td>
                  <td className="mono" title={item.from}>
                    {shortenAddress(item.from)}
                  </td>
                  <td className="mono" title={item.to}>
                    {shortenAddress(item.to)}
                  </td>
                  <td className="amount-cell">
                    {item.amountFormatted} {symbol}
                  </td>
                  <td className="mono" title={item.txHash}>
                    {shortenAddress(item.txHash)}
                  </td>
                  <td>
                    <span className="status-confirmed">{item.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
