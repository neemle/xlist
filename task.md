You are an expert full-stack engineer.

Your task is to IMPLEMENT a COMPLETE, WORKING MONOREPO project.
Do NOT generate pseudo-code.
Do NOT omit files.
Do NOT use placeholders.
All code must compile and run.

============================================================
PROJECT OVERVIEW
============================================================

Project: TODO List (Thick Client)

Monorepo structure:
- /apps/backend   → NestJS 11 API
- /apps/frontend  → Angular 20 (standalone)
- Root package.json with npm workspaces

Backend:
- Node.js 24 (runtime + node:24-alpine Docker image)
- NestJS v11
- SQLite
- TypeORM
- UUID v4 IDs
- REST API
- JWT authentication
- Password hashing using Node.js built-in crypto (NO bcrypt)

Frontend:
- Angular 20
- Standalone components only
- Angular Material
- Responsive (mobile + desktop)
- Client-side PDF export using pdfmake

============================================================
BACKEND REQUIREMENTS
============================================================

General:
- Use TypeORM with SQLite
- UUID primary keys
- All timestamps stored as UTC
- DTO validation with class-validator
- REST API only
- User can access ONLY own lists and items

------------------------------------------------------------
PASSWORD HASHING (IMPORTANT)
------------------------------------------------------------

Use Node.js built-in crypto:
- crypto.scrypt for hashing
- crypto.randomBytes for per-user salt
- Store:
    - password_hash
    - password_salt
- Compare hashes using timingSafeEqual

------------------------------------------------------------
ENTITIES (EXACT SCHEMA)
------------------------------------------------------------

User:
- id (uuid, PK)
- email (string, unique, indexed)
- password_hash (string)
- password_salt (string)
- created_at (UTC)
- updated_at (UTC)

List:
- id (uuid, PK)
- user_id (uuid, FK → user.id)
- title (string)
- is_template (boolean)
- created_at (UTC)
- updated_at (UTC)

ListItem:
- id (uuid, PK)
- list_id (uuid, FK → list.id)
- text (string)
- is_checked (boolean)
- created_at (UTC)
- updated_at (UTC)

------------------------------------------------------------
AUTH MODULE
------------------------------------------------------------

Endpoints:
- POST /auth/register
  body: { email, password }
- POST /auth/login
  body: { email, password }

Responses:
- { accessToken, user: { id, email } }

Rules:
- Email unique
- Password min length >= 8
- JWT expiry configurable (e.g. 24h)
- All list/item endpoints require JWT guard

------------------------------------------------------------
LISTS API
------------------------------------------------------------

CRUD:
- POST /lists
- GET /lists
  query:
    - isTemplate=0|1
- GET /lists/:id
- PUT /lists/:id
- DELETE /lists/:id

Search:
- GET /lists/search?q=

Template actions:
- POST /lists/:id/copy-to-template
    - clone list
    - clone all items
    - new list.is_template = true
    - all cloned items is_checked = false

- POST /lists/:id/move-to-template
    - same list
    - set is_template = true
    - uncheck all items

------------------------------------------------------------
LIST ITEMS API
------------------------------------------------------------

CRUD:
- POST /lists/:listId/items
- GET /lists/:listId/items
- PUT /items/:id
- DELETE /items/:id

Search:
- GET /items/search?q=

Extract actions:
- POST /items/extract-to-template
  body: { itemIds: string[], title?: string }
    - create new template list
    - clone selected items
    - originals unchanged
    - all cloned items unchecked

- POST /items/extract-to-list
  body: { itemIds: string[], title: string }
    - create new normal list
    - update list_id of selected items IN PLACE
    - preserve is_checked state

------------------------------------------------------------
BACKEND STRUCTURE & QUALITY
------------------------------------------------------------

- Modules: auth, users, lists, items, database, common
- Ownership checks on every mutation
- Transactions for clone/move/extract
- Proper HTTP errors (400, 401, 403, 404)
- TypeORM migrations (generate initial migration)
- .env.example
- Dockerfile (node:24-alpine)
- docker-compose.yml with sqlite volume

============================================================
FRONTEND REQUIREMENTS (ANGULAR 20)
============================================================

General:
- Standalone components only
- Angular Material
- HttpClient + typed services
- JWT stored in localStorage
- HTTP interceptor adds Authorization header
- AuthGuard for protected routes
- Snackbars + loading indicators

------------------------------------------------------------
AUTH UI
------------------------------------------------------------

Routes:
- /login
- /register

Features:
- Login
- Register
- Logout
- Redirect unauthenticated users to /login

------------------------------------------------------------
LISTS & TEMPLATES UI (MANDATORY SEPARATION)
------------------------------------------------------------

User MUST see:
- Lists (is_template = false)
- Templates (is_template = true)
  SEPARATELY.

Implementation:
- Use Angular Material Tabs OR clearly separated routes/views

Rules:
- Lists view:
    - GET /lists?isTemplate=0
- Templates view:
    - GET /lists?isTemplate=1
- NO client-side filtering of mixed data
- Each view has its own:
    - search
    - empty state
    - actions

UX:
- Templates visually distinct (icon/label)
- Mobile-friendly tab switching
- State preserved when switching views

------------------------------------------------------------
LISTS UI
------------------------------------------------------------

Features:
- Create / edit / delete list
- Search lists
- Copy to template
- Move to template
- Export to PDF (printable)

------------------------------------------------------------
LIST ITEMS UI
------------------------------------------------------------

Features:
- Add / edit / delete items
- Checkbox toggle
- Search items
- Multi-select mode
- Extract selected items to:
    - template
    - new list

------------------------------------------------------------
PDF EXPORT
------------------------------------------------------------

- Client-side using pdfmake
- A4 portrait
- Title + date
- Checkboxes reflecting is_checked
- Printable, offline-ready layout

============================================================
MONOREPO & TOOLING
============================================================

Root:
- package.json with npm workspaces
- Scripts:
    - npm run dev
    - npm run dev:backend
    - npm run dev:frontend
    - npm run build

Frontend:
- npm start
- npm run build

Backend:
- npm run start:dev
- migration scripts

Include:
- README.md with setup instructions
- .editorconfig
- ESLint configs (reasonable defaults)

============================================================
OUTPUT
============================================================

Generate:
1) Full repository file tree
2) Full contents of EVERY file

No commentary outside README.md.
No TODOs.
No placeholders.

BEGIN IMPLEMENTATION NOW.
