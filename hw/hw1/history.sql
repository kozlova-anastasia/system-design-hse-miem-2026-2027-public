-- Только для чистого lite seed на 4 000 мест. Пять истёкших резервов на место до первой продажи.
INSERT INTO holds (id, event_id, seat_id, user_id, status, expires_at, created_at, sector_id, sold_before, price_minor)
SELECT gen_random_uuid(), '10000000-0000-4000-8000-000000000001', 1+(i%4000),
       gen_random_uuid(), 'released', now()-interval '1 hour', now()-interval '70 minutes',
       ('30000000-0000-4000-8000-' || lpad(to_hex(1001+(i%4000)/1000),12,'0'))::uuid,
       0, 500000
FROM generate_series(0,19999) i;
ANALYZE holds;
