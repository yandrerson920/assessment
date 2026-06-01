# Testing Guide — Coffee Shop Order Management System

This guide provides comprehensive instructions for testing the full-stack application to verify all requirements are met.

---

## Pre-Test Setup

### 1. Start the Backend

```bash
cd backend
source venv/bin/activate          # Windows: venv\Scripts\activate
uvicorn app.main:app --reload
```

**Verify:** Open http://localhost:8000/docs — You should see the Swagger UI

### 2. Start the Frontend

```bash
cd frontend
npm install                       # First time only
npm run dev
```

**Verify:** Open http://localhost:3000 — You should see the login page

---

## Test Workflow 1: Customer Journey

### Test 1.1: Customer Login

1. Navigate to http://localhost:3000
2. Enter credentials:
   - Username: `customer`
   - Password: `customer123`
3. Click "Sign in"

**Expected:**
- ✅ Redirected to `/menu`
- ✅ Navigation bar shows "Welcome, customer"
- ✅ No "Manager Dashboard" link visible

### Test 1.2: View Menu

**Requirements:**
- ✅ GET /menu endpoint returns complete list of products
- ✅ Base prices displayed
- ✅ All variations shown with price changes

**Verify:**
- Latte ($4.00) with 3 variations: Pumpkin Spice (+$0.50), Vanilla (+$0.30), Hazelnut (+$0.40)
- Espresso ($2.50) with 2 variations: Single Shot (+$0.00), Double Shot (+$1.00)
- Macchiato ($4.00) with 2 variations: Caramel (+$0.50), Vanilla (+$0.30)
- Iced Coffee ($3.50) with 3 variations: Regular (+$0.00), Sweetened (+$0.30), Extra Ice (+$0.20)
- Donuts ($2.00) with 3 variations: Glazed (+$0.00), Jelly (+$0.30), Boston Cream (+$0.50)

### Test 1.3: Add Items to Cart

1. Select "Latte" with "Vanilla" variation
2. Click "Add to Cart"
3. Select "Donuts" with "Glazed" variation
4. Click "Add to Cart"

**Expected:**
- ✅ Cart shows: "Cart: 2 items ($6.30)"
- ✅ Cart summary below shows both items
- ✅ Total: $6.30 (Latte $4.00 + Vanilla $0.30 + Donuts $2.00)

### Test 1.4: Place Order (Payment Integration)

1. Click "Checkout →" button
2. Review order summary
3. Click "Place Order & Pay"

**Expected:**
- ✅ Shows "Processing Payment..." loading state
- ✅ **Backend terminal logs:**
  ```
  [Payment Service] Status: 200 | Response: {payment response}
  ```
- ✅ Payment service called at `https://challenge.trio.dev/api/v1/payment`
- ✅ Payment request: `{"value": 630}` (dollars converted to cents)
- ✅ On success: Order confirmation screen appears
- ✅ Order initialized with status "Waiting"
- ✅ Order ID displayed (e.g., #1)

**Note the Order ID for next tests!**

### Test 1.5: View Order Details

1. From confirmation screen, click "View Order Details"
   OR: Navigate to "Orders" → Enter order ID → "View Order"

**Requirements:**
- ✅ GET /orders/{id} returns full order information

**Expected:**
- ✅ All ordered items displayed with variations
- ✅ Individual item pricing shown (base + variation)
- ✅ Total order price: $6.30
- ✅ Current status: "Waiting"
- ✅ Order creation timestamp shown
- ✅ Status progress bar shows "Waiting" active

---

## Test Workflow 2: Manager Operations

### Test 2.1: Manager Login

1. Click "Logout"
2. Enter credentials:
   - Username: `manager`
   - Password: `manager123`
3. Click "Sign in"

**Expected:**
- ✅ Redirected to `/menu`
- ✅ Navigation bar shows "Welcome, manager" with "MANAGER" badge
- ✅ "Manager Dashboard" link visible in navigation

### Test 2.2: Access Manager Dashboard

1. Click "Manager Dashboard" in navigation

**Requirements:**
- ✅ PATCH /orders/{id}/status is Manager-only
- ✅ Enforces role-based access control

**Expected:**
- ✅ Manager dashboard loads successfully
- ✅ Order lookup interface visible

### Test 2.3: Look Up Order

1. Enter the order ID from Test 1.4 (e.g., 1)
2. Click "Lookup"

**Expected:**
- ✅ Order details displayed
- ✅ Current status shown (should be "Waiting")
- ✅ Status flow visualization shows current position
- ✅ "Advance to Preparation →" button visible

### Test 2.4: Advance Status (Waiting → Preparation)

**Requirements:**
- ✅ Status transitions follow strict sequence: Waiting → Preparation → Ready → Delivered
- ✅ Integrates with notification service
- ✅ Displays notification response in terminal

1. Click "Advance to Preparation →"

**Expected:**
- ✅ Shows "Updating Status..." loading state
- ✅ **Backend terminal logs:**
  ```
  [Notification Service] Status: 200 | Response: {notification response}
  ```
- ✅ Notification service called at `https://challenge.trio.dev/api/v1/notification`
- ✅ Notification request: `{"status": "Preparation"}`
- ✅ Success message: "Status updated to: Preparation"
- ✅ Status badge updates to "Preparation" (blue)
- ✅ Progress bar advances
- ✅ Button changes to "Advance to Ready →"

### Test 2.5: Advance Status (Preparation → Ready)

1. Click "Advance to Ready →"

**Expected:**
- ✅ Backend logs notification service call
- ✅ Status updates to "Ready" (green)
- ✅ Progress bar advances
- ✅ Button changes to "Advance to Delivered →"

### Test 2.6: Advance Status (Ready → Delivered)

1. Click "Advance to Delivered →"

**Expected:**
- ✅ Backend logs notification service call
- ✅ Status updates to "Delivered" (gray)
- ✅ Progress bar shows all steps complete
- ✅ Message: "Order is complete (Delivered)"
- ✅ No further status update button available

### Test 2.7: Attempt to Advance Delivered Order

1. Try to advance the order again

**Expected:**
- ✅ Button disabled or shows "Order is complete"
- ✅ If API called directly: Returns 400 error "Order is already in its final status"

---

## Test Workflow 3: Role-Based Access Control

### Test 3.1: Customer Cannot Access Manager Dashboard

1. Logout from manager account
2. Login as customer (`customer` / `customer123`)
3. Try to navigate to http://localhost:3000/manager

**Expected:**
- ✅ Automatically redirected to `/menu`
- ✅ 403 Forbidden equivalent (client-side route guard)

### Test 3.2: Unauthenticated User Cannot Access Protected Routes

1. Logout
2. Try to navigate to http://localhost:3000/menu

**Expected:**
- ✅ Automatically redirected to `/login`
- ✅ Protected routes require authentication

### Test 3.3: Customer Cannot Call Manager Endpoint

**Manual API Test:**

```bash
# Get customer token
CUSTOMER_TOKEN=$(curl -s -X POST http://localhost:8000/auth/token \
  -d "username=customer&password=customer123" | jq -r .access_token)

# Try to advance order status (should fail)
curl -X PATCH http://localhost:8000/orders/1/status \
  -H "Authorization: Bearer $CUSTOMER_TOKEN"
```

**Expected:**
- ✅ Returns 403 Forbidden
- ✅ Error: "Manager access required"

---

## Test Workflow 4: Error Handling

### Test 4.1: Invalid Credentials

1. On login page, enter:
   - Username: `wrong`
   - Password: `wrongpassword`
2. Click "Sign in"

**Expected:**
- ✅ Error message: "Login failed. Please check your credentials."
- ✅ Remains on login page

### Test 4.2: Invalid Product in Order

**Manual API Test:**

```bash
TOKEN=$(curl -s -X POST http://localhost:8000/auth/token \
  -d "username=customer&password=customer123" | jq -r .access_token)

curl -X POST http://localhost:8000/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"items":[{"product":"InvalidProduct","variation":"Test"}]}'
```

**Expected:**
- ✅ Returns 400 Bad Request
- ✅ Error: "Product 'InvalidProduct' is not on the menu"

### Test 4.3: Invalid Variation

**Manual API Test:**

```bash
curl -X POST http://localhost:8000/orders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"items":[{"product":"Latte","variation":"InvalidVariation"}]}'
```

**Expected:**
- ✅ Returns 400 Bad Request
- ✅ Error: "Variation 'InvalidVariation' is not available for 'Latte'"

### Test 4.4: Order Not Found

1. As manager, lookup order ID 99999

**Expected:**
- ✅ Error message: "Order #99999 not found"
- ✅ Returns 404 Not Found

---

## Test Checklist Summary

### Backend Requirements ✓

- [x] JWT authentication with role in payload (not separate header)
- [x] Manager and Customer roles enforced
- [x] GET /menu returns complete product catalog with variations
- [x] POST /orders places order with payment integration
- [x] Payment service called and response displayed in terminal
- [x] Order only created on payment success
- [x] All orders initialized with "Waiting" status
- [x] GET /orders/{id} returns full order details
- [x] PATCH /orders/{id}/status advances status (Manager only)
- [x] Status transitions strictly enforced: Waiting → Preparation → Ready → Delivered
- [x] Notification service called on status update
- [x] Notification response displayed in terminal

### Frontend Requirements ✓

- [x] Login page with JWT authentication
- [x] Role-based navigation and routing
- [x] Menu page displays all products with variations and pricing
- [x] Add to cart functionality
- [x] Checkout with order placement
- [x] Order confirmation screen
- [x] Order detail view with status tracking
- [x] Manager dashboard with order lookup
- [x] Status advancement with visual feedback
- [x] Responsive design
- [x] Error handling and loading states

### Technical Design ✓

- [x] Backend TECHNICAL_DESIGN.md with architecture analysis
- [x] Frontend TECHNICAL_DESIGN.md with trade-offs documented
- [x] Both documents compare alternatives and justify decisions
- [x] Production considerations documented

### Documentation ✓

- [x] Backend README with setup instructions
- [x] Frontend README with setup instructions
- [x] Root README with full-stack overview
- [x] .env.example files for both projects
- [x] Code comments explaining rationale and trade-offs

---

## Expected Terminal Output

When running the full workflow, your backend terminal should show:

```
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process...
INFO:     Started server process
INFO:     Waiting for application startup.
INFO:     Application startup complete.

# Customer places order:
[Payment Service] Status: 200 | Response: {'status': 'success', ...}
INFO:     POST /orders -> 201 Created

# Manager advances status (3 times):
[Notification Service] Status: 200 | Response: {'status': 'sent', ...}
INFO:     PATCH /orders/1/status -> 200 OK

[Notification Service] Status: 200 | Response: {'status': 'sent', ...}
INFO:     PATCH /orders/1/status -> 200 OK

[Notification Service] Status: 200 | Response: {'status': 'sent', ...}
INFO:     PATCH /orders/1/status -> 200 OK
```

---

## Performance Testing (Optional)

### Concurrent Orders

```bash
# Place 10 orders concurrently
for i in {1..10}; do
  curl -X POST http://localhost:8000/orders \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"items":[{"product":"Espresso","variation":"Single Shot"}]}' &
done
wait
```

**Expected:**
- ✅ All orders created successfully
- ✅ Each order has unique ID
- ✅ Payment service called 10 times

### Status Update Race Condition

```bash
# Try to advance same order twice simultaneously
curl -X PATCH http://localhost:8000/orders/1/status \
  -H "Authorization: Bearer $MANAGER_TOKEN" &
curl -X PATCH http://localhost:8000/orders/1/status \
  -H "Authorization: Bearer $MANAGER_TOKEN" &
wait
```

**Expected:**
- ✅ One succeeds, one fails (order already advanced)
- ✅ No duplicate status transitions

---

## Success Criteria

All test workflows complete successfully with:
- ✅ No 500 errors
- ✅ All external service integrations working (payment, notification)
- ✅ Role-based access control enforced
- ✅ Status transitions strictly sequenced
- ✅ Proper error messages for invalid inputs
- ✅ Loading states and success/error feedback
- ✅ Responsive UI on mobile and desktop
- ✅ Terminal logs show payment and notification service calls

---

## Troubleshooting

**Frontend won't start?**
- Run `npm install` in `/frontend`
- Check Node.js version (18+)
- Delete `node_modules` and reinstall

**Backend errors?**
- Activate virtual environment
- Reinstall: `pip install -r requirements.txt`
- Check Python version (3.9+)

**CORS errors?**
- Verify frontend runs on http://localhost:3000
- Check backend CORS config allows this origin

**Payment/Notification service errors?**
- Check internet connection
- Verify URLs in `.env` or `config.py`
- Test URLs manually: `curl -X POST https://challenge.trio.dev/api/v1/payment -d '{"value": 100}'`

---

## Automated Testing (Future Enhancement)

In production, these manual tests would be automated:

**Backend:**
```bash
pytest tests/ -v --cov=app --cov-report=html
```

**Frontend:**
```bash
npm run test              # Vitest unit tests
npm run test:e2e          # Playwright E2E tests
```

**Example E2E test structure:**
```typescript
test('customer can place order', async ({ page }) => {
  await page.goto('http://localhost:3000')
  await page.fill('#username', 'customer')
  await page.fill('#password', 'customer123')
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL(/.*menu/)
  // ... rest of test
})
```
