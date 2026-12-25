CREATE OR REPLACE FUNCTION public.reconcile_budget_spent_after_transaction_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public, pg_temp
AS $$
BEGIN
  IF OLD.type = 'expense' THEN
    UPDATE public.budgets AS b
    SET spent = GREATEST(COALESCE(b.spent, 0) - OLD.amount, 0),
        updated_at = NOW()
    WHERE b.user_id = OLD.user_id
      AND b.category = OLD.category
      AND b.month = to_char(OLD.date AT TIME ZONE 'UTC', 'YYYY-MM');
  END IF;

  RETURN OLD;
END;
$$;

CREATE TRIGGER reconcile_budget_spent_after_transaction_delete
AFTER DELETE ON public.transactions
FOR EACH ROW
EXECUTE FUNCTION public.reconcile_budget_spent_after_transaction_delete();