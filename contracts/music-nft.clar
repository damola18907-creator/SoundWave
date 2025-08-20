;; Music NFT Contract
;; Clarity v2
;; Manages creation, ownership, and transfer of music tracks as NFTs with metadata and royalty settings

(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-NFT-NOT-FOUND u101)
(define-constant ERR-NFT-OWNED u102)
(define-constant ERR-ZERO-ADDRESS u103)
(define-constant ERR-PAUSED u104)
(define-constant ERR-INVALID-METADATA u105)
(define-constant ERR-INVALID-ROYALTY u106)
(define-constant ERR-ALREADY-MINTED u107)

;; Contract metadata
(define-constant CONTRACT-NAME "SoundWave Music NFT")
(define-constant MAX-NFT-SUPPLY u1000000) ;; Max 1M NFTs

;; Admin and contract state
(define-data-var admin principal tx-sender)
(define-data-var paused bool false)
(define-data-var total-nfts uint u0)
(define-data-var base-uri (string-ascii 256) "ipfs://soundwave/")

;; NFT data structures
(define-map nfts uint
  {
    owner: principal,
    artist: principal,
    metadata: {
      title: (string-ascii 128),
      artist-name: (string-ascii 64),
      genre: (string-ascii 32),
      ipfs-hash: (string-ascii 64),
      royalty-percent: uint ;; Percentage in basis points (e.g., 500 = 5%)
    }
  }
)
(define-map token-id-to-creator uint principal)
(define-map approved-operators { token-id: uint, operator: principal } bool)

;; Private helper: is-admin
(define-private (is-admin)
  (is-eq tx-sender (var-get admin))
)

;; Private helper: ensure not paused
(define-private (ensure-not-paused)
  (asserts! (not (var-get paused)) (err ERR-PAUSED))
)

;; Private helper: validate metadata
(define-private (validate-metadata (metadata {
  title: (string-ascii 128),
  artist-name: (string-ascii 64),
  genre: (string-ascii 32),
  ipfs-hash: (string-ascii 64),
  royalty-percent: uint
}))
  (and
    (> (len (get title metadata)) u0)
    (> (len (get artist-name metadata)) u0)
    (> (len (get genre metadata)) u0)
    (> (len (get ipfs-hash metadata)) u0)
    (<= (get royalty-percent metadata) u10000) ;; Max 100% (10000 basis points)
  )
)

;; Transfer admin rights
(define-public (transfer-admin (new-admin principal))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (not (is-eq new-admin 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (var-set admin new-admin)
    (ok true)
  )
)

;; Pause/unpause the contract
(define-public (set-paused (pause bool))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (var-set paused pause)
    (ok pause)
  )
)

;; Update base URI for NFT metadata
(define-public (set-base-uri (new-uri (string-ascii 256)))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (> (len new-uri) u0) (err ERR-INVALID-METADATA))
    (var-set base-uri new-uri)
    (ok true)
  )
)

;; Mint a new music NFT
(define-public (mint (metadata {
  title: (string-ascii 128),
  artist-name: (string-ascii 64),
  genre: (string-ascii 32),
  ipfs-hash: (string-ascii 64),
  royalty-percent: uint
}))
  (begin
    (ensure-not-paused)
    (asserts! (validate-metadata metadata) (err ERR-INVALID-METADATA))
    (asserts! (<= (var-get total-nfts) MAX-NFT-SUPPLY) (err ERR-ALREADY-MINTED))
    (let
      (
        (token-id (+ (var-get total-nfts) u1))
      )
      (map-set nfts token-id
        {
          owner: tx-sender,
          artist: tx-sender,
          metadata: metadata
        }
      )
      (map-set token-id-to-creator token-id tx-sender)
      (var-set total-nfts token-id)
      (ok token-id)
    )
  )
)

;; Transfer NFT
(define-public (transfer (token-id uint) (recipient principal))
  (begin
    (ensure-not-paused)
    (asserts! (not (is-eq recipient 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (match (map-get? nfts token-id)
      nft-data
      (begin
        (asserts! (is-eq (get owner nft-data) tx-sender) (err ERR-NOT-AUTHORIZED))
        (map-set nfts token-id
          (merge nft-data { owner: recipient })
        )
        (ok true)
      )
      (err ERR-NFT-NOT-FOUND)
    )
  )
)

;; Approve an operator for an NFT
(define-public (approve (token-id uint) (operator principal))
  (begin
    (ensure-not-paused)
    (asserts! (not (is-eq operator 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (match (map-get? nfts token-id)
      nft-data
      (begin
        (asserts! (is-eq (get owner nft-data) tx-sender) (err ERR-NOT-AUTHORIZED))
        (map-set approved-operators { token-id: token-id, operator: operator } true)
        (ok true)
      )
      (err ERR-NFT-NOT-FOUND)
    )
  )
)

;; Revoke operator approval
(define-public (revoke-operator (token-id uint) (operator principal))
  (begin
    (ensure-not-paused)
    (match (map-get? nfts token-id)
      nft-data
      (begin
        (asserts! (is-eq (get owner nft-data) tx-sender) (err ERR-NOT-AUTHORIZED))
        (map-delete approved-operators { token-id: token-id, operator: operator })
        (ok true)
      )
      (err ERR-NFT-NOT-FOUND)
    )
  )
)

;; Operator transfer (by approved operator)
(define-public (operator-transfer (token-id uint) (from principal) (to principal))
  (begin
    (ensure-not-paused)
    (asserts! (not (is-eq to 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (asserts! (default-to false (map-get? approved-operators { token-id: token-id, operator: tx-sender })) (err ERR-NOT-AUTHORIZED))
    (match (map-get? nfts token-id)
      nft-data
      (begin
        (asserts! (is-eq (get owner nft-data) from) (err ERR-NFT-OWNED))
        (map-set nfts token-id
          (merge nft-data { owner: to })
        )
        (ok true)
      )
      (err ERR-NFT-NOT-FOUND)
    )
  )
)

;; Burn an NFT
(define-public (burn (token-id uint))
  (begin
    (ensure-not-paused)
    (match (map-get? nfts token-id)
      nft-data
      (begin
        (asserts! (is-eq (get owner nft-data) tx-sender) (err ERR-NOT-AUTHORIZED))
        (map-delete nfts token-id)
        (map-delete token-id-to-creator token-id)
        (ok true)
      )
      (err ERR-NFT-NOT-FOUND)
    )
  )
)

;; Read-only: get NFT details
(define-read-only (get-nft-details (token-id uint))
  (match (map-get? nfts token-id)
    nft-data (ok nft-data)
    (err ERR-NFT-NOT-FOUND)
  )
)

;; Read-only: get owner of NFT
(define-read-only (get-owner (token-id uint))
  (match (map-get? nfts token-id)
    nft-data (ok (get owner nft-data))
    (err ERR-NFT-NOT-FOUND)
  )
)

;; Read-only: get creator of NFT
(define-read-only (get-creator (token-id uint))
  (ok (default-to (var-get admin) (map-get? token-id-to-creator token-id)))
)

;; Read-only: get total NFTs
(define-read-only (get-total-nfts)
  (ok (var-get total-nfts))
)

;; Read-only: get base URI
(define-read-only (get-base-uri)
  (ok (var-get base-uri))
)

;; Read-only: check if operator is approved
(define-read-only (is-approved (token-id uint) (operator principal))
  (ok (default-to false (map-get? approved-operators { token-id: token-id, operator: operator })))
)

;; Read-only: get admin
(define-read-only (get-admin)
  (ok (var-get admin))
)

;; Read-only: check if paused
(define-read-only (is-paused)
  (ok (var-get paused))
)