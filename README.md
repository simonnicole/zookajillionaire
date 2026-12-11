# Zoo Kajillionaire

A zoo building and management game that runs in your web browser, drawn in a classic isometric view. Shape hills, valleys and mountains, fence enclosures, adopt 36 species (lions, tigers, elephants, penguins and many more), hire keepers, vets and maintenance workers, and run food stands, restrooms and gift shops to keep your guests happy and your zoo profitable.

All art is drawn in code. Plain HTML, CSS and JavaScript modules: no build step, no dependencies.

## How to play

**Play it online:** <https://simonnicole.github.io/zookajillionaire/>

To run it on your own computer instead: The game uses ES modules, so browsers won't run it straight from a `file://` path. Serve the folder with any small local web server, then open it:

```sh
# from this folder
python3 -m http.server 8000
# or: npx serve .
```

Then visit <http://localhost:8000> in your browser.

Your zoo saves in the browser (localStorage), so it's still there next time you open the game from the same address.

### Quick tips

- **Land** tools raise and lower ground (Hills, Mountains, Cliffs) and paint terrain.
- **Fences** close off an area to make an enclosure; add a gate so keepers can get in.
- **Animals** lets you adopt species and match their terrain and plants; zoo-born babies can be sold.
- **Build** paths, shops, restrooms, benches, bins, keeper huts, the reptile and insect houses, the aviary and the koi pond.
- Click the **Guests** rating to hear what visitors complain about most.
- **Menu** holds saving, expanding your zoo and the credits.

## Credits

Game code and art: made with Claude for Nicole.

Sound recordings:

- "City park" by klankbeeld (freesound.org, #750828)
- "tiger" by bidone (freesound.org, #67357)
- "wolf howl" by bridoom (freesound.org, #252678)
- "bear growl" by Universfield (Pixabay)
- "zebra whinnying" by cartoon_music (Pixabay)
- "elephant trumpets growls" by freesound_community (Pixabay)
- "pinguin" by sondangsirait419 (Pixabay)

Please check each sound's license on its source page before reusing it elsewhere.
