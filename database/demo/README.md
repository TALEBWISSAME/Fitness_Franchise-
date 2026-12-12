# Fitness Franchise demo data

These scripts target the local fitness_franchise PostgreSQL database and should be run as the database/schema owner in pgAdmin Query Tool.

## Safety and scope

- Take and verify a database backup before the first run. The backup must be restorable to a separate test database before any seed write.
- The seed refuses to adopt an existing matching email unless its own registry already exists.
- The two accounts are dedicated demo accounts. The reset at the start of seed_demo.sql and cleanup_demo.sql only removes feature rows owned by those two account IDs. It preserves their account rows, every unrelated account, and the admin/coach rows. Each seed run resets the two demo password hashes to the values defined in the script and re-confirms those dedicated accounts.
- SMTP is not called. Email confirmations are marked in PostgreSQL.
- Password hashes are BCrypt hashes from the application BCryptPasswordEncoder; plaintext passwords are never stored in these SQL files.
- Do not use the cleanup against accounts that have become real user accounts; it is intended only for the two dedicated demo identities.

## Run / regenerate

1. Make a fresh custom-format database backup and restore it to a separate temporary database to verify it. The backup must predate the first seed run.
2. Open seed_demo.sql in pgAdmin Query Tool connected to fitness_franchise, then execute it as one script (F5).
3. Execute verify_demo.sql and check both rows, assignments, past/upcoming plans, health, meals, workout points, and badges.
4. To reset and reseed, execute seed_demo.sql again. It clears only the data attached to the registered demo members, then recreates it without duplicates.
5. To remove the demonstration feature data while retaining both demo login accounts, execute cleanup_demo.sql.

The generated account passwords are delivered separately to the project owner. Replacing them requires generating new BCrypt hashes with the app's PasswordEncoder and updating the two hash literals in seed_demo.sql.
