# SoundWave

A decentralized music streaming platform that empowers artists to retain control over their music, ensures transparent royalty distribution, and enables fans to engage directly with creators — all on-chain.

---

## Overview

SoundWave leverages blockchain technology to address key issues in the music industry, such as unfair royalty splits, lack of transparency, and limited artist control. The platform consists of five core smart contracts that create a fair, transparent, and decentralized music streaming ecosystem:

1. **Music NFT Contract** – Manages the creation and ownership of music tracks as NFTs.
2. **Royalty Distribution Contract** – Automatically distributes streaming revenue to artists and stakeholders.
3. **Fan Subscription Contract** – Handles fan subscriptions and access to premium content.
4. **Artist Governance Contract** – Enables artists to propose and vote on platform-wide decisions.
5. **Streaming Oracle Contract** – Tracks streaming data and verifies play counts for royalty calculations.

---

## Features

- **Music as NFTs** for artist ownership and fan collectibles  
- **Transparent royalty payouts** based on verified streams  
- **Subscription-based access** for fans to unlock premium music and perks  
- **Artist-led governance** for platform evolution and fairness  
- **Real-time streaming data** integrated via oracles for accurate payouts  

---

## Smart Contracts

### Music NFT Contract
- Mint music tracks as NFTs with metadata (e.g., song title, artist, genre)
- Transfer and trade music NFTs between fans
- Restrict unauthorized duplication with ownership checks

### Royalty Distribution Contract
- Automatically splits streaming revenue among artists, producers, and other stakeholders
- Transparent payout logs for all transactions
- Configurable royalty percentages per track

### Fan Subscription Contract
- Manages monthly fan subscriptions for premium access
- Distributes subscription revenue to artists based on stream share
- Tiered access levels (e.g., basic, premium, VIP)

### Artist Governance Contract
- Enables artists to propose platform changes (e.g., fee structures, new features)
- Token-weighted voting for approved artists
- Executes approved proposals on-chain

### Streaming Oracle Contract
- Integrates with off-chain streaming data providers
- Verifies play counts for accurate royalty calculations
- Ensures secure and tamper-proof stream tracking

---

## Installation

1. Install [Clarinet CLI](https://docs.hiro.so/clarinet/getting-started)
2. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/soundwave.git
   ```
3. Run tests:
    ```bash
    npm test
    ```
4. Deploy contracts:
    ```bash
    clarinet deploy
    ```

## Usage

Each smart contract is modular but interoperates to form the SoundWave ecosystem. Refer to individual contract documentation for function calls, parameters, and usage examples.

## License

MIT License