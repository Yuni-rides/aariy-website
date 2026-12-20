# Storefront APIs: jo integrate ho chuki hain

Base URL: `https://13-204-28-178.sslip.io/api/v1` (`.env` mein `API_BASE_URL`)
Update: 18 Dec 2026

Saari APIs Next.js server se chalti hain (server components aur server actions). Is liye browser ke Network tab mein yeh nazar nahi aatin.

## Aam baatein

**Response envelope.** Har response is shape mein aata hai:

```json
{ "status": true, "code": "SUCCESS", "message": "Request was successful.", "data": { } }
```

Error par `status: false` hota hai aur `code` mein wajah, jaise `NOT_FOUND`, `UNAUTHORIZED` ya `VALIDATION_ERROR`. `data` us waqt `null` hota hai.

**List.** Har list `data` ke andar `data` (items) aur `meta` deti hai:

```json
{ "data": [ ], "meta": { "page": 1, "limit": 20, "total": 4 } }
```

**Paise.** Raqam hamesha minor units mein aati hai: `{ "amountMinor": 1125000, "currency": "PKR" }`, yani Rs 11,250. Browser chuni hui currency mein badalta hai, aur rate `/store/locale` se aata hai.

**market.** Catalog ki har call `market=ALL` bhejti hai, taake har country ke products dikhen. Checkout mein `market` delivery ki country hoti hai (`PK`, `US`). Collection ki detail is se mustasna hai, dekhein 2.4.

**Images.** API sirf storage key bhejti hai, jaise `sellers/.../products/....jpg`. Frontend is ke aage `NEXT_PUBLIC_S3_BASE_URL` jodta hai.

**Auth headers**

| Header | Kab |
|---|---|
| `Authorization: Bearer <accessToken>` | Signed-in buyer. Token httpOnly cookie `aariy_session` mein rehta hai. |
| `X-Cart-Token: <cartToken>` | Guest ka cart aur guest checkout |
| `X-Order-Token: <orderToken>` | Guest apna order dekhe, confirm ya cancel kare |
| `Idempotency-Key: <uuid>` | Checkout, taake order do baar na bane |

### Product card (yeh shape kai APIs mein dobara aati hai)

```json
{
  "id": "131fa47e-305d-46c2-954c-1417d8de9ee6",
  "slug": "zarveen-couture-maroon-bridal-lehenga-c39ce3",
  "name": "Maroon Bridal Lehenga",
  "brand": { "name": "Zarveen Couture", "slug": "zarveen-couture", "isVerified": true },
  "price": { "amountMinor": 1125000, "currency": "PKR" },
  "compareAtPrice": { "amountMinor": 1800000, "currency": "PKR" },
  "sale": { "name": "December Sale", "slug": "december-sale", "percent": 25 },
  "rating": { "average": 4, "count": 1 },
  "image": "sellers/a3f9.../products/2d63....jpg",
  "inStock": true,
  "sizes": ["L", "M", "S", "XL", "XS"],
  "dispatchDays": { "min": 14, "max": 21 },
  "collections": [{ "name": "Bridal Couture & Lehengas", "slug": "bridal-couture-and-lehengas" }]
}
```

---

## 1. Home aur search

### 1.1 `GET /store/home?market=ALL`
Kahan: home page (category circles, hero banners, trending stores, sales)

```json
{
  "market": "ALL",
  "currency": "PKR",
  "categories": [
    { "id": "0da6...", "name": "Barat & Walima", "slug": "barat-walima", "path": "women/bridal-wear/barat-walima", "depth": 2, "image": "categories/0da6.../....png" }
  ],
  "search": null,
  "banners": [
    {
      "id": "d6bd...", "bannerType": "PROMOTIONAL", "title": "New Year Sale", "subtitle": "15",
      "image": "banners/d6bd.../....jpg", "mobileImage": null, "ctaLabel": "Shop now",
      "link": { "type": "URL", "target": null, "url": null, "path": null },
      "products": [ "<product card> + path" ]
    }
  ],
  "sales": [
    { "id": "2147...", "name": "December Sale", "slug": "december-sale", "description": "December 25% sale", "image": null, "discountPercent": 25, "startsAt": "2026-12-17T17:23:00.000Z", "endsAt": "2026-12-26T17:23:00.000Z" }
  ],
  "trendingStores": [
    { "name": "Zarveen Couture", "slug": "zarveen-couture", "story": "Zarveen Couture", "isVerified": true, "logo": "sellers/.../brands/....jpg", "banner": "sellers/.../brands/....jpg", "city": "Karachi", "productCount": 1, "rating": { "average": 4, "count": 1 }, "products": [ "<product card>" ] }
  ],
  "newArrivals": [ "<product card>" ],
  "trendingProducts": [ "<product card>" ]
}
```
`link.type` in mein se ek hota hai: `BRAND`, `CATEGORY`, `COLLECTION`, `PRODUCT`, `SALE`, `URL`.

### 1.2 `GET /store/home?market=ALL&search=<text>`
Kahan: search box ka dropdown (300 ms rukne ke baad, kam az kam 2 akshar). Response 1.1 jaisa hai, bas `search` bhara hota hai:

```json
"search": {
  "query": "za",
  "products": [ "<product card>" ],
  "productTotal": 2,
  "brands": [ { "id": "f5ff...", "name": "Zaha", "slug": "zaha" } ],
  "categories": [ { "id": "...", "name": "...", "slug": "...", "path": "women/..." } ]
}
```

---

## 2. Catalog

### 2.1 `GET /store/categories?market=ALL`
Kahan: home ka left menu, category pages, filters. Poora tree aata hai, har node mein `children[]`.

```json
{
  "data": [
    {
      "id": "cda1...", "name": "Women", "slug": "women", "path": "women", "depth": 0, "sortOrder": 1,
      "indexable": true, "showInMenu": true, "requiresSizeChart": false, "image": null,
      "children": [
        { "id": "f3e4...", "name": "Bridal Wear", "slug": "bridal-wear", "path": "women/bridal-wear", "depth": 1, "image": null, "children": [ "..." ] }
      ]
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 4 }
}
```

### 2.2 `GET /store/products`
Kahan: category, collection, brand, sale aur search ke results; home ke New Arrivals aur Trending; search na mile to trending.

Query: `market=ALL&brand&collection&category&sale&search&sort&sizes&colors&attrs&minPrice&maxPrice&page&limit`
`sort` in mein se ek: `newest`, `trending`, `top_rated`, `price_asc`, `price_desc`. Search mein `sort` nahi bhejte, to results "Best match" (relevance) ke hisaab se aate hain.

```json
{
  "data": [ "<product card>" ],
  "meta": { "page": 1, "limit": 2, "total": 4 },
  "market": "ALL",
  "currency": "PKR"
}
```

### 2.3 `GET /store/products/:slug?market=ALL`
Kahan: product page. Product na mile to 404.

```json
{
  "id": "bf18...", "slug": "sitara-zewar-rose-elegance-...", "name": "Rosé Elegance – Embroidered Walima Bridal Lehenga",
  "description": "...", "material": "Premium Net, Organza and Silk Lining", "care": "Dry clean only. ...",
  "attributes": {},
  "seo": { "title": "...", "description": "..." },
  "brand": { "name": "Sitara Zewar", "slug": "sitara-zewar", "isVerified": true, "story": null },
  "category": { "name": "Barat & Walima", "path": "women/bridal-wear/barat-walima" },
  "collections": [{ "name": "Bridal Couture & Lehengas", "slug": "bridal-couture-and-lehengas" }],
  "images": [{ "url": "sellers/.../products/....jpg", "alt": "...", "width": 0, "height": 0 }],
  "variants": [
    { "id": "545c...", "size": "XS", "color": "Blush Pink", "options": {}, "sizeSystem": null, "usSize": null, "gtin": null,
      "price": { "amountMinor": 3375000, "currency": "PKR" }, "compareAtPrice": { "amountMinor": 5000000, "currency": "PKR" }, "available": 2 }
  ],
  "sizeChart": { "unit": "IN", "columns": ["Size", "Bust", "..."], "rows": [["XS", "32", "..."]] },
  "deliveryPromise": { "dispatchBy": { "from": "2026-12-20", "to": "2026-12-23" }, "delivery": { "from": "2026-12-22", "to": "2026-12-28" }, "crossBorder": false, "note": null },
  "market": "ALL", "soldBy": "Sitara Zewar",
  "sale": { "percent": 25, "name": "December Sale", "slug": "december-sale" },
  "rating": { "average": 0, "count": 0 }
}
```

### 2.4 Collections
- `GET /store/collections?market=ALL` (ya `&brand=<slug>`). Kahan: collection tabs aur brand page ke "Collections" tab.
- `GET /store/collections/:slug`. Kahan: collection page ki heading. **Yahan `market` nahi bhejte**, kyunke `market=ALL` ke saath API 404 deti hai.

```json
{
  "id": "60c1...", "name": "Bridal Couture & Lehengas", "slug": "bridal-couture-and-lehengas",
  "description": "Heavily embellished bridal lehengas and farshi gharara.",
  "image": "collections/60c1.../....jpg", "imageKey": "collections/60c1.../....jpg",
  "isActive": true, "sortOrder": 0, "metaTitle": "...", "metaDescription": "...",
  "market": "PK", "productCount": 3,
  "createdAt": "2026-12-12T18:52:45.913Z", "updatedAt": "2026-12-12T18:52:45.913Z",
  "seo": { "title": "...", "description": "..." }
}
```
List wali API isi shape ki `data[]` aur `meta` deti hai.

### 2.5 Brands
- `GET /store/brands?market=ALL&page&limit`. Kahan: Stores page.
- `GET /store/brands/:slug?market=ALL`. Kahan: brand page. Brand na mile to 404 "Brand not found".

```json
{ "name": "Sitara Zewar", "slug": "sitara-zewar", "story": null, "isVerified": true, "logo": "sellers/.../brands/....jpg", "banner": "sellers/.../brands/....jpg", "city": "Karachi", "productCount": 2, "rating": { "average": 0, "count": 0 } }
```

### 2.6 Sales
- `GET /store/sales?market=ALL`. Kahan: `/sale` page aur home ka sale badge.
- `GET /store/sales/:slug?market=ALL`. Kahan: `/sale/[slug]`. Sale khatam ho chuki ho to 404 "This sale is not running". Is sale ke products 2.2 se `sale=<slug>` laga kar aate hain.

```json
{ "id": "2147...", "name": "December Sale", "slug": "december-sale", "description": "December 25% sale", "image": null, "discountPercent": 25, "startsAt": "2026-12-17T17:23:00.000Z", "endsAt": "2026-12-26T17:23:00.000Z" }
```
List wali API mein `data` seedha array hota hai.

### 2.7 Reviews: `/store/products/:slug/reviews`
- `GET ?page&limit`. Public. Buyer ka token ho to `myReview` bhi aata hai.
- `POST { rating, title?, body? }`. Buyer token zaroori. Naya review likhta hai, ya pehle wala badal deta hai.
- `DELETE`. Buyer token zaroori.

```json
{
  "data": [ { "id": "...", "rating": 4, "title": "...", "body": "...", "createdAt": "...", "authorName": "...", "isVerifiedPurchase": true } ],
  "meta": { "page": 1, "limit": 2, "total": 0 },
  "summary": { "average": 0, "count": 0, "stars": { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 } },
  "myReview": null
}
```

---

## 3. Country, currency aur address ke qawaid

### 3.1 `GET /store/locale`
Kahan: header ka country aur currency picker, aur keemat ka badalna.

```json
{
  "base": "PKR",
  "marketplaces": [{ "code": "ALL", "name": "All", "currency": "PKR" }],
  "countries": [{ "code": "PK", "name": "Pakistan", "flag": "🇵🇰", "currency": "PKR", "currencyAvailable": true }],
  "currencies": [{ "code": "USD", "name": "US Dollar", "symbol": "$", "decimals": 2, "rate": 0.003616 }],
  "selected": { "code": "PKR", "name": "Pakistani Rupee", "symbol": "Rs", "decimals": 0, "country": null, "fallback": false, "from": { "PKR": 1, "USD": 276.55 } },
  "address": { "...": "3.2 jaisa" },
  "ratesUpdatedAt": "2026-12-18T00:35:59.782Z"
}
```

### 3.2 `GET /store/locale?country=PK`
Kahan: checkout aur address form (state ka label, states ki list, phone ka format). Hum is ka sirf `address` hissa istemal karte hain:

```json
"address": {
  "country": "PK",
  "deliversHere": true,
  "stateLabel": "Province",
  "states": [{ "code": "PB", "name": "Punjab" }],
  "phone": { "country": "PK", "dialCode": "+92", "example": "0301 2345678", "exampleE164": "+923012345678" }
}
```
US ke liye `stateLabel` "State" hota hai aur 51 states aati hain. UAE (AE) ke liye `deliversHere: false` aata hai.

### 3.3 `GET /store/markets?limit=100`
Kahan: delivery wali countries aur payment methods.

```json
{
  "data": [
    { "code": "PK", "name": "Pakistan", "currency": "PKR", "locale": "en-PK", "acceptingOrders": true, "paymentMethods": ["COD", "CARD"], "deliveryMethod": "DOMESTIC_COURIER", "dutyTerms": null, "returnWindowDays": 7 }
  ],
  "meta": { "page": 1, "limit": 20, "total": 2 }
}
```

### 3.4 `GET /provinces?countryCode=PK`
Kahan: states ki `id`, jo cities mangwane mein lagti hai.

```json
{ "data": [{ "id": "94b2...", "code": "AJK", "name": "Azad Jammu and Kashmir", "type": "TERRITORY", "country": { "id": "3727...", "code": "PK", "name": "Pakistan" } }], "meta": { "page": 1, "limit": 20, "total": 7 } }
```

### 3.5 `GET /cities?regionId=<province id>&isActive=true`
Kahan: checkout aur address form mein city ka dropdown. Note: US ki states ke liye abhi 0 cities aati hain.

```json
{ "data": [{ "id": "9d45...", "type": "CITY", "name": "Mirpur", "isActive": true, "countryId": "3727...", "regionId": "94b2...", "region": { "id": "94b2...", "code": "AJK", "name": "Azad Jammu and Kashmir" }, "country": { "id": "3727...", "code": "PK", "name": "Pakistan" } }], "meta": { "page": 1, "limit": 20, "total": 2 } }
```

---

## 4. Login (buyer, OTP)

| API | Body | Response `data` |
|---|---|---|
| `POST /store/auth/otp/request` | `{ "email" }` | Email par code bhejta hai |
| `POST /store/auth/otp/verify` | `{ "email", "code" }` | `{ accessToken, refreshToken, sessionExpiresAt, buyer }`. Pehli dafa login par buyer ban jata hai. |
| `POST /store/auth/refresh` | `{ "refreshToken" }` | Naya `accessToken` (aur `refreshToken`). `proxy.ts` har page se pehle zaroorat ho to token refresh karta hai. |
| `GET /store/me` | Bearer | Profile (dekhein 8) |

Login ke foran baad guest ka data buyer ke paas jata hai:
- `POST /store/cart/merge` `{ cartToken }`: guest ka cart buyer ke cart mein mil jata hai.
- `POST /store/wishlist` `{ productIds: [...] }`: guest ki wishlist ke products (200 tak) buyer ki wishlist mein chale jate hain.

---

## 5. Cart (guest: `X-Cart-Token`, buyer: Bearer)

| API | Body |
|---|---|
| `GET /store/cart?market=ALL` | |
| `POST /store/cart/items?market=ALL` | `{ "variantId", "quantity" }` |
| `PATCH /store/cart/items/:variantId?market=ALL` | `{ "quantity" }` |
| `DELETE /store/cart/items/:variantId?market=ALL` | |

Agar buyer ka token 401 de, to frontend session saaf karke guest ke taur par dobara koshish karta hai.

```json
{
  "cartToken": "guest-cart-token-or-null",
  "market": "PK", "currency": "PKR", "exchangeRate": null,
  "groups": [
    {
      "brand": { "id": "...", "name": "Zarveen Couture" },
      "dispatchBy": { "from": "...", "to": "..." }, "delivery": { "from": "...", "to": "..." },
      "lines": [
        { "variantId": "...", "productSlug": "...", "name": "Maroon Bridal Lehenga", "size": "XL", "color": "Maroon", "quantity": 1, "available": 3,
          "unitPrice": { "amountMinor": 1125000, "currency": "PKR" }, "regularPrice": { "amountMinor": 1800000, "currency": "PKR" }, "lineTotal": { "amountMinor": 1125000, "currency": "PKR" } }
      ],
      "charges": [{ "label": "Delivery", "kind": "DELIVERY", "amount": { "amountMinor": 0, "currency": "PKR" } }],
      "subtotal": { "amountMinor": 1125000, "currency": "PKR" }
    }
  ],
  "totals": { "items": {}, "delivery": {}, "surcharges": {}, "tax": {}, "duties": {}, "dutiesPayableOnDelivery": null, "grandTotal": { "amountMinor": 1125000, "currency": "PKR" } },
  "problems": [],
  "canCheckout": true
}
```
Upar ki sample khaali guest cart se li gayi hai (`groups: []`, `canCheckout: false`). `groups` ka hissa code ke types se likha hai.

---

## 6. Checkout aur orders

### 6.1 `POST /store/checkout`
Headers: Bearer ya `X-Cart-Token`, aur `Idempotency-Key`.

```json
{
  "market": "PK",
  "paymentMethod": "COD",
  "email": "buyer@example.com",
  "address": { "fullName": "...", "phone": "+923161175142", "line1": "...", "line2": "...", "regionCode": "SD", "cityId": "<city id>", "postalCode": "74200" }
}
```
Saved address se order ho to `address` ki jagah `"addressId": "<id>"` jata hai. `address` mein `countryCode` **nahi** bhejte, country `market` se jati hai.

Response:
```json
{ "orderNumber": "<orderNumber>", "status": "AWAITING_COD_CONFIRMATION", "currency": "PKR", "grandTotalMinor": 1125000,
  "payment": { "method": "COD", "reference": null, "redirectUrl": null }, "nextStep": "...", "orderToken": "only-for-guests" }
```
`status` in mein se ek hota hai: `AWAITING_COD_CONFIRMATION`, `PENDING_PAYMENT`, `CONFIRMED`, waghera. `CARD` ke order mein `payment.redirectUrl` par payment ka page khulta hai.
Guest ka `orderToken` httpOnly cookie `aariy_orders` mein rakha jata hai.

### 6.2 Orders
| API | Auth | Kahan |
|---|---|---|
| `GET /store/orders?page&limit&search` | Bearer | Account → Orders |
| `GET /store/orders/:orderNumber` | Bearer ya `X-Order-Token` | `/orders/[orderNumber]` |
| `POST /store/orders/:orderNumber/confirm-cod` | Bearer ya `X-Order-Token` | COD order ki tasdeeq |
| `POST /store/orders/:orderNumber/cancel` `{ reason }` | Bearer ya `X-Order-Token` | Order cancel karna |

List ka ek item:
```json
{ "orderNumber": "<orderNumber>", "status": "CONFIRMED", "placedAt": "...", "brands": 1, "total": { "amountMinor": 1125000, "currency": "PKR" } }
```
Ek order:
```json
{
  "orderNumber": "<orderNumber>", "status": "CONFIRMED", "placedAt": "...", "paymentMethod": "COD", "market": "PK",
  "total": { "amountMinor": 1125000, "currency": "PKR" },
  "delivery": { "name": "...", "city": "...", "region": "...", "country": "PK" },
  "subOrders": [
    { "subOrderNumber": "...", "brand": { "name": "Zarveen Couture" }, "status": "...", "dispatchBy": {}, "deliveryRange": {}, "returnWindowEndsAt": null,
      "total": { "amountMinor": 1125000, "currency": "PKR" },
      "items": [{ "orderLineId": "...", "name": "...", "size": "XL", "color": "Maroon", "quantity": 1, "unitPrice": { "amountMinor": 1125000, "currency": "PKR" } }],
      "tracking": [{ "courier": "...", "trackingNumber": "...", "url": null, "status": "...", "message": null }] }
  ]
}
```

### 6.3 Returns
| API | Body |
|---|---|
| `POST /media/upload` (multipart) | `purpose=RETURN_EVIDENCE`, `files` (5 tak). Response: `[{ "fileId", "key", "url" }]` |
| `POST /store/orders/:orderNumber/returns` | `{ items: [{ orderLineId, quantity }], reason, details?, refundMethod, photoFileIds: [] }` |
| `GET /store/returns?page&limit` | |

```json
{ "caseNumber": "<caseNumber>", "orderNumber": "<orderNumber>", "status": "REQUESTED", "reason": "...", "createdAt": "...",
  "items": [{ "name": "...", "quantity": 1 }], "refundAmount": { "amountMinor": 1125000, "currency": "PKR" } }
```

---

## 7. Wishlist (Bearer)

| API | Body | Response `data` |
|---|---|---|
| `GET /store/wishlist?market=ALL&page&limit` | | `{ data: [<product card> + savedAt], meta, productIds: [], unavailable: [] }` |
| `POST /store/wishlist` | `{ "productId" }` ya `{ "productIds": [...] }` | `{ "productIds": [...], "count": 1 }` |
| `DELETE /store/wishlist/:productId` | | `{ "productIds": [...], "count": 0 }` |

Guest ki wishlist browser ke localStorage mein rehti hai, aur login par 4 wale tareeqe se buyer ke paas chali jati hai.

---

## 8. Account (Bearer)

| API | Body |
|---|---|
| `GET /store/me` | |
| `PATCH /store/me` | `{ firstName?, lastName?, phone?, dateOfBirth?, gender?, profileImageKey? }` |
| `POST /media/upload` | `purpose=PROFILE_IMAGE`, `file` |
| `POST /store/me/deletion-request` | `{ reason? }` |
| `GET /store/me/addresses` | |
| `POST /store/me/addresses` | `{ countryCode, fullName, phone, line1, line2?, regionCode, cityId?, postalCode?, isDefault? }` |
| `PUT /store/me/addresses/:id` | POST jaisa |
| `DELETE /store/me/addresses/:id` | |

Saved address mein `countryCode` **jata hai**. Checkout ke address mein nahi jata.

Profile:
```json
{ "id": "...", "email": "...", "firstName": "...", "lastName": "...", "fullName": "...", "phone": "+92...", "dateOfBirth": null, "gender": null, "profileImageKey": null, "profileImageUrl": null }
```
Address:
```json
{ "id": "...", "label": null, "countryCode": "PK", "fullName": "...", "phone": "+92...", "line1": "...", "line2": null, "regionCode": "SD", "region": { "code": "SD", "name": "Sindh" }, "cityId": "...", "city": { "id": "...", "name": "Karachi" }, "postalCode": "74200", "isDefault": true }
```

---

## 9. Become a seller

| API | Body |
|---|---|
| `POST /seller/auth/register/otp` | `{ "email" }`: email par 6 digit ka code bhejta hai |
| `POST /seller/auth/register` | `{ fullName, email, phone, password, code, businessName, acceptTerms }` |

---

## Backend ke khule sawal
1. `GET /store/collections/:slug?market=ALL` 404 deti hai. Ise bhi `ALL` qubool karna chahiye.
2. US ki states ke liye `/cities` khaali aata hai, is liye US ka order `cityId` ke baghair nahi lagta.
3. Checkout mein `regionCode` mein state ka code (`SD`) jaye ya `/provinces` wali `id`?
4. `GET /store/returns/:caseNumber` maujood nahi.

**Samples kaise liye:** sections 1–3 ke responses 18 Dec ko live API se liye gaye hain (lambi lists chhoti kar di hain). Sections 4–9 ke responses login ke baghair nahi aate, is liye frontend code ke types se likhe hain. Yeh woh fields hain jo frontend parhta hai.
