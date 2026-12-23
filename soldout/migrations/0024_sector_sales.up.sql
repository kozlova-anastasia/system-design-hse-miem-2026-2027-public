-- Цена зависит только от совершённых продаж в одном секторе.
CREATE INDEX holds_sector_sales_idx ON holds (event_id, sector_id)
    WHERE status = 'confirmed';
