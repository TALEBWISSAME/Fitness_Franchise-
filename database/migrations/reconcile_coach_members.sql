-- Optional one-time reconciliation for databases that already applied the
-- earlier Sprint 3 migration which created coach_members.
-- Run only after reviewing the conflicts reported by this migration.
BEGIN;

DO $reconcile_coach_members$
BEGIN
    IF to_regclass('public.coach_members') IS NOT NULL THEN
        IF to_regclass('public.coach_assignments') IS NULL THEN
            RAISE EXCEPTION 'Create coach_assignments before reconciling coach_members';
        END IF;

        EXECUTE 'LOCK TABLE public.coach_members IN ACCESS EXCLUSIVE MODE';
        EXECUTE 'LOCK TABLE public.coach_assignments IN SHARE ROW EXCLUSIVE MODE';

        IF EXISTS (
            SELECT 1
            FROM public.coach_members legacy
            JOIN public.coach_assignments current_assignment
              ON current_assignment.member_id = legacy.member_id
            WHERE current_assignment.coach_id <> legacy.coach_id
        ) THEN
            RAISE EXCEPTION 'Conflicting coach assignments exist; resolve them before migration';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM public.coach_members legacy
            LEFT JOIN public.adherents member ON member.id = legacy.member_id
            LEFT JOIN public.adherents coach ON coach.id = legacy.coach_id
            WHERE member.id IS NULL OR coach.id IS NULL
               OR member.role IS DISTINCT FROM 'MEMBER'
               OR coach.role IS DISTINCT FROM 'COACH'
               OR legacy.member_id = legacy.coach_id
        ) THEN
            RAISE EXCEPTION 'Invalid legacy coach assignments exist; resolve them before migration';
        END IF;

        INSERT INTO public.coach_assignments (member_id, coach_id)
        SELECT member_id, coach_id
        FROM public.coach_members
        ON CONFLICT (member_id) DO NOTHING;

        DROP TABLE public.coach_members;
    END IF;
END
$reconcile_coach_members$;

COMMIT;
