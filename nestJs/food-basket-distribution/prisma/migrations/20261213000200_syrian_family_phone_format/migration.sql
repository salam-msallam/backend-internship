-- Require the Syrian country code followed by exactly nine digits.
ALTER TABLE "Family"
ADD CONSTRAINT "Family_phone_format_check"
CHECK ("phone" ~ '^[+]963[0-9]{9}$');
