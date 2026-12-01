CREATE OR REPLACE VIEW "reverie"."entry_responses"
WITH (security_invoker = true)
AS
SELECT DISTINCT
    entry."id" AS "entry_id",
    entry."created_at",
    entry."questionnaire_version",
    entry."name",
    entry."answers" ->> 'birthday' AS "birthday",
    entry."answers" ->> 'how_we_met' AS "how_we_met",
    entry."answers" ->> 'first_impressions' AS "first_impressions",
    entry."answers" ->> 'surprising_fact' AS "surprising_fact",
    entry."answers" ->> 'favourite_memory' AS "favourite_memory",
    entry."answers" ->> 'remember_us' AS "remember_us",
    entry."answers" ->> 'song_recommendation' AS "song_recommendation",
    entry."answers" ->> 'reunion_message' AS "reunion_message",
    entry."answers" ->> 'social_media' AS "social_media",
    entry."answers" ->> 'unsaid_note' AS "unsaid_note",
    EXISTS (
        SELECT 1
        FROM "reverie"."entry_photos" AS photo
        WHERE photo."entry_id" = entry."id"
    ) AS "has_photo"
FROM "reverie"."entries" AS entry;

REVOKE ALL PRIVILEGES ON TABLE "reverie"."entry_responses" FROM PUBLIC;
REVOKE ALL PRIVILEGES ON TABLE "reverie"."entry_responses" FROM anon, authenticated, service_role;
REVOKE ALL PRIVILEGES ON TABLE "reverie"."entry_responses" FROM reverie_app;
