# Kloudspot Crowd Management System — API Contract

**Base URL:** `https://hiring-dev.internal.kloudspot.com`  
**OpenAPI / Swagger UI:** `https://hiring-dev.internal.kloudspot.com/api-docs/` (`swagger-ui-init.js`, OpenAPI 3.0.0, v1.1.0)  
**Authentication:** Bearer JWT (`Authorization: Bearer <token>`)

---

## 1. Auth

### `POST /api/auth/login`
Authenticate and obtain a JWT token.

- **Request Body:**
  ```json
  {
    "email": "string",
    "password": "string"
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "token": "<JWT>"
  }
  ```
  Decoded JWT payload fields: `sub`, `email`, `name`, `role`, `iat`, `exp`.
- **Response `401 Unauthorized`:** Invalid credentials.

---

## 2. Health

### `GET /api/health`
- Swagger lists as public, **but live server requires `Authorization: Bearer <token>`** (returns `401 { "message": "Missing Authorization header" }` without it).

### `GET /api/health/secure` *(Bearer Auth)*
- **Response `200 OK`:**
  ```json
  {
    "ts": 1797326391619,
    "uptime": 3721298.13,
    "node": "v22.21.1",
    "cpuLoad": 0.61,
    "memory": {
      "total": 16767090688,
      "used": 861315072,
      "free": 15905775616,
      "usedPercent": 5.14
    },
    "cpus": 12,
    "redis": "healthy"
  }
  ```

---

## 3. Sites

### `GET /api/sites` *(Bearer Auth)*
Returns all available sites and their zones.

- **Response `200 OK`:** `Site[]`
  ```json
  [
    {
      "siteId": "8bd0d580-fdac-44a4-a6e4-367253099c4e",
      "name": "Dubai Mall",
      "city": "Dubai",
      "country": "UAE",
      "timezone": "Asia/Dubai",
      "zones": [
        {
          "zoneId": "788ab32d-bc8f-4071-9dbc-0bf44ecdb6b1",
          "name": "Dubai Mall HIGH Zone",
          "securityLevel": "high"
        }
      ]
    }
  ]
  ```
  `securityLevel` enum: `"high" | "medium" | "low"`.

### `GET /api/sites/{id}` *(Bearer Auth)*
Returns a single `Site` object by `siteId`. `404` returns `{ "errorMessage": "Site not found" }`.

---

## 4. Analytics *(Bearer Auth)*

All analytics endpoints use `POST`, expect `fromUtc` and `toUtc` in **UTC epoch milliseconds** (`number`), and read from NDJSON datasets.

### `POST /api/analytics/footfall`
Total entry count during the period (not unique visitors).

- **Request Body:** `{ "siteId": "string", "fromUtc": number, "toUtc": number }`
- **Response `200 OK`:**
  ```json
  {
    "siteId": "string",
    "fromUtc": 1797239991952,
    "toUtc": 1797326391952,
    "footfall": 716
  }
  ```

### `POST /api/analytics/dwell`
Average dwell duration in minutes for the period.

- **Request Body:** `{ "siteId": "string", "fromUtc": number, "toUtc": number }`
- **Response `200 OK`:**
  ```json
  {
    "siteId": "string",
    "fromUtc": 1797239991952,
    "toUtc": 1797326391952,
    "avgDwellMinutes": 20.31,
    "dwellRecords": 618
  }
  ```

### `POST /api/analytics/occupancy`
Hourly average occupancy buckets.

- **Request Body:** `{ "siteId": "string", "fromUtc": number, "toUtc": number }`
- **Response `200 OK`:**
  ```json
  {
    "siteId": "string",
    "fromUtc": 1797239991952,
    "toUtc": 1797326391952,
    "timezone": "Asia/Dubai",
    "buckets": [
      {
        "utc": 1797238800000,
        "local": "14/12/2026 13:00:00",
        "avg": 0
      }
    ]
  }
  ```

### `POST /api/analytics/demographics`
Hourly male/female count buckets.

- **Request Body:** `{ "siteId": "string", "fromUtc": number, "toUtc": number }`
- **Response `200 OK`:**
  ```json
  {
    "siteId": "string",
    "fromUtc": 1797239991952,
    "toUtc": 1797326391952,
    "timezone": "Asia/Dubai",
    "buckets": [
      {
        "utc": 1797238800000,
        "local": "14/12/2026 13:00:00",
        "male": 0,
        "female": 0
      }
    ]
  }
  ```

### `POST /api/analytics/entry-exit`
Paginated entry–exit session history.

- **Request Body:**
  ```json
  {
    "siteId": "string",
    "fromUtc": 1797239991952,
    "toUtc": 1797326391952,
    "pageSize": 50,
    "pageNumber": 1
  }
  ```
  (`pageSize` default `50`, `pageNumber` default `1`, 1-indexed)
- **Response `200 OK`:**
  ```json
  {
    "siteId": "string",
    "fromUtc": 1797239991952,
    "toUtc": 1797326391952,
    "pageSize": 50,
    "pageNumber": 1,
    "totalRecords": 716,
    "totalPages": 15,
    "records": [
      {
        "personId": "926ba769-a04b-4988-90a1-56616c6da37a",
        "personName": "Tracy Beer",
        "gender": "female",
        "zoneId": "f100dd38-90f3-4e3e-a9f5-a3e40911c99c",
        "zoneName": "Dubai Mall LOW Zone",
        "severity": "low",
        "entryUtc": 1797326368072,
        "entryLocal": "15/12/2026 09:19:28",
        "exitUtc": null,
        "exitLocal": null,
        "dwellMinutes": null
      }
    ]
  }
  ```
  Note: `exitUtc`, `exitLocal`, and `dwellMinutes` are `null` for active (not yet exited) sessions.

---

## 5. Simulation & Users *(Bearer Auth)*

- `GET /api/sim/start` — Starts live occupancy simulator (`200 { "message": "Simulation started" }`, `409` if already running).
- `GET /api/sim/stop` — Stops live occupancy simulator (`200 { "message": "Simulation stopped" }`, `409` if not running).
- `POST /api/user/create` — Admin only (`role: "admin"`). Body: `{ "name": "string", "email": "string" }`. `201 { "message": "User created successfully" }`, `403 { "errorMessage": "You are not allowed to create user" }`.

---

## 6. Socket.IO Real-Time Events

- **URL:** `https://hiring-dev.internal.kloudspot.com` (standard `/socket.io` path, `transports: ["websocket", "polling"]`)
- **Auth:** Pass JWT via `auth: { token }` (and optionally `extraHeaders: { Authorization: "Bearer " + token }`).
- **Note:** Events broadcast for **all sites**; filter by `siteId` on the client when viewing a specific site.

### `live_occupancy`
```json
{
  "ts": 1797326395093,
  "siteId": "8bd0d580-fdac-44a4-a6e4-367253099c4e",
  "siteOccupancy": 99,
  "zoneId": "f100dd38-90f3-4e3e-a9f5-a3e40911c99c",
  "zoneOccupancy": 30,
  "genderCount": {
    "male": 51,
    "female": 48
  }
}
```

### `alert`
```json
{
  "ts": 1797326396092,
  "eventId": "b6323d89-64d2-434f-9303-a5f0ff5e78f4",
  "direction": "exit",
  "personName": "Steven Legros Sr.",
  "severity": "high",
  "zoneName": "San Francisco International Airport HIGH Zone",
  "zoneId": "d08ffcea-6a2b-4097-99f7-a136b5d61708",
  "siteName": "San Francisco International Airport",
  "siteId": "d72e36d3-ca6c-4051-8b16-170d220d8df9",
  "personId": "eecd70ff-0ced-413b-80f6-232d4ebdbb12"
}
```
(`direction`: `"entry" | "exit"`, `severity`: `"high" | "medium" | "low"`). Also emitted as `sim:event` with an extra `type` field mirroring `direction`.
