-- SQLite. Each input row is one week, region and product.
-- Use totals to weight the rates by their actual denominators.
CREATE VIEW period_kpis AS
SELECT period,
       MIN(week) AS start_date,
       DATE(MAX(week), '+6 days') AS end_date,
       SUM(orders) AS orders,
       SUM(grossRevenueUsd) AS gross_sales,
       SUM(discountUsd) AS discounts,
       SUM(revenueUsd) AS net_revenue,
       SUM(costUsd) AS product_cost,
       SUM(revenueUsd - costUsd) AS gross_profit,
       SUM(revenueUsd - targetRevenueUsd) AS target_gap,
       100.0 * SUM(revenueUsd - costUsd) / NULLIF(SUM(revenueUsd), 0) AS margin_pct,
       100.0 * SUM(discountUsd) / NULLIF(SUM(grossRevenueUsd), 0) AS discount_pct
FROM sales
GROUP BY period;

-- The three signed movements reconcile the two profit totals exactly.
CREATE VIEW profit_bridge AS
SELECT p.gross_profit AS starting_profit,
       c.gross_sales - p.gross_sales AS sales_effect,
       p.discounts - c.discounts AS discount_effect,
       p.product_cost - c.product_cost AS cost_effect,
       c.gross_profit - p.gross_profit AS profit_change,
       c.gross_profit AS ending_profit
FROM period_kpis AS p
CROSS JOIN period_kpis AS c
WHERE p.period = 'previous' AND c.period = 'current';

-- Join like-for-like segments and rank by dollar contribution to the change.
CREATE VIEW segment_performance AS
WITH grouped AS (
    SELECT region, product, period,
           SUM(revenueUsd - costUsd) AS profit,
           100.0 * SUM(discountUsd) / NULLIF(SUM(grossRevenueUsd), 0) AS discount_pct,
           100.0 * SUM(revenueUsd - costUsd) / NULLIF(SUM(revenueUsd), 0) AS margin_pct
    FROM sales
    GROUP BY region, product, period
)
SELECT c.region, c.product, p.profit AS prior_profit, c.profit AS current_profit,
       c.profit - p.profit AS profit_change, c.discount_pct, c.margin_pct
FROM grouped AS c
JOIN grouped AS p USING (region, product)
WHERE c.period = 'current' AND p.period = 'previous'
ORDER BY profit_change, c.region, c.product;
