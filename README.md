# Card Clash

A stat card game for cricket and WWE. Play with friends online or against bots, right from your phone.

Five packs of 50 cards: Test Legends, ODI Greats, T20 Global, Current Heroes and WWE Millennial Era.
The host picks the pack and the bot level (Easy, Medium or Hard) in the lobby.
A game ends when one player holds every card, or after 100 rounds. Then the player with the most cards wins.

## Run it on your computer

    npm install
    npm start

Then open http://localhost:3000

## Put it online for free with Render

1. Make a new empty repository on GitHub, for example card-clash.
2. In this folder, run these commands. Put your own GitHub name in the last but one line.

        git init
        git add .
        git commit -m "Card Clash"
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
The role picks the pose for the drawn portrait: b batter, w bowler, k keeper, a all rounder. WWE cards use w.

If a card shows the wrong photo, add the exact Wikipedia page title at the end of the line. You can also put a Wikimedia photo name that starts with File:, which is how the WWE cards get photos from their wrestling days:

    ['Matt Henry', '#444444', 'w', 150, 800, 0, 320, 'Matt Henry (cricketer)'],

If Wikipedia has no photo, the card keeps its drawn portrait.
If a line has a mistake, the server will not start and it tells you which card to fix.

To add a new pack, copy one of the pack files, give it a new name, and add that name to the list in decks/index.js.

## Photos

Photos come from Wikipedia. Each phone asks Wikipedia once per pack and then remembers the photos.
These cards had no photo on Wikipedia when this was checked, so they show the drawn portrait:
Greg Chappell, Malcolm Marshall, Michael Bevan, Tim David, Heinrich Klaasen, Devon Conway, Nicholas Pooran,
Pathum Nissanka, Rahmanullah Gurbaz, Daryl Mitchell and Mitchell Santner.

Each photo is cropped and zoomed around the face. The face positions are in decks/faces.json, made with face detection. If you change a photo, its card falls back to a crop near the top until you add its face position there as x, y and face height in percent.
