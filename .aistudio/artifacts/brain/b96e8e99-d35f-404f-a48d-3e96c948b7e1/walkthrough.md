# Security Summary

**Reviewed Files**: 42  
**Issues Resolved**: 4  

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Weak Password Digest | `src/context/AuthContext.tsx` | 38 | Local account preview passwords were hashed with a non-salted 32-bit bitwise digest. | Medium | Fixed | Replaced with WebCrypto PBKDF2-SHA256 (100,000 iterations + 16-byte random salt) and constant-time equality check, plus Firebase Auth REST integration when configured. |
| Unsafe Trailer & Image Input | `src/components/TrailerModal.tsx`, `src/pages/MovieDetailPage.tsx`, `src/pages/admin/AdminMoviesPage.tsx` | 63, 308, 46 | YouTube IDs and uploaded poster image data URLs were accepted without strict ID/raster validation. | Medium | Fixed | Added `sanitizeYoutubeId` and `sanitizeMediaUrl` in `src/utils/urlSafety.ts`, enforcing strict ID pattern matching and blocking SVG/script data URLs on upload. |
| Unvalidated Payment Parameters | `api/payments/vnpay/create.ts`, `api/_lib/vnpay.ts` | 20, 29 | `bookingId`, `bankCode`, and VNPay gateway URL schemes were not explicitly checked prior to signing. | Medium | Fixed | Added strict alphanumeric format checks for `bookingId` and `bankCode` (`400` on invalid input) and validated `http:` / `https:` URL schemes for VNPay configuration. |
| Client Token Handling | `src/context/AuthContext.tsx`, `src/pages/CheckoutPage.tsx` | 124, 96 | Authenticated API requests needed in-memory bearer token passing without persisting tokens to browser storage. | Medium | Fixed | Held Firebase ID tokens strictly in React memory (`idToken`) and wired them into server VNPay creation and booking status polling. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| VNPay Secret Isolation | `api/_lib/vnpay.ts`, `.env.example` | `VNP_TMN_CODE` and `VNP_HASH_SECRET` are read solely from server `process.env` and never exposed in `VITE_*` client variables. |
| VNPay IPN & Return Separation | `api/_lib/bookingEngine.ts`, `api/payments/vnpay/return.ts`, `api/payments/vnpay/ipn.ts` | Return URL only inspects signature and redirects without confirming bookings; only valid server IPN with `vnp_ResponseCode=00`, `vnp_TransactionStatus=00`, verified HMAC-SHA512 (`timingSafeEqual`), matching `vnp_Amount`, and pending status confirms seats atomically. |
| Double-Booking & Expiry | `api/_lib/bookingEngine.ts` | Seat holds, confirmations, and releases run inside atomic transactions, enforcing `409 Conflict` on held/booked seats and `410 Gone` after hold TTL expiry. |
| Access Control & Admin RBAC | `src/components/ProtectedRoute.tsx`, `src/layouts/AdminLayout.tsx`, `api/bookings/[id].ts` | Customer bookings and checkout endpoints verify caller identity and resource ownership; admin portal enforces `role === 'admin'`. |
| Dependency Audit | `bun.lock` | Executed `bun audit` across 369 packages with 0 vulnerabilities found. |

---

## PoC Verification

### Unsanitized YouTube Trailer ID & SVG Upload Prevention

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe URL / Media Embed Validation |
| Impact | Medium |
| Affected File | `src/components/TrailerModal.tsx:17`, `src/pages/admin/AdminMoviesPage.tsx:46` |
| Test Scenario | `../../watch?v=x<script>` passed as `youtubeId`, and `image/svg+xml` file passed to poster uploader |

#### How It Was Fixed
Created `sanitizeYoutubeId` and `sanitizeMediaUrl` in `src/utils/urlSafety.ts` to allow only `[a-zA-Z0-9_-]{6,20}` video IDs and safe raster MIME types (`png`, `jpeg`, `webp`, `gif`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `../../watch?v=x<script>` enters `TrailerModal` or `AdminMoviesPage` submit | Input enters `sanitizeYoutubeId()` |
| 2 | Fails `YOUTUBE_ID_REGEX` and fails `new URL()` validation at `src/utils/urlSafety.ts:10-33` | Rejected; safely returns fallback ID `'d9MyW72ELq0'` |
| 3 | `image/svg+xml` enters `handlePosterFileChange` at `src/pages/admin/AdminMoviesPage.tsx:46` | Blocked by `allowedTypes` and `SAFE_DATA_IMAGE_REGEX` |
| 4 | Final result | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither path/query characters in trailer IDs nor executable SVG payloads can be rendered in embeds or stored posters.

### VNPay Payment Parameter & Server Verification

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Payment Input & Replay Protection |
| Impact | Medium |
| Affected File | `api/payments/vnpay/create.ts:19-35`, `api/_lib/bookingEngine.ts:917-1063` |
| Test Scenario | Malformed `bankCode: "NCB&vnp_Amount=1"` submitted to `POST /api/payments/vnpay/create` and duplicate/tampered IPN callback submitted to `/api/payments/vnpay/ipn` |

#### How It Was Fixed
`api/payments/vnpay/create.ts` enforces strict regex validation (`400 INVALID_BANK_CODE`), while `BookingEngine.processVnpayIpn` verifies HMAC-SHA512 checksum (`RspCode: 97`), exact `vnp_Amount` (`RspCode: 04`), and idempotency (`RspCode: 02`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request with `"NCB&vnp_Amount=1"` arrives at `api/payments/vnpay/create.ts:28` | Fails `/^[A-Z0-9]{2,20}$/` and returns HTTP `400` |
| 2 | Tampered IPN amount arrives at `api/_lib/bookingEngine.ts:949` | Rejected with `RspCode: '04'`, booking stays `pending_payment` |
| 3 | Replayed IPN after confirmation arrives at `api/_lib/bookingEngine.ts:954` | Rejected idempotently with `RspCode: '02'`, coupon usage not incremented twice |

#### Conclusion
**Fix Verified** - Parameter injection, amount tampering, and duplicate IPN callbacks are blocked at the server boundary.
