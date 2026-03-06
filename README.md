## Mark That HTML!
This is a cool, little tool I made for modifying HTML pages on the fly. I thought to make it as finding things on the Google Chrome Extensions store nor the Firefox store yielded anything of a similar tool. It also pays homage to my days doing web testing for a particular class. 

## Features: 
1. Annotate HTML elements
2. Add/Copy/Edit/Delete HTML elements
3. History Tracking of Changes + Clearing All
4. Annotation Marks Window
5. Exporting to HTML/JSON + Screenshots (Viewport/Full-page) + Copying changes (peer-to-peer in the sense of someone else having the same extension)

## How to Install? 
You probably are wondering how to load in the extension (especially since it takes a while to get my extension reviewed). Do the following:
Pre-requisites:
0. Make sure you have Node.js to get NPM installed (https://docs.npmjs.com/downloading-and-installing-node-js-and-npm). Once done, you'll want to run `pnpm install` <-- that gets your dependencies installed
1. Clone this repo
2. Hop onto the "Mark That HTML" directory
3. Then, run `npm run build`

Chromium-Based:
1. Extensions Icon > Manage Extensions
2. Toggle Developer Mode On
3. Load Unpacked
4. Select the dist folder from my "Mark That HTML" folder inside the git repo cloned
5. Extension should load and now...you can Mark That HTML (just press the extension)!


Now...do I plan to release the extension soon? Probably...I need to definitely get it released to the Firefox and Chrome Web stores first, which might take a while.