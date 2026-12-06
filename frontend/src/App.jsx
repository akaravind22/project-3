import React, { useCallback, useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import WalletConnect from "./components/WalletConnect";
import BalanceCard from "./components/BalanceCard";
import TransferForm from "./components/TransferForm";
import TransactionHistory from "./components/TransactionHistory";
import {
  EXPECTED_CHAIN_ID,
  connectWallet,
  getConfiguredContractAddress,
  getConnectedWallet,
  getTokenBalance,
  getTokenMetadata,
  getTransferHistory,
  isMetaMaskInstalled,
  subscribeToTransfers,
  switchToHardhatNetwork,
  transferTokens,
} from "./contract";

const DEFAULT_TOKEN_META = {
  name: "Decode Token",
  symbol: "DCT",
  decimals: 18,
  totalSupplyRaw: 0n,
  totalSupplyFormatted: "1,000,000",
  contractAddress: getConfiguredContractAddress(),
};

export default function App() {
  const [metaMaskInstalled] = useState(() => isMetaMaskInstalled());
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [isDisconnectedManually, setIsDisconnectedManually] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  const [tokenMeta, setTokenMeta] = useState(DEFAULT_TOKEN_META);
  const [balanceRaw, setBalanceRaw] = useState(0n);
  const [balanceFormatted, setBalanceFormatted] = useState("0");
  const [history, setHistory] = useState([]);

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [globalError, setGlobalError] = useState("");
  const [activeSection, setActiveSection] = useState("dashboard");

  const isConnected = Boolean(account) && !isDisconnectedManually;
  const isCorrectNetwork = isConnected && chainId === EXPECTED_CHAIN_ID;

  /**
   * Loads token metadata, on-chain balanceOf(), and Transfer event history.
   */
  const loadBlockchainData = useCallback(async (targetAddress) => {
    if (!targetAddress) return;
    setIsLoadingData(true);
    setGlobalError("");

    try {
      const [meta, balance, events] = await Promise.all([
        getTokenMetadata(),
        getTokenBalance(targetAddress),
        getTransferHistory(targetAddress),
      ]);

      setTokenMeta(meta);
      setBalanceRaw(balance.raw);
      setBalanceFormatted(balance.formatted);
      setHistory(events);
    } catch (error) {
      setGlobalError(
        error.message || "Failed to load token data from the blockchain."
      );
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  /**
   * On initial mount, check if MetaMask already authorized this site.
   */
  useEffect(() => {
    let isMounted = true;

    async function init() {
      if (!metaMaskInstalled) return;
      try {
        const wallet = await getConnectedWallet();
        if (isMounted && wallet) {
          setAccount(wallet.address);
          setChainId(wallet.chainId);
        }
      } catch (error) {
        if (isMounted) {
          setGlobalError(error.message || "Failed to check MetaMask status.");
        }
      }
    }

    init();
    return () => {
      isMounted = false;
    };
  }, [metaMaskInstalled]);

  /**
   * Listen for MetaMask account changes and network (chain) changes.
   */
  useEffect(() => {
    if (!metaMaskInstalled || !window.ethereum) return;

    const handleAccountsChanged = (accounts) => {
      if (!accounts || accounts.length === 0) {
        setAccount("");
        setBalanceRaw(0n);
        setBalanceFormatted("0");
        setHistory([]);
        setGlobalError("");
      } else {
        setIsDisconnectedManually(false);
        setAccount(accounts[0]);
      }
    };

    const handleChainChanged = (hexChainId) => {
      const parsedChainId = Number.parseInt(hexChainId, 16);
      setChainId(parsedChainId);
      setGlobalError("");
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [metaMaskInstalled]);

  /**
   * Whenever wallet connection or network changes to Hardhat Local, refresh data
   * and subscribe to live Transfer events.
   */
  useEffect(() => {
    if (!isConnected || !isCorrectNetwork || !account) {
      return;
    }

    loadBlockchainData(account);

    let unsubscribe = null;
    let cancelled = false;

    subscribeToTransfers((evt) => {
      const lowerAccount = account.toLowerCase();
      if (
        evt.from.toLowerCase() === lowerAccount ||
        evt.to.toLowerCase() === lowerAccount
      ) {
        loadBlockchainData(account);
      }
    })
      .then((cleanup) => {
        if (cancelled) {
          cleanup();
        } else {
          unsubscribe = cleanup;
        }
      })
      .catch(() => {
        // Errors are already surfaced by loadBlockchainData
      });

    return () => {
      cancelled = true;
      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, [account, isConnected, isCorrectNetwork, loadBlockchainData]);

  const handleConnect = async () => {
    setIsConnecting(true);
    setGlobalError("");
    try {
      const wallet = await connectWallet();
      setIsDisconnectedManually(false);
      setAccount(wallet.address);
      setChainId(wallet.chainId);
    } catch (error) {
      setGlobalError(error.message || "Unable to connect MetaMask.");
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = () => {
    setIsDisconnectedManually(true);
    setAccount("");
    setBalanceRaw(0n);
    setBalanceFormatted("0");
    setHistory([]);
    setGlobalError("");
  };

  const handleSwitchNetwork = async () => {
    setGlobalError("");
    try {
      await switchToHardhatNetwork();
    } catch (error) {
      setGlobalError(error.message || "Could not switch MetaMask network.");
    }
  };

  const handleNavigate = (sectionId) => {
    setActiveSection(sectionId);
    if (sectionId === "transfer") {
      document
        .getElementById("transfer-section")
        ?.scrollIntoView({ behavior: "smooth" });
    } else if (sectionId === "history") {
      document
        .getElementById("history-section")
        ?.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleTransferSuccess = async () => {
    if (account) {
      await loadBlockchainData(account);
    }
  };

  return (
    <div className="app-shell">
      <Navbar
        account={account}
        isConnected={isConnected}
        isCorrectNetwork={isCorrectNetwork}
        activeSection={activeSection}
        onNavigate={handleNavigate}
      />

      <main className="main-container">
        {globalError && (
          <div className="alert alert-error banner-alert" role="alert">
            <div>
              <strong>Blockchain Notice:</strong> {globalError}
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => isConnected && loadBlockchainData(account)}
              disabled={!isConnected || !isCorrectNetwork || isLoadingData}
            >
              Retry
            </button>
          </div>
        )}

        <div className="dashboard-grid">
          <div className="left-column">
            <WalletConnect
              metaMaskInstalled={metaMaskInstalled}
              account={account}
              chainId={chainId}
              isConnected={isConnected}
              isCorrectNetwork={isCorrectNetwork}
              isConnecting={isConnecting}
              onConnect={handleConnect}
              onDisconnect={handleDisconnect}
              onSwitchNetwork={handleSwitchNetwork}
            />

            <BalanceCard
              isConnected={isConnected}
              isCorrectNetwork={isCorrectNetwork}
              account={account}
              tokenMeta={tokenMeta}
              balanceFormatted={balanceFormatted}
              isLoading={isLoadingData}
              onRefresh={() => loadBlockchainData(account)}
            />
          </div>

          <div className="right-column">
            <TransferForm
              isConnected={isConnected}
              isCorrectNetwork={isCorrectNetwork}
              account={account}
              balanceRaw={balanceRaw}
              decimals={tokenMeta.decimals}
              symbol={tokenMeta.symbol}
              executeTransfer={transferTokens}
              onTransferSuccess={handleTransferSuccess}
            />
          </div>
        </div>

        <TransactionHistory
          isConnected={isConnected}
          isCorrectNetwork={isCorrectNetwork}
          history={history}
          symbol={tokenMeta.symbol}
          isLoading={isLoadingData}
          onRefresh={() => loadBlockchainData(account)}
        />

        <footer className="footer">
          <p>
            Decode Token (DCT) runs strictly on your local Hardhat Ethereum
            node (Chain ID 31337). Local test tokens are for educational
            demonstration and hold no real-world monetary value.
          </p>
        </footer>
      </main>
    </div>
  );
}
