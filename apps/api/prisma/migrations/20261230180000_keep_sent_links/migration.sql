-- The links already sent had the account in the identifier and the hash in the
-- value. The API now looks for the hash.
UPDATE "Verification"
SET "identifier" = 'confirm-email:' || "value",
    "value" = split_part("identifier", ':', 2)
WHERE "identifier" ~ '^confirm-email:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$';
