# AURYZE | Campaign preview

Run from this folder with **npx.cmd --yes serve . -l 3000** and visit http://localhost:3000. Use HTTP rather than opening the file directly so the browser can fetch the models.

Deploy as a static site with no build command. Upload index.html, script.js, styles/ and assets/ together, preserving case. Serve GLB files as model/gltf-binary. Check the host supports 16 MB files. Set og:image to the absolute campaign image URL once the production domain is known.

## Implementation
- The original eleven-section page now has a responsive campaign gallery, WebP editorial images and an illustrative outfit comparison. See [desktop](preview-1440.jpg) and [mobile](preview-390.jpg).
- The [live fitting studio](#fitting-studio) uses the AURYZE web exports. The earlier atelier assets and checks are historical only. The campaign photos remain separate.
- App screens and camera tracking are concepts. No uploads, live tracking, confirmed retailer partnerships or store downloads. The access form checks input locally only.

## Fitting studio

Run npm.cmd ci then npm.cmd run build to regenerate the committed browser bundle. With Edge and the local server running, run node studio/check.cjs. See [delivery and test notes](STUDIO.md) and [asset register](assets/models/ASSET_LICENSES.md).
