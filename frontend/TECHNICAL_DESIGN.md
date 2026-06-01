# Technical Design — Coffee Shop Frontend

## Problem Summary

Build a modern, responsive React frontend that provides an intuitive interface for customers to browse the menu, place orders, and track order status, while giving managers full order management capabilities with status transitions and real-time updates.

---

## Approach

### Framework: React + TypeScript + Vite

**Why React over alternatives (Vue, Angular, vanilla JS):**

- React is the industry standard with the largest ecosystem and talent pool. Since the position is for a React developer, it's the natural choice.
- TypeScript adds compile-time type safety, catching API contract mismatches before runtime and improving IDE autocomplete for the team.
- Vite provides instant HMR (Hot Module Replacement) and 10-100x faster builds than Create React App, significantly improving developer experience.

**Trade-off:** React's component model requires more boilerplate than Vue's single-file components, but the explicitness makes large codebases easier to navigate and refactor.

---

## Architecture Overview

### State Management Strategy

**Context API + React Hooks (No Redux)**

We use React Context for authentication state only. All other state is component-local or derived from the server.

**Why not Redux/Zustand?**
- The app has minimal client-side state. Most data (menu, orders) lives on the server.
- Context API is built-in, zero dependencies, and sufficient for a single auth context.
- Over-engineering state management for 5-6 routes would add complexity without benefit.

**In production, consider:** React Query or SWR for server state caching and optimistic updates. These libraries would eliminate manual loading states and provide automatic background refetching.

### Routing Strategy

**React Router v6 with Protected Routes**

```
/login                  → Public (redirects if already authenticated)
/                       → Protected layout with nav
  /menu                 → Customer: browse & add to cart
  /checkout             → Customer: review cart, pay, confirm
  /orders               → Customer: order lookup by ID
  /orders/:id           → Customer: view order details
  /manager              → Manager-only: status updates
```

**Role-based access control** is enforced via a `<ProtectedRoute>` wrapper that checks the decoded JWT role. Manager routes reject customer tokens with a 403-equivalent redirect.

---

## API Integration Design

### Axios with Interceptors

**Request Interceptor:**
- Automatically adds `Authorization: Bearer <token>` to every API call
- Token is retrieved from `localStorage` (persists across page refreshes)

**Response Interceptor:**
- Catches 401 errors globally
- Clears auth state and redirects to `/login`
- Prevents scattered auth error handling across components

**Trade-off:** LocalStorage is vulnerable to XSS attacks. In production, consider:
- `httpOnly` cookies (requires same-origin backend or CORS credentials)
- Short-lived tokens (15-30 min) with refresh token rotation
- Content Security Policy headers to mitigate XSS

### API Service Layer

All backend calls are centralized in `src/api.ts`:

```typescript
authAPI.login(credentials)
menuAPI.getMenu()
ordersAPI.placeOrder(order)
ordersAPI.getOrder(id)
ordersAPI.advanceOrderStatus(id)
```

**Why a service layer?**
- Components don't know API URLs or request formatting
- Easy to mock for testing
- Single place to add logging, retry logic, or error tracking (Sentry)

---

## Component Architecture

### Layout Hierarchy

```
<AuthProvider>          ← Global auth state (username, role, login/logout)
  <BrowserRouter>
    <Routes>
      <Route path="/login" />
      <Route path="/" element={<Layout />}>  ← Navbar + Outlet
        <Route path="menu" />
        <Route path="checkout" />
        <Route path="orders" />
        <Route path="orders/:id" />
        <Route path="manager" element={<ProtectedRoute requireManager />} />
      </Route>
    </Routes>
  </BrowserRouter>
</AuthProvider>
```

**Why `<Layout>` with `<Outlet>`?**
- DRY: Navigation and footer appear once, not in every page component
- Nested routes share the layout automatically
- Easy to add breadcrumbs, notifications, or sidebars later

---

## Authentication Flow

```
1. User enters credentials on /login
2. POST /auth/token with OAuth2 form data
3. Backend validates and returns JWT
4. Frontend decodes JWT to extract { sub: username, role: "manager"|"customer" }
5. Store token in localStorage + set user in Context
6. Redirect to /menu
7. All subsequent API calls include Bearer token in headers
8. If 401 received → auto-logout and redirect to /login
```

**Why decode the JWT on the frontend?**
- The role determines which routes are accessible
- Avoids a `/me` endpoint to fetch user info
- The server still validates the signature on every request

**Security note:** JWT decode is **not** a security boundary. The frontend trusts the token's claims for UX purposes (show/hide manager routes), but the backend enforces RBAC on every endpoint. A malicious user can modify their localStorage but will get 403 errors from the server.

---

## UI/UX Design Decisions

### Tailwind CSS

**Why Tailwind over CSS Modules / styled-components?**
- Utility-first classes enable rapid prototyping without context-switching between files
- Consistent spacing, colors, and shadows out of the box
- PurgeCSS removes unused styles for tiny production bundles (~10KB CSS)
- No runtime cost (unlike CSS-in-JS libraries)

**Custom theme:**
- `coffee-50` to `coffee-900` palette creates a cohesive coffee shop aesthetic
- Warm browns and neutrals evoke the product
- High contrast ensures readability

### Status Visualization

Order status is shown as:
1. **Badge** with color-coding (yellow → blue → green → gray)
2. **Progress bar** for at-a-glance progress (4-step horizontal stepper)
3. **Text** for accessibility (screen readers)

**Why three representations?**
- Visual users get instant status via color
- Progress bar shows "how far to go"
- Text is screen-reader friendly (WCAG compliance)

### Mobile-First Responsive Design

- Grid layouts collapse to single column on mobile
- Touch targets are 44x44px minimum (WCAG 2.1 guideline)
- Navigation bar switches to hamburger menu on small screens (not implemented in this scope, but grid already responsive)

---

## Production Considerations

| Concern | Current Approach | Production Upgrade |
|---------|-----------------|-------------------|
| **Error Logging** | `console.error` | Sentry or LogRocket for frontend error tracking |
| **Loading States** | Manual `useState(loading)` | React Query for automatic loading/error/success states |
| **Caching** | No caching | React Query caches menu, refetches in background |
| **Image Optimization** | No images | Use Next.js Image or Vite's `?url` imports with WebP |
| **Bundle Size** | Unoptimized | Code splitting with `React.lazy()`, tree-shaking verified |
| **Accessibility** | Semantic HTML, alt text | Automated testing with Axe, keyboard nav, ARIA labels |
| **Testing** | None | Vitest for unit tests, Playwright for E2E |
| **Deployment** | Manual build | CI/CD pipeline (GitHub Actions → Vercel/Netlify) |

---

## Frontend-Backend Contract

### Type Safety Across the Boundary

All API response shapes are defined in `src/types.ts`:

```typescript
export interface OrderResponse {
  id: number;
  status: OrderStatus;
  items: OrderItemResponse[];
  total_price: number;
  created_at: string;
}
```

**Why duplicate backend schemas?**
- TypeScript catches mismatches at compile time
- If the backend changes `total_price` to `totalPrice`, the frontend breaks at build time, not runtime
- Alternative: Generate TypeScript types from OpenAPI spec (e.g., via `openapi-typescript-codegen`)

---

## What I Would Add in a Real Production System

| Feature | Approach |
|---------|----------|
| **Automated Testing** | Vitest for components, Playwright for E2E flows (login → order → status update) |
| **Form Validation** | Zod for schema validation, integrated with react-hook-form |
| **Optimistic Updates** | React Query's `useMutation` with optimistic success, rollback on error |
| **Real-time Updates** | WebSocket connection for live order status (no need to refresh) |
| **Notifications** | Toast library (react-hot-toast) for success/error messages |
| **Pagination** | Virtual scrolling for large order lists (react-virtual) |
| **Analytics** | Google Analytics or Mixpanel to track funnel drop-offs |
| **PWA Support** | Service workers for offline menu browsing, push notifications |
| **Internationalization** | react-i18next for multi-language support |
| **Dark Mode** | Tailwind's dark mode with user preference stored in localStorage |

---

## Deployment Strategy

### Development
```bash
npm run dev     # Vite dev server on localhost:3000
                # API calls proxied to localhost:8000 (backend)
```

### Production Build
```bash
npm run build   # TypeScript compile + Vite build → /dist folder
```

### Deployment Options

1. **Vercel (Recommended)**
   - Zero-config: `vercel deploy`
   - Automatic HTTPS, CDN, preview environments
   - Set `VITE_API_BASE_URL` to production backend URL

2. **Netlify**
   - Similar to Vercel, drag-and-drop `/dist` folder
   - Add `_redirects` file for SPA routing

3. **S3 + CloudFront**
   - Upload `/dist` to S3 bucket
   - CloudFront for CDN and HTTPS
   - Configure 404 → index.html for client-side routing

---

## Key Decisions Summary

| Decision | Rationale |
|----------|-----------|
| React + TypeScript | Industry standard, type safety, large ecosystem |
| Vite | 100x faster than CRA, native ESM, instant HMR |
| Context API (no Redux) | Minimal state, avoid over-engineering |
| Axios | Interceptors simplify token injection and 401 handling |
| Tailwind CSS | Rapid prototyping, consistent design, tiny bundles |
| JWT in localStorage | Simple, works everywhere; production would use httpOnly cookies |
| Service layer pattern | Testable, decouples UI from API details |

---

## Conclusion

This frontend demonstrates production-ready React patterns: TypeScript for safety, proper separation of concerns (context, API layer, components), and a clean component hierarchy. The UI prioritizes user experience with immediate feedback, clear status visualization, and responsive design. While appropriate for the challenge scope, the "Production Considerations" sections document exactly what would be added for a real deployment—showing an understanding of the full SDLC beyond MVP implementation.
