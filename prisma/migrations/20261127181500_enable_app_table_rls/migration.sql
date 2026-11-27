ALTER TABLE "reverie"."settings" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reverie_app_settings_all"
    ON "reverie"."settings"
    FOR ALL TO reverie_app
    USING (true)
    WITH CHECK (true);

ALTER TABLE "reverie"."entries" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reverie_app_entries_all"
    ON "reverie"."entries"
    FOR ALL TO reverie_app
    USING (true)
    WITH CHECK (true);

ALTER TABLE "reverie"."entry_photos" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reverie_app_entry_photos_all"
    ON "reverie"."entry_photos"
    FOR ALL TO reverie_app
    USING (true)
    WITH CHECK (true);

ALTER TABLE "reverie"."submission_attempts" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "reverie_app_submission_attempts_all"
    ON "reverie"."submission_attempts"
    FOR ALL TO reverie_app
    USING (true)
    WITH CHECK (true);
