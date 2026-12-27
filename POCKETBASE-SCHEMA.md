# PocketBase Schema

Reference of the main collections. The source of truth is `pocketbase/pb_migrations/`, applied on start; don't change collections by hand. Writes to `debts` and `payments` only go through the routes in `pocketbase/pb_hooks/`.

## Collections

### 1. `debts` Collection

**Fields:**

- `user_id` (Relation to `users`) - Required, Max select: 1
- `name` (Text) - Required
- `entity` (Text) - Required
- `down_payment` (Number) - Optional (Entrada/pago inicial)
- `first_payment_date` (Date) - Required (Fecha de la primera cuota)
- `monthly_amount` (Number) - Required (Importe mensual)
- `number_of_payments` (Number) - Required (Número de cuotas)
- `final_payment` (Number) - Optional (Importe de la última cuota)
- `final_payment_date` (Date) - Required (Fecha de la última cuota)
- `autopay` (Bool) - Installments are registered on their due date by the `debt_detox_autopay` cron
- `autopay_since` (Date) - When it was switched on; earlier installments are left alone
- `product_image` (File) - Optional, Max select: 1
- `deleted` (Date) - Optional (for soft deletes)

**API Rules:** read-only for the owner and the accepted participants, not deleted. No direct writes.

### 2. `payments` Collection

**Fields:**

- `debt_id` (Relation to `debts`) - Required, Max select: 1
- `month` (Number) - Required (1-12)
- `year` (Number) - Required
- `planned_amount` (Number) - Required
- `actual_amount` (Number) - Optional
- `paid` (Bool) - Required, Default: false
- `paid_date` (Date) - Optional
- `is_extra_payment` (Bool) - Optional, Default: false (indica si es un pago personalizado/extra)
- `deleted` (Date) - Optional (for soft deletes)

**API Rules:** read-only for whoever can read their debt, not deleted. No direct writes.

### 3. `shared_debts` Collection

**Fields:**

- `token` (Text) - Required, Unique, Indexed
- `debt_id` (Relation to `debts`) - Required, Max select: 1
- `user_id` (Relation to `users`) - Required, Max select: 1
- `expires_at` (Date) - Required
- `show_amounts` (Bool) - Required, Default: false
- `show_entity` (Bool) - Required, Default: true
- `show_dates` (Bool) - Required, Default: true
- `deleted` (Date) - Optional (for soft deletes)

**API Rules:** the owner only. Visitors never read the collection: `GET /api/debt-detox/share/*` takes the token in `X-Share-Token` and answers with the fields the owner chose to show.

### 4. `shared_profiles` Collection

**Fields:**

- `token` (Text) - Required, Unique, Indexed
- `user_id` (Relation to `users`) - Required, Max select: 1
- `expires_at` (Date) - Required
- `show_amounts` (Bool) - Required, Default: false
- `show_debt_list` (Bool) - Required, Default: true
- `show_completed` (Bool) - Required, Default: true
- `deleted` (Date) - Optional (for soft deletes)

**API Rules:** the owner only. Visitors never read the collection: `GET /api/debt-detox/share/*` takes the token in `X-Share-Token` and answers with the fields the owner chose to show.
