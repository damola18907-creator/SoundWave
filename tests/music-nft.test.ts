import { describe, it, expect, beforeEach } from "vitest";

interface Metadata {
  title: string;
  artistName: string;
  genre: string;
  ipfsHash: string;
  royaltyPercent: bigint;
}

interface NFTData {
  owner: string;
  artist: string;
  metadata: Metadata;
}

interface MockContract {
  admin: string;
  paused: boolean;
  totalNfts: bigint;
  baseUri: string;
  nfts: Map<bigint, NFTData>;
  creators: Map<bigint, string>;
  approvedOperators: Map<string, boolean>;
  MAX_NFT_SUPPLY: bigint;

  isAdmin(caller: string): boolean;
  setPaused(caller: string, pause: boolean): { value: boolean } | { error: number };
  setBaseUri(caller: string, newUri: string): { value: boolean } | { error: number };
  mint(caller: string, metadata: Metadata): { value: bigint } | { error: number };
  transfer(caller: string, tokenId: bigint, recipient: string): { value: boolean } | { error: number };
  approve(caller: string, tokenId: bigint, operator: string): { value: boolean } | { error: number };
  revokeOperator(caller: string, tokenId: bigint, operator: string): { value: boolean } | { error: number };
  operatorTransfer(caller: string, tokenId: bigint, from: string, to: string): { value: boolean } | { error: number };
  burn(caller: string, tokenId: bigint): { value: boolean } | { error: number };
  getNftDetails(tokenId: bigint): { value: NFTData } | { error: number };
  getOwner(tokenId: bigint): { value: string } | { error: number };
}

const mockContract: MockContract = {
  admin: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
  paused: false,
  totalNfts: 0n,
  baseUri: "ipfs://soundwave/",
  nfts: new Map(),
  creators: new Map(),
  approvedOperators: new Map(),
  MAX_NFT_SUPPLY: 1_000_000n,

  isAdmin(caller: string) {
    return caller === this.admin;
  },

  setPaused(caller: string, pause: boolean) {
    if (!this.isAdmin(caller)) return { error: 100 };
    this.paused = pause;
    return { value: pause };
  },

  setBaseUri(caller: string, newUri: string) {
    if (!this.isAdmin(caller)) return { error: 100 };
    if (newUri.length === 0) return { error: 105 };
    this.baseUri = newUri;
    return { value: true };
  },

  mint(caller: string, metadata: Metadata) {
    if (this.paused) return { error: 104 };
    if (
      metadata.title.length === 0 ||
      metadata.artistName.length === 0 ||
      metadata.genre.length === 0 ||
      metadata.ipfsHash.length === 0 ||
      metadata.royaltyPercent > 10000n
    ) return { error: 105 };
    if (this.totalNfts >= this.MAX_NFT_SUPPLY) return { error: 107 };
    const tokenId = this.totalNfts + 1n;
    this.nfts.set(tokenId, {
      owner: caller,
      artist: caller,
      metadata: metadata,
    });
    this.creators.set(tokenId, caller);
    this.totalNfts = tokenId;
    return { value: tokenId };
  },

  transfer(caller: string, tokenId: bigint, recipient: string) {
    if (this.paused) return { error: 104 };
    if (recipient === "SP000000000000000000002Q6VF78") return { error: 103 };
    const nft = this.nfts.get(tokenId);
    if (!nft) return { error: 101 };
    if (nft.owner !== caller) return { error: 100 };
    this.nfts.set(tokenId, { ...nft, owner: recipient });
    return { value: true };
  },

  approve(caller: string, tokenId: bigint, operator: string) {
    if (this.paused) return { error: 104 };
    if (operator === "SP000000000000000000002Q6VF78") return { error: 103 };
    const nft = this.nfts.get(tokenId);
    if (!nft) return { error: 101 };
    if (nft.owner !== caller) return { error: 100 };
    this.approvedOperators.set(`${tokenId}-${operator}`, true);
    return { value: true };
  },

  revokeOperator(caller: string, tokenId: bigint, operator: string) {
    if (this.paused) return { error: 104 };
    const nft = this.nfts.get(tokenId);
    if (!nft) return { error: 101 };
    if (nft.owner !== caller) return { error: 100 };
    this.approvedOperators.delete(`${tokenId}-${operator}`);
    return { value: true };
  },

  operatorTransfer(caller: string, tokenId: bigint, from: string, to: string) {
    if (this.paused) return { error: 104 };
    if (to === "SP000000000000000000002Q6VF78") return { error: 103 };
    if (!this.approvedOperators.get(`${tokenId}-${caller}`)) return { error: 100 };
    const nft = this.nfts.get(tokenId);
    if (!nft) return { error: 101 };
    if (nft.owner !== from) return { error: 102 };
    this.nfts.set(tokenId, { ...nft, owner: to });
    return { value: true };
  },

  burn(caller: string, tokenId: bigint) {
    if (this.paused) return { error: 104 };
    const nft = this.nfts.get(tokenId);
    if (!nft) return { error: 101 };
    if (nft.owner !== caller) return { error: 100 };
    this.nfts.delete(tokenId);
    this.creators.delete(tokenId);
    return { value: true };
  },

  getNftDetails(tokenId: bigint) {
    const nft = this.nfts.get(tokenId);
    if (!nft) return { error: 101 };
    return { value: nft };
  },

  getOwner(tokenId: bigint) {
    const nft = this.nfts.get(tokenId);
    if (!nft) return { error: 101 };
    return { value: nft.owner };
  },
};

const sampleMetadata: Metadata = {
  title: "Summer Vibes",
  artistName: "DJ Alice",
  genre: "Electronic",
  ipfsHash: "QmX123...",
  royaltyPercent: 500n, // 5%
};

describe("SoundWave Music NFT Contract", () => {
  beforeEach(() => {
    mockContract.admin = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM";
    mockContract.paused = false;
    mockContract.totalNfts = 0n;
    mockContract.baseUri = "ipfs://soundwave/";
    mockContract.nfts = new Map();
    mockContract.creators = new Map();
    mockContract.approvedOperators = new Map();
  });

  it("should mint a new NFT", () => {
    const result = mockContract.mint("ST2CY5...", sampleMetadata);
    expect(result).toEqual({ value: 1n });
    expect(mockContract.nfts.get(1n)).toEqual({
      owner: "ST2CY5...",
      artist: "ST2CY5...",
      metadata: sampleMetadata,
    });
    expect(mockContract.creators.get(1n)).toBe("ST2CY5...");
    expect(mockContract.totalNfts).toBe(1n);
  });

  it("should fail to mint if paused", () => {
    mockContract.setPaused(mockContract.admin, true);
    const result = mockContract.mint("ST2CY5...", sampleMetadata);
    expect(result).toEqual({ error: 104 });
  });

  it("should fail to mint with invalid metadata", () => {
    const invalidMetadata = { ...sampleMetadata, title: "" };
    const result = mockContract.mint("ST2CY5...", invalidMetadata);
    expect(result).toEqual({ error: 105 });
  });

  it("should fail to mint if max supply reached", () => {
    mockContract.totalNfts = mockContract.MAX_NFT_SUPPLY;
    const result = mockContract.mint("ST2CY5...", sampleMetadata);
    expect(result).toEqual({ error: 107 });
  });

  it("should transfer an NFT", () => {
    mockContract.mint("ST2CY5...", sampleMetadata);
    const result = mockContract.transfer("ST2CY5...", 1n, "ST3NB...");
    expect(result).toEqual({ value: true });
    expect(mockContract.getOwner(1n)).toEqual({ value: "ST3NB..." });
  });

  it("should fail to transfer if not owner", () => {
    mockContract.mint("ST2CY5...", sampleMetadata);
    const result = mockContract.transfer("ST3NB...", 1n, "ST4RE...");
    expect(result).toEqual({ error: 100 });
  });

  it("should approve and revoke operator", () => {
    mockContract.mint("ST2CY5...", sampleMetadata);
    const approveResult = mockContract.approve("ST2CY5...", 1n, "ST3NB...");
    expect(approveResult).toEqual({ value: true });
    expect(mockContract.approvedOperators.get("1-ST3NB...")).toBe(true);

    const revokeResult = mockContract.revokeOperator("ST2CY5...", 1n, "ST3NB...");
    expect(revokeResult).toEqual({ value: true });
    expect(mockContract.approvedOperators.get("1-ST3NB...")).toBeUndefined();
  });

  it("should allow operator transfer", () => {
    mockContract.mint("ST2CY5...", sampleMetadata);
    mockContract.approve("ST2CY5...", 1n, "ST3NB...");
    const result = mockContract.operatorTransfer("ST3NB...", 1n, "ST2CY5...", "ST4RE...");
    expect(result).toEqual({ value: true });
    expect(mockContract.getOwner(1n)).toEqual({ value: "ST4RE..." });
  });

  it("should burn an NFT", () => {
    mockContract.mint("ST2CY5...", sampleMetadata);
    const result = mockContract.burn("ST2CY5...", 1n);
    expect(result).toEqual({ value: true });
    expect(mockContract.getOwner(1n)).toEqual({ error: 101 });
  });

  it("should update base URI by admin", () => {
    const result = mockContract.setBaseUri(mockContract.admin, "ipfs://new-uri/");
    expect(result).toEqual({ value: true });
    expect(mockContract.baseUri).toBe("ipfs://new-uri/");
  });

  it("should fail to update base URI by non-admin", () => {
    const result = mockContract.setBaseUri("ST2CY5...", "ipfs://new-uri/");
    expect(result).toEqual({ error: 100 });
  });
});