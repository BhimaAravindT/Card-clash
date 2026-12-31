# Last Bench

A stat card game for cricket and WWE. Play with friends online or against bots, right from your phone.

Seven packs of 50 cards: Test Legends, ODI Greats, T20 Global, Current Heroes, IPL Stars, Women's Stars and WWE Millennial Era.
Choose cricket cards, WWE cards, book cricket, hand cricket or pen fight on the first page.
A game with friends has a room code. A game against bots has none.
The host picks the cricket pack, the number of cards (10, 20, 30, 40 or 50) and the bot level (Easy, Medium or Hard) in the lobby.
Bots never pick a zero, or the stat that was used in the round before. Their rules are in bot.js.
With fewer than 50 cards, each game gets a fresh random pick from the pack.
A stat card game ends when one player holds every card, or after 100 rounds. Then the player with the most cards wins.

There is also book cricket, with 1, 3, 5 or 10 wickets each.
Open the book and look at the last digit of the left page: 2, 4 and 6 are runs, 8 is one run and 0 is out.
Everyone bats once and the most runs wins. The rules are in book.js.

In hand cricket the batter and the bowler throw a number from 1 to 6 at the same time. The same number is out, any other number is runs for the batter. The rules are in hand.js.
In a pen fight everyone flicks a pen in turn, with 1, 2 or 3 pens each. The last pen on the desk wins. The moves are worked out in pen.js.

Create a room, share the code, and friends who type it come straight in. The room has a chat, ready banter lines and pictures to throw.
Chats are never saved. They are gone when the room closes.

To see how many real people are playing, open /stats on the game's link. It shows numbers only, and bots are not counted.

## Run it on your computer

    npm install
    npm start

Then open http://localhost:3000

## Put it online for free with Render

1. Make a new empty repository on GitHub, for example card-clash.
2. In this folder, run these commands. Put your own GitHub name in the last but one line.

        git init
        git add .
        git commit -m "Last Bench"
        git branch -M main
        git remote add origin https://github.com/YOUR-NAME/card-clash.git
        git push -u origin main

3. Sign in at render.com with your GitHub account.
4. Choose New, then Web Service, and pick the card-clash repository.
5. Fill in these settings:
   - Language: Node
   - Build command: npm install
   - Start command: npm start
   - Instance type: Free
6. Press Deploy. After a few minutes Render gives you a link like card-clash.onrender.com.
7. Open that link on your phone and on your friends' phones. One person creates a room and shares the four letter code.

Good to know about the free plan:
- When nobody has used the game for about 15 minutes, Render puts it to sleep. The next visit wakes it up, and that first load can take close to a minute.
- Rooms live in memory. If the game goes to sleep or you push an update, any game in progress ends.
- Every time you push a change to GitHub, Render updates the game by itself.

## Change the cards

Each pack is one file in the decks folder, with one card per line:

    ['Sachin Tendulkar', '#1f78d1', 'b', 200, 15921, 248, 53.78, 51, 46, 115],

The order is name, card colour, role, then the stats in the order shown at the top of the file.
The role is only a note for you: b batter, w bowler, k keeper, a all rounder. WWE cards use w.
On the WWE cards, height is in inches (75 is 6'3") and a stat marked lower: true is won by the lowest number.
Some lines end with one more name. That connects the card to its photo, so leave it as it is.

If a line has a mistake, the server will not start and it tells you which card to fix.

To add a new pack, copy one of the pack files, give it a new name, and add that name to the list in decks/index.js.

After any change to the cards, run this. It tells you if a card is missing a stat or a photo:

    npm test

## Photos

Every card has a real photo. They are part of the game, so nothing is loaded from Wikipedia while you play.
Each pack has one picture file in public/photos with all 50 faces in it, ten across and five down.
decks/photos.json says which place belongs to which player. You can change stats and the order of the cards freely.
A new player needs a new photo in that picture file. Until then the card shows the player's initials.

The photos come from Wikimedia Commons and Flickr under free licences. The photographers are named on the
Photo credits page, which the licences ask for, so please keep that page.

## Daily challenge

Six quick games against the computer every day: cricket cards, WWE cards, book cricket, hand cricket, pen fight and Name Place. They change at midnight India time.
The cards and the way the computer plays are the same for everybody. The player's own pages in book cricket are still luck. Each game can be finished once a day.
The cricket packs take turns, in the order at the top of daily.js. The results and the streak are kept in the player's own browser.

## Activity board

The first page shows games played, friend rooms, visitors and page views. The numbers are real, and bots are not counted as visitors.
No names are kept with these numbers. The board appears after the first game. Render's free plan forgets the totals when it sleeps, so to keep them:

1. Make a free Redis database at upstash.com.
2. In Render, open the service, then Environment, and add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN from the Upstash page.

Put the token only in Render. Never put it in the code or on GitHub.

## Leaderboard

Everybody who plays with a name goes on it by themselves. A line under the name box says so. They can change the name or take it off on the board, and then later games do not put them back. The server counts every result.
A win against bots gives 1 point, against friends 2 and in the daily challenge 3 (first try only). Normal games give at most 20 points a day. The high scores are for one innings in book cricket or hand cricket, with 3 wickets, against bots.
It uses the same Upstash database as the totals. To remove a bad name: Upstash, Data Browser, `lastbench:lb:names`, and change that name to `-`. Do not delete the row, or the next game puts the name back.

## Picture guide and What's new

Both are in public/index.html. `HOW` has the pictures and the short lines for each game. `NEWS` is the What's new list, newest first. When you add something to the game, put it at the top of `NEWS`: players then see a red dot on the What's new button.

## Name Place Animal Thing

The rules are in words.js, with the time for a round, the letters, and the words the bots write (`BOT`). words.json is the word book: it checks every word. A name that is not in it still counts when its letters look like a real name. If a good word is missing, add it to words.json in small letters without spaces, for example `newdelhi`. With friends, the others can accept a word the book does not know, or doubt a rare name.

## Bots, badges and challenges

The bots have three levels, in bot.js, hand.js and pen.js. Hard bots remember every card that was on the desk, learn from a person's earlier throws, and plan one move ahead in a pen fight. They never see a hidden card, or the throw of this ball. Book cricket is only luck, so it has no levels.

The funny lines of the bots are in talk.js. Keep them kind and short. CHANCE in that file is how often they talk.

Badges are in `BADGES` in public/index.html. They are kept in the player's browser only.

After a book cricket or hand cricket game a player can send a challenge link. The name, the score and the balls are kept in the database under `lastbench:dare:` for 30 days, and then they are deleted by themselves. See dare.js.

## Changing the game's link

Render can not rename a link. Make a second web service from the same repository with the new name, then put its link
in NEW_LINK near the top of server.js. The old link then sends everybody to the new one, with their room code.
Keep the old service on Render, or the old link stops working.

## Feedback

Players can send a message from the first page and after a game. To read them, sign in to Upstash, open the database, then Data Browser, then `lastbench:feedback`. The newest is first, and the last 500 are kept.
Without the database, the player is told that the message could not be sent.

## Tip button

Tips are by UPI, for players in India. In public/index.html, put the UPI ID in TIP and the name people see when they pay in PAYEE.
Put a QR code of the same UPI ID in public/upi.svg. If the ID changes, change both. While TIP is empty, nothing shows.
Players outside India get a link to the Ko-fi page in KOFI. Empty KOFI to hide only that button.
Everybody can read the UPI ID, so use one without a phone number. Never put a PIN, a password or a bank account number there.

## Copyright

Created by Bhima Aravind Tammana. © 2026 Bhima Aravind Tammana. All rights reserved.
This covers the game itself. The photos belong to their owners and keep their own licences, listed in public/credits.html.
