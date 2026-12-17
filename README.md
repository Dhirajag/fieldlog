# FieldLog

FieldLog is a small offline-first visit logger for field agents who visit shops throughout the day. Agents can record a visit without a network connection, see visits recorded on the current local day, and let the app attempt synchronization when connectivity is available.

The app is built with React Native, Expo, TypeScript, Expo Router, and Expo SQLite. SQLite is the local source of truth: the app writes a visit to the device before attempting to send it to the simulated API.

## What it does

- Shows today's visits, newest first, with visit, synced, and pending counts.
- Records a shop name and one required outcome:
  - Order placed
  - No order
  - Follow-up
  - Shop closed
- Supports an optional note and optional camera photo.
- Saves visits in a local SQLite database so visit records can be read after an app restart.
- Displays an online/offline indicator and a sync status on each visit.
- Offers manual synchronization with **Sync all**.
- Retries failed uploads with a capped backoff schedule.

## Requirements

- Node.js and npm
- Android or iOS device/emulator, or a browser for the Expo web target
- Expo Go for running the project on a physical device

Native iOS builds require macOS. The app can be opened on a physical iOS or Android device using Expo Go without setting up a store account.

## Install and run

From the project directory:

```bash
npm ci
npm start
```

Use the Expo CLI shortcuts shown in the terminal to select a target, or start one directly:

```bash
npm run android
npm run ios
npm run web
```

The iOS command requires macOS and an available iOS simulator, unless using Expo Go on a device.

## Using FieldLog

1. On **Today's Visits**, tap **Log New Visit**.
2. Enter a shop name and select an outcome. Both fields are required.
3. Optionally add a note or take a shop-front photo.
4. Tap **Save Visit**. The app saves the visit locally before attempting synchronization.
5. Return to the visit list to see its current status. Use **Sync all** to request another sync attempt.

The form prevents another save while a save is in progress. A missing shop name or outcome is shown as a validation error. If local persistence fails, the form displays an error and stays open so the entered values are retained.

## Offline storage and visit data

The SQLite database is named `fieldlog.db`. The `visits` table stores:

| Field | Purpose |
| --- | --- |
| `id` | UUID primary key for the visit |
| `shop_name` | Shop name entered by the agent |
| `outcome` | Selected visit outcome |
| `note` | Optional visit notes |
| `photo_uri` | Optional URI returned by the camera picker |
| `created_at` | Visit creation time in milliseconds |
| `sync_status` | `pending`, `failed`, or `synced` |
| `retry_count` | Number of failed upload attempts |
| `next_retry_at` | Earliest time the visit is eligible for another attempt |
| `synced_at` | Time a successful simulated upload was recorded |

The home screen queries visits within the device's current local calendar day. Synchronization queries all eligible unsynced visits, including visits created on earlier days.

## Synchronization behavior

The app attempts a sync:

- At app startup, after database initialization and the initial visit load
- After saving a visit
- When NetInfo reports a connection
- When the app returns to the foreground
- Every 30 seconds while the app is running
- When **Sync all** is tapped

The sync service checks the connection state before querying visits. It processes eligible visits one at a time and prevents overlapping sync runs within the running app process. A successful response updates the local row to `synced`. A failed request leaves the visit in SQLite, increments its retry count, and records its next eligible retry time.

Retry delays are 5, 10, 20, 40, and 80 seconds for the first five retries; later retries are capped at 5 minutes. Retry metadata is stored in SQLite, so it remains available after the app restarts. The app does not run background tasks while it is closed; a due retry is attempted on a later app event or periodic sync while the app is open.

### Fake API and scope

`src/services/mockApi.ts` is an in-process stub that waits briefly and then reports success. It does not send data to a server. It can simulate a failure for an ID ending in `FAIL`; the app-generated UUIDs do not normally use that suffix, so the Jest suite mocks the API failure directly.

As a result, a `synced` status means the local sync service received a success response from this stub. It does **not** mean data was uploaded, backed up remotely, or retained by a server. The stub's received-ID set exists only in memory and is lost when the process exits.

## Architecture

```text
Expo Router screens
        |
        v
Zustand visit store
        |
        v
Visit repository  <---->  Expo SQLite
        |
        v
Sync service  ---->  NetInfo + simulated API
```

- `app/` contains the two screens and the Expo Router layout.
- `src/database/` initializes SQLite and implements visit reads/writes.
- `src/store/` holds presentation state and calls the repository.
- `src/services/` contains synchronization and the fake API.
- `src/utils/retry.ts` calculates retry delays.
- `src/types/` defines visit and synchronization types.
- `__tests__/` contains Jest tests.

## Tests and type checking

Run the test suite and TypeScript check with:

```bash
npm test -- --runInBand
npm run typecheck
```

The Jest suite covers:

1. **Positive:** successful upload marks a visit as synced.
2. **Negative:** failed upload keeps it unsynced and schedules a retry.
3. **Negative:** an offline device does not start an upload.
4. **Positive:** overlapping sync triggers do not upload the same visit twice in one run.
5. **Positive:** the visit store reloads today's visits after sync so displayed statuses update.
6. **Negative:** the syncing state is cleared when synchronization fails.
7. Retry-delay values, including the 5-minute cap.

These are unit tests with mocked network, repository, and API dependencies. They do not verify SQLite behavior across a real app reinstall, camera permissions, or airplane-mode behavior on a physical device/emulator.

**Latest QA run:** PASS — 3 Jest suites, 8 tests; TypeScript type-check passed.

## Known limitations and next steps

- There is no real backend, authentication, remote backup, or server-side idempotency.
- The displayed visit list reloads after sync attempts, but visits from previous days are not shown on the today's list.
- The camera picker URI is saved as-is. The image is not copied into app-managed permanent storage and may not remain valid indefinitely.
- Photo upload, background synchronization while the app is closed, and database migrations are not implemented.
- Sync failures can be triggered in automated tests; the app UI does not currently expose a control to force a fake API failure.

For production, I would add a real idempotent API, copy photos into durable app-managed storage, classify retryable versus permanent errors, and add migration and device-level offline tests.
