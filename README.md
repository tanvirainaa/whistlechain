# 🛡 WhistleChain

> A decentralized, zero-knowledge whistleblower platform built on Ethereum. Evidence is AES-256-GCM encrypted in the browser, stored on IPFS, and fingerprinted on-chain — making tampering mathematically detectable.

![Solidity](https://img.shields.io/badge/Solidity-0.8.20-363636?style=flat&logo=solidity)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react)
![Hardhat](https://img.shields.io/badge/Hardhat-2.x-yellow?style=flat)
![Ethers](https://img.shields.io/badge/Ethers.js-6.x-purple?style=flat)
![IPFS](https://img.shields.io/badge/IPFS-Pinata-65C2CB?style=flat)
![License](https://img.shields.io/badge/License-MIT-green?style=flat)

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Smart Contract](#smart-contract)
- [Security Model](#security-model)
- [Demo Flow](#demo-flow)
- [Environment Variables](#environment-variables)

---

## Overview

WhistleChain solves a fundamental problem with traditional whistleblower systems: **the database can be silently tampered with**. By combining AES-256-GCM encryption, IPFS decentralized storage, and Ethereum's immutable ledger, WhistleChain makes it **cryptographically impossible** to alter submitted evidence without detection.

A whistleblower submits a complaint → it is encrypted entirely in their browser → the ciphertext is pinned to IPFS → only the SHA-256 hash fingerprint is written on-chain. Any future tampering with the IPFS payload produces a hash mismatch against the immutable on-chain record, instantly exposing the breach.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser (Client)                      │
│                                                             │
│   Plaintext Complaint                                       │
│         │                                                   │
│         ▼                                                   │
│   AES-256-GCM Encrypt ──► Encrypted Payload                │
│         │                       │                           │
│         │                       ▼                           │
│         │               Pin to IPFS (Pinata)                │
│         │                       │                           │
│         │                  IPFS CID                         │
│         │                       │                           │
│         ▼                       ▼                           │
│   SHA-256 Hash ◄────── Encrypted Payload                   │
│         │                                                   │
│         ▼                                                   │
│   submitComplaint(CID, hash, category)                      │
│         │                                                   │
└─────────┼───────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────┐
│  Ethereum (Hardhat) │
│  WhistleChain.sol   │
│  stores: CID + hash │
└─────────────────────┘
```

**Decryption Key** — Generated fresh per complaint. Shown once to the user. Never stored anywhere — not on IPFS, not on-chain, not in the database. Lost key = permanently encrypted evidence.

---

## Features

### 🔐 Zero-Knowledge Vault
Evidence remains AES-256-GCM encrypted at rest. The Auditor view presents a vault UI — the plaintext is only revealed when the exact 44-character Base64 decryption key is provided. Tampered ciphertext triggers an `Authentication Tag Mismatch` error and **cannot be decrypted**, even with the correct key.

### 🧪 Integrity Tamper Lab
An interactive demo tool that lets you simulate an IPFS database breach:
- Edit the encrypted payload directly
- Watch the live SHA-256 hash diverge from the on-chain fingerprint in real time
- Inject the corrupted payload and trigger the tamper detection in the Auditor view
- Restore the original safe database state

### 👥 Role-Based Access Control
| Role | Access |
|------|--------|
| **Auditor** | Full complaint registry, status management, integrity verification |
| **User (Whistleblower)** | Only their own submissions — other reports are invisible |

### ⛓ On-Chain Status Management
Auditors can update complaint status (`Pending → Investigating → Resolved → Rejected`) directly on-chain with a full audit trail of every status change stored in `statusHistory`.

### 🦊 MetaMask Integration
Full wallet connect/disconnect, network detection, automatic switching to the correct chain, and persistent reconnection across page refreshes.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Smart Contract | Solidity 0.8.20, OpenZeppelin Ownable |
| Blockchain Dev | Hardhat, Ethers.js v6 |
| Frontend | React 18, Vite |
| Web3 | Ethers.js, MetaMask |
| Encryption | Web Crypto API (AES-256-GCM, SHA-256) |
| Decentralized Storage | IPFS via Pinata |
| State Management | React Context API |
| Fonts | Space Mono, Syne (Google Fonts) |

---

## Project Structure

```
whistlechain/
├── blockchain/                  # Hardhat project
│   ├── contracts/
│   │   └── WhistleChain.sol     # Main smart contract
│   ├── scripts/
│   │   └── deploy.js            # Deployment script
│   ├── test/                    # Contract test suite
│   ├── hardhat.config.cjs
│   └── .env                     # PRIVATE_KEY, RPC_URL
│
└── frontend/                    # Vite + React app
    ├── public/
    │   └── deployments/
    │       └── localhost.json   # Contract address + ABI (auto-generated)
    └── src/
        ├── App.jsx              # Root orchestration (~80 lines)
        ├── main.jsx             # Provider wrapper
        ├── constants/
        │   └── index.js         # Shared constants & style tokens
        ├── context/
        │   └── WhistleChainContext.jsx  # Global Web3 state
        ├── layouts/
        │   └── DashboardLayout.jsx      # Header, footer, global CSS
        ├── components/
        │   ├── Badges.jsx               # StatCard, StatusBadge, CategoryTag
        │   ├── ReportCard.jsx           # Complaint grid card
        │   ├── Modal.jsx                # Base modal + KeyDisplay
        │   ├── SubmitReportModal.jsx    # 4-step submission flow
        │   ├── DetailModal.jsx          # ZK Vault + integrity check
        │   ├── TamperLabModal.jsx       # Breach simulation UI
        │   └── Primitives.jsx           # GlitchText, ScanlineOverlay
        ├── hooks/
        │   ├── usewallet.js             # MetaMask connection & network
        │   ├── usecomplaints.js         # On-chain fetch & IPFS hydration
        │   ├── useCrypto.js             # AES-256-GCM key management
        │   └── useVerifier.js           # Integrity verification
        └── utils/
            ├── crypto.js                # Web Crypto API wrappers
            ├── ipfs.js                  # Pinata pin/fetch
            ├── verifier.js              # Hash comparison logic
            └── helpers.js               # truncateAddr, fmtDate, loadDeployment
```

---

## Getting Started

### Prerequisites
- Node.js 18+
- MetaMask browser extension
- Pinata account (free tier) → [pinata.cloud](https://pinata.cloud)

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/whistlechain.git
cd whistlechain
```

### 2. Install dependencies
```bash
# Blockchain
cd blockchain
npm install

# Frontend
cd ../frontend
npm install
```

### 3. Configure environment variables
```bash
# blockchain/.env
PRIVATE_KEY=your_hardhat_account_private_key

# frontend/.env
VITE_PINATA_JWT=your_pinata_jwt_token
VITE_CHAIN_ID=31337
```

### 4. Start the local Hardhat node
```bash
cd blockchain
npx hardhat node
```

### 5. Deploy the contract
```bash
# In a new terminal
cd blockchain
npx hardhat run scripts/deploy.js --network localhost
```
This writes `frontend/public/deployments/localhost.json` automatically.

### 6. Start the frontend
```bash
cd frontend
npm run dev
```

### 7. Connect MetaMask
- Add network: `http://127.0.0.1:8545`, Chain ID `31337`
- Import a Hardhat test account using one of the private keys printed by `npx hardhat node`
- **Every time you restart the Hardhat node**, go to MetaMask → Settings → Advanced → **Clear activity and nonce data** to reset the cached block number

---

## Smart Contract

**`WhistleChain.sol`** — append-only complaint registry.

### Key Functions

| Function | Access | Description |
|----------|--------|-------------|
| `submitComplaint(cid, hash, category)` | Public | Submit a new encrypted complaint |
| `updateStatus(id, status, note)` | Auditor only | Update complaint status on-chain |
| `updateStatusBatch(ids, status, note)` | Auditor only | Batch status update |
| `verifyIntegrity(id, currentHash)` | Public view | Compare stored vs provided hash |
| `getComplaint(id)` | Public view | Fetch full complaint struct |
| `getStatusHistory(id)` | Public view | Full audit trail for a complaint |
| `addAuditor(address)` | Owner only | Grant auditor role |
| `removeAuditor(address)` | Owner only | Revoke auditor role |

### Gas Optimizations
- Custom errors instead of `require` string messages
- Struct variable packing to minimize storage slots
- `bytes32` for SHA-256 hashes instead of `string`
- `calldata` for all read-only string parameters

---

## Security Model

| Threat | Mitigation |
|--------|-----------|
| IPFS payload tampering | SHA-256 hash stored immutably on-chain; mismatch = tamper detected |
| Plaintext exposure | AES-256-GCM encryption in browser; server never sees plaintext |
| Key theft | Key is never stored anywhere; shown once to user and discarded |
| Metadata leakage | Complaint titles removed from on-chain storage; only hash + CID stored |
| Unauthorized pinning | Pinata JWT scoped to append-only (`pinJSONToIPFS`); cannot delete evidence |
| Frontend RBAC bypass | Role filtering enforced in React Context; User view never receives other users' data |
| Wallet replay attacks | MetaMask nonce management; contract validates `msg.sender` on every write |

---

## Demo Flow

### Whistleblower (User) Flow
1. Connect MetaMask → toggle to **👤 User** view
2. Click **+ FILE REPORT** → fill in title, category, description
3. The app: generates AES-256 key → encrypts in browser → pins to IPFS → hashes payload → writes CID + hash to Ethereum
4. **Save your decryption key** — it will never be shown again
5. Your report appears in your dashboard only

### Auditor Flow
1. Toggle to **🔐 Auditor** view
2. All complaints are visible with status badges
3. Click any report → **RUN CHECK** to verify integrity against the blockchain
4. Paste the whistleblower's key into the **ZK Vault** to decrypt evidence
5. Use **UPDATE STATUS** to commit a new status on-chain

### Tamper Lab Demo
1. Submit a real report first (requires MetaMask)
2. Click **🧪 TAMPER LAB** → select the report
3. Edit any field in the payload textarea — watch the live hash turn red
4. Click **OVERWRITE DATABASE PAYLOAD** to simulate the breach
5. Go to Auditor view → open the report → **RUN CHECK** → tamper detected
6. Try to unlock the vault — AES-GCM Authentication Tag Mismatch blocks decryption

---

## Environment Variables

| Variable | Location | Description |
|----------|----------|-------------|
| `PRIVATE_KEY` | `blockchain/.env` | Hardhat deployer private key |
| `VITE_PINATA_JWT` | `frontend/.env` | Pinata JWT (append-only scoped) |
| `VITE_CHAIN_ID` | `frontend/.env` | Target chain ID (default: `31337`) |

> ⚠️ **Never commit `.env` files.** Both are listed in `.gitignore`.

---

## License

MIT — see [LICENSE](LICENSE) for details.

---

<div align="center">
  <sub>Built with React, Solidity, and the Web Crypto API</sub>
</div>