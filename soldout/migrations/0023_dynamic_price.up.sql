-- V2 запускается до первого бронирования.
ALTER TABLE holds
    ADD COLUMN sector_id uuid NOT NULL,
    ADD COLUMN sold_before integer NOT NULL CHECK (sold_before >= 0),
    ADD COLUMN price_minor bigint NOT NULL CHECK (price_minor BETWEEN 1 AND 249999999999);

CREATE TABLE pricing_policy (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    base_minor bigint NOT NULL CHECK (base_minor > 0),
    step_size integer NOT NULL CHECK (step_size > 0),
    increment_minor bigint NOT NULL CHECK (increment_minor > 0)
);
COMMENT ON TABLE pricing_policy IS 'booking: единый тариф на период продаж';
INSERT INTO pricing_policy (base_minor, step_size, increment_minor) VALUES (500000, 25, 25000);
