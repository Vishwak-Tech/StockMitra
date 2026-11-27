TRUNCATE TABLE
  stock_movements,
  stock_transfers,
  sales,
  inventory,
  products,
  branches
RESTART IDENTITY CASCADE;

-- Demo retailer: Vastram, five branches.
INSERT INTO branches (id, code, name, city) VALUES
  (1, 'BR-001', 'Hyderabad', 'Hyderabad'),
  (2, 'BR-002', 'Vijayawada', 'Vijayawada'),
  (3, 'BR-003', 'Chennai', 'Chennai'),
  (4, 'BR-004', 'Bengaluru', 'Bengaluru'),
  (5, 'BR-005', 'Mumbai', 'Mumbai');

-- 30 deterministic saree SKUs across Kanjivaram, Banarasi, Chanderi and Pochampally.
INSERT INTO products (id, sku, name, colour, category, fabric, unit_cost) VALUES
  (1, 'KAN-RED-001', 'Red Kanjivaram Bridal Silk Saree', 'Red', 'Saree', 'Kanjivaram Silk', 9500.00),
  (2, 'KAN-GRN-002', 'Green Kanjivaram Silk Saree', 'Green', 'Saree', 'Kanjivaram Silk', 8500.00),
  (3, 'BAN-BLU-003', 'Blue Banarasi Silk Saree', 'Blue', 'Saree', 'Banarasi Silk', 7000.00),
  (4, 'POC-YEL-004', 'Yellow Pochampally Ikat Saree', 'Yellow', 'Saree', 'Pochampally Ikat', 4500.00),
  (5, 'BAN-RED-005', 'Red Banarasi Silk Saree', 'Red', 'Saree', 'Banarasi Silk', 7200.00),
  (6, 'CHN-PNK-006', 'Pink Chanderi Cotton Silk Saree', 'Pink', 'Saree', 'Chanderi', 3800.00),
  (7, 'KAN-BLU-007', 'Blue Kanjivaram Silk Saree', 'Blue', 'Saree', 'Kanjivaram Silk', 8800.00),
  (8, 'POC-GRN-008', 'Green Pochampally Ikat Saree', 'Green', 'Saree', 'Pochampally Ikat', 4200.00),
  (9, 'BAN-GOL-009', 'Gold Banarasi Wedding Saree', 'Gold', 'Saree', 'Banarasi Silk', 11000.00),
  (10, 'CHN-WHT-010', 'White Chanderi Festive Saree', 'White', 'Saree', 'Chanderi', 4100.00),
  (11, 'KAN-PUR-011', 'Purple Kanjivaram Silk Saree', 'Purple', 'Saree', 'Kanjivaram Silk', 9200.00),
  (12, 'POC-BLK-012', 'Black Pochampally Ikat Saree', 'Black', 'Saree', 'Pochampally Ikat', 4600.00),
  (13, 'BAN-GRN-013', 'Green Banarasi Silk Saree', 'Green', 'Saree', 'Banarasi Silk', 7600.00),
  (14, 'CHN-RED-014', 'Red Chanderi Silk Saree', 'Red', 'Saree', 'Chanderi', 3900.00),
  (15, 'KAN-ORG-015', 'Orange Kanjivaram Bridal Saree', 'Orange', 'Saree', 'Kanjivaram Silk', 9800.00),
  (16, 'POC-BLU-016', 'Blue Pochampally Ikat Saree', 'Blue', 'Saree', 'Pochampally Ikat', 4400.00),
  (17, 'BAN-PNK-017', 'Pink Banarasi Wedding Saree', 'Pink', 'Saree', 'Banarasi Silk', 8900.00),
  (18, 'CHN-GRN-018', 'Green Chanderi Cotton Silk Saree', 'Green', 'Saree', 'Chanderi', 3600.00),
  (19, 'KAN-WHT-019', 'White Kanjivaram Silk Saree', 'White', 'Saree', 'Kanjivaram Silk', 8700.00),
  (20, 'POC-RED-020', 'Red Pochampally Ikat Saree', 'Red', 'Saree', 'Pochampally Ikat', 4300.00),
  (21, 'BAN-BLK-021', 'Black Banarasi Silk Saree', 'Black', 'Saree', 'Banarasi Silk', 8100.00),
  (22, 'CHN-BLU-022', 'Blue Chanderi Festive Saree', 'Blue', 'Saree', 'Chanderi', 4000.00),
  (23, 'KAN-GOL-023', 'Gold Kanjivaram Wedding Saree', 'Gold', 'Saree', 'Kanjivaram Silk', 12500.00),
  (24, 'POC-PNK-024', 'Pink Pochampally Ikat Saree', 'Pink', 'Saree', 'Pochampally Ikat', 4700.00),
  (25, 'BAN-WHT-025', 'White Banarasi Silk Saree', 'White', 'Saree', 'Banarasi Silk', 7800.00),
  (26, 'CHN-YEL-026', 'Yellow Chanderi Silk Saree', 'Yellow', 'Saree', 'Chanderi', 3700.00),
  (27, 'KAN-BLK-027', 'Black Kanjivaram Silk Saree', 'Black', 'Saree', 'Kanjivaram Silk', 9300.00),
  (28, 'POC-PUR-028', 'Purple Pochampally Ikat Saree', 'Purple', 'Saree', 'Pochampally Ikat', 4900.00),
  (29, 'BAN-ORG-029', 'Orange Banarasi Festive Saree', 'Orange', 'Saree', 'Banarasi Silk', 8400.00),
  (30, 'CHN-GOL-030', 'Gold Chanderi Occasion Saree', 'Gold', 'Saree', 'Chanderi', 5200.00);

-- 150 branch/SKU positions. The first four products preserve the locked v3
-- demo scenarios; the remaining products add independent test scenarios.
INSERT INTO inventory (branch_id, product_id, on_hand, reserved, safety_stock) VALUES
  (1, 1, 120, 10, 20),
  (2, 1, 8, 0, 15),
  (3, 1, 17, 2, 15),
  (4, 1, 20, 5, 15),
  (5, 1, 18, 3, 15),
  (1, 2, 15, 0, 15),
  (2, 2, 15, 0, 15),
  (3, 2, 15, 0, 15),
  (4, 2, 15, 0, 15),
  (5, 2, 15, 0, 15),
  (1, 3, 10, 0, 10),
  (2, 3, 10, 0, 10),
  (3, 3, 5, 0, 10),
  (4, 3, 10, 0, 10),
  (5, 3, 10, 0, 10),
  (1, 4, 0, 0, 5),
  (2, 4, 0, 0, 5),
  (3, 4, 12, 0, 5),
  (4, 4, 0, 0, 5),
  (5, 4, 35, 0, 5),
  (1, 5, 18, 0, 12),
  (2, 5, 16, 0, 12),
  (3, 5, 10, 0, 15),
  (4, 5, 100, 5, 10),
  (5, 5, 20, 0, 12),
  (1, 6, 12, 0, 8),
  (2, 6, 15, 0, 8),
  (3, 6, 18, 0, 8),
  (4, 6, 14, 0, 8),
  (5, 6, 80, 0, 8),
  (1, 7, 10, 0, 10),
  (2, 7, 10, 0, 10),
  (3, 7, 3, 0, 10),
  (4, 7, 10, 0, 10),
  (5, 7, 11, 0, 10),
  (1, 8, 20, 0, 10),
  (2, 8, 20, 0, 10),
  (3, 8, 20, 0, 10),
  (4, 8, 20, 0, 10),
  (5, 8, 20, 0, 10),
  (1, 9, 60, 0, 10),
  (2, 9, 12, 0, 10),
  (3, 9, 10, 0, 10),
  (4, 9, 14, 0, 10),
  (5, 9, 5, 0, 10),
  (1, 10, 70, 0, 10),
  (2, 10, 12, 0, 10),
  (3, 10, 14, 0, 10),
  (4, 10, 11, 0, 10),
  (5, 10, 6, 0, 10),
  (1, 11, 8, 0, 10),
  (2, 11, 12, 0, 10),
  (3, 11, 75, 0, 10),
  (4, 11, 13, 0, 10),
  (5, 11, 11, 0, 10),
  (1, 12, 18, 0, 10),
  (2, 12, 17, 0, 10),
  (3, 12, 19, 0, 10),
  (4, 12, 16, 0, 10),
  (5, 12, 18, 0, 10),
  (1, 13, 90, 0, 12),
  (2, 13, 18, 0, 12),
  (3, 13, 12, 0, 12),
  (4, 13, 15, 0, 12),
  (5, 13, 20, 0, 12),
  (1, 14, 18, 0, 10),
  (2, 14, 20, 0, 10),
  (3, 14, 16, 0, 10),
  (4, 14, 22, 0, 10),
  (5, 14, 19, 0, 10),
  (1, 15, 80, 0, 12),
  (2, 15, 10, 0, 12),
  (3, 15, 8, 0, 12),
  (4, 15, 12, 0, 12),
  (5, 15, 9, 0, 12),
  (1, 16, 12, 0, 10),
  (2, 16, 12, 0, 10),
  (3, 16, 12, 0, 10),
  (4, 16, 12, 0, 10),
  (5, 16, 12, 0, 10),
  (1, 17, 25, 0, 10),
  (2, 17, 22, 0, 10),
  (3, 17, 18, 0, 10),
  (4, 17, 16, 0, 10),
  (5, 17, 4, 0, 10),
  (1, 18, 0, 0, 5),
  (2, 18, 0, 0, 5),
  (3, 18, 24, 0, 5),
  (4, 18, 0, 0, 5),
  (5, 18, 40, 0, 5),
  (1, 19, 100, 90, 10),
  (2, 19, 12, 0, 10),
  (3, 19, 12, 0, 10),
  (4, 19, 12, 0, 10),
  (5, 19, 12, 0, 10),
  (1, 20, 55, 0, 10),
  (2, 20, 48, 0, 10),
  (3, 20, 8, 0, 10),
  (4, 20, 8, 0, 10),
  (5, 20, 10, 0, 10),
  (1, 21, 10, 0, 10),
  (2, 21, 10, 0, 10),
  (3, 21, 4, 0, 10),
  (4, 21, 10, 0, 10),
  (5, 21, 10, 0, 10),
  (1, 22, 35, 0, 8),
  (2, 22, 25, 0, 8),
  (3, 22, 30, 0, 8),
  (4, 22, 20, 0, 8),
  (5, 22, 50, 0, 8),
  (1, 23, 75, 0, 10),
  (2, 23, 12, 0, 10),
  (3, 23, 10, 0, 10),
  (4, 23, 10, 0, 10),
  (5, 23, 5, 0, 10),
  (1, 24, 18, 0, 10),
  (2, 24, 17, 0, 10),
  (3, 24, 19, 0, 10),
  (4, 24, 16, 0, 10),
  (5, 24, 18, 0, 10),
  (1, 25, 45, 0, 10),
  (2, 25, 30, 0, 10),
  (3, 25, 25, 0, 10),
  (4, 25, 20, 0, 10),
  (5, 25, 15, 0, 10),
  (1, 26, 0, 0, 5),
  (2, 26, 0, 0, 5),
  (3, 26, 0, 0, 5),
  (4, 26, 28, 0, 5),
  (5, 26, 32, 0, 5),
  (1, 27, 20, 0, 10),
  (2, 27, 18, 0, 10),
  (3, 27, 2, 0, 10),
  (4, 27, 17, 0, 10),
  (5, 27, 16, 0, 10),
  (1, 28, 40, 0, 10),
  (2, 28, 12, 0, 10),
  (3, 28, 12, 0, 10),
  (4, 28, 12, 0, 10),
  (5, 28, 12, 0, 10),
  (1, 29, 65, 0, 10),
  (2, 29, 52, 0, 10),
  (3, 29, 8, 0, 10),
  (4, 29, 7, 0, 10),
  (5, 29, 10, 0, 10),
  (1, 30, 22, 0, 10),
  (2, 30, 22, 0, 10),
  (3, 30, 22, 0, 10),
  (4, 30, 22, 0, 10),
  (5, 30, 22, 0, 10);

-- Sales profile stores cumulative totals for the last 30, 60 and 90 days.
-- Values are deterministic; dates are relative to CURRENT_DATE.
CREATE TEMP TABLE seed_sales_profile (
  product_id INT NOT NULL,
  branch_id INT NOT NULL,
  sales_30d BIGINT NOT NULL DEFAULT 0,
  sales_60d BIGINT NOT NULL DEFAULT 0,
  sales_90d BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, branch_id),
  CHECK (
    sales_30d >= 0
    AND sales_60d >= sales_30d
    AND sales_90d >= sales_60d
  )
);

INSERT INTO seed_sales_profile (product_id, branch_id, sales_30d, sales_60d, sales_90d) VALUES
  (1, 1, 9, 14, 18),
  (1, 2, 90, 105, 120),
  (1, 3, 20, 28, 35),
  (1, 4, 30, 42, 50),
  (1, 5, 24, 32, 40),
  (2, 1, 30, 45, 60),
  (2, 2, 30, 45, 60),
  (2, 3, 30, 45, 60),
  (2, 4, 30, 45, 60),
  (2, 5, 30, 45, 60),
  (3, 1, 12, 18, 24),
  (3, 2, 12, 18, 24),
  (3, 3, 12, 18, 24),
  (3, 4, 12, 18, 24),
  (3, 5, 12, 18, 24),
  (4, 1, 0, 0, 3),
  (4, 2, 0, 0, 0),
  (4, 3, 0, 0, 3),
  (4, 4, 0, 0, 0),
  (4, 5, 0, 0, 8),
  (5, 1, 18, 28, 38),
  (5, 2, 16, 25, 34),
  (5, 3, 120, 150, 180),
  (5, 4, 30, 45, 60),
  (5, 5, 20, 30, 40),
  (6, 1, 12, 20, 28),
  (6, 2, 15, 24, 32),
  (6, 3, 18, 28, 38),
  (6, 4, 14, 22, 30),
  (6, 5, 0, 20, 28),
  (7, 1, 18, 27, 36),
  (7, 2, 15, 24, 32),
  (7, 3, 30, 42, 54),
  (7, 4, 15, 24, 32),
  (7, 5, 16, 25, 34),
  (8, 1, 30, 45, 60),
  (8, 2, 30, 45, 60),
  (8, 3, 30, 45, 60),
  (8, 4, 30, 45, 60),
  (8, 5, 30, 45, 60),
  (9, 1, 30, 45, 60),
  (9, 2, 20, 30, 40),
  (9, 3, 18, 28, 38),
  (9, 4, 20, 30, 40),
  (9, 5, 60, 90, 120),
  (10, 1, 24, 35, 45),
  (10, 2, 18, 28, 38),
  (10, 3, 20, 30, 40),
  (10, 4, 18, 28, 38),
  (10, 5, 90, 110, 130),
  (11, 1, 60, 80, 100),
  (11, 2, 20, 30, 40),
  (11, 3, 24, 36, 48),
  (11, 4, 20, 30, 40),
  (11, 5, 18, 28, 38),
  (12, 1, 24, 36, 48),
  (12, 2, 22, 34, 46),
  (12, 3, 25, 38, 50),
  (12, 4, 20, 32, 44),
  (12, 5, 24, 36, 48),
  (13, 1, 45, 60, 75),
  (13, 2, 20, 30, 40),
  (13, 3, 60, 80, 100),
  (13, 4, 25, 35, 45),
  (13, 5, 30, 45, 60),
  (14, 1, 25, 40, 55),
  (14, 2, 28, 42, 56),
  (14, 3, 22, 35, 48),
  (14, 4, 30, 45, 60),
  (14, 5, 26, 39, 52),
  (15, 1, 30, 45, 60),
  (15, 2, 70, 90, 110),
  (15, 3, 65, 85, 105),
  (15, 4, 55, 75, 95),
  (15, 5, 60, 80, 100),
  (16, 1, 24, 36, 48),
  (16, 2, 24, 36, 48),
  (16, 3, 24, 36, 48),
  (16, 4, 24, 36, 48),
  (16, 5, 24, 36, 48),
  (17, 1, 30, 45, 60),
  (17, 2, 25, 40, 55),
  (17, 3, 28, 42, 56),
  (17, 4, 22, 35, 48),
  (17, 5, 60, 80, 100),
  (18, 1, 0, 0, 0),
  (18, 2, 0, 0, 0),
  (18, 3, 0, 0, 4),
  (18, 4, 0, 0, 0),
  (18, 5, 0, 0, 9),
  (19, 1, 30, 45, 60),
  (19, 2, 30, 45, 60),
  (19, 3, 30, 45, 60),
  (19, 4, 30, 45, 60),
  (19, 5, 30, 45, 60),
  (20, 1, 30, 45, 60),
  (20, 2, 28, 42, 56),
  (20, 3, 60, 80, 100),
  (20, 4, 55, 75, 95),
  (20, 5, 30, 45, 60),
  (21, 1, 30, 45, 60),
  (21, 2, 30, 45, 60),
  (21, 3, 30, 45, 60),
  (21, 4, 30, 45, 60),
  (21, 5, 30, 45, 60),
  (22, 1, 0, 15, 25),
  (22, 2, 0, 10, 18),
  (22, 3, 0, 12, 20),
  (22, 4, 0, 8, 16),
  (22, 5, 0, 20, 30),
  (23, 1, 30, 45, 60),
  (23, 2, 25, 40, 55),
  (23, 3, 20, 32, 44),
  (23, 4, 20, 32, 44),
  (23, 5, 60, 90, 120),
  (24, 1, 30, 45, 60),
  (24, 2, 30, 45, 60),
  (24, 3, 30, 45, 60),
  (24, 4, 30, 45, 60),
  (24, 5, 30, 45, 60),
  (25, 1, 30, 45, 60),
  (25, 2, 28, 42, 56),
  (25, 3, 26, 39, 52),
  (25, 4, 24, 36, 48),
  (25, 5, 22, 34, 46),
  (26, 1, 0, 0, 0),
  (26, 2, 0, 0, 0),
  (26, 3, 0, 0, 0),
  (26, 4, 0, 0, 5),
  (26, 5, 0, 0, 7),
  (27, 1, 30, 45, 60),
  (27, 2, 28, 42, 56),
  (27, 3, 60, 80, 100),
  (27, 4, 28, 42, 56),
  (27, 5, 26, 39, 52),
  (28, 1, 30, 45, 60),
  (28, 2, 22, 34, 46),
  (28, 3, 22, 34, 46),
  (28, 4, 22, 34, 46),
  (28, 5, 22, 34, 46),
  (29, 1, 30, 45, 60),
  (29, 2, 30, 45, 60),
  (29, 3, 60, 80, 100),
  (29, 4, 55, 75, 95),
  (29, 5, 30, 45, 60),
  (30, 1, 25, 40, 55),
  (30, 2, 25, 40, 55),
  (30, 3, 25, 40, 55),
  (30, 4, 25, 40, 55),
  (30, 5, 25, 40, 55);

-- Generate positive-quantity daily sales records.
-- Ordinary SKUs are spread across each 30-day window. For each window,
-- quotient/remainder distribution preserves the exact profile total.
-- Special dead-stock SKUs (4, 18, 26) have sales only on days 70, 75, 80, 85.
-- Anchor KAN-RED-001 / Vijayawada keeps the exact v3 daily pattern:
--   days 1-15: 4/day; days 16-25: 3/day; days 26-30: no rows;
--   total in last 30 days = 90. Older windows retain 15 + 15 units.
WITH expanded AS (
  SELECT
    p.product_id,
    p.branch_id,
    d.day_offset,
    CASE
      WHEN p.product_id IN (4, 18, 26)
        AND d.day_offset IN (70, 75, 80, 85) THEN
        (p.sales_90d / 4) +
        CASE
          WHEN (
            CASE d.day_offset
              WHEN 70 THEN 1
              WHEN 75 THEN 2
              WHEN 80 THEN 3
              ELSE 4
            END
          ) <= (p.sales_90d % 4)
          THEN 1 ELSE 0
        END

      WHEN p.product_id = 1 AND p.branch_id = 2
        AND d.day_offset BETWEEN 1 AND 15 THEN 4
      WHEN p.product_id = 1 AND p.branch_id = 2
        AND d.day_offset BETWEEN 16 AND 25 THEN 3
      WHEN p.product_id = 1 AND p.branch_id = 2
        AND d.day_offset BETWEEN 31 AND 60 THEN
        ((p.sales_60d - p.sales_30d) / 30) +
        CASE
          WHEN (d.day_offset - 30) <=
            ((p.sales_60d - p.sales_30d) % 30)
          THEN 1 ELSE 0
        END
      WHEN p.product_id = 1 AND p.branch_id = 2
        AND d.day_offset BETWEEN 61 AND 90 THEN
        ((p.sales_90d - p.sales_60d) / 30) +
        CASE
          WHEN (d.day_offset - 60) <=
            ((p.sales_90d - p.sales_60d) % 30)
          THEN 1 ELSE 0
        END

      WHEN d.day_offset BETWEEN 1 AND 30 THEN
        (p.sales_30d / 30) +
        CASE WHEN d.day_offset <= (p.sales_30d % 30) THEN 1 ELSE 0 END
      WHEN d.day_offset BETWEEN 31 AND 60 THEN
        ((p.sales_60d - p.sales_30d) / 30) +
        CASE
          WHEN (d.day_offset - 30) <=
            ((p.sales_60d - p.sales_30d) % 30)
          THEN 1 ELSE 0
        END
      ELSE
        ((p.sales_90d - p.sales_60d) / 30) +
        CASE
          WHEN (d.day_offset - 60) <=
            ((p.sales_90d - p.sales_60d) % 30)
          THEN 1 ELSE 0
        END
    END::INT AS quantity
  FROM seed_sales_profile p
  CROSS JOIN generate_series(1, 90) AS d(day_offset)
  WHERE
    (
      p.product_id IN (4, 18, 26)
      AND d.day_offset IN (70, 75, 80, 85)
      AND p.sales_90d > 0
    )
    OR
    (
      p.product_id NOT IN (4, 18, 26)
      AND (
        -- Special anchor: do not generate days 26-30 because its
        -- explicit daily pattern totals 90 units over days 1-25.
        (
          p.product_id = 1
          AND p.branch_id = 2
          AND (
            d.day_offset BETWEEN 1 AND 25
            OR d.day_offset BETWEEN 31 AND 90
          )
        )
        OR
        -- All other branch/SKU pairs use the profile's 30-day windows.
        (
          (p.product_id <> 1 OR p.branch_id <> 2)
          AND (
            (d.day_offset BETWEEN 1 AND 30 AND p.sales_30d > 0)
            OR
            (d.day_offset BETWEEN 31 AND 60 AND p.sales_60d > p.sales_30d)
            OR
            (d.day_offset BETWEEN 61 AND 90 AND p.sales_90d > p.sales_60d)
          )
        )
      )
    )
),
positive_sales AS (
  SELECT product_id, branch_id, CURRENT_DATE - day_offset AS sale_date, quantity
  FROM expanded
  WHERE quantity > 0
)
INSERT INTO sales (product_id, branch_id, sale_date, quantity)
SELECT product_id, branch_id, sale_date, quantity
FROM positive_sales;

-- Explicit IDs were inserted above; synchronize SERIAL sequences.
SELECT setval(
  pg_get_serial_sequence('branches', 'id'),
  (SELECT MAX(id) FROM branches),
  TRUE
);

SELECT setval(
  pg_get_serial_sequence('products', 'id'),
  (SELECT MAX(id) FROM products),
  TRUE
);

DROP TABLE seed_sales_profile;

-- Expected core counts after seeding:
-- branches = 5, products = 30, inventory = 150.
-- KAN-RED-001: Hyderabad sales_30d = 9; Vijayawada = 90.
-- KAN-RED-001: Vijayawada sales_60d = 105; sales_90d = 120.
-- BAN-BLU-003: no branch has transferable stock; Chennai has unmet demand.
-- POC-YEL-004: Mumbai and Chennai have no sales in the last 60 days.
-- CHN-PNK-006: Mumbai has 0 sales in last 30d, 20 in last 60d (slow/excess, not dead).
