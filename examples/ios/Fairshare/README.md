# Fairshare

This is the SwiftUI app and recorded simulator run from Mobylah 1.9. It divides a fixed example pool between three or five members and shows the remainder. No transfers are made.

## Check the recording

Open a terminal in this folder with Node.js 24 or newer.

```sh
node verify.mjs
```

If you downloaded the original **Fairshare.zip** too, check its hash and embedded Swift file with `node verify.mjs ./Fairshare.zip`. Only built-in Node modules are used. The check reads local files and never contacts the cloud.

## Run the sample

Open **Fairshare.xcodeproj** in Xcode and run the Fairshare scheme on an iPhone simulator. Select each group size and compare it with the screenshots in [run](run/). The two expected answers are 5,244,037 with zero left for three people and 3,146,422 with one left for five.

## About the evidence

The Swift source and four simulator images are original files. Internal job and project identifiers in the recorded events have been replaced with short labels. The check validates consistency across the artifacts. The private cloud service and its credentials are excluded.

[View the cloud test and its limits](https://github.com/mobylah/mobylah-mcp/blob/v1.9.0-preview.1/docs/releases/1.9-preview.md)
