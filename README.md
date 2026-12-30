<p align="center">
  <img src="assets/icon.png" width="96" alt="Fils logo" />
</p>

<h1 align="center">Fils · فلس</h1>

<p align="center">
  A personal expense tracker for Android, in Arabic, for Jordanian dinars.<br />
  It reads your bank SMS, tracks your budget from salary to salary, and keeps every fils on your phone.
</p>

<p align="center">
  <a href="../../releases/latest"><b>⬇ Download the latest APK</b></a>
</p>

---

## Screenshots

| Home | Budget | Analytics |
|:---:|:---:|:---:|
| <img src="docs/screenshots/home.png" width="240" alt="Home: this month's spending, income, net, the month-end summary and notices" /> | <img src="docs/screenshots/budget.png" width="240" alt="Budget: limits per category and what you can spend per day" /> | <img src="docs/screenshots/analytics.png" width="240" alt="Analytics: spending per month and per category" /> |

| Search | Home screen widget | Bank messages |
|:---:|:---:|:---:|
| <img src="docs/screenshots/search.png" width="240" alt="Search: transport expenses this year with their total" /> | <img src="docs/screenshots/widget.png" width="240" alt="Widget: budget left and what you can spend per day" /> | <img src="docs/screenshots/sms.png" width="240" alt="Bank messages waiting for review" /> |

| Cash in hand | Add expense | Commitments |
|:---:|:---:|:---:|
| <img src="docs/screenshots/cash.png" width="240" alt="Allocating an ATM withdrawal to categories" /> | <img src="docs/screenshots/add.png" width="240" alt="Adding an expense with the keypad" /> | <img src="docs/screenshots/commitments.png" width="240" alt="Monthly commitments with due and overdue payments" /> |

<sub>All screenshots use made-up data.</sub>

## What it does

- **Months that follow your salary.** A month starts on the day your salary arrives, not on the 1st. Before the first salary is recorded, it is the calendar month. Pick any earlier month and home, budget and analytics all switch to it. Every entry can be edited, date included.
- **Month-end summary.** When a new salary arrives, a card sums up the month that just ended: total spent, top categories, limits you went over, and what went into your goals.
- **Reads bank SMS.** Messages from your bank are read automatically, in Arabic or English, and wait in a review list. Purchases, salary, CliQ transfers in and out, ATM withdrawals, refunds and deposits are told apart. Codes, ads and declined payments are ignored.
- **Learns your merchants.** Name a merchant and pick its category once, and later purchases there are sorted on their own.
- **Nothing is saved by surprise.** Importing a withdrawal or an income message opens a sheet where you split it first, and edits to an entry are kept only when you tap Save. Closing with unsaved changes always asks first.
- **Cash in hand.** An ATM withdrawal isn't spending yet: it's money you still hold. Whenever you spend some of it, allocate that amount to a category, and it counts as an expense on that day. Editing or deleting an allocated expense puts the difference back in your cash, and you can't spend more cash than you have.
- **Search.** Find any entry by name, merchant, note or amount, filter by type, category and period, and see the totals, for example everything spent on fuel this year.
- **Budgets per category.** Set a limit per category, get warned at 75, 90 or 100 percent, and see how much you can spend per day until the next salary.
- **Commitments.** Monthly or weekly payments (rent, internet, subscriptions), with a reminder on the due day and overdue ones shown in red.
- **Savings goals.** Goals can take a fixed amount from every salary automatically.
- **Analytics.** Spending per month and per category, compared with the month before.
- **Home screen widget.** What's left of this month's budget and how much you can spend per day, without opening the app.
- **Your data stays yours.** Everything is stored on the phone. There are no accounts and no servers, and the app sends nothing anywhere. At the end of each salary month, a backup is written to a folder you choose: a `fils.db` you can restore, plus a CSV per table.

## Install

1. Download `Fils.apk` from the [latest release](../../releases/latest) on your Android phone.
2. Open it and allow installing apps from that source when Android asks.
3. If Play Protect warns that the app is unknown, tap **More details → Install anyway**. It warns because the app isn't from the Play Store and reads SMS.

Requires Android 7 or newer on a 64-bit (arm64) phone.

To update, install the new APK over the old one. Your data stays. See [CHANGELOG.md](CHANGELOG.md) for what changed in each version.

## Build from source

Requirements: Node 20+, JDK 17, and the Android SDK.

```bash
npm install
npm run android        # builds a development version and installs it on a connected phone or emulator
npm start              # starts the dev server, after the first build
```

Checks:

```bash
npm run typecheck && npm run lint && npm test
```

Release APK:

```bash
npx expo prebuild --platform android --clean --no-install
cd android && ./gradlew assembleRelease
# android/app/build/outputs/apk/release/app-release.apk
```

Release builds are signed with the key in `credentials/release.properties`, which is not in the repository. Without it, release builds fall back to the debug key.

## Built with

[Expo](https://expo.dev) SDK 58 · React Native · TypeScript · Expo Router · SQLite with [Drizzle ORM](https://orm.drizzle.team) · FlashList · small Kotlin modules for reading SMS and for the home screen widget.

```
src/
  app/        screens and routes (Expo Router)
  features/   one folder per feature: screens, queries, data changes
  domain/     pure logic with tests: SMS parser, money, salary months, budgets
  db/         schema, migrations, backup and restore
  ui/         theme, shared components, icons
modules/      native Android modules: bank SMS receiver and home screen widget
```
