# Cloud language preference setup

The app stores the language choice on-device by default. The Language control also exposes **Cloud sync**. When enabled, an authenticated account's `users.language` setting is fetched and updated through the protected `languagePreference` API. Guest sessions continue using local storage.

Before deploying this update to an existing database, apply this one-time migration:

```sql
ALTER TABLE `users` ADD COLUMN `language` varchar(2) NOT NULL DEFAULT 'ar';
```

Fresh databases should also be created from the updated `drizzle/schema.ts`. The migration is included at `drizzle/migrations/0001_user_language.sql`.
