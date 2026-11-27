
-- ============================================================
-- StockMitra | PostgreSQL 16
-- Final Database Schema
-- ============================================================

-- 1. BRANCHES
CREATE TABLE branches (
    id SERIAL PRIMARY KEY,
    code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. PRODUCTS
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(80) NOT NULL,
    colour VARCHAR(50) NOT NULL,
    fabric VARCHAR(80) NOT NULL,
    unit_cost NUMERIC(12, 2) NOT NULL CHECK (unit_cost >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. INVENTORY
CREATE TABLE inventory (
    id SERIAL PRIMARY KEY,
    branch_id INT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    on_hand INT NOT NULL DEFAULT 0 CHECK (on_hand >= 0),
    reserved INT NOT NULL DEFAULT 0 CHECK (reserved >= 0),
    safety_stock INT NOT NULL DEFAULT 0 CHECK (safety_stock >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_inventory_branch_product
        UNIQUE (branch_id, product_id)
);

-- 4. SALES
CREATE TABLE sales (
    id SERIAL PRIMARY KEY,
    product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    branch_id INT NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    sale_date DATE NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sales_product_branch_date
    ON sales (product_id, branch_id, sale_date);

-- 5. STOCK TRANSFERS
CREATE TABLE stock_transfers (
    id BIGSERIAL PRIMARY KEY,
    product_id INT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    source_branch_id INT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    destination_branch_id INT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    quantity INT NOT NULL CHECK (quantity > 0),

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),

    explanation JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,

    CONSTRAINT chk_different_transfer_branches
        CHECK (source_branch_id <> destination_branch_id)
);

-- One open recommendation per SKU.
CREATE UNIQUE INDEX uq_one_pending_transfer_per_sku
    ON stock_transfers (product_id)
    WHERE status = 'PENDING';

CREATE INDEX idx_transfers_source_status
    ON stock_transfers (source_branch_id, status);

CREATE INDEX idx_transfers_destination_status
    ON stock_transfers (destination_branch_id, status);

-- 6. STOCK MOVEMENTS
CREATE TABLE stock_movements (
    id BIGSERIAL PRIMARY KEY,
    transfer_id BIGINT NOT NULL
        REFERENCES stock_transfers(id) ON DELETE RESTRICT,

    movement_type VARCHAR(20) NOT NULL
        CHECK (movement_type IN ('TRANSFER_OUT', 'TRANSFER_IN')),

    branch_id INT NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    product_id INT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,

    quantity_change INT NOT NULL,
    on_hand_before INT NOT NULL CHECK (on_hand_before >= 0),
    on_hand_after INT NOT NULL CHECK (on_hand_after >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_transfer_movement_type
        UNIQUE (transfer_id, movement_type),

    CONSTRAINT chk_movement_balance
        CHECK (
            on_hand_after = on_hand_before + quantity_change
        ),

    CONSTRAINT chk_movement_quantity_sign
        CHECK (
            (movement_type = 'TRANSFER_OUT' AND quantity_change < 0)
            OR
            (movement_type = 'TRANSFER_IN' AND quantity_change > 0)
        )
);

CREATE INDEX idx_movements_created_at
    ON stock_movements (created_at DESC);

CREATE INDEX idx_movements_branch_product
    ON stock_movements (branch_id, product_id);

-- ============================================================
-- IMMUTABLE STOCK MOVEMENT LEDGER
-- ============================================================

CREATE OR REPLACE FUNCTION prevent_stock_movements_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION
        'stock_movements is append-only: % is forbidden',
        TG_OP;
END;
$$;

CREATE TRIGGER trg_stock_movements_immutable
BEFORE UPDATE OR DELETE ON stock_movements
FOR EACH ROW
EXECUTE FUNCTION prevent_stock_movements_mutation();

-- ============================================================
-- CENTRAL INVENTORY METRICS FUNCTION
-- Single source of truth for inventory calculations.
-- All quantity aggregation and ceiling calculations use BIGINT.
-- ============================================================

CREATE OR REPLACE FUNCTION inventory_metrics(
    p_exclude_transfer BIGINT DEFAULT NULL,
    p_cover_days INT DEFAULT 15
)
RETURNS TABLE (
    branch_id INT,
    branch_code VARCHAR,
    branch_name VARCHAR,
    city VARCHAR,

    product_id INT,
    sku VARCHAR,
    product_name VARCHAR,
    category VARCHAR,
    colour VARCHAR,
    fabric VARCHAR,
    unit_cost NUMERIC,

    on_hand INT,
    reserved INT,
    safety_stock INT,

    sales_30d BIGINT,
    sales_60d BIGINT,

    available_stock INT,
    demand_cover BIGINT,
    effective_floor BIGINT,
    target_stock BIGINT,

    pending_out BIGINT,
    pending_in BIGINT,

    transferable BIGINT,
    unmet_demand BIGINT,

    is_dead BOOLEAN,
    is_excess BOOLEAN,
    is_low BOOLEAN,

    cover_days NUMERIC,
    blocked_units BIGINT,
    blocked_cost NUMERIC,

    cover_policy_days INT
)
LANGUAGE sql
STABLE
AS $$
    WITH sales_agg AS (
        SELECT
            s.branch_id,
            s.product_id,

            COALESCE(
                SUM(s.quantity) FILTER (
                    WHERE s.sale_date > CURRENT_DATE - 30
                ),
                0
            )::BIGINT AS sales_30d,

            COALESCE(
                SUM(s.quantity) FILTER (
                    WHERE s.sale_date > CURRENT_DATE - 60
                ),
                0
            )::BIGINT AS sales_60d

        FROM sales s
        GROUP BY s.branch_id, s.product_id
    ),

    pending_out_agg AS (
        SELECT
            st.source_branch_id AS branch_id,
            st.product_id,
            SUM(st.quantity)::BIGINT AS pending_out

        FROM stock_transfers st

        WHERE st.status = 'PENDING'
          AND (
              p_exclude_transfer IS NULL
              OR st.id <> p_exclude_transfer
          )

        GROUP BY st.source_branch_id, st.product_id
    ),

    pending_in_agg AS (
        SELECT
            st.destination_branch_id AS branch_id,
            st.product_id,
            SUM(st.quantity)::BIGINT AS pending_in

        FROM stock_transfers st

        WHERE st.status = 'PENDING'
          AND (
              p_exclude_transfer IS NULL
              OR st.id <> p_exclude_transfer
          )

        GROUP BY st.destination_branch_id, st.product_id
    ),

    base AS (
        SELECT
            b.id AS branch_id,
            b.code AS branch_code,
            b.name AS branch_name,
            b.city,

            p.id AS product_id,
            p.sku,
            p.name AS product_name,
            p.category,
            p.colour,
            p.fabric,
            p.unit_cost,

            i.on_hand,
            i.reserved,
            i.safety_stock,

            COALESCE(sa.sales_30d, 0)::BIGINT AS sales_30d,
            COALESCE(sa.sales_60d, 0)::BIGINT AS sales_60d,

            GREATEST(
                0::BIGINT,
                i.on_hand::BIGINT - i.reserved::BIGINT
            )::INT AS available_stock,

            COALESCE(po.pending_out, 0)::BIGINT AS pending_out,
            COALESCE(pi.pending_in, 0)::BIGINT AS pending_in

        FROM inventory i

        JOIN branches b
            ON b.id = i.branch_id

        JOIN products p
            ON p.id = i.product_id

        LEFT JOIN sales_agg sa
            ON sa.branch_id = i.branch_id
           AND sa.product_id = i.product_id

        LEFT JOIN pending_out_agg po
            ON po.branch_id = i.branch_id
           AND po.product_id = i.product_id

        LEFT JOIN pending_in_agg pi
            ON pi.branch_id = i.branch_id
           AND pi.product_id = i.product_id
    ),

    calculated AS (
        SELECT
            base.*,

            -- Integer ceiling:
            -- CEIL(sales_30d * cover_days / 30)
            (
                sales_30d * p_cover_days::BIGINT + 29
            ) / 30 AS demand_cover,

            GREATEST(
                safety_stock::BIGINT,
                (
                    sales_30d * p_cover_days::BIGINT + 29
                ) / 30
            ) AS effective_floor,

            GREATEST(
                safety_stock::BIGINT,
                (
                    sales_30d * p_cover_days::BIGINT + 29
                ) / 30
            ) AS target_stock,

            (
                on_hand > 0 AND sales_60d = 0
            ) AS is_dead,

            (
                available_stock::BIGINT * 30
                > sales_30d * 90
            ) AS raw_excess

        FROM base
    ),

    classified AS (
        SELECT
            calculated.*,

            (
                raw_excess AND NOT is_dead
            ) AS is_excess,

            (
                available_stock < safety_stock
            ) AS is_low

        FROM calculated
    ),

    final_metrics AS (
        SELECT
            classified.*,

            GREATEST(
                0::BIGINT,
                available_stock::BIGINT
                    - effective_floor
                    - pending_out
            ) AS transferable,

            GREATEST(
                0::BIGINT,
                target_stock
                    - available_stock::BIGINT
                    - pending_in
            ) AS unmet_demand,

            CASE
                WHEN is_dead OR sales_30d = 0 THEN NULL
                ELSE ROUND(
                    available_stock::NUMERIC * 30 / sales_30d,
                    1
                )
            END AS cover_days,

            CASE
                WHEN is_dead THEN available_stock::BIGINT

                WHEN is_excess THEN GREATEST(
                    0::BIGINT,
                    available_stock::BIGINT
                        - (sales_30d * 90 + 29) / 30
                )

                ELSE 0::BIGINT
            END AS blocked_units

        FROM classified
    )

    SELECT
        f.branch_id,
        f.branch_code,
        f.branch_name,
        f.city,

        f.product_id,
        f.sku,
        f.product_name,
        f.category,
        f.colour,
        f.fabric,
        f.unit_cost,

        f.on_hand,
        f.reserved,
        f.safety_stock,

        f.sales_30d,
        f.sales_60d,

        f.available_stock,
        f.demand_cover,
        f.effective_floor,
        f.target_stock,

        f.pending_out,
        f.pending_in,

        f.transferable,
        f.unmet_demand,

        f.is_dead,
        f.is_excess,
        f.is_low,

        f.cover_days,
        f.blocked_units,

        (f.blocked_units * f.unit_cost)::NUMERIC AS blocked_cost,

        p_cover_days AS cover_policy_days

    FROM final_metrics f;
$$;

-- ============================================================
-- SHARED INVENTORY METRICS VIEW
-- Normal application queries use this view.
-- ============================================================

CREATE OR REPLACE VIEW v_inventory_metrics AS
SELECT *
FROM inventory_metrics();