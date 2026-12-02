-- Livreur de test pour les appels API (remplacer le UUID si besoin)
INSERT INTO couriers (id, name, phone, payout_number)
VALUES (
    '11111111-1111-4111-8111-111111111111',
    'Moussa Konate',
    '+221700000000',
    '+221700000000 (Wave)'
)
ON CONFLICT (phone) DO NOTHING;
