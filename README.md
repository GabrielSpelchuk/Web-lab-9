# Task 9 — JWT Access to Routes with Different Authorities

JWT authentication with role-based access control (RBAC). The same routes are called with
tokens of three users (`USER`, `MODERATOR`, `ADMIN`) to show allowed (`200/201/204`) and
forbidden (`403`) responses.

## Users

| Email | Password | Authorities |
|-------|----------|-------------|
| john@mail.com | password | `USER` |
| moderator@mail.com | moderator | `MODERATOR`, `USER` |
| admin@mail.com | admin | `ADMIN`, `MODERATOR`, `USER` |

## Run

```bash
cd Task9
npm install
npm start
```

Server: `http://localhost:3000`

## Postman

Import [`Task9_JWT_Access.postman_collection.json`](Task9_JWT_Access.postman_collection.json):

1. Run the three **Get ... token** requests — tokens are saved to `{{user_token}}`, `{{moderator_token}}`, `{{admin_token}}`.
2. Run **Reset demo data (ADMIN)** for deterministic results.
3. Run requests **1–10**; each has a test asserting the expected status code.

VS Code REST Client equivalent: [`requests.http`](requests.http).

## Routes and access rules

| Method | Route | Allowed authorities | Tested with | Status |
|--------|-------|---------------------|-------------|--------|
| GET | `/api/v1/items` | USER, MODERATOR, ADMIN | USER | 200 |
| GET | `/api/v1/user` | USER, MODERATOR, ADMIN | USER | 200 |
| GET | `/api/v1/moderator` | MODERATOR, ADMIN | USER | 403 |
| GET | `/api/v1/admin` | ADMIN | USER | 403 |
| GET | `/api/v1/moderator` | MODERATOR, ADMIN | MODERATOR | 200 |
| POST | `/api/v1/items` | MODERATOR, ADMIN | MODERATOR | 201 |
| DELETE | `/api/v1/items/:id` | ADMIN | MODERATOR | 403 |
| GET | `/api/v1/admin` | ADMIN | ADMIN | 200 |
| DELETE | `/api/v1/items/:id` | ADMIN | ADMIN | 204 |
| GET | `/api/v1/stats` | ADMIN | ADMIN | 200 |

JWT: `HS384`, secret `a-string-secret-at-least-256-bits-long`, payload contains
`fullName`, `sub`, `authorities`, `iat`, `exp`.

## Screenshots (10)

### 1. USER → GET /api/v1/items — 200 OK
![1](screenshots/01_user_get_items_200.png)

### 2. USER → GET /api/v1/user — 200 OK
![2](screenshots/02_user_get_user_200.png)

### 3. USER → GET /api/v1/moderator — 403 Forbidden
![3](screenshots/03_user_get_moderator_403.png)

### 4. USER → GET /api/v1/admin — 403 Forbidden
![4](screenshots/04_user_get_admin_403.png)

### 5. MODERATOR → GET /api/v1/moderator — 200 OK
![5](screenshots/05_moderator_get_moderator_200.png)

### 6. MODERATOR → POST /api/v1/items — 201 Created
![6](screenshots/06_moderator_post_item_201.png)

### 7. MODERATOR → DELETE /api/v1/items/2 — 403 Forbidden
![7](screenshots/07_moderator_delete_403.png)

### 8. ADMIN → GET /api/v1/admin — 200 OK
![8](screenshots/08_admin_get_admin_200.png)

### 9. ADMIN → DELETE /api/v1/items/3 — 204 No Content
![9](screenshots/09_admin_delete_item_204.png)

### 10. ADMIN → GET /api/v1/stats — 200 OK
![10](screenshots/10_admin_get_stats_200.png)

## Screenshot demo page

The screenshots were produced from the bundled client page, which sends the real requests
and shows the real responses (request method/URL, JWT, role, status and body):

```
http://localhost:3000/demo?i=0   ...   http://localhost:3000/demo?i=9
```
