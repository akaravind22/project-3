import React, { useState } from "react";
import { ethers } from "ethers";
import { validateTransferInputs } from "../contract";

/**
 * TransferForm Component
 * Implements the Input -> Process -> Output (IPO) workflow for ERC-20 token transfers.
 */
export default function TransferForm({
  isConnected,
  isCorrectNetwork,
  account,
  balanceRaw,
  decimals,
  symbol,
  onTransferSuccess,
  executeTransfer,
}) {
  const [receiver, setReceiver] = useState("");
  const [amount, setAmount] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [txStatus, setTxStatus] = useState({
    phase: "idle", // idle | pending | confirming | success | error
    message: "",
    txHash: "",
    result: null,
  });

  const isBusy =
    txStatus.phase === "pending" || txStatus.phase === "confirming";

  const handleSetMax = () => {
    if (typeof balanceRaw !== "bigint") return;
    // ethers.formatUnits converts BigInt cleanly without floating-point rounding
    setAmount(ethers.formatUnits(balanceRaw, decimals));
    setFieldErrors((prev) => ({ ...prev, amount: undefined }));
  };

  const handleReceiverChange = (e) => {
    setReceiver(e.target.value);
    if (fieldErrors.receiver) {
      setFieldErrors((prev) => ({ ...prev, receiver: undefined }));
    }
  };

  const handleAmountChange = (e) => {
    setAmount(e.target.value);
    if (fieldErrors.amount) {
      setFieldErrors((prev) => ({ ...prev, amount: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // ----------------
    // 1. INPUT PHASE
    // ----------------
    if (!isConnected) {
      setTxStatus({
        phase: "error",
        message: "Please connect your MetaMask wallet before sending tokens.",
        txHash: "",
        result: null,
      });
      return;
    }

    if (!isCorrectNetwork) {
      setTxStatus({
        phase: "error",
        message:
          "Wrong network selected. Switch MetaMask to Hardhat Local (Chain ID 31337).",
        txHash: "",
        result: null,
      });
      return;
    }

    const validation = validateTransferInputs({
      senderAddress: account,
      receiverAddress: receiver,
      amountInput: amount,
      balanceRaw,
      decimals,
    });

    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      setTxStatus({
        phase: "error",
        message: "Please fix the validation errors before submitting.",
        txHash: "",
        result: null,
      });
      return;
    }

    setFieldErrors({});

    // ----------------
    // 2. PROCESS PHASE
    // ----------------
    setTxStatus({
      phase: "pending",
      message: "Waiting for MetaMask transaction confirmation...",
      txHash: "",
      result: null,
    });

    try {
      const result = await executeTransfer(
        validation.normalizedReceiver,
        validation.trimmedAmount,
        {
          onSubmitted: (hash) => {
            setTxStatus({
              phase: "confirming",
              message:
                "Transaction submitted to Hardhat network. Waiting for block confirmation...",
              txHash: hash,
              result: null,
            });
          },
        }
      );

      // ----------------
      // 3. OUTPUT PHASE
      // ----------------
      setTxStatus({
        phase: "success",
        message: `Successfully transferred ${result.amountFormatted} ${symbol}!`,
        txHash: result.hash,
        result,
      });

      setAmount("");
      setReceiver("");

      if (typeof onTransferSuccess === "function") {
        await onTransferSuccess(result);
      }
    } catch (error) {
      setTxStatus({
        phase: "error",
        message: error.message || "Token transfer failed.",
        txHash: "",
        result: null,
      });
    }
  };

  return (
    <section className="card transfer-card" id="transfer-section">
      <div className="card-header">
        <div>
          <span className="eyebrow">IPO Transfer Pipeline</span>
          <h2>Send {symbol} Tokens</h2>
        </div>
        <span className="badge badge-accent">ERC-20 transfer()</span>
      </div>

      {/* Visual Input -> Process -> Output tracker */}
      <div className="ipo-steps" aria-label="IPO architecture status">
        <div
          className={`ipo-step ${
            txStatus.phase === "idle" || txStatus.phase === "error"
              ? "ipo-active"
              : "ipo-done"
          }`}
        >
          <span className="ipo-num">1</span>
          <div>
            <strong>Input</strong>
            <small>Validate address &amp; amount</small>
          </div>
        </div>
        <div
          className={`ipo-step ${
            txStatus.phase === "pending" || txStatus.phase === "confirming"
              ? "ipo-active"
              : txStatus.phase === "success"
              ? "ipo-done"
              : ""
          }`}
        >
          <span className="ipo-num">2</span>
          <div>
            <strong>Process</strong>
            <small>Sign &amp; mine ERC-20 transfer</small>
          </div>
        </div>
        <div
          className={`ipo-step ${
            txStatus.phase === "success" ? "ipo-done ipo-active" : ""
          }`}
        >
          <span className="ipo-num">3</span>
          <div>
            <strong>Output</strong>
            <small>Confirm hash &amp; refresh balances</small>
          </div>
        </div>
      </div>

      <form className="transfer-form" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="receiverAddress">Receiver Ethereum Address</label>
          <input
            id="receiverAddress"
            type="text"
            className={`input ${fieldErrors.receiver ? "input-error" : ""}`}
            placeholder="0x70997970C51812dc3A010C7d01b50e0d17dc79C8"
            value={receiver}
            onChange={handleReceiverChange}
            disabled={isBusy}
            autoComplete="off"
          />
          {fieldErrors.receiver && (
            <span className="field-error">{fieldErrors.receiver}</span>
          )}
        </div>

        <div className="form-group">
          <div className="label-row">
            <label htmlFor="tokenAmount">Token Amount ({symbol})</label>
            <button
              type="button"
              className="link-btn"
              onClick={handleSetMax}
              disabled={!isConnected || !isCorrectNetwork || isBusy}
            >
              Use Max Balance
            </button>
          </div>
          <input
            id="tokenAmount"
            type="text"
            inputMode="decimal"
            className={`input ${fieldErrors.amount ? "input-error" : ""}`}
            placeholder="e.g. 100 or 25.5"
            value={amount}
            onChange={handleAmountChange}
            disabled={isBusy}
            autoComplete="off"
          />
          {fieldErrors.amount && (
            <span className="field-error">{fieldErrors.amount}</span>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={isBusy}
        >
          {txStatus.phase === "pending"
            ? "Confirm in MetaMask..."
            : txStatus.phase === "confirming"
            ? "Waiting for Block Confirmation..."
            : "Send Tokens"}
        </button>
      </form>

      {/* Pending / Confirming Notification */}
      {(txStatus.phase === "pending" || txStatus.phase === "confirming") && (
        <div className="alert alert-info">
          <div>
            <strong>Transaction Pending:</strong> {txStatus.message}
            {txStatus.txHash && (
              <div className="tx-detail mono">Tx Hash: {txStatus.txHash}</div>
            )}
          </div>
        </div>
      )}

      {/* Error Notification */}
      {txStatus.phase === "error" && (
        <div className="alert alert-error">
          <strong>Transfer Error:</strong> {txStatus.message}
        </div>
      )}

      {/* Output Phase: Confirmed Success Result */}
      {txStatus.phase === "success" && txStatus.result && (
        <div className="alert alert-success output-box">
          <strong>{txStatus.message}</strong>
          <div className="output-details">
            <div>
              <span className="output-label">Transaction Hash:</span>
              <span className="mono">{txStatus.result.hash}</span>
            </div>
            <div>
              <span className="output-label">Updated Sender Balance:</span>
              <span>
                {txStatus.result.senderBalanceFormatted} {symbol}
              </span>
            </div>
            <div>
              <span className="output-label">Updated Receiver Balance:</span>
              <span>
                {txStatus.result.receiverBalanceFormatted} {symbol}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
