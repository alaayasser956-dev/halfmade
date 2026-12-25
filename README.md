# Halfmade

A concept store for self-assembly furniture. Every piece is named after the minutes it takes to build, and shoppers put it together in 3D before they buy it.

This is a prototype: the pieces, prices and policies are samples, and checkout is not connected.

## Run it

There is no build step. Serve the folder and open it in a browser:

```sh
python3 -m http.server 8000
```

Then go to http://localhost:8000.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page structure and copy |
| `style.css` | Layout, colours and type |
| `models.js` | The furniture: parts, sizes, finishes and prices |
| `app.js` | The 3D scenes, builder, spare parts and bag |
| `three.min.js` | three.js, bundled so the site needs no install |
| `photos/` | Scene photos, with lighter copies for phones in `photos/small/` |

## Credits

Photos are from [Pexels](https://www.pexels.com/license/), by [cottonbro studio](https://www.pexels.com/photo/woman-in-white-long-sleeve-shirt-and-black-pants-sitting-on-floor-4554425/), [Valeria](https://www.pexels.com/photo/cozy-living-room-interior-with-art-decor-39575845/), [Juliana Levin Schottz](https://www.pexels.com/photo/woman-assembling-furniture-with-coffee-in-cozy-setting-30744653/) and [RDNE Stock project](https://www.pexels.com/photo/couple-friends-women-glass-7464475/). They set the scene and do not show Halfmade furniture. [three.js](https://threejs.org) is MIT licensed.
