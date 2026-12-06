import React from "react";
import { shortenAddress } from "../contract";

/**
 * Navbar Component
 * Displays application branding, section navigation, network status, and connected wallet address.
 */
export default function Navbar({
  account,
  isConnected,
  isCorrectNetwork,
  activeSection,
  onNavigate,
}) {
  const navItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "transfer", label: "Transfer" },
    { id: "history", label: "History" },
  ];

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <div className="brand-logo" aria-hidden="true">
            DCT
          </div>
          <div>
            <h1 className="brand-title">Decode Token Wallet</h1>
            <p className="brand-subtitle">ERC-20 Value Transfer System</p>
          </div>
        </div>

        <nav className="nav-links" aria-label="Dashboard navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${activeSection === item.id ? "active" : ""}`}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="nav-status">
          <span
            className={`status-pill ${
              !isConnected
                ? "status-disconnected"
                : isCorrectNetwork
                ? "status-connected"
                : "status-warning"
            }`}
          >
            <span className="status-dot" />
            {!isConnected
              ? "Wallet Disconnected"
              : isCorrectNetwork
              ? "Hardhat Local (31337)"
              : "Wrong Network"}
          </span>

          {isConnected && account && (
            <span className="address-chip" title={account}>
              {shortenAddress(account)}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
