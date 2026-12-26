# Key points · 12.3 Image tagging best practices

## What this lesson covers
at: the four kinds of tag a team needs
Release, commit, moving and avoid. One image gets several names, a release tag is written once, and production names a release.

## Labels on boxes
at: Think of the labels on boxes in a warehouse
Labels are paper and easy to move. What matters is which may move and which never do.

## Four kinds of tag
at: Four kinds of tag.
Release: the full version, MAJOR.MINOR.PATCH. Commit: sha- and the short Git id (CI writes the same form). Moving: 0.1 or stable. Avoid for releases: latest, dev, test.

## Latest and vague names
at: names like `dev` or `test`, which say nothing
latest is only the default name, not a version. dev and test say nothing about what is inside.

## Build once, name many times
at: Build once, name many times.
One build makes one image and docker tag adds names. The registry shows one digest for all of them. Never rebuild "the same release".

## Release names are written once
at: Release names are written once.
Pushing 0.1.1 again with other content leaves two machines with the same tag and different images. A fix is a new version, 0.1.2.

## The registry may not stop you
at: A registry does not stop you by default
The local registry lets a tag move without a word. Amazon ECR has a setting that refuses a second push to an existing tag.

## Production names a release
at: In production the file names a release.
Never latest and not a moving tag: the image could change on a restart with nobody editing the file. A moving tag suits a test environment.

## Tag characters
at: Tag characters.
Letters, digits, underscore, period and dash; not starting with a period or dash; at most 128 characters. No plus sign.

## Why it matters
at: A full release tag and a commit tag lead straight to the code
You can answer what is running, a rollback is a tag change, and a production file only changes when someone edits it.

## On your service
at: Look at how your service's images are named
List the tags of your service, find any latest, read the production image lines and look for an immutability setting.
