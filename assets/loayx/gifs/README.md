# Reaction GIFs

Drop one square, animated GIF per reaction here, named after its id:

- hug.gif
- kiss.gif
- pat.gif
- wave.gif

The bot validates each file (real GIF, animated, square) with
`npm run gif-registry`. A missing or invalid file only disables that
reaction's animation; the command stays usable and says the asset is missing.

## Remote GIF library (Tenor / Giphy)

1. Add one key to `.env` (never commit it):
   ```
   TENOR_API_KEY=your_key_here
   # or
   GIPHY_API_KEY=your_key_here
   ```
2. Run:
   ```
   npm run gifs-fetch
   ```
   It fills `data/gif-library.json` with up to 15 anime GIF links per reaction.
3. The bot picks a random link per member (never the same twice in a row),
   caches the file, and falls back to the local GIF or the "asset missing"
   message if a link is invalid.
4. Without a key nothing breaks: commands keep working with local GIFs or the
   missing-asset message.
