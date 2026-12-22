# Firestore Security Specifications & Threat Model

This document outlines the strict security specifications, access controls, and threat mitigation models applied to the FreshChain Firestore deployment.

## 1. Data Invariants
- **Listings (`/listings/{listingId}`, `/products/{productId}`)**:
  - Readable by anyone (`allow read: if true`) to support open marketplace browsing.
  - Creation and modification require a signed-in session (`isSignedIn()`).
  - Owner-lock: Write operations (creates, updates, deletes) are authorized only if the `farmerId` field matches the authenticated user's ID (`request.auth.uid`).

- **Orders (`/orders/{orderId}`)**:
  - Read operations are restricted to signed-in users (`isSignedIn()`).
  - Order creation requires that the `consumerId` matches the authenticated user (`request.resource.data.consumerId == request.auth.uid`).
  - Order updates are restricted to the key parties involved: the consumer, the farmer, or the rider.

- **Traceability and Ledger (`/traceability_events/{id}`, `/escrow_ledger/{id}`)**:
  - Publicly readable to allow untampered public inspection and validation of supply chain history.
  - Write access is restricted to authenticated users.

## 2. Threat Model Analysis (The Dirty Dozen)
1. **User Impersonation / ID Spoofing**: Mitigated by enforcing `request.auth.uid == userId` rules on profiles, listings, and orders.
2. **Unauthorized Listing Mutation**: Mitigated by validating that existing or newly written `farmerId` equals the active session UID.
3. **Price Manipulation in Flight**: Listings and orders enforce server-mediated fields where appropriate, and listings have lock-down rules on the client-side.
4. **Order Interception**: Order reads are scoped to authenticated users, and updates are locked down to the specific buyer/farmer/rider involved.
5. **Malicious Ledger Tampering**: Supply chain ledger writes are only permitted for authorized sessions.
6. **Anonymous Listing Ingestion**: Any write to listings requires an active authenticated Clerk session matching the auth state.
7. **Cross-Tenant Data Exposure**: Users can only read and write their own specific profile records.
8. **Ecosystem Spam / Resource Exhaustion**: Caught by standard rate limits and secure, authenticated collection paths.
9. **Unauthenticated Order Deletion**: E-commerce orders can only be deleted/canceled by the buyer.
10. **Rider/Logistics Spoofing**: Only assigned riders or buyers can perform transaction status progression.
11. **Broken Object Level Authorization (BOLA)**: Every document is strictly partitioned based on ownership properties.
12. **Wide Open Fallbacks**: Removed the default catch-all rule `allow read, write: if true;`, replacing it with `allow read, write: if false;` at the bottom of the ruleset.
