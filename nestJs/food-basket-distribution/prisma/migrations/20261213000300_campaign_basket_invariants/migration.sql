-- Keep basket counters valid even when the database is accessed outside the API.
ALTER TABLE "Campaign"
ADD CONSTRAINT "Campaign_basket_counts_check"
CHECK (
  "totalBaskets" > 0
  AND "distributedBaskets" >= 0
  AND "distributedBaskets" <= "totalBaskets"
);

-- Support the stable campaign listing order.
CREATE INDEX "Campaign_date_id_idx" ON "Campaign"("date", "id");
