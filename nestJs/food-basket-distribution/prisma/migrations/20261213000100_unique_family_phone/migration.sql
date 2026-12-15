-- Prevent two families from being registered with the same phone number.
CREATE UNIQUE INDEX "Family_phone_key" ON "Family"("phone");
