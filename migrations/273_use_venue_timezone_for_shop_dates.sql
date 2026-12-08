-- Keep shop business dates aligned with the existing Asia/Taipei venue-day rule.
-- Function-local settings avoid changing the database or session timezone globally.

BEGIN;

ALTER FUNCTION public.generate_shop_order_no()
  SET timezone TO 'Asia/Taipei';

ALTER FUNCTION public.settle_shop_order(UUID, JSONB, UUID, TEXT, UUID, TEXT, TEXT)
  SET timezone TO 'Asia/Taipei';

COMMIT;
